# Infrastructure options: Scaleway and DigitalOcean

Session C, 29 Nov 2026. Research only: no accounts, sign-ups, purchases or deploys.
Brief (owner, from a developer): "Use Scaleway instead of existing tool. Use Digital ocean for hosting virtual private server."

## How far to trust the numbers

Updated 29 Nov 2026 (second pass, after the owner allowed the vendor sites). Labels:

- **CONFIRMED**: read on the vendor's own page on 29 Nov 2026 (page named).
- **SNIPPET**: a search result quoted the vendor's page or docs; the page itself was not opened.
- **THIRD-PARTY**: a review or comparison site only.
- **UNVERIFIED**: my estimate, or sources disagree, or the page returned HTTP 403 or did not resolve.

Still blocked in this session: Scaleway's pricing sub-pages and Generative APIs pages (HTTP 403), `docs.digitalocean.com`, `nhost.io`, `appwrite.io`. Scaleway prices below therefore stay SNIPPET. Currencies are as the vendor quotes them; no exchange rate is applied.

## 1. Current stack and today's cost

| Layer | What we use | Where | Cost today |
|---|---|---|---|
| App and landing hosting | One Cloudflare Worker (`worker/index.mjs`, `wrangler.jsonc`), static build from `tools/build_site.js`. app.vault-it.co and vault-it.co. Deploys from `release/pioneer-v2` via Workers Builds | Cloudflare global edge | $0 on Free: 100,000 requests a day, 10 ms CPU per call. Paid: $5 a month minimum, 10 million requests included, then $0.30 per million (CONFIRMED, Cloudflare Workers pricing page, dated 18 Nov 2026) |
| DNS and e-mail routing | Cloudflare DNS, Email Routing. Domain registered at Wix, nameservers moved | Cloudflare | $0 plus the Wix renewal (amount not in the repo: UNVERIFIED) |
| Database, auth state, functions | Supabase project `legpubblzgknxdtvsant`, 10 migrations, 7 edge functions (`pin-auth`, `send-auth-email`, `waitlist-join`, `waitlist-welcome`, `portfolio-vision`, `stock-quotes`, `house-3d`) | Frankfurt (eu-central-1) | $0 on Free: 500 MB database, 50,000 MAU, 5 GB egress, 500,000 function calls, pauses after a week idle. Pro $25 a month: 100,000 MAU then $0.00325 each, 8 GB disk, 250 GB egress, 2 million function calls, $10 compute credit (CONFIRMED, supabase.com/pricing) |
| E-mail | Resend HTTP API from `send-auth-email` and `waitlist-join`, EU region, domain verified | Resend EU | $0 on Free: 3,000 a month, 100 a day. Pro $20 for 50,000 a month, $35 for 100,000, then $0.90 per 1,000 (CONFIRMED, resend.com/pricing) |
| AI | Anthropic API from `portfolio-vision` (photo to holdings, default `claude-sonnet-5-5`) | Anthropic | Pay per use; tiny at beta volume (UNVERIFIED, no usage data in repo) |
| 3D generation | `house-3d` relays to Meshy using the user's own key | Meshy | $0 to us |
| Market data | `stock-quotes` calls Yahoo Finance's public endpoints | Yahoo | $0, unofficial and could break (not a Scaleway or DigitalOcean matter) |
| Payments | Stripe payment links | Stripe | Fees only, not infrastructure |
| CI | GitHub Actions (`ci.yml`, server job plus 3 browser shards) | GitHub | $0 within free minutes (UNVERIFIED for a private repo) |

Running cost today is about **$0 a month**. The first bills arrive when a paid Supabase plan and a paid e-mail plan are needed (see section 4).

What the app sends to outside hosts is policed by `tests/test_beta_client.js`. Any new processor (Lettermint, Scaleway, DigitalOcean) must be named in the privacy notice before it touches user data.

## 2. Scaleway

Scaleway is a French company (Paris). Its Generative APIs docs name Scaleway, Paris, as data processor and say prompts are not stored except where needed for the service, for example batch processing (SNIPPET, Scaleway docs, data-privacy page). Its signup page says data stays in Europe and so is "not subject to any extraterritorial legislation": that is marketing wording, not legal advice (SNIPPET). Regions seen: Paris, Amsterdam, Warsaw (THIRD-PARTY).

