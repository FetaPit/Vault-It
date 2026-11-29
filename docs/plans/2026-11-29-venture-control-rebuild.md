# Venture Control rebuild: phase 1 plan (29 Nov 2026)

Owner ask (29 Nov): make Venture Control useful, in line with the new stack, linked to Vault-It HQ, Google Tasks and real project management; "would rather perfect this" than adopt Asana or Notion; can be hosted on ptlive.design. Plan only. Nothing built, deployed or changed.

## 1. Why the current board failed
Read from the live page (367 KB single HTML file, v1.0 built 31 May):
- **Stale.** State lives in the browser (localStorage), optionally one Supabase row (`venture_state`, needs a manually entered URL and key) and a GitHub read of `docs/QUEUE.md`. Nothing pushes into it. 140 tasks were typed in by Claude on 30 Oct (the `SEED`), then it drifted.
- **Not Pete's words.** Task names are Claude's labels, for example `[P2·SEED] Raise £500k to £1m (SEIS/EIS)` or `26.001.06`. Codes stand in for meaning. Pete cannot recognise them, so he does not trust or open the board.
- **Fake dependencies.** `deps` were invented to make the Gantt look joined up (for example 26.001.44 depends on .43 and .31 with no real reason). Bars are dates guessed at seed time.
- **Two worlds that never met.** The queue (`docs/QUEUE.md`, about 174 open lines, long paragraphs) and Venture Control tasks are separate lists. "Waiting on Pete" lives in the queue and chat, not on the board.
- **Heavy.** One page with time tracking, CRM, plans, Gantt, KNOX: broad, none of it fed automatically.

