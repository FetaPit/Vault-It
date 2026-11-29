# Uptime monitors, trust centre feed, and where the plans are (29 Nov 2026)

Answers the coordinator's three follow-ups. Proposals only: nothing created or changed in Sentry, nothing user-facing. British English, no em dashes.

## 1. Sentry uptime: what exists and what to create

Read-only look at Sentry (org `pt-live-design`, region `https://de.sentry.io`, project `vault-it`, 29 Nov 15:20 UTC):

| Monitor | State | Interval | Down after | Recover after | Timeout |
|---|---|---|---|---|---|
| 2637844 "Vault-It app (app.vault-it.co)", GET `https://app.vault-it.co/` | active, last 5 checks 200 OK in 150 to 280 ms from the Netherlands, Germany, EU West | 300 s | 3 failures (15 min) | 1 | 10,000 ms |
| 2637845 "Vault-It sign-up page (vault-it.co)", GET `https://vault-it.co/` | **disabled** | 300 s | not read | not read | not read |

Gap: **no alert is connected to either monitor** (`workflowIds` is empty). Existing alert rules cover issues only (1477952, 1334096). So today a down site would notify nobody.

Proposal, for the coordinator to create after Pete's yes:

1. **Enable** monitor 2637845 (`update_uptime_monitor`, `status: active`). It watches the sign-up page.
2. **Create** a third monitor so a release is visible:
   `create_uptime_monitor` with `organizationSlug: pt-live-design`, `regionUrl: https://de.sentry.io`, `projectSlug: vault-it`, `name: "Vault-It version.json (release check)"`, `url: https://app.vault-it.co/version.json`, `intervalSeconds: 300`, `method: GET`, `timeoutMs: 10000`, `downtimeThreshold: 3`, `recoveryThreshold: 1`, `environment: production`, `owner: user:5044598`, `responseCaptureEnabled: true`, `traceSampling: false`. Check the file is served at that path first (CLAUDE.md names a live `version.json` check in the release loop).
3. **Create the alert** with `create_alert_rule`: `name: "Vault-It is down"`, `organizationSlug: pt-live-design`, `regionUrl: https://de.sentry.io`, `detectorIds: ["2637844","2637845", <id of the new monitor>]`, `triggers: null` (confirm the trigger shape with `get_alert_options` section `conditions`, group `workflow_trigger`, before sending), `actionFilters: [{ logicType: "all", conditions: [], actions: [{ type: "email", data: {}, config: { targetType: "user", targetIdentifier: "5044598" } }] }]`, `frequencyMinutes: 30`, `environment: null`, `owner: "user:5044598"`, `status: active`.
4. Leave Supabase sign-in health out for now. A check on the Supabase auth health URL needs the publishable key as a header; the key is public by design but the owner should say yes before it goes into a third party's settings. If wanted: `https://legpubblzgknxdtvsant.supabase.co/auth/v1/health` with the `apikey` header, same thresholds.

Cost and load: three monitors at 300 s is 864 checks a day. Our Worker runs on every request (`run_worker_first`), so that is about 0.9 percent of the free 100,000 a day. Sentry's price for uptime monitors beyond the plan is MISSING: open Sentry billing, "Uptime monitors". Risk: a 15 minute detection delay (3 failures at 5 minutes); drop `downtimeThreshold` to 2 if Pete wants 10 minutes at the price of more false alarms. Alerts go to one e-mail address, one person: say who covers when the owner is away.

Open flag: `docs/plans/TRUST_CENTRE_ISO27001_PLAN.md` says Supabase is on the Pro plan with daily backups; my stack-limits report and the first scan treated it as free (decision 15 in the harness plan). **Pete to confirm the plan** (Supabase dashboard, Billing). If it is free, the trust plan's backup claim is not true yet.

## 2. "Update to Trust centre": how uptime and dependency results feed it

Source: queue line "Trust centre: feed uptime and dependency-check results into it" (owner, 29 Nov). The existing plan and v1 copy are `docs/plans/TRUST_CENTRE_ISO27001_PLAN.md` and `docs/plans/TRUST_PAGE_V1_COPY.md` (draft, not approved or built).

**Flow (evidence first, words second)**
1. Monthly dependency task writes `docs/trust/evidence/YYYY-MM-dependencies.md`: date, command run, counts by severity, what was fixed or accepted, and what was not checked (Playwright is deliberately not in `package.json`).
2. A monthly step (same scheduled task or the Monday brief on the first Monday) writes `docs/trust/evidence/YYYY-MM-uptime.md` from `get_uptime_monitor_details`: checks run, failures, longest outage, with the dates. No percentage is quoted until 90 days of data exist.
3. Only evidence that exists may be cited on the page. A test (`tests/test_trust_page.js`, to build) fails if the page makes a monitoring claim and no evidence file is under 35 days old.
4. Nothing on the page changes without Pete's yes. A session proposes the wording; `compliance-checker` reviews it first (that agent file is on `pitch/matt-black-deck`, not yet on `brand-rollout`), then Pete decides.

**Draft wording for v1 (DRAFT, not approved, true only once the alert in section 1 exists and the first evidence file is written)**
- "We check that app.vault-it.co is up every five minutes, from outside our own systems, and we are e-mailed if it is not."
- "Each month we check the software our app is built from for known security problems, and we keep a dated record of what we found and what we changed."
- Not allowed: "99.9 percent uptime", "secure", "compliant", "monitored 24/7" (one e-mail address is not 24/7 cover), any figure without its dated evidence file.

## 3. Business and marketing plans: where they are

For the Monday chief of staff reminder of this week's core tasks "against the business and marketing plans". Honest answer: **there is no single plan file in the repo to check against**, so the brief cannot read one today.

| What | Where | Note |
|---|---|---|
| Business plan v2 | Outside the repo: Claude artifact https://claude.ai/artifact/3FL65npH4T8Mgs8qa4FKkC (David's review tab); queue "Waiting on the owner" lines 345 and 344 list its open decisions and price fixes | Needs the Artifact tool to read; the Start Up Loans template is a spreadsheet the owner holds |
| B2C launch plan | Outside the repo: https://claude.ai/artifact/Uzhr91bM4Q84yG65dkaLGM, "Decisions for Pete" (queue line 357); proposed launch week of 22 Feb 2027 | Same |
| Offer, prices, funnel | `docs/OFFER_AND_PRICING.md`, research in `docs/research/` | In repo |
| Investor roadmap | `docs/plans/INVESTOR_ROADMAP.md` | In repo |
| Marketing team brief, guardrails, funnel | `docs/marketing/TEAM.md` | On `pitch/matt-black-deck` only |
| Content calendar and weekly review template | `docs/marketing/CALENDAR.md`, `docs/marketing/weekly/TEMPLATE-plan.md` | On `pitch/matt-black-deck` only; the calendar table is empty |
| Decisions record, 29 Nov | `docs/plans/2026-11-29-decisions.md` | On `pitch/matt-black-deck` only |

Suggested fix, for Pete to choose: put a one-page `docs/plans/CORE_TASKS.md` on `brand-rollout` (this quarter's three outcomes from the business plan and launch plan, each with the queue lines that serve it, the launch date, and the marketing cadence), written by the chief of staff from the two artifacts with Pete's sign-off. The Monday brief then compares this week's open `[~]` claims and the owner list against that file and flags core tasks with no live claim. Until it exists the brief can only quote the two artifacts' decision lists. The `pitch/matt-black-deck` marketing files need merging to `brand-rollout` first or the scheduled sessions will not see them.