**UK and EU GDPR.** An EU provider with EU data centres is straightforward for EU users. For UK users, UK to EEA transfers are permitted under UK adequacy regulations for the EEA (UNVERIFIED here, confirm with the privacy-legal plugin). Neither a Scaleway DPA covering Generative APIs nor its sub-processor list was confirmed: UNVERIFIED.

### Ranked options

Rank = value to Vault-It now, weighed against effort and risk.

| # | Service | Would replace | Price (SNIPPET unless stated) | Lock-in | Migration effort |
|---|---|---|---|---|---|
| 1 | **Generative APIs** (hosted open models, OpenAI-compatible) | Anthropic calls in `portfolio-vision`; also the cheap model lane for OpenCode (Session A) | Per million tokens, input / output: gpt-oss-120b €0.15 / €0.60; mistral-small-3.2-24b €0.15 / €0.35 (chat and vision); gemma-4-26b €0.25 / €0.50; qwen3.8-27b (vision) €0.60 / €3.30; deepseek-v4.1-flash €0.60 / €1.80; embeddings €0.10. First 1,000,000 tokens free. Before tax | Low: OpenAI-compatible API, change base URL and key | Agent lane: hours (config only). `portfolio-vision`: about a day, because it uses Anthropic's request format and photo reading accuracy must be re-tested |
| 2 | **Transactional Email (TEM)** | Resend (but Lettermint is already chosen by the owner for this, Session B) | Essential: 300 e-mails then €0.25 per 1,000. Scale: €80 a month with 100,000 included, then €0.20 per 1,000. Each recipient counts as an e-mail | Low (HTTP or SMTP) | Small if Session B's adapter is provider-neutral: one more adapter. Needs new DNS records and a deliverability warm-up (UNVERIFIED) |
| 3 | **Object Storage** (S3-compatible) | Nothing today. Would hold backups, exported data, 3D models, waitlist exports | Per-GB rate not found: UNVERIFIED. Third party says egress on GPU instances is $0.011 a GB (THIRD-PARTY) | Low (S3 API) | None needed now. Cloudflare R2 is the in-stack alternative |
| 4 | **GPU instances** | Local models on the Asus for large models | L4 24 GB about €0.75 to €0.79 an hour; H100 80 GB €2.73 an hour from 1 July (SNIPPET, billed per minute) | Low | Only for a bursty job such as a big model trial. An always-on L4 is about €575 a month, so never leave one running |
| 5 | **Serverless Functions / Containers** | Supabase edge functions (Deno) | Not found: UNVERIFIED | Medium: Deno functions would need porting to a supported runtime (UNVERIFIED which) | Large. Supabase functions share the database's network and auth; nothing here is broken |
| 6 | **Managed PostgreSQL** | Supabase Postgres | DB-DEV-S (2 vCPU, 2 GB) €0.0156 an hour (about €11 a month) plus storage €0.0993 a GB a month (SNIPPET) | Medium | Very large and risky: we would also lose Supabase auth, Row Level Security tooling and PostgREST that the app relies on. Not recommended |

### Which tool did the developer most likely mean?

**Best guess: Generative APIs, replacing the paid AI model provider (Anthropic).** Reasons:

1. The developer's other two points were e-mail (Lettermint) and a VPS (DigitalOcean), which already cover the e-mail and compute slots. "Existing tool" in the same breath as "agentic" advice most naturally means the model behind the tools.
2. Scaleway's best-known product is the OpenAI-compatible hosted open-model API, which suits OpenCode and cheap agent work.
3. Scaleway is EU-hosted, which fits the owner's EU and UK GDPR stance.

Second guess: Transactional Email replacing Resend. Third: hosting or database (replace Supabase or Cloudflare). **This is a guess; ask Ross** (decision 1).

### Recommendation

- Use Generative APIs only for the agent lane (OpenCode on read-only, low-risk work). Keep Claude for app code, money logic and 3D.
- Keep Anthropic for `portfolio-vision` until a test of mistral-small or qwen vision on real photo samples matches it. A trial is cheap: the free 1,000,000 tokens.
- Do not move the database or functions off Supabase.
- Skip TEM unless Lettermint falls through; keep the adapter provider-neutral so it can be added.

## 3. DigitalOcean VPS as an always-on agent runner

### Purpose