## 2. Data model (small, boring, sourced)
Three collections plus a log.
- **Company** (4) and **Venture** (16): id, name, company, one-line purpose, status, GitHub repo or folder if any, colour.
- **Task**: `id`, `venture`, `title` (Pete's own words or a verbatim quote, never a Claude label), `quote` (his original message and date), `source` (link: queue line, chat session, email, calendar event, Google Task id), `owner` (`pete` | agent id | person), `state` (`inbox` | `next` | `doing` | `waiting` | `blocked` | `done`), `waiting_on` (who or what), `due` (only if Pete or a real external date set it), `tags`, `created`, `updated`, `done_at`.
- **Dependency**: `task` blocked by `task` (or by an external event), with a one-line reason. Rule: a link is allowed only when the blocked task cannot start without the other. No decorative links; a nightly check flags links where both ends are done or the reason is empty.
- **Event log**: every change with who/what made it (Pete, session id, job id). This is what makes "is it updating?" answerable.
- **Agent link**: task.owner = Agent HQ `id`/`floor` from `docs/agents/status.json`.

## 3. One source of truth and automatic feeds
Source of truth: one database (see section 7). Everything else writes to it through one small API (`POST /tasks`, `PATCH /tasks/:id`, `POST /events`), authenticated by a token per writer.
- **Queue (`docs/QUEUE.md`)** stays the working list for build items. A job reads it on push (GitHub Action) and upserts one task per queue line, keyed by the line's first words plus date; `[~] (cloud)` sets state `doing`, Done sets `done`. Title is the owner's quote already inside each line. "Waiting on the owner" section becomes `state=waiting, owner=pete`.
- **`status.json` (Agent HQ)**: each entry becomes or updates a task owned by that agent; `waiting` entries become Pete's tasks, routed to the venture by branch/repo (Vault-It repo means Vault-It venture; other tags by keyword map).
- **Sessions and scheduled tasks**: the `/handoff` and queue-keeper steps call the API when a session starts, blocks or finishes (replaces hand-editing).
- **Exec assistant**: drafts and "needs Pete's yes" items post as `waiting` tasks tagged `reply`, `sign`, `pay`, `decide`; the weekly chief-of-staff brief reads the same table.
- **Routing**: a small map (repo, branch prefix, keyword, calendar name) to venture; anything unmatched lands in `inbox` for one-tap triage, never silently dropped.
- **Freshness**: header shows "last write 3 min ago from session X"; the page turns amber if nothing wrote for 24 h.

## 4. Google Tasks two-way sync
What exists today:
- **Composio** has a full `googletasks` toolkit (list task lists, list/insert/patch tasks, batch). Not connected for Pete yet (needs his one-click Google sign-in via Composio). No native claude.ai Google Tasks connector (connected Google ones: Calendar, Drive, Docs, Sheets, Slides, Gmail).
- **Google Tasks API** directly (OAuth, free) is the fallback and the better long-term path from a Worker.
Design: one Google list per venture group, or one list "Venture Control: Pete" holding only tasks where owner=Pete and state is next/doing/waiting. Task id mapping stored on our task (`gtask_id`). Sync every 5 to 10 minutes by a scheduled Worker: changes since `updatedMin` pull in (tick done on phone marks done here); our changes push out. Last write wins by `updated`; conflicts logged. Limits: Google Tasks has date-only due, plain-text notes (8 KB), no tags or dependencies, so tags go in the title prefix or notes and dependencies stay in our app. Pete then sees and ticks his tasks on his phone in the Google Tasks app or Calendar side panel.

## 5. Link with Agent HQ
- Task.owner can be an Agent HQ agent id; HQ pod lights from its `doing` tasks (one query).
- HQ "Waiting on you" and VC "Waiting on Pete" become the same query, so they cannot disagree.
- HQ keeps `status.json` as the cheap live feed; a job mirrors it into VC (section 3). Longer term HQ reads the API and `status.json` is retired.
- Floors map to ventures/tags (eng, mkt, design, qa, ops, talent, owner), so one filter works in both.

## 6. Features worth having, versus Asana and Notion
Build (v1, in this order): **Today** (Pete's next 5, waiting-on-Pete list), **List** with filters (venture, owner, tag, state), **Board** by state, **Dependencies view** showing only the blocked and blocking chain, **Weekly review** page (done this week, stale, what is waiting on Pete, next week) that the Sunday chief-of-staff job fills. Later: **Timeline** driven only by real due dates and dependencies; time and CRM stay out of v1 (keep exports of the old data).

| | Own build | Asana | Notion |
| --- | --- | --- | --- |
| Pete's words, our routing, agent owners | Native | Via API/connector (not connected) | Via connector (connected) |
| Dependencies | Real only, by design | Paid tiers | Relations, manual |
| Agent writes (sessions, queue, HQ) | Native API | Possible, rate limits, seats | Possible |
| Phone | Web app plus Google Tasks | Good app | Good app |
| Cost | Cloudflare free tier, about £0 | Starter about £10 per user a month for timeline/dependencies | Free to about £8 per user a month |
| Risk | We maintain it; stale if feeds break | Another place to forget; same "not updating" problem unless fed | Same |
| Fit with "virtual agentic HQ" | Best | Weak | OK |

Honest read: Asana or Notion would give a nicer phone app on day one, but neither fixes the real problem, which is that nothing feeds them. The feeds are the work either way, so building ours loses little and keeps control. Fallback: if v1 is not used for two weeks, export to Notion (connector already connected).

## 7. Hosting
Findings (read-only checks of the Cloudflare account): `ptlive.design` is already a **Cloudflare zone, active, Free plan**, same account and nameservers as vault-it.co. Workers present: `vault-it`, `vault-it-demo`, `vault-it-email-media`, `cbcopy`, `blue-grass-5c9d`. No D1 databases exist yet. No DNS or deploy was touched.

| Option | What | Pros | Cons |
| --- | --- | --- | --- |
| A. Stay an artifact | Keep the claude.ai artifact, add its database capability | Zero hosting, private by default, quickest | Only inside claude.ai; hard for jobs and Google sync to write to; phone access needs the claude.ai app; weak for our own API |
| **B. Cloudflare Worker on `ventures.ptlive.design` (recommended)** | One Worker serves the page and API, D1 database, Cron Trigger for Google sync, Cloudflare Access (free, up to 50 users) for sign-in | Same account and cost as now (free tier covers this), real API for sessions/jobs/Actions, phone via browser or home-screen app, Google sync runs on a cron, EU-friendly, Access gives Google/e-mail login with no code | We own the code and upkeep; D1 and Access need Pete's go-ahead to create |
| C. Supabase backed | Page on Cloudflare, data in the Vault-It Supabase project or a new one | Familiar, row-level security, realtime | Mixes the company task data with the product database (the CLAUDE.md rules forbid touching it); free project pauses when idle; extra cost later |

Security: Access in front of everything (only Pete's account plus invited agents/people), API tokens per writer stored as Worker secrets, no personal data beyond task text, backups by a nightly export to a private R2 bucket or a committed JSON in a private repo. Phone: Access login once, then works as a home-screen web app; Google Tasks gives the native phone view.

## 8. Migration of the current board
- Export the current state first (the page's own export, plus the saved HTML at `/root/.claude/.../artifact-24614d52-...html`, kept as an archive).
- Keep only what is real: tasks Pete wrote or approved, tasks with a due date he set, done history. Seeded labels (`[P2·SEED]`, auto codes) go to an **Archive** collection, not the live board; nothing deleted.
- For each kept task, rewrite the title as his words where a source quote exists (queue lines already contain "owner, date: quote"); where none exists, keep the old title, tag `needs-rename`, and show them in a one-time triage card so Pete confirms or drops in about 10 minutes.
- Dependencies: import only those where he or a queue line states one; the rest are dropped and re-added when real.
- Old artifact stays read-only until Pete says to retire it. No republish of it without his yes.

## Options and recommendation
1. **Light (1 to 2 days):** keep the artifact, add its database, feeds from queue and status.json, Waiting-on-Pete view. Fast, but no Google sync and no API for sessions.
2. **Recommended (about 1 week, in 3 stages):** Cloudflare Worker + D1 + Access on `ventures.ptlive.design`. Stage 1: data model, API, queue and status.json feeds, Today and Waiting-on-Pete. Stage 2: Google Tasks sync, list/board/dependencies, migration triage. Stage 3: weekly review, Agent HQ reads the API, retire the artifact.
3. **Adopt Asana or Notion:** quickest phone UX, but monthly cost, still needs the same feeds, and no agent-first model.

## Needs Pete's yes before phase 2
1. Option 1, 2 or 3.
2. For option 2: create the D1 database, a Worker and `ventures.ptlive.design` DNS record, and turn on Cloudflare Access (all on his Cloudflare account).
3. Connect Google Tasks (Composio or Google sign-in) for the sync.
4. Confirm the venture list and routing words (which repo, branch or keyword goes to which of the 16 ventures).
5. Confirm "kept only what is real" rule for migration, and who else (if anyone) gets access.
