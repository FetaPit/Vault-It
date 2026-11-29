# First scan, 29 Nov 2026

Owner's brief: the best agentic, model-agnostic harness to pair with VS Code, plus free or cheap leverage that stays cheap as Vault-It scales. Scout recommends; Pete decides, contacts and pays.

Method note: web search only (no page fetches). Most figures come from third-party blogs, so each is marked. Anything not on the vendor's own page is UNVERIFIED until Pete or a session opens that page.

## Top three moves

1. Stay on Claude Code inside VS Code as the main harness. Add one model-agnostic tool only as a second, read-only lane (OpenCode, terminal) for cheap models on low-risk work. Nothing else reads `.claude/hooks`, so none can replace Claude Code without losing the QC gate.
2. Fix the weak points with briefs and skills, not new agents (section 1): a status line and owner-decision batching in the queue, a "stale claim" sweep, and a release-day checklist that does not depend on Pete remembering.
3. Before the beta grows, put a real cost and limit check on three free tiers that bite first: Resend (100 emails a day on free), Cloudflare Workers (100,000 requests a day on free), Supabase (free project pauses after a week idle). Details in section 3.

## 1. Gap audit (short)

Evidence: `docs/QUEUE.md`, `.claude/agents/` (23 files), `.claude/skills/` (17 folders), `CLAUDE.md`.

Strengths
- Gated app work: `ship-item`, `rollout-qc` and `.claude/hooks/qc-gate.sh` block unreviewed app commits (CLAUDE.md, "Work queue").
- Queue discipline: `queue-keeper`, the session-start hook, Venture Control reading `docs/QUEUE.md`.
- Release loop: `release` skill, backup branch, live `version.json` check.
- Marketing bench: CMO, strategist, analyst, channel leads, creator skills.