A small always-on Linux server (Droplet) that works when the laptop and the cloud session are closed. It is a tooling box, not part of the app, and holds no user data.

### Size and price

| Plan | Spec | Price | Use |
|---|---|---|---|
| Basic 1 GB | 1 vCPU, 1 GB, 25 GB, 1,000 GiB transfer | $6 a month (CONFIRMED, digitalocean.com/pricing/droplets) | Too small: Node tooling and `npm install` will swap |
| **Basic 2 GB** | 1 vCPU, 2 GB, 50 GB, 2,000 GiB transfer | $12 a month (CONFIRMED) | **Recommended start**: OpenCode, scheduled checks, GitHub runner, light jobs |
| Basic 4 GB | 2 vCPU, 4 GB, 80 GB, 4,000 GiB transfer | $24 a month (CONFIRMED) | Upgrade if the runner executes the Playwright browser tests, which need more memory |

Backups are an add-on: 20 percent of the plan price weekly, 30 percent daily; snapshots $0.06 a GB a month. Billing is per second (60-second minimum) and capped at the monthly price (CONFIRMED). The droplet FAQ lists London and Frankfurt among data centres; per-plan availability is UNVERIFIED (regional doc blocked). DigitalOcean is a US company (DigitalOcean, LLC). Its DPA includes standard contractual clauses and a UK addendum (SNIPPET). Since the box holds no user data, the residency risk is low; the risk is the secrets it holds.

### What runs there

1. **OpenCode** (terminal agent, Session A) pointed at Scaleway Generative APIs or Claude. Read-only lane: research, docs, queue and stale-claim sweeps.
2. **Scheduled jobs** (cron or systemd timers): stale claims, owner-decision digest, free-tier limit check (Resend daily cap, Workers daily requests, Supabase idle pause), uptime ping, weekly talent scan. These are Session E's skills; the VPS gives them somewhere to run without a laptop.
3. **Task runner the phone can reach.** Two routes, simplest first:
   - **GitHub self-hosted runner.** The phone triggers a workflow (GitHub mobile app: run workflow, or comment on an issue), the VPS runs it, results land as a commit, comment or the queue file. Needs no open inbound port. Do NOT attach a self-hosted runner to a public repository that accepts outside pull requests; run it on trusted branches only.
   - **Private network and SSH.** Tailscale (free personal tier, UNVERIFIED) plus an SSH app on the phone, for ad hoc control.
   - Venture Control already reads `docs/QUEUE.md` from GitHub, so queue-driven tasks reach the runner through the same path.
4. Not on it: the app, the database, user data, the Supabase service-role key.

### Security baseline

- SSH keys only: disable password login and root login, one non-root user with sudo.
- Firewall: DigitalOcean Cloud Firewall deny-all inbound except SSH (or none at all if only Tailscale); also `ufw` on the host.
- Automatic security updates (`unattended-upgrades`) and fail2ban or equivalent.
- Secrets: never in the repo. Store as environment files with mode 600 owned by the service user, or in GitHub Actions secrets. Scope tokens: a fine-grained GitHub token limited to this repo, a model key with a spend cap. Never copy `PIN_PEPPER` or the Supabase service-role key onto it.
- Agents on it run without production write access: no Supabase deploys, no pushes to `release/pioneer-v2`. Releases stay with the owner's yes (CLAUDE.md).
- Backups on, a snapshot before changes, rebuild-from-script is the real recovery plan (a setup script in the repo, Session C task 14 after approval).
- Name DigitalOcean (and Scaleway if used) in the privacy notice only if user personal data touches them; if the box never does, a note in the processor register is enough (ask privacy-legal).

### Why the app stays on Cloudflare

- The Cloudflare cutover just finished (`docs/CUTOVER.md`). Re-hosting now adds risk for no gain.
- Edge hosting with free static assets beats one VPS for global speed and for surviving traffic spikes. A VPS is a single point of failure that we would have to patch, monitor and back up.
- A Droplet costs about $12 to $24 a month from day one; Workers is $0 to $5.
- Only revisit if the owner needs something Workers cannot do (long-running servers, Docker services, a self-hosted database). None is planned.

## 4. Monthly cost at 100, 1,000 and 10,000 users

