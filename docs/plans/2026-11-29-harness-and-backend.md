# Agnostic harness, backend improvements and live agent HQ

Owner, 29 Nov 2026, after meeting Ross (a developer). Coordinator: the exec assistant home session (`session_01KoffvxQTWZD5yU3vP9P87G`). Sources: this session, `docs/hiring/2026-11-29-first-scan.md`, the claude.ai registry pass (below), `CLAUDE.md`.

## What we are building

1. **One way to work, from laptop or phone.** Claude Code stays the engine that ships code (hooks, agents, QC gate). It runs in an AI IDE on the laptop (Cursor or VS Code), in cloud sessions, and is taskable from the phone through the Claude app and Venture Control.
2. **A model-agnostic second lane.** OpenCode (any model: Claude, Scaleway's hosted open models, or a local model on the Asus) for cheap, read-only and offline work. It reads one shared rulebook (`AGENTS.md`, generated from `CLAUDE.md`) so the rules never drift.
3. **A cheaper, EU-based backend where it pays.** Lettermint for e-mail (replacing Resend), a DigitalOcean VPS as an always-on agent runner, Scaleway where it beats the current tool (owner to confirm which). Supabase and Cloudflare stay unless the research says otherwise.
4. **Agent HQ goes live.** The tower shows which agents and sessions are working, waiting or done, read from a status file the sessions write.
5. **More automation.** Scheduled checks that run without anyone asking: stale queue claims, owner decisions, free-tier limits, uptime, weekly scans.

## Notes on Ross's advice

| Advice | Read | What we do |
| --- | --- | --- |
| Need an IDE for AI and Claude | Agreed | Cursor or VS Code with the Claude Code extension. Both run our hooks. |
| Cursor instead of Git Bash | Not either/or: Cursor is an editor, Git Bash is its shell | Install Cursor and set its terminal to Git Bash. Our hooks are bash and must keep running. |
| Lettermint instead of Resend | Good fit: EU provider, GDPR friendly | Swap behind a switch, test, then deploy only on the owner's yes. Privacy notice must name Lettermint. |
| Scaleway instead of existing tool | Unclear which tool | Research session lists the candidates (hosted open models, object storage, serverless, e-mail). Owner picks. |
| DigitalOcean VPS | Good as an agent runner, risky as app hosting (the Cloudflare cutover just finished) | VPS runs OpenCode, scheduled jobs and a phone-reachable task runner. The app stays on Cloudflare until a decision. |

## Local models on the Asus

Open models run well locally through Ollama or LM Studio, but size is limited by RAM and GPU. A ZenBook Duo with 16 to 32 GB RAM and no big graphics card can run roughly 7 to 14 billion parameter models (quantised) at usable speed. That is enough for summarising, sorting, search, drafts and offline work. It is not a replacement for Claude on app code, money logic or 3D. Full-size open models (70B and up) need a GPU server, which Scaleway or DigitalOcean rent by the hour. Exact model picks wait for the laptop's specs.

## Registry pass (claude.ai catalogue, 29 Nov)

Not enabled yet, free to enable, published by Anthropic unless noted:
- **privacy-legal**: DPA review and privacy impact assessments. Use it on the Lettermint, Scaleway and DigitalOcean data processing agreements.
- **Legal**: vendor checks, NDA triage, compliance check.
- **commercial-legal**: SaaS renewal tracker (catches paid tiers before they renew).
- **Finance**: bookkeeping, reconciliation, variance analysis.
- **Customer Support**: ticket triage, reply drafts, knowledge base (fills the support vacancy).
- Community: analytics-skills (reading funnels), SEO Audit (we already have marketing-skills seo-audit, so skip).

Connectors: no DigitalOcean, Scaleway or Lettermint connector in the part of the directory searched; they would be used through their APIs and CLIs. Already connected and usable for automation: GitHub, Supabase, Cloudflare, Sentry, PostHog, Stripe, Kit, Gmail, Calendar.

## Step by step

Steps marked **OWNER** only Pete can do. Everything else is delegated to the sessions below.

### Week 1
1. **OWNER** Install Cursor (cursor.com, free Hobby plan to start) or VS Code. Add the Claude Code extension and sign in. Set the default terminal to Git Bash.
2. **OWNER** Send the Asus specs: Settings, System, About (processor, installed RAM) and Task Manager, Performance, GPU.
3. **OWNER** Say which tool Scaleway should replace, or ask Ross and pass on his answer.
4. **OWNER** Update the Claude desktop app on the laptop, so cloud sessions can use the laptop folder (it is listed but not offered).
5. **OWNER** Enable the plugins you want from the list above (claude.ai, Settings, Plugins).
6. Session A writes the harness setup (Cursor, OpenCode, `AGENTS.md`, local models, phone flow) as copy-paste steps.
7. Session B builds the Lettermint switch on a branch, with tests and the privacy notice update. Nothing deployed.
8. Session C researches Scaleway and DigitalOcean: what each would replace, cost at 100, 1,000 and 10,000 users, EU data residency, risks.
9. Session D makes Agent HQ show live status.
10. Session E builds the three automation skills already queued (stale claims, owner decisions, stack limits) and schedules them.

### Week 2
11. **OWNER** Create the Lettermint account, add its DNS records in Cloudflare (Session B gives the exact list) and confirm the domain verifies.
12. **OWNER** Say yes or no to deploying the Lettermint change and setting its key in Supabase secrets. Never paste keys into chat.
13. **OWNER** Create DigitalOcean and Scaleway accounts and add billing, if Session C's numbers make the case.
14. Session C, with the owner's yes, turns its research into a VPS setup script (agent runner, OpenCode, scheduled jobs).
15. **OWNER** Decide on Supabase Pro ($25 a month) before paying users arrive (free projects pause after a week idle).

### Ongoing
16. Phone: task any session from the Claude app; new asks go on Venture Control and the queue as today.
17. Weekly: talent scout scan; quarterly: stack-limits check.

## Sessions and how they talk

| | Session | Model | Branch | Output |
| --- | --- | --- | --- | --- |
| A | Vault-It · Setup: AI IDE and agnostic harness | Sonnet | `claude/agnostic-harness` | `docs/HARNESS.md`, `AGENTS.md` + generator, OpenCode config, local model guide |
| B | Vault-It · Build: Lettermint e-mail switch | Sonnet | `claude/lettermint-email` | provider switch in the e-mail functions, tests, privacy notice, DNS list |
| C | Vault-It · Research: Scaleway and DigitalOcean | Sonnet | `claude/infra-options` | `docs/plans/infra-options.md`, owner decision list |
| D | Vault-It · Build: agent HQ live status | Sonnet | `claude/hq-live` | status file format, HQ page reading it, sessions writing it |
| E | Vault-It · Build: automation skills | Sonnet | `claude/automation-skills` | three skills and their schedules |

Each session reports to the coordinator with `send_message` when it starts, when it is blocked on the owner, and when it is done. Questions for a sibling go straight to that session. The coordinator batches owner questions into one list. All sessions follow `CLAUDE.md`: queue claims, no deploys, no secrets, no Supabase changes without the owner's yes, app code through `ship-item` and `rollout-qc`.
