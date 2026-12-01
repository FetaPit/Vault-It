# Cursor workflow: plan for the move after v0.96

Research and plan only. Written 1 Dec 2026 by a cloud Research session. No app code, deploys, accounts, purchases, Supabase changes or secrets were touched. The switch itself starts only after v0.96 is live.

Owner's ask (1 Dec 2026): "Prepare after we push version 0.96 to move to a cursor workflow and research on how we can optimize our current workflow and stack and connect to software, agents, etc. with cursor."

## How to read the evidence

- Every claim carries a source tag like [S3] (list at the end) and the date it was read: **1 Dec 2026** unless stated.
- `cursor.com` is not reachable from the cloud session's network (the fetch failed to resolve). The Cursor pages were read through the Exa fetch connector instead, which reads the live page. Anything from a forum, blog or search snippet is marked **THIRD-PARTY** and anything I could not check is marked **UNVERIFIED**.
- Where there is no data in the repo or on the vendor page, the line says **MISSING**. Nothing is guessed.
- Cursor changes fast. Section 1 lists what changed under our feet this week. Re-read the pricing page on the day you pay.

## 1. Summary

**Recommendation.** Use Cursor as the editor and terminal on the laptop, and keep Claude Code as the engine for everything that changes app code. Install Anthropic's Claude Code extension inside Cursor and sign in with the existing Claude plan. That keeps our hooks, the QC gate, `ship-item`, `release` and the agents working as they do today, and Anthropic's own docs support it [S13, S14]. Cloud sessions on claude.ai stay as the phone-taskable build lane. Cursor's own agent, cloud agents and Bugbot are optional extras, not part of the switch.

**Why not a full move.** Three facts from today's research:

1. **Cursor's own agent does not obviously run our guard rails.** Cursor can load `.claude/settings.json` hooks and maps `Bash` to `Shell`, and exit code 2 blocks the call [S4]. But our QC gate reads `tool_input.command` and exits 0 when it cannot read a command, so a different payload would let app commits through with no QC. On Windows the Cursor agent also often ignores the Git Bash setting and runs in PowerShell or WSL [S24, THIRD-PARTY forum threads with Cursor staff replies, Feb to Jun 2026]. Both are untested for us. Plan: move the gate to a git hook that works in every tool (section 5, item 1).
2. **Pricing changed.** Cursor's own pricing page now says it is "part of The X Subscription, one subscription for Grok, Cursor, and X" [S1]. New plans: Free, Plus $8, Premium $30, Super $100, Ultra $200 a month, and Teams at $30, $100 or $200 a seat. Third-party models such as Claude are **not** on Free or Plus. From Premium up they are billed at API list price from prepaid credit [S1, S2]. The old plans (Hobby, Pro $20, Pro+ $60, Ultra $200, Teams $40 and $120) keep working for people who already had them [S1]. Some Cursor docs pages now call the product "Grok Build" [S2]. Check what you actually hold on the billing page before deciding anything.
3. **Privacy terms depend on the plan.** Privacy Mode gives zero data retention with model providers [S11, S28 snippet]. But "If you are on an individual plan, the DPA does not apply" [S11]. For a UK fintech that is a decision for you (decision 8), even though only code, not user data, goes to Cursor.

**What it costs.** The Claude Code extension inside Cursor uses the Claude plan you already pay for [S13], so adding Cursor Free costs $0 extra. A Cursor plan only matters if you want Cursor's own agent with Claude models (Premium, $30 a month plus credit at API rates) or its cloud agents. The comparison with your current Claude spend is **MISSING**: the repo holds no Claude plan price or usage figures (section 6).

**What the owner gains.** A visual diff and file view beside Claude Code, one-click tasks for the phone check and tests, fewer MCP tokens, one rulebook that every tool reads, and a QC gate that cannot be bypassed by choosing a different tool. Rollback is trivial: Claude Code in Git Bash keeps working untouched.

## 2. What Cursor can do now (all read 1 Dec 2026)