Assumptions (all mine, UNVERIFIED): a user is a monthly active user; 3 e-mails per user a month (sign-in codes and notices); 200 requests per user a month; paid-plan share and photo scans modest. Costs in vendor currency, no tax or exchange rate. Lettermint is priced by Session B, not here.

| Line | 100 users | 1,000 users | 10,000 users |
|---|---|---|---|
| E-mails sent a month | 300 | 3,000 | 30,000 |
| Worker requests a month | 20,000 | 200,000 | 2,000,000 (about 67,000 a day, near the 100,000 daily Free cap) |

### Current stack (as the owner would actually pay)

| Line | 100 | 1,000 | 10,000 |
|---|---|---|---|
| Cloudflare Workers | $0 | $0 | $5 (Paid, to clear the daily cap) |
| Supabase | $0 to $25 (Pro before paying users) | $25 | $25 to $50 (compute upgrade UNVERIFIED) |
| Resend | $0 | $0 to $20 (3,000 sits on the free cap and 100 a day bites first) | $20 |
| Anthropic (`portfolio-vision`) | under $1 | $2 to $10 | $20 to $100 |
| **Total** | **$0 to $26** | **$27 to $55** | **$70 to $175** |

### Proposed (Lettermint e-mail, DigitalOcean VPS, Generative APIs for the agent lane and optionally `portfolio-vision`)

| Line | 100 | 1,000 | 10,000 |
|---|---|---|---|
| Cloudflare Workers | $0 | $0 | $5 |
| Supabase | $0 to $25 | $25 | $25 to $50 |
| E-mail (Lettermint) | not priced here | not priced here | not priced here |
| E-mail, Scaleway TEM as a yardstick | about €0 | about €1 | about €7.50 |
| DigitalOcean Droplet 2 GB | $12 | $12 | $12 to $24 |
| Scaleway Generative APIs for the agent lane | under €1 | under €5 | under €5 (agent use does not grow with users) |
| `portfolio-vision` on a hosted open model (if tested and accepted) | under $0.10 | $0.30 to $2 | $3 to $15 |
| **Total (excluding Lettermint)** | **$13 to $39** | **$38 to $50** | **$55 to $105** |

Reading it: the proposal costs about $12 a month more at 100 users because of the VPS, is roughly level at 1,000, and saves about $15 to $70 at 10,000, almost all from swapping the AI model for photo scans (a quality risk) and e-mail. The VPS is a fixed tooling cost; it does not scale with users. Nothing in the proposal is needed to survive growth to 10,000 users: the first real spends are Supabase Pro and an e-mail plan either way.

## 5. Supabase: stay, or move to an EU alternative?

Owner note (29 Nov): "Ross recommended a better option with EU servers. Research best for our stack from https://blog.tooljet.com/supabase-alternatives/ and other best sources."

**First fact: we are already on EU servers.** The project runs in Frankfurt (eu-central-1, `CLAUDE.md`). The ToolJet article ("Top 10 Supabase alternatives", updated 20 Oct 2026, read 29 Nov) says nothing about EU hosting for any of its ten products. So Ross may have assumed a US region. Ask him what he saw (decision 1).

### What our app really uses (from the repo)

- **Browser to Supabase directly** with the Supabase client: `auth.signInWithOtp` and `verifyOtp` (e-mail codes), `from('vault_data' | 'profiles' | 'nw_history')` upserts and selects, `rpc('vault_history_list', ...)`, `functions.invoke(...)` (`index.html` lines 16417 to 17725).
- **Postgres with row-level security** written as plain SQL: `auth.uid() = id` policies, foreign keys to `auth.users`, a trigger on `auth.users`, 10 migrations.
- **7 Deno edge functions**, one holding PIN logic (`pin-auth`).
- Not used: realtime, Storage.

Anything that is not "Supabase-compatible" means rewriting the browser code, the sign-in flow, every policy and all functions, then re-testing sign-in and PIN on live users. The money data is the app's core: a bad move loses user data.

### Candidates

