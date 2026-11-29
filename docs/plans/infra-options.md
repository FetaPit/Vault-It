# Infrastructure options: Scaleway and DigitalOcean

Session C, 29 Nov 2026. Research only: no accounts, sign-ups, purchases or deploys.
Brief (owner, from a developer): "Use Scaleway instead of existing tool. Use Digital ocean for hosting virtual private server."

## How far to trust the numbers

The session's network blocked the vendors' own pages (`scaleway.com`, `digitalocean.com`, `supabase.com`, `resend.com`, `developers.cloudflare.com` all failed to resolve), so nothing here was read on a vendor page. Prices come from web-search snippets of those pages, checked on 29 Nov 2026. Labels:

- **SNIPPET**: the search result quoted the vendor's own page or docs.
- **THIRD-PARTY**: a review or comparison site only.
- **UNVERIFIED**: my estimate or a number sources disagree on. Open the vendor page before spending.

To lift the limit, allow those hosts in the session's network settings and re-run section 2 and 3 prices. Currencies are as the vendor quotes them; no exchange rate is applied.

## 1. Current stack and today's cost

| Layer | What we use | Where | Cost today |
|---|---|---|---|
| App and landing hosting | One Cloudflare Worker (`worker/index.mjs`, `wrangler.jsonc`), static build from `tools/build_site.js`. app.vault-it.co and vault-it.co. Deploys from `release/pioneer-v2` via Workers Builds | Cloudflare global edge | $0 on Free (100,000 requests a day, SNIPPET). Paid plan from $5 a month (SNIPPET) |
| DNS and e-mail routing | Cloudflare DNS, Email Routing. Domain registered at Wix, nameservers moved | Cloudflare | $0 plus the Wix renewal (amount not in the repo: UNVERIFIED) |
| Database, auth state, functions | Supabase project `legpubblzgknxdtvsant`, 10 migrations, 7 edge functions (`pin-auth`, `send-auth-email`, `waitlist-join`, `waitlist-welcome`, `portfolio-vision`, `stock-quotes`, `house-3d`) | Frankfurt (eu-central-1) | $0 on Free (pauses after a week idle). Pro is $25 a month, 100,000 monthly active users included (SNIPPET from Supabase billing docs) |
| E-mail | Resend HTTP API from `send-auth-email` and `waitlist-join`, EU region, domain verified | Resend EU | $0 on Free: 3,000 a month and 100 a day (THIRD-PARTY). Pro $20 for 50,000 a month (THIRD-PARTY) |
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
| Basic 1 GB | 1 vCPU, 1 GB, 25 GB | $6 a month (THIRD-PARTY) | Too small: Node tooling and `npm install` will swap |
| **Basic 2 GB** | 1 vCPU, 2 GB | $12 a month (UNVERIFIED, no source gave its spec) | **Recommended start**: OpenCode, scheduled checks, GitHub runner, light jobs |
| Basic 4 GB | 2 vCPU, 4 GB, 4,000 GiB transfer | $24 a month (THIRD-PARTY) | Upgrade if the runner executes the Playwright browser tests, which need more memory |

Backups are an optional add-on, 20 percent of the plan price (UNVERIFIED). Billing is hourly with a monthly cap and resizing up is possible (UNVERIFIED). Region: pick London (LON1) for UK latency, or Frankfurt next to Supabase. Region availability not confirmed: UNVERIFIED. DigitalOcean is a US company (DigitalOcean, LLC). Its DPA includes standard contractual clauses and a UK addendum (SNIPPET). Since the box holds no user data, the residency risk is low; the risk is the secrets it holds.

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

## 5. Owner decision list

1. **Which tool did Ross mean by "instead of existing tool"?** My guess is the AI model provider (Generative APIs). Ask Ross, or confirm the guess.
2. **Scaleway Generative APIs for the OpenCode lane only?** Recommended yes: free first 1,000,000 tokens, no commitment. Needs an account and a spend cap, only after your yes.
3. **Try an open model for `portfolio-vision`?** Recommended: a test only, on your own sample photos, before any change. Keep Anthropic until it matches.
4. **DigitalOcean VPS: go?** Recommended yes at the 2 GB plan (about $12 a month), London or Frankfurt, once Session A's runner script is ready. Say whether you want the 4 GB plan for browser tests.
5. **Confirm the app stays on Cloudflare.** Recommended yes.
6. **Task runner for the phone:** GitHub self-hosted runner (recommended) or Tailscale plus SSH, or both.
7. **Is the repository public?** If yes, a self-hosted runner needs stricter rules or must not be used.
8. **Supabase Pro ($25 a month) before paying users arrive.** Already on the plan as step 15; unchanged.
9. **Data processing agreements:** ask the privacy-legal plugin to review Scaleway's and DigitalOcean's DPAs and sub-processor lists, and name them in the privacy notice if user data ever reaches them.
10. **Open the vendor pages.** Allow the five hosts in the session's network settings (or check by hand) so this session can turn every UNVERIFIED price above into a confirmed one.

Nothing here has been bought, signed up for or deployed.
