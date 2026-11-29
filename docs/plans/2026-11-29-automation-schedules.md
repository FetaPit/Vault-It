# Automation schedules: proposals only, nothing created

Owner, 29 Nov 2026: "Think about incorporating additional automation for vault it". Everything below is a proposal. The coordinator creates scheduled tasks after the owner's yes. Costs are estimates from the stated assumptions; model token cost per run is not measured (MISSING: read it from the first run).

## A. The three skills, scheduled

| # | Job | Run as | When (UTC) | Output | Cost | Risk |
|---|---|---|---|---|---|---|
| 1 | Stale-claim sweep: `node scripts/queue-report.js stale` | **GitHub Actions cron, no model** (preferred) or a scheduled task that runs the `queue-keeper` sweep | Mondays 08:17 | Job summary (Actions) or the five-line reply plus a status record | Actions: free minutes, no tokens. Task: about one short Haiku turn a week | Actions cron runs only from the default branch, but `docs/QUEUE.md` is on `brand-rollout`: the workflow must `actions/checkout` with `ref: brand-rollout`. Read-only either way; it never edits a claim |
| 2 | `owner-decisions`: one list for the owner | Scheduled task, fresh session, Sonnet | Mon to Fri 17:41 UTC (evening UK, after the 14:00 to 17:00 UTC busy window), or on demand | Short list; push notification to the owner's phone | One short Sonnet turn a day. A daily push can be noise: start weekly (Mondays) and widen only if asked | Hand-back step needs session tools the fresh session may lack; the file step still works. It must not answer for the owner |
| 3 | `stack-limits`: quarterly limits and cost | Scheduled task, fresh session, Sonnet | `23 9 1 2,5,8,11 *` (1 Feb, May, Aug, Nov) | `docs/stack-limits/YYYY-MM-DD.md` on a branch, owner told | A few web searches and one report a quarter | Vendor hosts do not resolve from cloud sessions, so most figures stay tier S. A session that writes a report must push a branch, never `brand-rollout` directly |

The script in 1 and 2 is the same file (`scripts/queue-report.js`), covered by `tests/test_queue_report.js`.

## B. Other automation worth adding, ranked

| Rank | Idea | How | Cost | Risk |
|---|---|---|---|---|
| 1 | **Uptime monitor** for app.vault-it.co and vault-it.co | The connected Sentry has `create_uptime_monitor` (checks a URL from outside, alerts by e-mail). Alternative: a Cloudflare health check, or a 5-minute Actions cron `curl` | Sentry uptime pricing: MISSING (open Sentry pricing, "Uptime"). Actions cron: free but runs at best every 5 minutes and can be late | Sentry needs the owner to confirm the plan covers monitors. No app code change, no new host in the app, so the privacy notice and `test_beta_client.js` are unaffected |
| 2 | **Weekly talent-scout scan** (`docs/hiring/`, the agent behind the 29 Nov first scan) | Scheduled task, Sonnet, Fridays 10:23; writes `docs/hiring/YYYY-MM-DD-scan.md` on a branch | One research session a week; web search dominates | Search quality varies and prices drift: every figure is tier-marked, nothing is bought or contacted |
| 3 | **Dependency and security check** | Actions cron weekly: `npm audit --omit=dev` and `npm outdated`; Dependabot version updates for npm only | Free | Dependabot opens pull requests (the owner says no PRs unless asked): use the cron summary instead of Dependabot, or ask first. Playwright is deliberately not in `package.json`, so it is not covered |
| 4 | **Release-day checks** | Actions on push to `release/pioneer-v2`: `version.json` matches the commit on app.vault-it.co after the deploy | Free | Only reads the live site. Needs the Cloudflare build time: delay 5 minutes |
| 5 | **Supabase advisors** weekly | Scheduled task using the Supabase `get_advisors` (read-only) | Small | Touches the shared production project: read-only calls still need the owner's yes first |
| 6 | **Beta health e-mail digest** (queue item in flight: `feedback-digest` function) | Already built, needs the owner's yes to schedule | Edge function invocations: free tier | Needs the same yes as any deploy |

Not proposed: anything that sends e-mail or posts publicly on a schedule, spends money, or edits the queue. Those stay human-triggered.

## C. Status entries for Agent HQ (agreed with Session D)

Format: `docs/agents/STATUS.md`; file: `docs/agents/status.json` on `brand-rollout`. Each job owns one entry and edits only that, with a status-only commit (`git pull --rebase` first, others write too). Proposed entries, added only when the owner approves the schedule:

| id | name | floor | agent | task shown when idle or done | `waiting` text |
|---|---|---|---|---|---|
| `job-stale-claims` | Stale-claim sweep | `ops` | `qk` | "N stale claims, none changed" | n/a (it only reports) |
| `job-owner-decisions` | Owner decisions list | `ops` | `qk` | "N open questions for the owner" | the top question |
| `job-stack-limits` | Stack limits check | `ops` | `ts` | "Report docs/stack-limits/DATE.md" | the owner decision in the report |

Shape: `{"id":"job-stale-claims","kind":"job","name":"Stale-claim sweep","floor":"ops","agent":"qk","state":"done","task":"57 stale claims, none changed","branch":"-","updated":"2026-11-30T08:17:00Z"}`. A run sets `working` at the start and `done` at the end; a run that cannot finish leaves `working`, which HQ shows as stale after 6 hours. An Actions run cannot write to the repo with the default read-only token, so for that job the scheduled-task route (or `contents: write` on that one workflow) is needed: owner's call.

## D. Owner decisions

1. Yes or no to schedules A1 (Actions, weekly), A2 (weekly to start), A3 (quarterly).
2. Uptime monitor: Sentry (needs the plan check) or the free Actions cron.
3. Dependabot, or the cron summary only.