| Option | EU position | Fit | Cost (vendor currency) | Migration effort | Lock-in |
|---|---|---|---|---|---|
| **Stay: Supabase Frankfurt** | EU data, US company (processor, DPA terms UNVERIFIED, not fetched) | Exact | Free $0; Pro $25 + compute (Small $15, Micro covered by the $10 credit) (CONFIRMED) | None | Low in practice: open-source, standard Postgres dump |
| **Self-hosted Supabase on an EU server** (Scaleway, or DigitalOcean Frankfurt) | EU data, EU or US host as chosen | Same API, so app code unchanged | Docs minimum 4 GB RAM, 2 cores; recommended 8 GB, 4 cores (SNIPPET, Supabase docs). About $24 to $48 a month for a server plus 20% backups, plus our time | Medium: dump and restore, redo keys and JWT secret, redeploy functions (self-hosted edge functions: UNVERIFIED), our own TLS, backups, upgrades, security patches. Community-supported only | None |
| **Appwrite Cloud, Frankfurt** | EU region exists, data not moved out without notice (SNIPPET, Appwrite blog 24 Sep 2026 and a community post) | Auth, databases, functions, storage. Not Supabase's API or RLS | Pro from $25 plus usage (THIRD-PARTY, ToolJet) | Large: rewrite client, policies, functions, PIN | Medium |
| **Nhost** (Postgres, Hasura GraphQL, auth, functions) | EU region: UNVERIFIED | GraphQL, not our PostgREST calls | Pro from $25 with $15 compute credit (THIRD-PARTY) | Large | Medium |
| **Scaleway Managed PostgreSQL** | EU, French company | Database only: no auth, no REST, no functions | DB-DEV-S about €0.0156 an hour, about €11 a month, plus storage (SNIPPET) | Very large: rebuild auth, API and functions | Low |
| PocketBase | self-hosted | SQLite, no Postgres or RLS | free software plus a server | Rewrite | Medium |
| Firebase, Xano, Hasura, Backendless, 8base | not EU-focused or not Postgres with RLS (ToolJet) | Wrong shape | various | Rewrite | High |

### Cost at 100, 1,000 and 10,000 users

| Option | 100 | 1,000 | 10,000 |
|---|---|---|---|
| Stay (Free until paying users, then Pro) | $0 to $25 | $25 | $25 to $40 |
| Self-hosted Supabase (server plus backups) | $29 to $58 | $29 to $58 | $58 plus a bigger server if needed |
| Appwrite or Nhost Pro | about $25 | about $25 to $40 | UNVERIFIED |

At our size nothing is cheaper than Supabase. Supabase's own free limit (50,000 MAU, 500 MB) is far above 1,000 users, so the case for Pro is the one-week idle pause and backups, not size.

### UK GDPR, EU GDPR and lock-in

- Data in Frankfurt serves EU users. For UK users, UK to EEA transfers are allowed under the UK's adequacy regulations for the EEA (UNVERIFIED here; ask the privacy-legal plugin). The privacy notice already has to name Supabase.
- If the concern is "US-owned processor", the only compatible answer is self-hosting on an EU provider. That moves legal risk to us and adds an ops job. It is not justified for a beta.
- Exit from Supabase is easy to keep open: standard Postgres, policies in SQL, functions in portable Deno. Keep migrations in the repo and test restores, which the repo already does with pglite.

### Recommendation

**Stay on Supabase Frankfurt. Do not move.** Re-open if a paying customer or regulator requires an EU-owned processor, or Supabase pricing or terms change. If we ever do move, self-hosted Supabase on an EU server is the only low-risk path, and it would need a `fintech-dev` review of the data migration (users, `vault_data`, `nw_history`, PIN hashes and the pepper) and a full restore rehearsal first. I did not run that review because the recommendation is to stay.

## 6. DigitalOcean for staging, and what it would be used for

Owner note (29 Nov): "I think digital ocean was to replace GitHub as staging." (Decision c3: DigitalOcean not yet.)

### What staging is today

- GitHub holds code and CI. It is not a staging host. GitHub Pages still publishes `release/pioneer-v2` at the old address `fetapit.github.io/Vault-It/`, which is a second live copy, not staging.
- Staging is Cloudflare Workers Builds: non-production branches get preview URLs (a version URL and a stable branch URL) and, on GitHub, a pull request comment. It is switched on under Settings, Build, Branch control (SNIPPET, Cloudflare docs). Limits: 3,000 build minutes a month on Free (6,000 on Paid), one build at a time, 20-minute timeout (CONFIRMED, Workers Builds limits page). Preview URLs show on `workers.dev` only, and have no logs (SNIPPET). Cost: $0.
- The Workers Builds docs do not state a plan restriction on preview builds, so Free is implied, not confirmed.