Weak points and the seat that fixes each
| Weak point (evidence) | Seat |
|---|---|
| Queue is long and stale: many `[~]` claims from 4 to 10 Nov with "status unclear" (QUEUE.md lines 63, 56, 66, 81, 83) | Brief change: `queue-keeper` gets a weekly "stale claim" sweep and a one-line status per item. No new agent. |
| Rules that rely on Pete remembering: model policy, "owner's yes before deploy", hosts allowlist | New skill: `owner-decisions` that batches open owner questions into one list each session. Hooks already cover the hosts rule via `tests/test_beta_client.js`. |
| Admin items blocked on connectors or files (Google Tasks line 147, NDA file line 144, Console agents line 155) | Brief change for `exec-assistant`: list blockers with the exact unlock. Human only if Pete wants it off his plate. |
| Money and regulatory judgement (FCA boundary, SEIS, tax, privacy notice) has no signed-off human | Human seats (section 4). |
| Tooling stuck: `tools/shot.js` software compositing, motion evidence (QUEUE.md lines 54 to 55) | Brief for `fintech-dev` or a small Sonnet task; not a hire. |
| Cost and limit watching of free tiers has no owner | New skill: `stack-limits` (this scan's table, re-run quarterly). Talent-scout can own it. |

## 2. Harness options for VS Code

Facts first.
- Claude Code has an official VS Code extension. Source: [code.claude.com/docs/en/vscode](https://code.claude.com/docs/en/vscode) (found 29 Nov 2026, not opened).
- VS Code 1.109 added "Claude compatibility": it detects `CLAUDE.md`, `.claude/rules`, `.claude/agents` and `.claude/skills`. Source: [Visual Studio Magazine, 4 May 2026](https://visualstudiomagazine.com/articles/2026/05/04/special-embrace-vs-code-adapts-to-claude-codes-ecosystem.aspx). Whether it runs `.claude/hooks`: MISSING. Unlock: read the VS Code 1.109 release notes.

| Option | State and licence | Cost | Reads from our `.claude` | Would not run |
|---|---|---|---|---|
| Claude Code (VS Code extension) | Current, our base | Anthropic plan or API | Everything: agents, skills, hooks, `CLAUDE.md`, plugins, MCP | Not model-agnostic |
| OpenCode (terminal, MIT per [morphllm comparison](https://www.morphllm.com/comparisons/opencode-vs-kilo-code), UNVERIFIED on the repo) | Active; docs note a V1 and a V2 | Free software; you pay the model provider | Skills from `.claude/skills` and `~/.claude/skills`; `~/.claude/CLAUDE.md` read (sources disagree on project `CLAUDE.md`). Source: [OpenCode skills docs](https://opencode.ai/docs/skills) and [zeke gist](https://gist.github.com/zeke/9927445e67b28cd97a1afa916dbdd444) | `.claude/agents` format, `.claude/hooks` (the QC gate), slash commands: UNVERIFIED |
| Kilo Code (VS Code, JetBrains, CLI) | Active; VS Code version rebuilt on OpenCode core, GA 2 Apr 2026 ([comparison sites](https://kilo.ai/compare/roo-vs-cline-vs-kilo), vendor-authored). Reported bought by Anaconda in July 2026: UNVERIFIED, secondary sources only | Software free; the hosted free model tier ended 23 Mar 2026 per [Activepieces](https://www.activepieces.com/blog/kilo-code-pricing-2026-plans-and-token-costs); Teams $15 per user per month (sources conflict) | Not confirmed for `.claude` files: MISSING. Unlock: Kilo docs page on rules and skills | Hooks: UNVERIFIED |
| Cline (VS Code, JetBrains) | Active, Apache-2.0 historically (UNVERIFIED now); v3.84 and CLI 2.0 reported | Free with your own key; Teams $20 per user per month, first 10 seats free (secondary source). No native hard spend cap reported | Own rules files; `.claude` not confirmed | Hooks and our agents: UNVERIFIED |
| Roo Code | Archived 15 May 2026, final v3.54.0 per one source: do not adopt. No security patches | n/a | n/a | n/a |
| Continue, Aider | Not searched this run: MISSING. Unlock: one more search each | | | |

Recommendation
- Keep Claude Code as the single place that ships app code, because the QC gate, `ship-item` and `rollout-qc` live in hooks and agents no other harness is confirmed to run.
- Trial OpenCode for read-only research, docs and Haiku-grade tasks with cheaper models. It reads our skills, so `caveman`, `handoff` and the marketing skills should work. Test one skill, then stop. Never let it commit app code (the gate would not fire).
- Do not run Cline or Kilo alongside Claude Code in the same repo on app code: two agents editing `src/app/` will fight over the `index.html` build.
- Data risk: any model-agnostic harness sends your repo to whichever provider you pick. `docs/BETA_RUNBOOK.md` and the privacy notice must stay true; keep real user data and secrets out of those sessions.
- Model policy still applies (Sonnet default, Opus only for planning, 3D, money logic, hard bugs).

## 3. Leverage scan: free tiers and cost at scale

Already in use. These are the first limits to hit. Costs at 100, 1,000 and 10,000 users are my arithmetic from the quoted limits with stated assumptions; they are estimates, not quotes.

| Service | Free limit (source) | Paid step | Effect at 100 / 1,000 / 10,000 users |
|---|---|---|---|
| Resend (sign-in and welcome e-mail) | 100 a day, 3,000 a month, pauses at the cap ([Resend docs via search](https://resend.com/docs/knowledge-base/resend-sending-limits)) | Pro about $20 a month for 50,000 (third-party, UNVERIFIED) | Assume 1 sign-in e-mail per user per week plus 1 welcome: 100 users about 500 a month, fine. 1,000 users about 5,000 a month and spikes over 100 a day on launch days: needs Pro. 10,000 users about 50,000 a month: top of Pro, then overage $0.90 per 1,000. |
| Cloudflare Workers | 100,000 requests a day; paid from $5 a month, no daily cap ([Cloudflare docs](https://developers.cloudflare.com/workers/platform/limits)) | $5 minimum | Static assets are normally not counted, but confirm: UNVERIFIED for our setup. 100 and 1,000 users probably free; at 10,000 daily users expect the $5 plan. |
| Supabase | 500 MB database, 5 GB egress, 50,000 monthly active users; free projects pause after a week idle ([Activepieces, third-party](https://www.activepieces.com/blog/supabase-pricing-free-tier-limits-pro-costs-egress)) | Pro $25 a month | 100 users fine. 1,000 users: pause risk is the real issue for a quiet beta, and no backups on free (UNVERIFIED). Pro before real paying users. 10,000: Pro plus watch egress and the 3D house function calls. |
| Sentry | Developer plan, 1 user, 5,000 errors a month (sources conflict: one says 50,000) ([Sentry pricing](https://sentry.io/pricing/)) | Team about $26 a month | Not in the app today (no new outside hosts rule). Adding it means the privacy notice and `test_beta_client.js` must name it. Server-side only (edge functions) avoids that. |
| Anthropic API (`portfolio-vision`) | Pay per use | n/a | The only cost that scales with use. Rate-limit per user and keep it on Haiku or Sonnet. MISSING: current per-call volume; unlock: Supabase function logs. |

New or newly relevant (last 90 days), what I could confirm
- Claude compatibility in VS Code (May 2026, so outside 90 days but the key fact): see section 2.
- Supabase agent skills: `npx skills add supabase/agent-skills`, quoted in this session's Supabase connector notes. Free. Reads the database schema only if a connection is given; treat as a skill that gives security guidance. Fits the "do not touch Supabase without the owner's yes" rule if kept read-only. Install effort low. Gap: migration and RLS review.
- Cloudflare plugin and MCP: already enabled in `.claude/settings.json`. Gap closed: hosting. Needs a scoped token in cloud sessions.
- PostHog MCP is in this session's catalogue. It would see usage events. That is analytics on users: needs a privacy notice change and a new outside host. Do not adopt until the owner decides. Free-tier numbers: MISSING.
- Playwright MCP: not searched. UNVERIFIED. Tests already use Playwright directly, so low priority.
- Sentry MCP and Exa MCP are in the catalogue. Exa could replace some web-search work for `scout`; pricing MISSING.

I did not find confirmed, dated launches in the last 90 days for skills or plugins aimed at this stack. Unlock: a second pass using the plugin and skill registry search from the main session's catalogue.

## 4. Three roles most worth a human (no names yet)

1. UK fractional compliance or FCA-experienced adviser. Reviews the "not regulated, not advice" boundary, the pitch, marketing claims and the privacy notice. Needs judgement and a licence; an agent cannot sign it. Highest priority before any paid launch.
2. SEIS or startup tax adviser or accountant. SEIS advance assurance, the Founding pre-sale, Start Up Loans paperwork. Needs a signature.
3. Supabase and security reviewer (contract, one-off). Reviews RLS, `pin-auth` and the `PIN_PEPPER` handling, and the 3D function limits before paying users arrive. An agent can pre-audit; a human signs it off.

Later: a UK mortgage-domain reader (check the house deposit copy), and a WebGL contractor only if the 3D engine stalls.

## 5. Proposed edits for the main session

- Add to `docs/QUEUE.md` (waiting on the owner): decision on the OpenCode trial; decision on Supabase Pro timing; engage compliance adviser.
- Add a `stack-limits` skill and a weekly stale-claim sweep to `queue-keeper`.
- Add the three vacancies to `docs/agents/hq.html`.

## 6. Open items and unknowns

- Continue and Aider: not checked.
- OpenCode hooks and agents compatibility: UNVERIFIED.
- Anaconda and Kilo: UNVERIFIED.
- All prices above: check the vendor page before paying.