| Area | What the vendor page says | Matters for us |
| --- | --- | --- |
| Agent modes | Agent, Plan and Ask in the editor and CLI [S8] | Plan mode is like our plan flow; Ask is read-only |
| Rules | Four kinds: project (`.cursor/rules/*.mdc`, with `alwaysApply`, `globs`, `description`), user, team (Teams and Enterprise), and `AGENTS.md` [S5]. A plain `.md` file in `.cursor/rules` is ignored [S5]. Cursor also reads `CLAUDE.md` like `AGENTS.md` [S25, THIRD-PARTY summary of the Cursor help page] | One rulebook is possible (section 4) |
| Skills | Loads `.agents/skills`, `.cursor/skills` and, for compatibility, `.claude/skills` [S12] | Our skills appear in Cursor; some name Claude-only tools |
| Subagents | `.cursor/agents/`, plus `.claude/agents/` for compatibility; `.cursor/` wins on a name clash. Frontmatter differs: Cursor has `readonly`, Claude has a `tools` list [S12, S25] | Our read-only agents are not guaranteed read-only in Cursor |
| Hooks | `hooks.json` at project or user level: `sessionStart`, `preToolUse`, `beforeShellExecution`, `beforeMCPExecution`, `afterFileEdit`, `beforeSubmitPrompt`, `stop` and more [S3]. Loads Claude Code hooks from `.claude/settings.json` when "Include Third-Party Plugins, Skills, and Other Configs" is on (default on) [S4]. `Notification` and `PermissionRequest` are not supported [S4] | Our three hooks: section 3 |
| MCP | stdio, SSE and Streamable HTTP; OAuth with PKCE; `.cursor/mcp.json` per project and `~/.cursor/mcp.json` global; `${env:NAME}` in `url`, `headers`, `env`; static OAuth `auth` block for providers without dynamic registration [S9] | Section 7 |
| Cloud agents | Run in isolated VMs on Cursor's AWS; start from web, iOS, Slack, GitHub `@cursor`, Linear, API; run project hooks from `.cursor/hooks.json`; MCP and OAuth supported [S6, S7]. Premium and above only [S2] | Not now (section 5, item 8) |
| Cloud agent data | Code stored on the VM disk while the agent is reachable; conversation history kept indefinitely by default; environment snapshots kept up to 30 days of inactivity; internet on by default; the agent auto-runs terminal commands, which Cursor itself says creates prompt-injection exfiltration risk [S7] | The reason for "not now" |
| Bugbot | Reviews pull requests, runs on each PR update, check named `Cursor Bugbot`, findings default to `neutral` so branch protection must require it [S10]. Premium and above [S2] | Our flow pushes branches, not PRs (CLAUDE.md): low value |
| CLI | `agent` command, print mode for CI, hands a task to a cloud agent with `&` [S8]. The documented installers are `curl ... \| bash` and `irm ... \| iex` [S8] | Both pipe a download into a shell: we skip it (section 8) |
| Models | Claude models are available at API list price from Premium up, for example Sonnet 5.5 $2 in and $10 out per million tokens, Opus 5.5 $4 and $20, Haiku 5.5 $0.1 and $0.5, Fable 5.2 $8 and $40 [S2]. Own API keys are not available on Plus and ZDR does not apply to them [S2, S11] | Cost comparison, section 6 |
| Privacy | Privacy Mode on: code never used for training; zero data retention agreements with model providers; on by default for Enterprise, enforceable by Teams admins [S11]. Some models keep data with their provider, off by default and need admin approval [S11]. SOC 2 Type II [S28, search snippet of cursor.com/security]. Regional data residency is an opt-in with a 10% uplift on model pricing [S2]; which regions: **MISSING** (Cursor's data governance page was not read) | UK GDPR: decision 8 |
| GDPR | No primary Cursor statement on GDPR found. The DPA covers Teams and Enterprise, not individual plans [S11]. Sub-processor list is at trust.cursor.com/subprocessors [S11] | Run `privacy-legal` before any paid team plan |

## 3. Mapping our setup to Cursor

Legend: **Keep** in Claude Code. **Carry** works in Cursor with a small change. **Replace** needs a new thing. **None** has no Cursor equivalent.

| Our thing | In Cursor | Verdict |
| --- | --- | --- |
| `CLAUDE.md` (source of truth) | Read as rules by Cursor [S25, THIRD-PARTY]. Generated `AGENTS.md` is read too [S5] | **Carry** with one source and a drift test (section 4) |
| `AGENTS.md`, `opencode.json`, `tools/build_agents_md.js`, `tests/test_agents_md.js` (branch `claude/agnostic-harness`, commit 39d3a121, not yet in `brand-rollout`) | Already built: `AGENTS.md` is generated from `CLAUDE.md` with a "not Claude Code" preamble and a drift test in the server suite | **Carry**: merge it (decision 7) |
| `.claude/settings.json` hooks | Loaded by Cursor when third-party imports are on; names mapped [S4] | **Carry, untested** |
| `.claude/hooks/qc-gate.sh` (blocks app commits without a `rollout-qc` PASS) | Could load via the import. Risks: payload shape, `$CLAUDE_PROJECT_DIR`, fail-open when no command is read, PowerShell agent shell | **Replace** with a git `pre-commit` hook that does the same check in any tool (section 5, item 1) |
| `.claude/hooks/queue.sh` (prints the open queue at start and each prompt) | `sessionStart` and `beforeSubmitPrompt` exist [S3]. Whether they can inject context into the prompt: **UNVERIFIED** | **Replace** with a one-line always-on rule: "Read the Open section of docs/QUEUE.md before any task" |
| `.claude/hooks/session-start.sh` (cloud only: `npm install`, links `/home/user/Vault-It`) | Cursor cloud agents use `.cursor/environment.json` [S6] | **None needed on the laptop**; only if cloud agents are ever used |
| `.claude/hooks/map.sh` (line-numbered map, handoff note) | Cursor indexes the repo itself. Ignore-file support for `index.html` and `shots/` is **UNVERIFIED** this session (check Cursor's "ignore files" docs) | **Replace**; keep the rule "never read `index.html` whole" in the rulebook |
| `.claude/statusline.sh` | None. Cursor shows usage in settings [S2] | **None** |
| Agents: `scout`, `grunt`, `architect`, `queue-keeper` | Loaded from `.claude/agents` [S12]; model names (`haiku`) are vendor-specific so may not resolve [S25] | **Keep** in Claude Code |
| Agents: `rollout-qc`, `pedro` (read-only reviewers) | Loaded, but `tools:` allowlist is not Cursor's `readonly` flag [S25]: read-only is not guaranteed | **Keep** in Claude Code only |
| Agents: `exec-assistant`, `david`, `pete-t`, `one-b`, `fintech-dev` | Same as above | **Keep** in Claude Code |
| Skills `ship-item`, `release`, `handoff`, `chief-of-staff`, `agent-methodology` | Discovered from `.claude/skills` [S12]. They call Claude-only tools (`AskUserQuestion`, `SendUserFile`, `mcp__github__*`, the `rollout-qc` agent). `disable-model-invocation: true` on `release` and `chief-of-staff`: whether Cursor honours it is **UNVERIFIED** | **Keep**. Consider turning the third-party skill import off so Cursor's agent cannot start `/release` (decision 4) |
| Release gates (`/release`: CI green on the exact SHA, phone sign-off, backup branch, server steps in order, owner moves `release/pioneer-v2`, live `version.json` check) | Nothing in Cursor replaces them | **Keep**, run from Claude Code on the laptop as now |
| Venture Control (claude.ai artifact reading `docs/QUEUE.md` from `brand-rollout`) | Independent of the editor | **Keep**; any tool's queue commit appears there |
| Queue claim rule, `docs/agents/status.json` updates | Rules in `CLAUDE.md`; nothing enforces them in Cursor | **Carry** via the rulebook; a Cursor session is `[~] (laptop)` |
| Multi-session rules (`docs/MULTI_SESSION.md`) | Unchanged. A Cursor cloud agent commits as `Cursor Agent <cursoragent@cursor.com>` [S7], not as our attribution lines | **Keep**; add one rule line for commit attribution if cloud agents are ever used |
| Cloud sessions on claude.ai (phone-taskable, Linux like CI, full test suite) | Cursor's iOS app and web start Cursor cloud agents [S6], a different product | **Keep** as the main build lane |
| Remote Control (phone or cloud session uses the laptop folder) | Claude feature | **Keep** |
| Scheduled tasks (stale-claim sweep, weekly lists) | Claude scheduled tasks | **Keep** |
| Cloudflare plugin in `.claude/settings.json` | Cloudflare's skills install in Cursor from the Cursor Marketplace, or Settings, Rules, Add Rule, Remote Rule (GitHub) `cloudflare/skills` [S16] | **Carry** |
| Tests (`scripts/run-tests.sh`) | Laptop cannot run the full suite (paths are `/home/user/Vault-It`); CI and cloud do | **Keep** |

## 4. One source of truth for the rules, and a drift test

Today `CLAUDE.md` is the source. Cursor reads `AGENTS.md`, and also `CLAUDE.md` [S5, S25 THIRD-PARTY]. If both exist with the same text, Cursor may load the rules twice. Whether it de-duplicates: **UNVERIFIED**, so step 8 of the migration plan tests it.

Proposal:

1. **`CLAUDE.md` stays the only file anyone edits.**
2. `AGENTS.md` stays generated by `tools/build_agents_md.js` (already written, about 18 KB on the harness branch, roughly 4,500 tokens by a four-characters-per-token estimate). Its preamble says non-Claude harnesses are read-only for app code. In Cursor that is the right default for Cursor's own agent.
3. Add a second generated file, `.cursor/rules/00-vault-it.mdc`, with `alwaysApply: true` and only the hard stops in about 25 lines: no app commits outside Claude Code and its QC gate, no deploys or releases, no secrets, no Supabase changes, read the Open queue first, British English, no em dashes, the FCA line. Cursor's own guidance is to keep rules short and focused [S5].
4. **Drift test.** Extend `tests/test_agents_md.js` so the server suite fails if any of these differ from what the generator produces from `CLAUDE.md`: `AGENTS.md`, `.cursor/rules/00-vault-it.mdc`. Add a second check that every hook script named in `.claude/settings.json` exists, and that the git `pre-commit` gate and `qc-gate.sh` give the same exit code on the same staged change.
5. Add `.gitattributes` with `eol=lf` for the generated files. A Windows checkout with `core.autocrlf true` (our laptop setting, `docs/MULTI_SESSION.md`) can otherwise make the generated-file check fail on line endings. **UNVERIFIED**: confirm on the laptop.
6. MCP drift: Claude Code and Cursor keep separate MCP lists (`claude mcp add` versus `.cursor/mcp.json`; Cursor's import of `.mcp.json` is not documented in the pages read [S25]). Add `docs/MCP_SERVERS.md` with the agreed list and let the same test check that both configs name the same servers.

## 5. Ranked optimisation list

Ranked by value for effort, highest first. "Session" means a queue item for a cloud Build or Ops session after v0.96; "Owner" means the owner does it.

| # | Win | Value | Effort | Who |
| --- | --- | --- | --- | --- |
| 1 | **Move the QC gate to a git `pre-commit` hook** (`.githooks/pre-commit`, enabled with `git config core.hooksPath .githooks`). Same rule as `qc-gate.sh`: app files staged need a matching `shots/qc/QC_PASS`. Works in Cursor, Claude Code, OpenCode and any future tool, and Git for Windows runs hooks through Git Bash. Keep `qc-gate.sh` as a second layer in Claude Code. | High: closes the one way a tool switch could skip QC | Small | Session, then Owner runs one command |
| 2 | **Merge the harness work** (`AGENTS.md` generator, drift test) and add the Cursor rule file (section 4). | High: one rulebook, drift caught in CI | Small, mostly built | Session |
| 3 | **Replace the deprecated Cloudflare connector.** The claude.ai connector "Cloudflare Developer Platform" (Workers Bindings) says "DEPRECATED ... Use the Cloudflare API MCP server at https://mcp.cloudflare.com/mcp instead" (connector text, 1 Dec 2026). Our `.claude/settings.json` allows `mcp__Cloudflare_Developer_Platform__search_cloudflare_documentation`. The new server covers 2,500+ endpoints in about 1,000 tokens with its Code Mode [S16]. Helps Claude Code and Cursor. | Medium: fewer tokens, no dead connector | Small | Owner (browser OAuth), Session (settings) |
| 4 | **One-click tasks** in `.vscode/tasks.json` (Cursor reads this standard VS Code file; **UNVERIFIED** this session): "Phone check" (`npm run dev:phone`), "Build app" (`node tools/build_app.js`), "Server tests" (`bash scripts/run-tests.sh server`), "Queue" (`bash .claude/hooks/queue.sh`). Fewer typed commands for the owner. | Medium | Small | Session |
| 5 | **Trim connectors per session.** Only a few MCP servers in the project file (section 7). Each connector adds tool names to every request; `docs/CLAUDE_EFFICIENCY.md` puts a full set at 10k to 15k tokens. Supabase scoped to our project and read-only by default. | Medium: cost and safety | Small | Owner and Session |
| 6 | **Ignore file for the big generated files** (`index.html`, `Vault-It_v0.3_Alpha.html`, `shots/`, `dist/`) so Cursor's indexing and agent skip them. Syntax and behaviour **UNVERIFIED** this session. | Medium | Trivial | Session |
| 7 | **Cheap read-only lane.** Keep OpenCode on Scaleway (EU hosted) for research and docs, or use Cursor's own models for the same job. Cursor's Plus tier has no Claude and no cloud agents [S1, S2]. Decide once you see usage (decision 9). | Low to medium | Small | Owner decision |
| 8 | **Cursor cloud agents.** A second phone-taskable lane (Slack, GitHub `@cursor`, iOS app) [S6]. Duplicates claude.ai cloud sessions, adds Cursor's AWS VMs and 30-day snapshots as a data processor [S7], and needs Premium or above [S2]. A project `.cursor/hooks.json` would run there (`beforeShellExecution`, `afterFileEdit`, `preToolUse`, `stop` are supported) [S3]. | Low now | Medium | Revisit after four weeks |
| 9 | **Bugbot.** Only reviews pull requests [S10]; CLAUDE.md says no pull requests unless asked. | Low | Small | Skip for now |
| 10 | **Windows agent shell fix.** Settings block in step 3 below; verify with `uname -a` in an agent chat. Needed only if Cursor's own agent runs commands. | Low if the Claude Code panel does the work | Small | Owner |

## 6. Cost comparison

What is known (all [S1, S2] unless stated, read 1 Dec 2026):

| Option | Monthly price | Claude models | Notes |
| --- | --- | --- | --- |
| Cursor Free | $0 | No | Limited agent usage with Cursor models |
| Cursor Plus | $8 | No | Cursor models only; no cloud agents, no Bugbot |
| Cursor Premium | $30 | Yes, API list price from prepaid credit | Cloud agents, Bugbot, 4x Plus usage |
| Cursor Super | $100 | Yes, same | 15x Plus usage |
| Cursor Ultra | $200 | Yes, same | 50x Plus usage |
| Teams | $30, $100 or $200 a seat | Yes, plus a Cursor token rate on eligible models | DPA available [S11] |
| Legacy Pro / Pro+ / Ultra | $20 / $60 / $200 | Two usage pools (Cursor models, other models) | Existing subscribers only |
| Claude Code extension in Cursor | $0 extra | Uses your Claude plan sign-in [S13] | Allowed: Anthropic's page links "Install for Cursor" [S13]; the unmodified binary signing in with your own plan is the permitted route [S14] |

What is **MISSING** and needed to compare honestly:

1. Which Claude plan you pay for, and its price. Not in the repo.
2. Your Claude usage over a normal week (messages, tokens or the plan's usage meter), cloud and laptop. Not in the repo.
3. Which Cursor plan you installed on (Free or a legacy plan?) and whether a prepaid credit balance exists.
4. Anthropic API spend, if any, beyond `portfolio-vision` (the repo says "no usage data", `docs/plans/infra-options.md`).

How to finish it: send the plan name and one screenshot of each usage page. Then price the same week at Cursor's per-million rates (Sonnet 5.5: $2 in, $10 out, $0.1 cached read [S2]). I will not estimate token counts without that data.

Cost rule of thumb that needs no data: moving app work from the Claude plan to Cursor's own agent with Claude models turns a flat plan into pay-per-token, so it only saves money if the plan sits mostly unused. Keeping Claude Code in the extension avoids that switch.

## 7. Connecting software and agents

How each connector attaches in Cursor on Windows. All remote servers are added in `.cursor/mcp.json` (project, committed, no secrets) or `~/.cursor/mcp.json` (personal), then you press **Connect** in Cursor Settings, Tools and MCP [S9]. Keep tokens out of the file with `"${env:NAME}"` [S9].

| Connector | URL and config | Auth | Notes and cautions |
| --- | --- | --- | --- |
| Supabase | `https://mcp.supabase.com/mcp?project_ref=legpubblzgknxdtvsant&read_only=true` [S15] | OAuth in the browser, no token needed [S15] | Read-only and project-scoped by default. Supabase warns about connecting an LLM to production data [S15]. CLAUDE.md still applies: any migration, function deploy or secret needs your explicit yes, so writes stay in Claude Code or cloud sessions |
| Cloudflare | `https://mcp.cloudflare.com/mcp` [S16] | OAuth with permission choice; API token as a bearer header for automation [S16] | `execute` can write: grant least privilege and read the code it proposes. Cloudflare skills install from the Cursor Marketplace [S16] |
| GitHub | `https://api.githubcopilot.com/mcp/` with `Authorization: Bearer ${env:GITHUB_PAT}` [S20] | A personal access token: GitHub's own Cursor guide says the hosted server "currently requires a Personal Access Token" in Cursor [S20] | Use a fine-grained token limited to `fetapit/vault-it`. On the laptop `gh` already works for most jobs: consider skipping this server. The OAuth route needs Docker Desktop [S20] |
| Composio | `https://connect.composio.dev/mcp`, or the Composio plugin from the Cursor Marketplace [S23] | OAuth link per app, approved in the browser [S23] | A gateway to many apps (Gmail, Notion, Slack, GitHub [S23]). It adds an outside processor: check it against the privacy notice and `tests/test_beta_client.js` before use |
| Sentry | `https://mcp.sentry.dev/mcp/{org}/{project}` [S18] | OAuth [S18] | Scope to our project. Org and project slugs: **MISSING** from the repo |
| Stripe | `https://mcp.stripe.com` [S17] | OAuth; or a restricted API key as a bearer header [S17] | An admin must enable MCP in the Stripe Dashboard, separately for sandbox and live [S17]. Start in sandbox only. Prices must still match the Stripe links (CLAUDE.md) |
| PostHog | `https://mcp.posthog.com/mcp` [S19, THIRD-PARTY blog 24 Sep 2026 quoting vendor docs] | Login on first use [S19] | Routes to the US or EU region from your account [S19]. Confirm which region our project uses: **MISSING** |
| Figma | `https://mcp.figma.com/mcp`, or `/add-plugin figma` in Cursor chat [S22] | OAuth, "Allow access" [S22] | Organisation plans may need admin approval [S22]. Needs a Figma seat |
| Notion | `https://mcp.notion.com/mcp` [S21] | OAuth; MCP tokens on Business and Enterprise plans [S21] | The old `/sse` endpoint is retired on 23 Feb 2027 [S21]: never use it |
| Gmail, Calendar, Drive, Docs, Sheets (claude.ai connectors) | None in Cursor | n/a | **Only in claude.ai** and Claude Code sessions that have the connector. Composio lists Gmail [S23] but it is a different product and an outside processor. `exec-assistant` is draft-only and stays in Claude Code |
| Other claude.ai connectors (Exa, Ahrefs, Kit, Canva, Framer, Sanity, monday, Atlassian and similar) | Not mapped in this plan | n/a | Stay in claude.ai. Add to Cursor only when a job needs them |
| Venture Control | n/a | n/a | A claude.ai artifact; stays there |

Windows cautions:

- Forum reports from 2026 describe MCP failing to start on some Windows builds and an OAuth browser window that did not open [S27, THIRD-PARTY, search snippets, no confirmed fix]. The migration plan tests one server first (Supabase) before adding the rest.
- A critical flaw was reported in the `mcp-remote` npm package that some setups use to bridge remote servers [THIRD-PARTY, JFrog finding via a search summary, not confirmed here]. Use Cursor's direct `url` entries and do not add `mcp-remote`.
- Cursor registers fixed redirect URLs for OAuth: `http://localhost:8787/callback` on the desktop app [S9]. If a provider fails with a redirect error, that is the address to allow.

## 8. Risks and how we handle them

| Risk | Handling |
| --- | --- |
| **Secrets in Cursor.** Cursor sends prompts and code context to model providers [S11]. Tokens in `mcp.json` would be committed. | Never put a token in a committed file: use `${env:NAME}` [S9]. Set the variable in Windows "Edit the system environment variables" (a screen, not a command, so it leaves no shell history). The service-role key, `RESEND_API_KEY`, `PIN_PEPPER` and `ANTHROPIC_API_KEY` stay only in Supabase secrets (CLAUDE.md). Before first use, search the working tree for those names, step 11. Keep approval prompts on for commands. |
| **Cloud agents auto-run every command**, and Cursor says that creates exfiltration risk through prompt injection [S7]. | Not enabled. If tried later: `Runtime Secret` type redacts values from transcripts and commits [S7], and restrict outbound domains [S7]. |
| **Rules drift** between `CLAUDE.md` and Cursor. | Section 4: one source, generated files, a drift test in the server suite. |
| **QC gate bypass** by using a different tool. | Section 5, item 1: git `pre-commit` gate. |
| **Cursor's agent starting `/release`** or another Claude-only skill. | Decision 4: turn third-party skill import off, or accept after a test. A release also needs your merge, so the damage is capped, but the skill should not run unasked. |
| **Windows shell mismatch.** Cursor's agent has run commands in PowerShell, PowerShell 5 instead of 7, or WSL even with Git Bash set as default; staff called these known bugs with no fix date (Feb, May, Jun 2026) [S24, THIRD-PARTY]. | Do app work in the Claude Code panel (it uses Git Bash). Apply the settings block in step 3. Verify with `uname -a`. |
| **Claude Code "requires git-bash"** error in the extension. | Set `CLAUDE_CODE_GIT_BASH_PATH` (step 2); this is the fix noted in `claude/agnostic-harness` `docs/HARNESS.md` from issue 31100 (THIRD-PARTY, **UNVERIFIED** as current). |
| **Anthropic terms.** A Claude plan sign-in is for the purchaser and may not be routed through other tools [S14]. | Use the plan only in the unmodified Claude Code (CLI, desktop, or the official extension) [S13, S14]. Never enter the plan sign-in or a key into Cursor's own agent, OpenCode or Composio. Same conclusion as `docs/HARNESS.md` of 29 Nov; the legal page was re-read 1 Dec and says the same. |
| **Extension supply chain.** Extension marketplaces are third-party and not audited by Anthropic [S13]. | Install from the "Install for Cursor" link on Anthropic's page [S13] and check the publisher reads `Anthropic` and the id `anthropic.claude-code`. |
| **Never `curl \| bash`.** The Cursor CLI installer and the Sentry CLI installer are both pipe-to-shell [S8, S18]. | We do not use either. The Cursor CLI is skipped (decision 10) until a package-manager install is confirmed: **MISSING**. OpenCode installs from npm (`docs/HARNESS.md`). |
| **Third-party model data** (Cursor sub-processors, AWS for cloud agents). | Decision 8 and a `privacy-legal` check. The app's privacy notice covers app data; this is developer tooling, but keep real user data out of every session, as `AGENTS.md` already says. |

## 9. Migration plan

Nothing below starts before v0.96 is live. Nothing is removed: Claude Code in Git Bash stays installed, so rollback is "close Cursor".

### Phase A: owner steps (laptop and browser), in order

Where each step runs is in bold. "Git Bash" means a Git Bash window opened in `~/Projects/Vault-It`.

**Step 1. Browser.** Find out which Cursor plan you are on.
- Open `cursor.com/dashboard/billing`. If it shows a plan, note its name. If it sends you to The X Subscription, open `grok.com/dashboard/billing` and note the plan.
- Do not change plan. Send the plan name to the Ops session (answers decision 1).

**Step 2. PowerShell.** Tell Claude Code where Git Bash lives.
```
setx CLAUDE_CODE_GIT_BASH_PATH "C:\Program Files\Git\bin\bash.exe"
```
Then quit Cursor fully and reopen it. (If Git is installed elsewhere, use that path.)

**Step 3. Cursor.** Make Git Bash the only terminal the agent can pick.
1. Press Ctrl+Shift+P, run **Preferences: Open User Settings (JSON)**.
2. Add this block. It is the fix Cursor staff gave for the WSL mix-up (30 May 2026) [S24, THIRD-PARTY forum]:
```json
"terminal.integrated.useWslProfiles": false,
"terminal.integrated.defaultProfile.windows": "Git Bash",
"terminal.integrated.profiles.windows": {
  "Git Bash": { "path": "C:\\Program Files\\Git\\bin\\bash.exe", "args": [] },
  "PowerShell": null,
  "Command Prompt": null
}
```
3. Press Ctrl+Shift+J, open **General**, switch **Privacy Mode** on [S11].

**Step 4. Cursor, then Git Bash.** Open the repo on the right branch.
1. In Cursor: File, Open Folder, `C:\Users\Asus ZenBook Duo\Projects\Vault-It`.
2. In Git Bash (Cursor's terminal, Ctrl+`):
```
cd ~/Projects/Vault-It
git fetch
git switch brand-rollout
git pull
```

**Step 5. Cursor.** Install the Claude Code extension.
1. In a browser open `code.claude.com/docs/en/vs-code` and click **Install for Cursor** [S13].
2. In Cursor check the publisher is Anthropic. Click **Sign in** and finish in the browser with your Claude account [S13]. Do not paste any key.

**Step 6. Cursor (Claude Code panel), then Git Bash.** Check our hooks run.
1. In the Claude Code panel ask: `what is on the queue?` Expect the open queue lines.
2. In Git Bash:
```
printf '{"tool_input":{"command":"git status"}}' | bash .claude/hooks/qc-gate.sh; echo $?
```
Expect `0` (check from `docs/MULTI_SESSION.md`).

**Step 7. Cursor (Agent chat, not the Claude Code panel).** Read-only probe of Cursor's own agent. Send each prompt on its own:
1. `Run: uname -a` (shows Git Bash, WSL or PowerShell).
2. `Without editing anything, list the hard stops from the repo rules.` (shows whether it loaded `CLAUDE.md`, `AGENTS.md`, both, or neither).
3. `Run: git status` (shows whether a Claude hook fired; look for hook output in the chat).
Copy the three answers to the Ops session. They decide decisions 3 and 4 and whether section 4 needs the duplicate-rules fix.

**Step 8. Cursor.** Decide the import switch after step 7.
- Cursor Settings (Ctrl+Shift+J), **Agents**, **Third-Party Imports**: toggle **Include Third-Party Plugins, Skills, and Other Configs** [S4]. Off means Cursor's agent ignores `.claude` hooks and skills. Whether skills and hooks share one switch is **UNVERIFIED**; a Cursor staff reply of 8 Jun 2026 places a skills toggle under Rules, Skills and Subagents [S26, THIRD-PARTY].

**Step 9. Cursor, one server first.** Prove MCP works on this Windows machine.
1. In the repo, a Build session will have added `.cursor/mcp.json` (Phase B item 3). Until then open Settings, **Tools & MCP**, **Add custom MCP server**, and paste the Supabase entry from section 7.
2. Click **Connect** next to it and finish the browser sign-in. Choose the organisation that holds the Vault-It project [S15].
3. In Agent chat: `List the tables in the database using MCP.` Expect a table list and no write.
4. If no browser window opens or it fails to connect, stop and send the exact message to the Ops session. Do not add more servers yet.

**Step 10. Cursor, then browsers.** Add the rest, one at a time, in this order: Cloudflare, Sentry, PostHog, Notion, Figma, then Stripe in sandbox only. Each is **Connect** then a browser approval. For GitHub, only if you want it: create a fine-grained token in a browser at `github.com/settings/personal-access-tokens` limited to `fetapit/vault-it`, store it as the Windows environment variable `GITHUB_PAT` through "Edit the system environment variables", restart Cursor. Never paste the token into chat.

**Step 11. Git Bash.** Check no secret names are in the working tree.
```
cd ~/Projects/Vault-It
git grep -n -E 'PIN_PEPPER|SERVICE_ROLE|RESEND_API_KEY|ANTHROPIC_API_KEY' -- ':!docs' ':!CLAUDE.md' ':!AGENTS.md'
```
Expect only code that reads them from the environment, never a value. Send anything that looks like a value to the Ops session and do not commit.

**Step 12. Git Bash.** After a Build session merges the git gate (Phase B item 1):
```
cd ~/Projects/Vault-It
git fetch
git pull
git config core.hooksPath .githooks
```

**Step 13. Cursor (Claude Code panel).** Run one small docs-only queue item through `/ship-item` on a branch off `brand-rollout`. Do not release. Note anything that felt slower or different.

**Step 14. After two weeks.** Review with the Ops session: cost against the plan (needs the MISSING data in section 6), what Cursor's own agent was used for, and whether to trial cloud agents (decision 7).

### Phase B: session work to queue after v0.96 (cloud, docs and tooling only)

1. **Build, tooling:** git `pre-commit` QC gate in `.githooks/`, same decision as `qc-gate.sh`, with a test that runs both on the same staged change and compares exit codes.
2. **Build, tooling:** merge `claude/agnostic-harness` (generator, `AGENTS.md`, drift test, `opencode.json`) onto `brand-rollout`; add `.cursor/rules/00-vault-it.mdc` to the generator and the drift test; add `.gitattributes` `eol=lf` for generated files; run the check on the laptop's checkout.
3. **Build, tooling:** `.cursor/mcp.json` (Supabase scoped and read-only, Cloudflare, Sentry) with no tokens, `docs/MCP_SERVERS.md`, and the MCP drift check; replace the deprecated Cloudflare connector permission in `.claude/settings.json`.
4. **Build, tooling:** `.vscode/tasks.json` one-click tasks; an ignore file for generated files (after checking Cursor's docs for the exact name and syntax).
5. **Research:** refresh the OpenRig and OpenCode columns of the pros and cons in `docs/HARNESS.md` (see section 10).

## 10. Open Rig versus Cursor versus OpenCode (queue item folded in)

The queue item asked for a refreshed pros and cons list. Cursor's column is refreshed today; the other two are **not re-read in this session** and stand as in `docs/HARNESS.md` of 29 Nov (OpenRig: orchestrator over Claude Code and Codex sessions, WSL2 only, pre-1.0, parked until an always-on Linux host; OpenCode: terminal agent for Scaleway and Ollama, no hooks, no Claude).

| | Cursor (1 Dec 2026) |
| --- | --- |
| For | Native Windows editor; hosts the official Claude Code extension [S13]; reads `.claude` hooks, skills and agents for compatibility [S4, S12]; OAuth MCP with a marketplace [S9]; SOC 2 Type II [S28] |
| Against | Pricing and branding in flux [S1, S2]; Claude models not on Free or Plus [S1, S2]; DPA only on Teams and Enterprise [S11]; Windows agent shell bugs [S24]; hooks, skills and agent fields only partly compatible [S4, S25]; cloud agents store code on Cursor's VMs [S7] |
| Anthropic terms for the Claude plan | Allowed through the official extension; not through Cursor's own agent or any third-party route [S13, S14]. The same page, read 1 Dec, still says plan credentials may not be routed through third-party tools [S14], so the 29 Nov "no Claude in OpenCode" decision stands |

## 11. Owner decisions

Each has a recommendation. Answer in one message; none blocks the others except 1 and 2.

1. **Which Cursor plan are you on, and do you want to pay anything?** Recommend: stay on what you have (Free or legacy), spend nothing until the two-week review. Needed to finish the cost table.
2. **Claude inside Cursor: the extension on your Claude plan, or Cursor's own agent with Claude at API rates?** Recommend: the extension for all app work.
3. **What may Cursor's own agent do?** Recommend: read-only research, summaries and docs drafts. No app commits, as `AGENTS.md` already says.
4. **Cursor's third-party import (Claude hooks, skills, agents) on or off?** Recommend: decide after step 7. Lean off if the probe shows `release` can be started by Cursor's agent.
5. **Move the QC gate into a git `pre-commit` hook, keeping `qc-gate.sh` as a second layer?** Recommend: yes.
6. **Rules source: keep `CLAUDE.md` as the only edited file, with generated `AGENTS.md` and a short generated Cursor rule, plus the drift test?** Recommend: yes. The alternative is to make `AGENTS.md` the source and import it from `CLAUDE.md`, which is a bigger rewrite.
7. **Cursor cloud agents and Bugbot: skip for now?** Recommend: skip. Revisit after four weeks, and only on a Teams plan if code on Cursor's VMs is a concern.
8. **Privacy: accept Cursor Privacy Mode on an individual plan (no DPA), or buy Teams for a DPA?** Recommend: individual plan with Privacy Mode is acceptable while only code, never user data, goes in; run `privacy-legal` first if the answer is Teams or cloud agents.
9. **Keep the OpenCode and Scaleway read-only lane, or let Cursor cover it?** Recommend: keep it parked until the Scaleway account exists; Cursor Free covers light use.
10. **Cursor CLI (`agent`): skip until there is a non-pipe install?** Recommend: skip.
11. **Which MCP servers go in the shared project file?** Recommend: Supabase (project scoped, read-only), Cloudflare, Sentry. Add Stripe (sandbox), PostHog, Figma and Notion only when a job needs them. GitHub through `gh`, not a token, unless you ask.
12. **Merge `claude/agnostic-harness` into `brand-rollout` after v0.96?** Recommend: yes (Phase B item 2).
13. **Allow `cursor.com` in the cloud session network?** Recommend: yes, so later sessions read Cursor's pages directly. Today they only worked through the Exa connector.
14. **Start date.** Recommend: the day after v0.96 is live and the post-release check is done, with a two-week trial and the review in step 14.

## 12. Sources

All read on 1 Dec 2026 unless stated. Cursor pages through the Exa fetch connector (direct access blocked from the cloud session).

- S1 Cursor, Pricing and plans: cursor.com/help/account-and-billing/pricing.md
- S2 Cursor, Models and pricing: cursor.com/docs/models
- S3 Cursor, Hooks: cursor.com/docs/hooks
- S4 Cursor, Third-party hooks: cursor.com/docs/reference/third-party-hooks
- S5 Cursor, Rules: cursor.com/docs/rules
- S6 Cursor, Cloud agents: cursor.com/docs/cloud-agent
- S7 Cursor, Cloud agent secrets and network: cursor.com/docs/cloud-agent/security-network
- S8 Cursor, CLI overview: cursor.com/docs/cli/overview
- S9 Cursor, MCP: cursor.com/docs/mcp
- S10 Cursor, Bugbot: cursor.com/docs/bugbot
- S11 Cursor, Privacy and data: cursor.com/help/security-and-privacy/privacy.md
- S12 Cursor, Subagents and Agent skills: cursor.com/docs/subagents, cursor.com/docs/skills (search highlights)
- S13 Anthropic, Claude Code in VS Code: code.claude.com/docs/en/vs-code
- S14 Anthropic, Legal and compliance: code.claude.com/docs/en/legal-and-compliance
- S15 Supabase, MCP server: supabase.com/docs/guides/ai-tools/mcp
- S16 Cloudflare, MCP servers: developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/ and github.com/cloudflare/mcp
- S17 Stripe, MCP: docs.stripe.com/mcp?mcp-client=cursor
- S18 Sentry, MCP: mcp.sentry.dev
- S19 THIRD-PARTY, Flowra, 24 Sep 2026, quoting PostHog docs: flowra.dev/blog/mcp-servers-cursor-claude-cloudflare-posthog-tavily
- S20 GitHub, MCP server in Cursor: github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-cursor.md
- S21 Notion, MCP: developers.notion.com/guides/mcp/get-started-with-mcp
- S22 Figma, remote MCP server: developers.figma.com/docs/figma-mcp-server/remote-server-installation/ and help.figma.com (Cursor and Figma)
- S23 Composio, Connect: docs.composio.dev/docs/composio-connect
- S24 THIRD-PARTY, Cursor forum with Cursor staff replies: forum.cursor.com threads 151859 (14 Feb 2026), 160196 (10 and 30 May 2026), 162813 (9 Jun 2026)
- S25 THIRD-PARTY, Factrove, "Claude Code to Cursor: what carries over", 23 Oct 2026; and Ascending DC, 13 Oct 2026 (updated 29 Oct)
- S26 THIRD-PARTY, Cursor forum, skills roots toggle, 8 Jun 2026
- S27 THIRD-PARTY, Cursor forum MCP on Windows threads (search snippets only)
- S28 Cursor security page, SOC 2 Type II (search snippet of cursor.com/security)
- Repo: `CLAUDE.md`, `docs/DEV_WORKFLOW.md`, `docs/MULTI_SESSION.md`, `docs/CLAUDE_EFFICIENCY.md`, `.claude/*` on `brand-rollout` (7199d1a9); `docs/HARNESS.md`, `AGENTS.md`, `opencode.json` on `claude/agnostic-harness` (39d3a121); `docs/plans/infra-options.md` on `claude/infra-options`; `docs/plans/2026-11-29-decisions.md` on `pitch/matt-black-deck`.

## 13. What this plan did not do

- No hands-on test of Cursor: no install, no hook run, no MCP connection. Everything marked UNVERIFIED needs steps 6 to 9 on the laptop.
- No Claude or Cursor usage numbers (MISSING, section 6).
- OpenRig and OpenCode were not re-read (section 10).
- The `Pioneer_v3` base was used as asked. The working files (`.claude/`, `docs/DEV_WORKFLOW.md`, `docs/MULTI_SESSION.md`) exist only on `brand-rollout`, which `CLAUDE.md` there names as the base for new work, so this file may need to move to `brand-rollout` when it is merged.