### What DigitalOcean could do

| Option | Price | What it gives | Fit |
|---|---|---|---|
| App Platform, static site | $0 for up to 3 static apps, 1 GiB outbound each, GitHub deploys (CONFIRMED, digitalocean.com/pricing/app-platform) | A second preview host for the built site | Our Worker has routing and redirects (`worker/index.mjs`), which a static host would not run. Branch preview deployments: UNVERIFIED |
| App Platform, container | $5 to $50 a month (CONFIRMED) | A running copy of the Worker code | Would need the Workers runtime or a rewrite. Differs from production, so it tests less well |
| Droplet staging box | $12 to $24 a month (CONFIRMED) | Staging site plus a test Supabase in Docker | Real addition: test migrations against a copy of production data shape. Supabase has its own branching at $0.01344 a branch an hour (CONFIRMED) and we already test migrations with pglite |

**What DigitalOcean would add: very little.** Staging that is not the same runtime as production tells us less than Cloudflare previews, which cost nothing. **Recommendation: keep Cloudflare previews as staging.** If Ross meant GitHub Pages, that mirror is simply retired after the cutover.

### The owner's question, plainly: "what is DigitalOcean going to be used for?"

Right now, nothing. The first plan was a small always-on computer for three jobs: scheduled checks, OpenCode and a home for the GitHub runner. The owner has since put scheduled jobs on Claude scheduled tasks and the runner is waiting on a host. So there is no job that needs it today. It would not host the app, the database or staging. **Do not buy it yet.** Revisit when a task must run when no Claude session can (long jobs, browser tests, a self-hosted runner).

## 7. Where the GitHub self-hosted runner could run without DigitalOcean

Decision c4 chose a GitHub self-hosted runner. Options, simplest first:

| Where | Cost | Notes |
|---|---|---|
| **No host: GitHub-hosted runners** (what `ci.yml` uses now) | free minutes (allowance for this repo UNVERIFIED) | Phone triggers a workflow from the GitHub app (run workflow or an issue comment). Keys in GitHub secrets. Nothing persists between runs. Probably enough: **recommended first step** |
| **Claude cloud sessions and scheduled tasks** | included in the plan | Already phone-taskable and already chosen for scheduled jobs (e4). No runner needed for these |
| The Asus (Intel Core Ultra 9 185H, 32 GB, Windows 11 Home) | $0 | Works as a runner service, but only when awake and online. It holds personal files and is a risk for a runner on a repo that takes outside pull requests. Use only on trusted branches, in a locked-down account |
| Smallest Scaleway instance (Paris, Amsterdam, Warsaw) | UNVERIFIED (pricing page blocked) | EU host, comparable to a droplet |
| Smallest droplet | $6 to $12 a month (CONFIRMED) | Only if the owner changes his mind on c3 |

The runner rule from section 3 stands: never attach a self-hosted runner to a public repository that accepts outside pull requests.

## 8. Owner decision list (updated 29 Nov)

1. **Ask Ross what he meant by "better option with EU servers".** We are in Frankfurt already. Recommendation: stay on Supabase, free until paying users arrive, Pro $25 then.
2. **Which tool did Ross mean by "instead of existing tool"?** Settled for now: Scaleway Generative APIs as the AI model provider (decision c1). Agent lane only; trial for photo reading on samples (c2).
3. **DigitalOcean:** not yet (c3). Nothing needs it today. If Ross meant it as staging, Cloudflare previews already do that for $0.
4. **Phone to runner (c4):** start with GitHub-hosted workflows triggered from the GitHub app; add a self-hosted runner only when something must persist. Is the repository public? If yes, no self-hosted runner.
5. **Supabase Pro ($25 a month)** before paying users arrive: still needed to avoid the one-week idle pause. Free stays fine until then.
6. **Privacy-legal check** of the Supabase, Scaleway and (if bought) DigitalOcean data processing agreements, and name each processor in the privacy notice if user data reaches it.
7. **Allow the remaining blocked hosts** (`scaleway.com` pricing sub-pages, `docs.digitalocean.com`, `nhost.io`, `appwrite.io`) if you want the last UNVERIFIED Scaleway prices and region lists confirmed.

Nothing here has been bought, signed up for or deployed.
