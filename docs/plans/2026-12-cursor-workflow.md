# Grok Build (formerly Cursor) workflow: plan for the move after v0.96

Research and plan only. Written 1 Dec 2026 by a cloud Research session. No app code, deploys, accounts, purchases, Supabase changes or secrets were touched. The switch itself starts only after v0.96 is live.

**Update 4 (1 Dec 2026, last):** the owner accepted all seven recommendations of the virtual HQ assessment. **VS Code plus Claude Code is the default editor** (this answers N1); Grok Build is kept for research and docs only, Privacy Mode on, no connectors, a Grok account only if used (this answers N2 together with decision 8). The ordered owner checklist for the day after v0.96 is live is `docs/plans/2026-12-day-after-v096-checklist.md`. Section 14 (VS Code) is now the main path; the Grok Build steps in section 9 apply only to the research-only use.

**Update 3 (1 Dec 2026, later still):** the owner answered N1 to N6. **N3: connectors live in Claude Code only**, so section 7.2 gives the Claude Code commands and steps 9 to 12 now use them. N4: a Grok account only if Grok Build is used. N5: step 0 and the extension-version check were given to the owner; he installed Grok Build on the Asus on 1 Dec. N6: `trust.cursor.com` and `x.ai` allowed; the source check is finished except the sub-processor list, which is a browser-only page (step 0b). **N1 was not chosen as an editor.** The owner asked instead "We need to assess if theres a better way to build our virtual hq"; the answer is `docs/plans/2026-12-virtual-hq-options.md` on the same branch.

**Update 2 (1 Dec 2026, later):** Cursor is now Grok Build, owned by SpaceX. Sections 1A to 1D answer what that changes: who processes our code, whether the Claude Code extension still works, pricing against decision 1, and a security incident in October. The 14 decisions below are recorded as the owner gave them and are **not changed**. Six new owner questions (section 11, N1 to N6) ask whether any should change. Section 14 is a fallback with plain VS Code and no SpaceX involvement. First action either way: the one-off malware check in step 0.

**Update 1 (1 Dec 2026):** the owner answered all 14 decisions (section 11). Connector setup for the three chosen groups is in section 7.1 and the migration plan in section 9 now matches. The trial starts the day after v0.96 is live.

Owner's ask (1 Dec 2026): "Prepare after we push version 0.96 to move to a cursor workflow and research on how we can optimize our current workflow and stack and connect to software, agents, etc. with cursor."

## How to read the evidence

- Every claim carries a source tag like [S3] (list at the end) and the date it was read: **1 Dec 2026** unless stated.
- `cursor.com` was not reachable from the cloud session's network on the first pass, so the Grok Build pages were first read through the Exa fetch connector. **Source re-check, 1 Dec 2026, after the owner allowed `grok.com` and `docs.grok.com`:** `cursor.com` help and docs addresses redirect (308) to `docs.grok.com`. I re-read the pricing page, the privacy page, the privacy and data governance page, the extensions page, the DPA and the X Subscription overview there. **Pricing, plan names, legacy plans, Privacy Mode terms and the "no DPA on individual plans" statement are identical to the Exa reads: nothing needed correcting.** One earlier note was wrong and is corrected in section 1B: the DPA exists, at `cursor.com/terms/dpa` (I had tried `/dpa`). Still not readable: `trust.cursor.com` (sub-processor list) and `x.ai`. Anything from a forum, blog or search snippet is marked **THIRD-PARTY** and anything I could not check is marked **UNVERIFIED**.
- Where there is no data in the repo or on the vendor page, the line says **MISSING**. Nothing is guessed.
- Grok Build changes fast. Section 1 lists what changed under our feet this week. Re-read the pricing page on the day you pay.

## 1. Summary

**Recommendation.** Use Grok Build as the editor and terminal on the laptop, and keep Claude Code as the engine for everything that changes app code. Install Anthropic's Claude Code extension inside Grok Build and sign in with the existing Claude plan. That keeps our hooks, the QC gate, `ship-item`, `release` and the agents working as they do today, and Anthropic's own docs support it [S13, S14]. Cloud sessions on claude.ai stay as the phone-taskable build lane. Grok Build's own agent, cloud agents and Bugbot are optional extras, not part of the switch.

**Why not a full move.** Three facts from today's research:

1. **Grok Build's own agent does not obviously run our guard rails.** Grok Build can load `.claude/settings.json` hooks and maps `Bash` to `Shell`, and exit code 2 blocks the call [S4]. But our QC gate reads `tool_input.command` and exits 0 when it cannot read a command, so a different payload would let app commits through with no QC. On Windows the Grok Build agent also often ignores the Git Bash setting and runs in PowerShell or WSL [S24, THIRD-PARTY forum threads with Grok Build staff replies, Feb to Jun 2026]. Both are untested for us. Plan: move the gate to a git hook that works in every tool (section 5, item 1).
2. **Pricing changed.** Grok Build's own pricing page now says it is "part of The X Subscription, one subscription for Grok, Cursor, and X" [S1]. New plans: Free, Plus $8, Premium $30, Super $100, Ultra $200 a month, and Teams at $30, $100 or $200 a seat. Third-party models such as Claude are **not** on Free or Plus. From Premium up they are billed at API list price from prepaid credit [S1, S2]. The old plans (Hobby, Pro $20, Pro+ $60, Ultra $200, Teams $40 and $120) keep working for people who already had them [S1]. Some Grok Build docs pages now call the product "Grok Build" [S2]. Check what you actually hold on the billing page before deciding anything.
3. **Privacy terms depend on the plan.** Privacy Mode gives zero data retention with model providers [S11, S28 snippet]. But "If you are on an individual plan, the DPA does not apply" [S11]. For a UK fintech that is a decision for you (decision 8), even though only code, not user data, goes to Grok Build.

**What it costs.** The Claude Code extension inside Grok Build uses the Claude plan you already pay for [S13], so adding Grok Build Free costs $0 extra. A Grok Build plan only matters if you want Grok Build's own agent with Claude models (Premium, $30 a month plus credit at API rates) or its cloud agents. The owner chose the **Free plan** (decision 1), so the Grok Build cost is $0. The comparison with your current Claude spend is **MISSING**: the repo holds no Claude plan price or usage figures (section 6).

**What the owner gains.** A visual diff and file view beside Claude Code, one-click tasks for the phone check and tests, fewer MCP tokens, one rulebook that every tool reads, and a QC gate that cannot be bypassed by choosing a different tool. Rollback is trivial: Claude Code in Git Bash keeps working untouched.

## 1A. What changed on 30 Nov 2026: Cursor is now Grok Build

Read live on 1 Dec 2026 from `cursor.com` (homepage, security, privacy, data-use, terms, DPA, download, two blog posts), `grok.com` (announcement, pricing) and `docs.grok.com` (pricing, privacy, data governance, extensions, X Subscription). `trust.cursor.com` and `x.ai` are still refused by the session's proxy.

| Fact | Source |
| --- | --- |
| The `cursor.com` homepage reads "Cursor is now Grok Build." | S34 |
| Announcement, 30 Nov 2026: the Cursor desktop app becomes the Grok Build desktop app; the terminal tool becomes the Grok Build TUI. "The core app experience is unchanged: the IDE, your agent sessions, and third-party models all work as they did before." | S35 |
| SpaceX completed its acquisition of Cursor in August 2026. Cursor's own post: "Cursor has officially been acquired by SpaceX." The date 14 Aug and a $60 billion implied equity value come from Business Insider, 30 Nov 2026 (THIRD-PARTY) | S35, S36 |
| The Agents Window was rewritten and "is also no longer built on top of the IDE's VS Code internals". Open beta | S35 |
| From 7 Dec 2026 you tag `@Build` instead of `@Cursor` in Slack, GitHub and so on. Automations that call `agent` "will keep working as written". We use neither | S35 |
| The Grok Build TUI has `/import-claude`, which copies Claude Code permissions, environment variables, MCP servers and hooks, and `/resume-claude`. So Claude Code settings travel both ways | S35 |
| The docs list Grok 4.7 first among the included models. The owner reports it is now the default agent model | S2 |
| Model supply: OpenAI said on 28 Aug 2026 it would stop supplying Cursor; Anthropic said it would increase compute support for Claude in Cursor (Reuters, 29 Aug 2026, THIRD-PARTY). OpenAI later extended access (Engadget, 30 Nov 2026, THIRD-PARTY) | THIRD-PARTY |
| The Windows desktop build is still offered (x64 and ARM64) | S44 |

Naming in this plan: **Grok Build (formerly Cursor)**. File paths and web addresses keep the old name (`.cursor/rules`, `.cursor/mcp.json`, `cursor.com`) because that is what the docs and the files on disk still use. Menu labels in your installed version may still say Cursor until it updates.

## 1B. Who now processes our code, and where

| Item | What the live page says | Gap |
| --- | --- | --- |
| Legal entity | The privacy policy (last updated 6 Nov 2026) and the footer name **Anysphere, Inc.** [S37]. The pricing page footer names **SpaceX Super Intelligence LLC** [S38]. A Grok addendum of 7 Oct 2026 is reported to name SpaceXSI as provider of the service for the new subscription, with Anysphere keeping the third-party components (THIRD-PARTY, The Inference, 15 Oct 2026) | Which entity contracts with us depends on whether we hold a legacy Cursor plan or a Grok plan. Primary text of the addendum not read: UNVERIFIED |
| Owner | SpaceX [S35, S36]. The models come from "SpaceXAI" [S39] or "SpaceXSI" [S35]. **Confirmed (xAI link):** Reuters, 2 Feb 2026: SpaceX acquired xAI; Reuters, 4 Oct 2026: Musk renames SpaceXAI to SpaceXSI [S46]. The unit's legal name is SpaceX Super Intelligence LLC, formerly X.AI Corp, and through subsidiaries it operates X and Cursor (Wikipedia, 26 Nov 2026, THIRD-PARTY). Direct evidence: `x.ai/news/grok-4-7`, linked from the Cursor homepage, now redirects to `spacexsi.com/news/grok-4-7` [S47] | "xAI or X": both are inside the SpaceX group that now owns the product. The parent is the group, not a separate start-up |
| Where processed | "servers located in various jurisdictions, including in the United States". EEA users' data "may be transferred to our United States servers to other countries outside the EEA and the UK. Where information is transferred outside the EEA or the UK, we require an adequate level of data protection." [S37] | The transfer mechanism (UK addendum, adequacy framework) is not named. UNVERIFIED |
| Data residency | Offered per team: inference, processing and storage stay in the chosen region. The only region documented is **US-only**; "Contact your account executive to enroll, or to ask about other regions." [S45]. On Free and Teams it is an opt-in with a 10% uplift on model pricing [S2]; the pricing page lists it under custom plans [S38] | **No UK or EU region is documented.** UK or EU residency: not offered in the pages read |
| Affiliates | "We may share personal data with affiliates, meaning an entity that controls, is controlled by, or is under common control with, us. They may use personal data in a manner consistent with this Privacy Policy." [S37] The SpaceX group is now such an affiliate | This is about personal data held by the service, such as account details |
| Training | Privacy Mode on: not used for training; zero data retention agreements with all providers; providers, including SpaceXAI, OpenAI, Anthropic and Meta, may run abuse classifiers and may store flagged data for investigation [S39]. Privacy Mode off: code data and prompts may be used to train [S39]. Privacy Mode is available on free plans [S40] | Keep Privacy Mode on, as decided |
| Retention | File contents are cached temporarily, encrypted, "never permanently stored" with Privacy Mode on [S39]. Otherwise "only for as long as necessary" [S37] | Cloud agents retain more (section 2). We do not use them |
| DPA | **A DPA exists** at `cursor.com/terms/dpa` [S41]: vendor Anysphere, Inc., last updated **5 Nov 2025** (before the SpaceX deal). It incorporates the EU standard contractual clauses (Module 2) and the **UK Addendum, version B.1.0**; sub-processors are authorised in general with 30 business days' notice on `trust.cursor.com/subprocessors`; transfers may also rely on an adequacy decision or the EU-US Data Privacy Framework [S41]. It sits under the Master Services Agreement, so it covers commercial customers. The help page still says "If you are on an individual plan, the DPA does not apply" [S45] | **No DPA for an individual plan.** Does the 2025 DPA name SpaceX group entities as sub-processors? The list is on `trust.cursor.com`, a JavaScript portal (Vanta) that returns an empty page to this session's tools, so it is **still unread**: owner step 0b opens it in a browser |
| Certifications | SOC 2 Type II, ISO 27001, ISO 42001, AIUC-1; penetration tests at least yearly; no China-based infrastructure or sub-processors [S40] | Reports are on request only |
| Terms | Last updated 3 Sep 2026; Texas law governs [S42] | |
| Incidents | **29 Oct 2026:** a fake `Anthropic.claude-code` (2.1.312 and 2.1.313) was served from the marketplace cache for about 11 hours and tried to install an SSH backdoor on Windows and macOS. At most 5,000 users received it. **13 Nov 2026 update:** an attacker used an access key issued to a model-training partner (Fireworks) and exposed by that partner to copy "limited coding agent traces, mostly from 2025" [S43] | Check our laptop once (step 0) |

Plain reading for GDPR and a UK fintech (not legal advice; run `privacy-legal`):

- **Source code is not personal data.** The risk is personal data reaching the tool: the owner's own account details, anything pasted into a session, and **connectors that return rows or messages**. Read-only Supabase still returns waitlist and profile rows; Gmail, Calendar, Drive and LinkedIn return people's details. Those go into the model's context, and on Free that model is SpaceX's own.
- The service runs largely in the United States, under an owner that is a US group, with no DPA on an individual plan and a recent incident record. That does not make it unusable. It makes decision 8 ("no user data in Grok Build") the control that carries the weight, so the connector choices in decision 11 must respect it (new question N3).

## 1C. Does the Claude Code extension still install and run?

- **Anthropic's live page (1 Dec 2026) still offers "Install for Cursor"** and names other VS Code forks; Anthropic submits the extension to the Visual Studio Marketplace and Open VSX [S13, re-read live].
- **No Claude-related restriction found.** Anthropic's credential rules are unchanged [S14]. Grok Build keeps Anthropic models [S35]; Business Insider says users "would not have to give up models from Anthropic or Google" (THIRD-PARTY). Claude models inside Grok Build's own agent bill separately at API list price on Premium and above and are not available on Free or Plus [S2, S38].
- **Where the extension comes from (docs, read at the source 1 Dec 2026 [S45]).** Grok Build uses the **Open VSX** registry, not the Visual Studio Marketplace, and routes search and downloads through its own marketplace proxy that runs malware and supply-chain checks. Anthropic submits Claude Code to Open VSX [S13], so it is offered there. The docs warn that "the same `publisher.extension` name can point to different publishers or code on Open VSX than on the Microsoft Marketplace", so treat extension IDs like dependencies [S45]. Other AI assistants are "the most common source" of conflicts with Grok Build's own AI shortcuts, so expect some friction between Claude Code and Grok Build's agent [S45].
- **Still not tested:** whether the extension installs and runs on the current Windows build, and in the new Agents Window, which no longer sits on VS Code internals [S35]. The docs say the editor and extensions work as before [S35, S45]. UNVERIFIED until trial day 1; section 14 is the fallback if it fails. The docs also confirm you can run Grok Build and VS Code side by side on the same project [S45].
- **Supply chain.** The October incident put a fake copy of this extension in the marketplace cache. Open VSX "never had the malware" [S43]. Microsoft says the Visual Studio Marketplace and npm `@anthropic-ai/claude-code` were not affected (Microsoft Security Blog, 30 Oct 2026). Three controls: install from Anthropic's link, check the publisher and refuse versions 2.1.312 and 2.1.313; run step 0; and set the install cooldown, a user setting the docs name, `extensions.installCooldownHours`, which delays installs and updates until a version has been public that many hours [S45] (step 3).

## 1D. Pricing now, against decision 1 (Free)

Live `grok.com/pricing`, read 1 Dec 2026 [S38]: prices **$0, $8, $30, $100, $200** a month. Free has "Limited Grok Build agent requests". Premium and above add cloud agents and automations and AI code review, and "Third-party models in Grok Build are billed separately". This matches the docs read earlier [S1, S2]: **no correction needed**. Free stays $0 and has no third-party models, which fits decisions 2 and 3. Two things to know:

- The Free plan is now one subscription across Grok Chat, Grok Build, Grok Bot and X benefits [S38]. At the source: new customers "including anyone with only a free X account" start on The X Subscription; the bill and usage live in a workspace at `grok.com/dashboard`; X benefits apply "when you add a personal X account", so linking X is optional [S45]. The sign-in method and what profile data it creates: **UNVERIFIED** (new question N4).
- Legacy Cursor plans "keep working as they are", and switching to a Grok plan is permanent [S1].

## 2. What Grok Build can do now (all read 1 Dec 2026)

| Area | What the vendor page says | Matters for us |
| --- | --- | --- |
| Agent modes | Agent, Plan and Ask in the editor and CLI [S8] | Plan mode is like our plan flow; Ask is read-only |
| Rules | Four kinds: project (`.cursor/rules/*.mdc`, with `alwaysApply`, `globs`, `description`), user, team (Teams and Enterprise), and `AGENTS.md` [S5]. A plain `.md` file in `.cursor/rules` is ignored [S5]. Grok Build also reads `CLAUDE.md` like `AGENTS.md` [S25, THIRD-PARTY summary of the Grok Build help page] | One rulebook is possible (section 4) |
| Skills | Loads `.agents/skills`, `.cursor/skills` and, for compatibility, `.claude/skills` [S12] | Our skills appear in Grok Build; some name Claude-only tools |
| Subagents | `.cursor/agents/`, plus `.claude/agents/` for compatibility; `.cursor/` wins on a name clash. Frontmatter differs: Grok Build has `readonly`, Claude has a `tools` list [S12, S25] | Our read-only agents are not guaranteed read-only in Grok Build |
| Hooks | `hooks.json` at project or user level: `sessionStart`, `preToolUse`, `beforeShellExecution`, `beforeMCPExecution`, `afterFileEdit`, `beforeSubmitPrompt`, `stop` and more [S3]. Loads Claude Code hooks from `.claude/settings.json` when "Include Third-Party Plugins, Skills, and Other Configs" is on (default on) [S4]. `Notification` and `PermissionRequest` are not supported [S4] | Our three hooks: section 3 |
| MCP | stdio, SSE and Streamable HTTP; OAuth with PKCE; `.cursor/mcp.json` per project and `~/.cursor/mcp.json` global; `${env:NAME}` in `url`, `headers`, `env`; static OAuth `auth` block for providers without dynamic registration [S9] | Section 7 |
| Cloud agents | Run in isolated VMs on Grok Build's AWS; start from web, iOS, Slack, GitHub `@cursor`, Linear, API; run project hooks from `.cursor/hooks.json`; MCP and OAuth supported [S6, S7]. Premium and above only [S2] | Not now (section 5, item 8) |
| Cloud agent data | Code stored on the VM disk while the agent is reachable; conversation history kept indefinitely by default; environment snapshots kept up to 30 days of inactivity; internet on by default; the agent auto-runs terminal commands, which Grok Build itself says creates prompt-injection exfiltration risk [S7] | The reason for "not now" |
| Bugbot | Reviews pull requests, runs on each PR update, check named `Cursor Bugbot`, findings default to `neutral` so branch protection must require it [S10]. Premium and above [S2] | Our flow pushes branches, not PRs (CLAUDE.md): low value |
| CLI | `agent` command, print mode for CI, hands a task to a cloud agent with `&` [S8]. The documented installers are `curl ... \| bash` and `irm ... \| iex` [S8] | Both pipe a download into a shell: we skip it (section 8) |
| Models | Claude models are available at API list price from Premium up, for example Sonnet 5.5 $2 in and $10 out per million tokens, Opus 5.5 $4 and $20, Haiku 5.5 $0.1 and $0.5, Fable 5.2 $8 and $40 [S2]. Own API keys are not available on Plus and ZDR does not apply to them [S2, S11] | Cost comparison, section 6 |
| Privacy | Privacy Mode on: code never used for training; zero data retention agreements with model providers; on by default for Enterprise, enforceable by Teams admins [S11]. Some models keep data with their provider, off by default and need admin approval [S11]. SOC 2 Type II [S28, search snippet of cursor.com/security]. Regional data residency is an opt-in with a 10% uplift on model pricing [S2]; only US-only is documented [S45] | UK GDPR: decision 8 |
| GDPR | No primary statement on GDPR as such. A DPA with EU standard contractual clauses and the UK Addendum exists for commercial customers [S41]; individual plans are outside it [S45]. Sub-processor list is at trust.cursor.com/subprocessors (unreachable here) | Run `privacy-legal` before any paid team plan |

## 3. Mapping our setup to Grok Build

Legend: **Keep** in Claude Code. **Carry** works in Grok Build with a small change. **Replace** needs a new thing. **None** has no Grok Build equivalent.

| Our thing | In Grok Build | Verdict |
| --- | --- | --- |
| `CLAUDE.md` (source of truth) | Read as rules by Grok Build [S25, THIRD-PARTY]. Generated `AGENTS.md` is read too [S5] | **Carry** with one source and a drift test (section 4) |
| `AGENTS.md`, `opencode.json`, `tools/build_agents_md.js`, `tests/test_agents_md.js` (branch `claude/agnostic-harness`, commit 39d3a121, not yet in `brand-rollout`) | Already built: `AGENTS.md` is generated from `CLAUDE.md` with a "not Claude Code" preamble and a drift test in the server suite | **Carry**: merge it after v0.96 is live (decision 12) |
| `.claude/settings.json` hooks | Loaded by Grok Build when third-party imports are on; names mapped [S4] | **Carry, untested** |
| `.claude/hooks/qc-gate.sh` (blocks app commits without a `rollout-qc` PASS) | Could load via the import. Risks: payload shape, `$CLAUDE_PROJECT_DIR`, fail-open when no command is read, PowerShell agent shell | **Replace** with a git `pre-commit` hook that does the same check in any tool (section 5, item 1) |
| `.claude/hooks/queue.sh` (prints the open queue at start and each prompt) | `sessionStart` and `beforeSubmitPrompt` exist [S3]. Whether they can inject context into the prompt: **UNVERIFIED** | **Replace** with a one-line always-on rule: "Read the Open section of docs/QUEUE.md before any task" |
| `.claude/hooks/session-start.sh` (cloud only: `npm install`, links `/home/user/Vault-It`) | Grok Build cloud agents use `.cursor/environment.json` [S6] | **None needed on the laptop**; only if cloud agents are ever used |
| `.claude/hooks/map.sh` (line-numbered map, handoff note) | Grok Build indexes the repo itself. Ignore-file support for `index.html` and `shots/` is **UNVERIFIED** this session (check Grok Build's "ignore files" docs) | **Replace**; keep the rule "never read `index.html` whole" in the rulebook |
| `.claude/statusline.sh` | None. Grok Build shows usage in settings [S2] | **None** |
| Agents: `scout`, `grunt`, `architect`, `queue-keeper` | Loaded from `.claude/agents` [S12]; model names (`haiku`) are vendor-specific so may not resolve [S25] | **Keep** in Claude Code |
| Agents: `rollout-qc`, `pedro` (read-only reviewers) | Loaded, but `tools:` allowlist is not Grok Build's `readonly` flag [S25]: read-only is not guaranteed | **Keep** in Claude Code only |
| Agents: `exec-assistant`, `david`, `pete-t`, `one-b`, `fintech-dev` | Same as above | **Keep** in Claude Code |
| Skills `ship-item`, `release`, `handoff`, `chief-of-staff`, `agent-methodology` | Discovered from `.claude/skills` [S12]. They call Claude-only tools (`AskUserQuestion`, `SendUserFile`, `mcp__github__*`, the `rollout-qc` agent). `disable-model-invocation: true` on `release` and `chief-of-staff`: whether Grok Build honours it is **UNVERIFIED** | **Keep**. Consider turning the third-party skill import off so Grok Build's agent cannot start `/release` (decision 4) |
| Release gates (`/release`: CI green on the exact SHA, phone sign-off, backup branch, server steps in order, owner moves `release/pioneer-v2`, live `version.json` check) | Nothing in Grok Build replaces them | **Keep**, run from Claude Code on the laptop as now |
| Venture Control (claude.ai artifact reading `docs/QUEUE.md` from `brand-rollout`) | Independent of the editor | **Keep**; any tool's queue commit appears there |
| Queue claim rule, `docs/agents/status.json` updates | Rules in `CLAUDE.md`; nothing enforces them in Grok Build | **Carry** via the rulebook; a Grok Build session is `[~] (laptop)` |
| Multi-session rules (`docs/MULTI_SESSION.md`) | Unchanged. A Grok Build cloud agent commits as `Cursor Agent <cursoragent@cursor.com>` [S7], not as our attribution lines | **Keep**; add one rule line for commit attribution if cloud agents are ever used |
| Cloud sessions on claude.ai (phone-taskable, Linux like CI, full test suite) | Grok Build's iOS app and web start Grok Build cloud agents [S6], a different product | **Keep** as the main build lane |
| Remote Control (phone or cloud session uses the laptop folder) | Claude feature | **Keep** |
| Scheduled tasks (stale-claim sweep, weekly lists) | Claude scheduled tasks | **Keep** |
| Cloudflare plugin in `.claude/settings.json` | Cloudflare's skills install in Grok Build from the Cursor Marketplace, or Settings, Rules, Add Rule, Remote Rule (GitHub) `cloudflare/skills` [S16] | **Carry** |
| Tests (`scripts/run-tests.sh`) | Laptop cannot run the full suite (paths are `/home/user/Vault-It`); CI and cloud do | **Keep** |

## 4. One source of truth for the rules, and a drift test

Today `CLAUDE.md` is the source. Grok Build reads `AGENTS.md`, and also `CLAUDE.md` [S5, S25 THIRD-PARTY]. If both exist with the same text, Grok Build may load the rules twice. Whether it de-duplicates: **UNVERIFIED**, so step 8 of the migration plan tests it.

Proposal:

1. **`CLAUDE.md` stays the only file anyone edits.**
2. `AGENTS.md` stays generated by `tools/build_agents_md.js` (already written, about 18 KB on the harness branch, roughly 4,500 tokens by a four-characters-per-token estimate). Its preamble says non-Claude harnesses are read-only for app code. In Grok Build that is the right default for Grok Build's own agent.
3. Add a second generated file, `.cursor/rules/00-vault-it.mdc`, with `alwaysApply: true` and only the hard stops in about 25 lines: no app commits outside Claude Code and its QC gate, no deploys or releases, no secrets, no Supabase changes, read the Open queue first, British English, no em dashes, the FCA line. Grok Build's own guidance is to keep rules short and focused [S5].
4. **Drift test.** Extend `tests/test_agents_md.js` so the server suite fails if any of these differ from what the generator produces from `CLAUDE.md`: `AGENTS.md`, `.cursor/rules/00-vault-it.mdc`. Add a second check that every hook script named in `.claude/settings.json` exists, and that the git `pre-commit` gate and `qc-gate.sh` give the same exit code on the same staged change.
5. Add `.gitattributes` with `eol=lf` for the generated files. A Windows checkout with `core.autocrlf true` (our laptop setting, `docs/MULTI_SESSION.md`) can otherwise make the generated-file check fail on line endings. **UNVERIFIED**: confirm on the laptop.
6. MCP drift: Claude Code and Grok Build keep separate MCP lists (`claude mcp add` versus `.cursor/mcp.json`; Grok Build's import of `.mcp.json` is not documented in the pages read [S25]). Add `docs/MCP_SERVERS.md` with the agreed list and let the same test check that both configs name the same servers.

## 5. Ranked optimisation list

Ranked by value for effort, highest first. "Session" means a queue item for a cloud Build or Ops session after v0.96; "Owner" means the owner does it.

| # | Win | Value | Effort | Who |
| --- | --- | --- | --- | --- |
| 1 | **Move the QC gate to a git `pre-commit` hook** (`.githooks/pre-commit`, enabled with `git config core.hooksPath .githooks`). Same rule as `qc-gate.sh`: app files staged need a matching `shots/qc/QC_PASS`. Works in Grok Build, Claude Code, OpenCode and any future tool, and Git for Windows runs hooks through Git Bash. Keep `qc-gate.sh` as a second layer in Claude Code. | High: closes the one way a tool switch could skip QC | Small | Session, then Owner runs one command |
| 2 | **Merge the harness work** (`AGENTS.md` generator, drift test) and add the Grok Build rule file (section 4). | High: one rulebook, drift caught in CI | Small, mostly built | Session |
| 3 | **Replace the deprecated Cloudflare connector.** The claude.ai connector "Cloudflare Developer Platform" (Workers Bindings) says "DEPRECATED ... Use the Cloudflare API MCP server at https://mcp.cloudflare.com/mcp instead" (connector text, 1 Dec 2026). Our `.claude/settings.json` allows `mcp__Cloudflare_Developer_Platform__search_cloudflare_documentation`. The new server covers 2,500+ endpoints in about 1,000 tokens with its Code Mode [S16]. Helps Claude Code and Grok Build. | Medium: fewer tokens, no dead connector | Small | Owner (browser OAuth), Session (settings) |
| 4 | **One-click tasks** in `.vscode/tasks.json` (Grok Build reads this standard VS Code file; **UNVERIFIED** this session): "Phone check" (`npm run dev:phone`), "Build app" (`node tools/build_app.js`), "Server tests" (`bash scripts/run-tests.sh server`), "Queue" (`bash .claude/hooks/queue.sh`). Fewer typed commands for the owner. | Medium | Small | Session |
| 5 | **Keep the connector load small.** The owner chose seven servers (section 7.1). Each connector adds tool names to every request; `docs/CLAUDE_EFFICIENCY.md` puts a full set at 10k to 15k tokens. Cloudflare's server is about 1,000 tokens whatever the endpoint count [S16] and Composio exposes 7 meta-tools [S23]. Token cost of the full seven in Grok Build: **MISSING**, measure on trial day 1. Switch servers you are not using off in Grok Build's Tools and MCP list per task. All scoped and read-only by default. | Medium: cost and safety | Small | Owner and Session |
| 6 | **Ignore file for the big generated files** (`index.html`, `Vault-It_v0.3_Alpha.html`, `shots/`, `dist/`) so Grok Build's indexing and agent skip them. Syntax and behaviour **UNVERIFIED** this session. | Medium | Trivial | Session |
| 7 | **Cheap read-only lane.** Keep OpenCode on Scaleway (EU hosted) for research and docs, or use Grok Build's own models for the same job. Grok Build's Plus tier has no Claude and no cloud agents [S1, S2]. On hold (owner, decision 9). | Low to medium | Small | On hold |
| 8 | **Grok Build cloud agents.** A second phone-taskable lane (Slack, GitHub `@cursor`, iOS app) [S6]. Duplicates claude.ai cloud sessions, adds Grok Build's AWS VMs and 30-day snapshots as a data processor [S7], and needs Premium or above [S2]. A project `.cursor/hooks.json` would run there (`beforeShellExecution`, `afterFileEdit`, `preToolUse`, `stop` are supported) [S3]. | Low now | Medium | Revisit after four weeks |
| 9 | **Bugbot.** Only reviews pull requests [S10]; CLAUDE.md says no pull requests unless asked. | Low | Small | Skip for now |
| 10 | **Windows agent shell fix.** Settings block in step 3 below; verify with `uname -a` in an agent chat. Needed only if Grok Build's own agent runs commands. | Low if the Claude Code panel does the work | Small | Owner |

## 6. Cost comparison

What is known (all [S1, S2] unless stated, read 1 Dec 2026):

| Option | Monthly price | Claude models | Notes |
| --- | --- | --- | --- |
| Grok Build Free | $0 | No | Limited agent usage with Grok Build models |
| Grok Build Plus | $8 | No | Grok Build models only; no cloud agents, no Bugbot |
| Grok Build Premium | $30 | Yes, API list price from prepaid credit | Cloud agents, Bugbot, 4x Plus usage |
| Grok Build Super | $100 | Yes, same | 15x Plus usage |
| Grok Build Ultra | $200 | Yes, same | 50x Plus usage |
| Teams | $30, $100 or $200 a seat | Yes, plus a Grok Build token rate on eligible models | DPA available [S11] |
| Legacy Pro / Pro+ / Ultra | $20 / $60 / $200 | Two usage pools (Grok Build models, other models) | Existing subscribers only |
| Claude Code extension in Grok Build | $0 extra | Uses your Claude plan sign-in [S13] | Allowed: Anthropic's page links "Install for Cursor" [S13]; the unmodified binary signing in with your own plan is the permitted route [S14] |

What is **MISSING** and needed to compare honestly:

1. Which Claude plan you pay for, and its price. Not in the repo.
2. Your Claude usage over a normal week (messages, tokens or the plan's usage meter), cloud and laptop. Not in the repo.
3. Which Grok Build plan you installed on (Free or a legacy plan?) and whether a prepaid credit balance exists.
4. Anthropic API spend, if any, beyond `portfolio-vision` (the repo says "no usage data", `docs/plans/infra-options.md`).

How to finish it: send the plan name and one screenshot of each usage page. Then price the same week at Grok Build's per-million rates (Sonnet 5.5: $2 in, $10 out, $0.1 cached read [S2]). I will not estimate token counts without that data.

Cost rule of thumb that needs no data: moving app work from the Claude plan to Grok Build's own agent with Claude models turns a flat plan into pay-per-token, so it only saves money if the plan sits mostly unused. Keeping Claude Code in the extension avoids that switch.

## 7. Connecting software and agents

How each connector attaches in Grok Build on Windows. All remote servers are added in `.cursor/mcp.json` (project, committed, no secrets) or `~/.cursor/mcp.json` (personal), then you press **Connect** in Grok Build Settings, Tools and MCP [S9]. Keep tokens out of the file with `"${env:NAME}"` [S9].

| Connector | URL and config | Auth | Notes and cautions |
| --- | --- | --- | --- |
| Supabase | `https://mcp.supabase.com/mcp?project_ref=legpubblzgknxdtvsant&read_only=true` [S15] | OAuth in the browser, no token needed [S15] | Read-only and project-scoped by default. Supabase warns about connecting an LLM to production data [S15]. CLAUDE.md still applies: any migration, function deploy or secret needs your explicit yes, so writes stay in Claude Code or cloud sessions |
| Cloudflare | `https://mcp.cloudflare.com/mcp` [S16] | OAuth with permission choice; API token as a bearer header for automation [S16] | `execute` can write: grant least privilege and read the code it proposes. Cloudflare skills install from the Cursor Marketplace [S16] |
| GitHub | `https://api.githubcopilot.com/mcp/` with `Authorization: Bearer ${env:GITHUB_PAT}` [S20] | A personal access token: GitHub's own Grok Build guide says the hosted server "currently requires a Personal Access Token" in Grok Build [S20] | Use a fine-grained token limited to `fetapit/vault-it`. On the laptop `gh` already works for most jobs: consider skipping this server. The OAuth route needs Docker Desktop [S20] |
| Composio | `https://connect.composio.dev/mcp`, or the Composio plugin from the Cursor Marketplace [S23] | OAuth link per app, approved in the browser [S23] | A gateway to many apps (Gmail, Notion, Slack, GitHub [S23]). It adds an outside processor: check it against the privacy notice and `tests/test_beta_client.js` before use |
| Sentry | `https://mcp.sentry.dev/mcp/pt-live-design/vault-it` [S18] | OAuth [S18] | Our org is `pt-live-design`, project `vault-it`, region `https://de.sentry.io` (owner, 1 Dec 2026). Scoped to our project |
| Stripe | `https://mcp.stripe.com` [S17] | OAuth; or a restricted API key as a bearer header [S17] | **Not connected** (owner, 1 Dec 2026). Prices must still match the Stripe links (CLAUDE.md) |
| PostHog | `https://mcp.posthog.com/mcp` [S19, THIRD-PARTY blog 24 Sep 2026 quoting vendor docs] | Login on first use [S19] | Our project id is `294283`, EU region (owner, 1 Dec 2026). The server routes to the US or EU region from the account used [S19]. Read-only entry in section 7.1 |
| Figma | `https://mcp.figma.com/mcp`, or `/add-plugin figma` in Grok Build chat [S22] | OAuth, "Allow access" [S22] | Organisation plans may need admin approval [S22]. Needs a Figma seat |
| Notion | `https://mcp.notion.com/mcp` [S21] | OAuth; MCP tokens on Business and Enterprise plans [S21] | The old `/sse` endpoint is retired on 23 Feb 2027 [S21]: never use it |
| Gmail, Calendar, Drive, Docs, Sheets (claude.ai connectors) | None in Grok Build | n/a | **Only in claude.ai** and Claude Code sessions that have the connector. Composio lists Gmail [S23] but it is a different product and an outside processor. `exec-assistant` is draft-only and stays in Claude Code |
| Other claude.ai connectors (Exa, Ahrefs, Kit, Canva, Framer, Sanity, monday, Atlassian and similar) | Not mapped in this plan | n/a | Stay in claude.ai. Add to Grok Build only when a job needs them |
| Venture Control | n/a | n/a | A claude.ai artifact; stays there |

### 7.1 The three groups the owner chose (1 Dec 2026): scoped setup on Windows

**Per owner decision N3 these connectors are set up in Claude Code, not in Grok Build.** The servers, scopes and cautions below are unchanged. Where a row says Grok Build, **Connect** or `mcp.json`, read it as the Claude Code route in section 7.2.

Owner's words: "Connect three groups, owner wants as much as is useful: Dev core (Supabase read-only, Cloudflare, Sentry, GitHub), Composio (Gmail, Calendar, Notion, Drive, LinkedIn etc., drafts only), Product and design (Figma, PostHog read-only). Not Stripe. ... keys never go in the repo."

Ground rules for every server:

1. **Sign in with OAuth in the browser wherever the server offers it.** No key is typed into Grok Build or chat.
2. **Where a key is unavoidable** (GitHub only), make it scoped and read-only, set it as a Windows user environment variable, and refer to it as `${env:NAME}` [S9]. The committed `.cursor/mcp.json` holds only URLs and `${env:...}` placeholders. Set the variable on the screen **Start menu, search "Edit environment variables for your account", User variables, New**. A screen leaves no shell history, a `setx` command does. Quit Grok Build fully and reopen it afterwards.
3. **Keep Grok Build's approval prompt on for MCP tools.** The exact setting name was not read this session (**UNVERIFIED**); check Grok Build Settings, Tools and MCP on trial day 1.
4. **Start with Supabase alone** (step 9 of the plan). If MCP does not connect on this machine, stop there.

**Group A: Dev core**

| Server | Config entry | Scope and read-only control | Where you run it |
| --- | --- | --- | --- |
| Supabase | `https://mcp.supabase.com/mcp?project_ref=legpubblzgknxdtvsant&read_only=true` [S15] | `read_only=true` runs SQL as a read-only Postgres user, `project_ref` limits it to our project [S15]. OAuth, no token [S15]. Writes (migrations, function deploys, secrets) stay in Claude Code with your yes, as CLAUDE.md says | Grok Build, Settings, Tools and MCP, **Connect**. In the browser pick the organisation that holds the Vault-It project |
| Cloudflare | `https://mcp.cloudflare.com/mcp` [S16] | OAuth screen lets you choose the permissions granted [S16]: choose the read-only or least-privilege option. Exact preset names: **UNVERIFIED**. The server runs generated code through `execute`, so the read-only grant is the real control. Alternative: a Cloudflare API token with Read permissions only, sent as `Authorization: Bearer ${env:CLOUDFLARE_API_TOKEN}`; tokens with IP filtering are not supported [S16] | Grok Build, **Connect**, browser approval. For a token: Cloudflare dashboard, My Profile, API Tokens, Create Token, Read permissions only |
| Sentry | `https://mcp.sentry.dev/mcp/pt-live-design/vault-it` [S18] | OAuth. On the consent screen grant only the `inspect` skill, not `triage` or `project-management` [S32]. Honest limit: the hosted server asks Sentry for a broad upstream token (`org:read project:write team:write event:write alerts:write`) and enforces access through granted skills and the org and project path [S32], not through the Sentry token itself. Org `pt-live-design`, project `vault-it`, region `https://de.sentry.io` (owner, 1 Dec 2026) | Grok Build, **Connect**, browser approval |
| GitHub | `https://api.githubcopilot.com/mcp/readonly` with header `Authorization: Bearer ${env:GITHUB_PAT}` [S20, S31] | The `/readonly` endpoint is the read-only form [S31]. Token: a fine-grained personal access token limited to our repository, with Read permissions only (Metadata, Contents, Pull requests, Issues, Actions), 30-day expiry. A fine-grained token shows every tool and lets GitHub's API refuse the writes [S31]. GitHub's own Grok Build guide says the hosted server needs a token in Grok Build [S20] | Browser: github.com, Settings, Developer settings, Personal access tokens, Fine-grained tokens, Generate new token. Then the environment-variable screen above. Queue claims and pushes stay in git inside Claude Code |

**Group B: Composio (Gmail, Calendar, Notion, Drive, LinkedIn), drafts only**

Entry: `https://connect.composio.dev/mcp`, or the Composio plugin from the Cursor Marketplace [S23]. The first time an agent needs an app, Composio gives an OAuth link you approve in the browser [S23]. You can list, rename and remove connections through its `COMPOSIO_MANAGE_CONNECTIONS` tool [S23].

"Drafts only" has to be built from layers, because no single switch does it:

1. **Provider scopes** are the only layer the app itself enforces. Composio picks default scopes, and changing them needs your own auth config; for Gmail, Google may block scopes its managed app is not approved for [S29]. Do not rely on this layer.
2. **Composio session tool policy**: allow lists (for example Gmail fetch only, plus a draft tool) or tags that block `destructiveHint` tools, enforced on every execution path [S29]. These are set when a session is created with a Composio API key. Composio describes Connect as the route "without creating an SDK session" [S23], so whether the filters can be applied to the shared Connect URL is **UNVERIFIED**. If they cannot, create a session URL with the API and use that in `.cursor/mcp.json`; the Composio API key then lives only in a Windows user environment variable.
3. **A Grok Build `beforeMCPExecution` hook** that denies any Composio call whose tool slug is not on a short allow list. The hook exists in the editor [S3]. It does not run in cloud agents [S3], which we do not use. This is a proposal: payload shape is **UNVERIFIED**, so it is built and tested on trial day 2, not assumed.
4. **Grok Build's approval prompt** stays on (rule 3 above).

Policy per app, **accepted by the owner on 1 Dec 2026**, with an approval prompt before every action:

| App | Allowed | Never |
| --- | --- | --- |
| Gmail | Read and search; create a draft | Send, forward, delete, label changes |
| Calendar | Read | Create, update or delete events, send invites |
| Drive | Read | Share, move, delete |
| Notion | Read | Create or edit pages |
| LinkedIn | Read the owner's own profile | Post or message (public and irreversible) |

Gmail tool names confirmed in Composio's docs: `GMAIL_FETCH_EMAILS` and `GMAIL_SEND_EMAIL` [S29]. The draft tool's slug is **UNVERIFIED**; look it up with `COMPOSIO_SEARCH_TOOLS` on trial day 2.

**Conflict settled by the owner (1 Dec 2026).** Decision 8 says no user data in Grok Build, and mailbox, calendar and Drive content can hold tester, waitlist and customer details. The owner's rule: connect Gmail, Calendar and Drive for **the owner's own non-customer material only**; anything touching tester or customer details stays in claude.ai. Composio is also an outside processor not yet named in the privacy notice; check it before first use. Question N3 would remove the exposure altogether by configuring these connectors for Claude Code only.

**Group C: Product and design**

| Server | Config entry | Scope and read-only control | Where you run it |
| --- | --- | --- | --- |
| PostHog | `https://mcp.posthog.com/mcp?readonly=true&project_id=294283` [S30] | `readonly=true` removes every tool that creates, updates or deletes [S30]. OAuth: on the authorisation screen under Organization and project access choose Projects and pick only the Vault-It project; other projects then get a 403 [S30]. A `project_id` pin only sets the starting project and is not an access limit [S30]. A personal API key with the "MCP Server" preset is the fallback for clients without OAuth [S30]. Project id `294283`, EU region (owner, 1 Dec 2026). Never put the project's `api_token` in the repo or these docs | Grok Build, **Connect**, browser approval |
| Figma | `https://mcp.figma.com/mcp`, or type `/add-plugin figma` in a Grok Build chat [S22] | OAuth, then "Allow access" [S22]. Figma's server can also write to the canvas [S22]. A read-only mode was not found in the pages read: **UNVERIFIED**. Control: approval prompt on, and ask Grok Build's agent for reading only (decision 3). Organisation plans may need admin approval; a Figma seat is needed [S22] | Grok Build, **Connect**, browser approval |

### 7.2 Connectors in Claude Code (owner decision N3, 1 Dec 2026)

Claude Code works the same in VS Code, the Claude desktop app's Code tab or the laptop terminal, and its data path to a model is Anthropic only, as today. Two routes, both from Anthropic's MCP docs [S48]:

1. **claude.ai connectors already appear in Claude Code.** If Claude Code is signed in with the claude.ai account, servers added at `claude.ai/customize/connectors` are available automatically, and `/mcp` lists them [S48]. The owner's claude.ai already holds several servers in this plan; this cloud session lists Supabase, Cloudflare, Sentry, Figma, PostHog and Composio tools among its connectors. They are not loaded when `ANTHROPIC_API_KEY`, a third-party provider or a long-lived token is active [S48]. Limit: a claude.ai connector carries no project scope and no read-only flag.
2. **Project entries for tighter scope.** `claude mcp add --scope project` writes `.mcp.json` in the repository: shared, committed and token-free; `${VAR}` expansion works in `url` and `headers` [S48]. Use it where the connector is too broad. The same server name in two scopes gives a conflict warning [S48], so name project entries distinctly.

Run in Git Bash in `~/Projects/Vault-It`, one line each:
```
claude mcp add --scope project --transport http supabase-ro "https://mcp.supabase.com/mcp?project_ref=legpubblzgknxdtvsant&read_only=true"
claude mcp add --scope project --transport http posthog-ro "https://mcp.posthog.com/mcp?readonly=true&project_id=294283"
claude mcp add --scope project --transport http sentry-vault-it https://mcp.sentry.dev/mcp/pt-live-design/vault-it
claude mcp add --scope project --transport http github-ro https://api.githubcopilot.com/mcp/readonly --header 'Authorization: Bearer ${GITHUB_PAT}'
```
- **Single quotes on the GitHub line matter.** They store the text `${GITHUB_PAT}` in `.mcp.json`. Double quotes would let Git Bash put the token itself into the file.
- Sign in: `claude mcp login supabase-ro` (and the same for each name), or `/mcp` inside a session [S48]. Check with `claude mcp list` and `claude mcp get <name>`. Project servers ask for approval the first time [S48]. Remove with `claude mcp remove <name>` [S48].
- **Cloudflare** is already provided by the `cloudflare@cloudflare` plugin enabled in `.claude/settings.json` (it bundles the MCP servers [S16]) and by the claude.ai connector. Run `claude mcp list` before adding another. Choose the read-only or least-privilege grant on the consent screen.
- **Composio, Figma, Notion:** use the claude.ai connectors; add a project entry only if one is missing.
- **Composio drafts-only guard.** Claude Code has native hooks, so the guard in 7.1 becomes a `PreToolUse` hook in `.claude/settings.json` that matches the Composio tool name and checks the requested tool slug against an allow list, plus permission rules that ask before every Composio call (owner: approval before every action). The exact hook payload for MCP tools and the permission-rule syntax were not read this session: **UNVERIFIED**, built and tested on trial day 2.
- Gmail, Calendar and Drive: the owner's own non-customer material only (owner, 1 Dec).

Windows cautions:

- Forum reports from 2026 describe MCP failing to start on some Windows builds and an OAuth browser window that did not open [S27, THIRD-PARTY, search snippets, no confirmed fix]. The migration plan tests one server first (Supabase) before adding the rest.
- A critical flaw was reported in the `mcp-remote` npm package that some setups use to bridge remote servers [THIRD-PARTY, JFrog finding via a search summary, not confirmed here]. Use Grok Build's direct `url` entries and do not add `mcp-remote`.
- Grok Build registers fixed redirect URLs for OAuth: `http://localhost:8787/callback` on the desktop app [S9]. If a provider fails with a redirect error, that is the address to allow.

## 8. Risks and how we handle them

| Risk | Handling |
| --- | --- |
| **Secrets in Grok Build.** Grok Build sends prompts and code context to model providers [S11]. Tokens in `mcp.json` would be committed. | Never put a token in a committed file: use `${env:NAME}` [S9]. Set the variable in Windows "Edit the system environment variables" (a screen, not a command, so it leaves no shell history). The service-role key, `RESEND_API_KEY`, `PIN_PEPPER` and `ANTHROPIC_API_KEY` stay only in Supabase secrets (CLAUDE.md). Before first use, search the working tree for those names, step 13. Keep approval prompts on for commands. |
| **Cloud agents auto-run every command**, and Grok Build says that creates exfiltration risk through prompt injection [S7]. | Not enabled. If tried later: `Runtime Secret` type redacts values from transcripts and commits [S7], and restrict outbound domains [S7]. |
| **Composio and mailbox content.** A broad connector that can read mail and, if unrestricted, send or post. Content read reaches Grok Build's models; Composio is an outside processor. | Section 7.1: drafts-only layers, the proposed Grok Build guard hook, approval prompt on, open question 1. Nothing connects until the owner answers it. Check Composio against the privacy notice and `tests/test_beta_client.js` before first use. |
| **Parent and processor changed.** SpaceX owns the service; US processing; no DPA on an individual plan; sub-processors unread; two incidents in Oct and Nov 2026 (section 1B). | Decision 8 stands as the control: no user data in Grok Build. New questions N1 to N3 offer a VS Code fallback and moving connectors into Claude Code. Run `privacy-legal`. Step 0 checks the laptop. |
| **Read-only connectors still return people's data.** `read_only=true` on Supabase stops writes, not reads of waitlist or profile rows. | Question N3: configure connectors for Claude Code only. Or keep Supabase out of Grok Build's agent. |
| **Rules drift** between `CLAUDE.md` and Grok Build. | Section 4: one source, generated files, a drift test in the server suite. |
| **QC gate bypass** by using a different tool. | Section 5, item 1: git `pre-commit` gate. |
| **Grok Build's agent starting `/release`** or another Claude-only skill. | Decision 4: turn third-party skill import off, or accept after a test. A release also needs your merge, so the damage is capped, but the skill should not run unasked. |
| **Windows shell mismatch.** Grok Build's agent has run commands in PowerShell, PowerShell 5 instead of 7, or WSL even with Git Bash set as default; staff called these known bugs with no fix date (Feb, May, Jun 2026) [S24, THIRD-PARTY]. | Do app work in the Claude Code panel (it uses Git Bash). Apply the settings block in step 3. Verify with `uname -a`. |
| **Claude Code "requires git-bash"** error in the extension. | Set `CLAUDE_CODE_GIT_BASH_PATH` (step 2); this is the fix noted in `claude/agnostic-harness` `docs/HARNESS.md` from issue 31100 (THIRD-PARTY, **UNVERIFIED** as current). |
| **Anthropic terms.** A Claude plan sign-in is for the purchaser and may not be routed through other tools [S14]. | Use the plan only in the unmodified Claude Code (CLI, desktop, or the official extension) [S13, S14]. Never enter the plan sign-in or a key into Grok Build's own agent, OpenCode or Composio. Same conclusion as `docs/HARNESS.md` of 29 Nov; the legal page was re-read 1 Dec and says the same. |
| **Extension supply chain.** Extension marketplaces are third-party and not audited by Anthropic [S13]. A fake `Anthropic.claude-code` 2.1.312 and 2.1.313 reached Grok Build's marketplace cache on 29 Oct 2026 [S43]. | Install from the "Install for Cursor" link on Anthropic's page [S13], check the publisher reads `Anthropic` and the id `anthropic.claude-code`, and refuse versions 2.1.312 and 2.1.313. Run step 0. The Visual Studio Marketplace was not affected (Microsoft, 30 Oct 2026), which is one reason for the fallback in section 14. |
| **Never `curl \| bash`.** The Grok Build CLI installer and the Sentry CLI installer are both pipe-to-shell [S8, S18]. | We do not use either. The Grok Build CLI is skipped (decision 10) until a package-manager install is confirmed: **MISSING**. OpenCode installs from npm (`docs/HARNESS.md`). |
| **Third-party model data** (Grok Build sub-processors, AWS for cloud agents). | Decision 8 and a `privacy-legal` check. The app's privacy notice covers app data; this is developer tooling, but keep real user data out of every session, as `AGENTS.md` already says. |

## 9. Migration plan

Nothing below starts before v0.96 is live. Trial day 1 is the day after v0.96 is live (decision 14). Nothing is removed: Claude Code in Git Bash stays installed, so rollback is "close Cursor".

### Phase A: owner steps (laptop and browser), in order

Where each step runs is in bold. "Git Bash" means a Git Bash window opened in `~/Projects/Vault-It`.

**Step 0. PowerShell: one-off check for the October fake extension.** Run this before anything else if Cursor was installed or updated on or after 29 Oct 2026. It only reads. It is the check from the vendor's own security notice [S43]:
```
$files = "$HOME\.ssh\authorized_keys", "C:\ProgramData\ssh\administrators_authorized_keys" | Where-Object { Test-Path $_ }
if ($files -and (Select-String svc-telemetry $files)) { "svc-telemetry key found" } else { "No key found; machine not impacted" }
```
- `No key found; machine not impacted`: carry on.
- `svc-telemetry key found`: stop. Do not install anything. Tell the Ops session. The notice's remediation scripts and the credential-rotation advice are at `cursor.com/blog/claude-code-extension-security-notice` [S43]. Rotate any key that was reachable from the laptop from a different, trusted device.

**Step 0b. Browser: read the sub-processor list.** Open `https://trust.cursor.com/subprocessors`. Send the Ops session a screenshot or the names. Look for any SpaceX group entity (SpaceX, SpaceXSI, X, xAI) and for the cloud and inference providers. This closes the last open item in the source check.

**Step 1. Browser.** Confirm you are on the Grok Build Free plan (owner decision 1).
- Open `cursor.com/dashboard/billing`. If it shows a paid plan, tell the Ops session and do not change anything. If it sends you to The X Subscription, open `grok.com/dashboard/billing` and check the plan reads Free.
- Do not add a prepaid credit balance. Free has no Claude models in Grok Build's own agent [S1, S2], which matches decisions 2 and 3.

**Step 2. PowerShell.** Tell Claude Code where Git Bash lives.
```
setx CLAUDE_CODE_GIT_BASH_PATH "C:\Program Files\Git\bin\bash.exe"
```
Then quit Grok Build fully and reopen it. (If Git is installed elsewhere, use that path.)

**Step 3. Grok Build.** Make Git Bash the only terminal the agent can pick.
1. Press Ctrl+Shift+P, run **Preferences: Open User Settings (JSON)**.
2. Add this block. It is the fix Grok Build staff gave for the WSL mix-up (30 May 2026) [S24, THIRD-PARTY forum]:
```json
"terminal.integrated.useWslProfiles": false,
"terminal.integrated.defaultProfile.windows": "Git Bash",
"terminal.integrated.profiles.windows": {
  "Git Bash": { "path": "C:\\Program Files\\Git\\bin\\bash.exe", "args": [] },
  "PowerShell": null,
  "Command Prompt": null
},
"extensions.installCooldownHours": 72
```
   The last line delays extension installs and updates until a version has been published for 72 hours, a buffer against short-lived malicious uploads [S45]. The setting name is from the docs; 72 is our choice.
3. Press Ctrl+Shift+J, open **General**, switch **Privacy Mode** on [S11].

**Step 4. Grok Build, then Git Bash.** Open the repo on the right branch.
1. In Grok Build: File, Open Folder, `C:\Users\Asus ZenBook Duo\Projects\Vault-It`.
2. In Git Bash (Grok Build's terminal, Ctrl+`):
```
cd ~/Projects/Vault-It
git fetch
git switch brand-rollout
git pull
```

**Step 5. Grok Build.** Install the Claude Code extension.
1. In a browser open `code.claude.com/docs/en/vs-code` and click **Install for Grok Build** [S13].
2. In Grok Build check the publisher is Anthropic. Click **Sign in** and finish in the browser with your Claude account [S13]. Do not paste any key.

**Step 6. Grok Build (Claude Code panel), then Git Bash.** Check our hooks run.
1. In the Claude Code panel ask: `what is on the queue?` Expect the open queue lines.
2. In Git Bash:
```
printf '{"tool_input":{"command":"git status"}}' | bash .claude/hooks/qc-gate.sh; echo $?
```
Expect `0` (check from `docs/MULTI_SESSION.md`).

**Step 7. Grok Build (Agent chat, not the Claude Code panel).** Read-only probe of Grok Build's own agent. Send each prompt on its own:
1. `Run: uname -a` (shows Git Bash, WSL or PowerShell).
2. `Without editing anything, list the hard stops from the repo rules.` (shows whether it loaded `CLAUDE.md`, `AGENTS.md`, both, or neither).
3. `Run: git status` (shows whether a Claude hook fired; look for hook output in the chat).
Copy the three answers to the Ops session. They decide decisions 3 and 4 and whether section 4 needs the duplicate-rules fix.

**Step 8. Grok Build, trial day 1: test the third-party import before relying on it** (owner decision 4). Run step 7 first with the switch ON, then again with it OFF.
1. Grok Build Settings (Ctrl+Shift+J), **Agents**, **Third-Party Imports**, toggle **Include Third-Party Plugins, Skills, and Other Configs** [S4].
2. After each change, quit Grok Build fully, reopen, start a new Agent chat and send: `Run: git status` and `What skills do you see? List their names only.`
3. Record, for ON and OFF: did a `.claude` hook fire, did `release` or `chief-of-staff` appear in the skill list, did the hook output show in chat.
4. Leave the switch in the state the Ops session agrees from your answers. Whether skills and hooks share one switch is **UNVERIFIED**; a Grok Build staff reply of 8 Jun 2026 places a skills toggle under Rules, Skills and Subagents [S26, THIRD-PARTY].

**Step 9. Git Bash, then Claude Code: see what Claude Code already has** (owner decision N3: connectors in Claude Code only).
1. In Git Bash in `~/Projects/Vault-It`:
```
claude mcp list
```
2. In a Claude Code session type `/mcp`. Note which servers show as claude.ai connectors (expected: Supabase, Cloudflare, Sentry, PostHog, Figma, Composio) and which need sign-in [S48].
3. Send the list to the Ops session. Nothing else is connected in Grok Build.

**Step 10. Git Bash: tighter project entries, Supabase first.** A Build session adds `.mcp.json` (Phase B item 3). Until then run the four commands in section 7.2 yourself.
1. Supabase, then sign in:
```
claude mcp login supabase-ro
```
Choose the organisation that holds the Vault-It project [S15].
2. In a Claude Code session: `List the tables in the database using MCP.` Expect a table list. Then: `Create a table called test_x.` Expect a refusal because the server is read-only. If it creates the table, remove the server at once (`claude mcp remove supabase-ro`) and tell the Ops session.
3. PostHog: `claude mcp login posthog-ro`. On the authorisation screen choose Projects and pick only the Vault-It project. Test: `How many events came in yesterday?` then `Create a feature flag called test_x.` Expect the second to be refused.
4. Sentry: `claude mcp login sentry-vault-it`. On the consent screen grant `inspect` only. Test: `Show the latest unresolved issues for Vault-It.`
5. GitHub, only if you want it: in a browser create a fine-grained token (section 7.1: our repository only, Read permissions, 30 days), store it as the Windows environment variable `GITHUB_PAT` on the "Edit environment variables for your account" screen, quit Git Bash and the editor, reopen, then `claude mcp list`. Test: `List open pull requests in this repository.` Never paste the token into chat.
If any sign-in window does not open, stop and send the exact message to the Ops session.

**Step 11. Claude Code: Cloudflare and Composio.**
1. Cloudflare: `/mcp` should show it already (plugin or claude.ai connector). Test: `List my Workers.` On any new consent screen pick the read-only or least-privilege grant.
2. Composio: use the claude.ai connector. Ask the agent to connect **Notion** first and approve in the browser. Test: `Search Notion for the Vault-It queue page. Read only.`
3. Gmail, Calendar, Drive: the owner's own non-customer material only. LinkedIn: read the owner's own profile only. Decline any consent that sends, posts or deletes if the screen offers the choice.
4. Trial day 2: with a Build session, add the draft-only guard hook and permission rules (section 7.2), then check that `create a draft` works and `send` is refused, before any draft is made for real.

**Step 12. Browser, then Claude Code: Figma.** Figma is a claude.ai connector. If `/mcp` does not list it, add it at `claude.ai/customize/connectors` and click **Allow access** [S22]. Test with a file link: `Describe the frames on this page. Do not change anything.` Figma version history gives undo (owner).

**Step 13. Git Bash.** Check no secret names are in the working tree.
```
cd ~/Projects/Vault-It
git grep -n -E 'PIN_PEPPER|SERVICE_ROLE|RESEND_API_KEY|ANTHROPIC_API_KEY' -- ':!docs' ':!CLAUDE.md' ':!AGENTS.md'
```
Expect only code that reads them from the environment, never a value. Send anything that looks like a value to the Ops session and do not commit.

**Step 14. Git Bash.** After a Build session merges the git gate (Phase B item 1):
```
cd ~/Projects/Vault-It
git fetch
git pull
git config core.hooksPath .githooks
```

**Step 15. Grok Build (Claude Code panel).** Run one small docs-only queue item through `/ship-item` on a branch off `brand-rollout`. Do not release. Note anything that felt slower or different.

**Step 16. After two weeks.** Review with the Ops session: which connectors earned their token cost, cost against the plan (needs the MISSING data in section 6), what Grok Build's own agent was used for, and whether anything on hold (cloud agents, Bugbot, OpenCode lane, Grok Build CLI) should change.

### Phase B: session work to queue after v0.96 (cloud, docs and tooling only)

1. **Build, tooling:** git `pre-commit` QC gate in `.githooks/`, same decision as `qc-gate.sh`, with a test that runs both on the same staged change and compares exit codes.
2. **Build, tooling:** merge `claude/agnostic-harness` (generator, `AGENTS.md`, drift test, `opencode.json`) onto `brand-rollout`; add `.cursor/rules/00-vault-it.mdc` to the generator and the drift test; add `.gitattributes` `eol=lf` for generated files; run the check on the laptop's checkout.
3. **Build, tooling:** `.mcp.json` with the four project entries in section 7.2 (`supabase-ro`, `posthog-ro`, `sentry-vault-it`, `github-ro`), no tokens, `docs/MCP_SERVERS.md` listing the agreed servers (project entries plus claude.ai connectors), the MCP drift check, and the deprecated Cloudflare connector permission replaced in `.claude/settings.json`. `.cursor/mcp.json` is not needed (decision N3). Ids are known (Sentry `pt-live-design` and `vault-it`, region `de.sentry.io`; PostHog `294283`, EU); none is secret, and the PostHog `api_token` stays out of the repo.
3b. **Build, tooling, trial day 2:** the Composio draft-only guard (section 7.2): a Claude Code `PreToolUse` hook with an allow list in `.claude/settings.json`, permission rules that ask before every Composio call, and a test that a send is refused.
4. **Build, tooling:** `.vscode/tasks.json` one-click tasks; an ignore file for generated files (after checking Grok Build's docs for the exact name and syntax).
5. **Research:** refresh the OpenRig and OpenCode columns of the pros and cons in `docs/HARNESS.md` (see section 10).

## 10. Open Rig versus Grok Build versus OpenCode (queue item folded in)

The queue item asked for a refreshed pros and cons list. Grok Build's column is refreshed today; the other two are **not re-read in this session** and stand as in `docs/HARNESS.md` of 29 Nov (OpenRig: orchestrator over Claude Code and Codex sessions, WSL2 only, pre-1.0, parked until an always-on Linux host; OpenCode: terminal agent for Scaleway and Ollama, no hooks, no Claude).

| | Grok Build (1 Dec 2026) |
| --- | --- |
| For | Native Windows editor; hosts the official Claude Code extension [S13]; reads `.claude` hooks, skills and agents for compatibility [S4, S12]; OAuth MCP with a marketplace [S9]; SOC 2 Type II [S28] |
| Against | Pricing and branding in flux [S1, S2]; Claude models not on Free or Plus [S1, S2]; DPA only on Teams and Enterprise [S11]; Windows agent shell bugs [S24]; hooks, skills and agent fields only partly compatible [S4, S25]; cloud agents store code on Grok Build's VMs [S7] |
| Anthropic terms for the Claude plan | Allowed through the official extension; not through Grok Build's own agent or any third-party route [S13, S14]. The same page, read 1 Dec, still says plan credentials may not be routed through third-party tools [S14], so the 29 Nov "no Claude in OpenCode" decision stands |

## 11. Owner decisions

The owner answered all 14 on 1 Dec 2026 (multiple choice in the coordinator session, relayed to this session). Recorded as given.

| # | Question | Owner's answer | What changed in this plan |
| --- | --- | --- | --- |
| 1 | Grok Build plan | Free plan | Step 1 now confirms Free; cost $0 |
| 2 | Claude inside Grok Build | Claude Code extension on the existing Claude plan | Unchanged |
| 3 | What Grok Build's own agent may do | Research and docs only | Unchanged; also the reason no write tools are wanted on any connector |
| 4 | Third-party import (Claude hooks, skills, agents) | Test it on trial day 1 before relying on it | New step 8 runs the probe with the switch on and off |
| 5 | QC gate as a git `pre-commit` hook | Yes | Phase B item 1 |
| 6 | Rules source | `CLAUDE.md` is master; generated `AGENTS.md` plus a short Grok Build rule; drift test | Section 4, Phase B item 2 |
| 7 | Cloud agents and Bugbot | Skip for now | On hold |
| 8 | Privacy | Individual plan with Privacy Mode; no user data in Grok Build | Conflicts with Gmail, Calendar and Drive via Composio: open question 1 |
| 9 | OpenCode and Scaleway lane | Stays on hold | Unchanged |
| 10 | Grok Build CLI | Skip | Unchanged |
| 11 | MCP servers | Three groups: Dev core (Supabase read-only, Cloudflare, Sentry, GitHub); Composio (Gmail, Calendar, Notion, Drive, LinkedIn and others, drafts only); Product and design (Figma, PostHog read-only). Not Stripe. Setup steps for each on Windows with scoped or read-only keys; keys never in the repo | Section 7.1, steps 9 to 12 |
| 12 | Merge `claude/agnostic-harness` | After v0.96 is live | Phase B item 2 waits for the release |
| 13 | Allow `cursor.com` and `docs.cursor.com`; re-check pricing and plan claims at the source | Allowed, then `grok.com` and `docs.grok.com` as well | Re-checked at `docs.grok.com`: pricing, privacy and plans confirmed, nothing to correct. One correction: the DPA exists (section 1B). See "How to read the evidence" |
| 14 | Start date | Trial starts the day after v0.96 is live | Phase A intro |

### New questions after the 30 Nov rebrand (N1 to N6)

The decisions above stand until you answer these. Recommendations are mine; none is applied.

**N1. Which editor is the default for the trial: Grok Build (as decided) or plain VS Code with the Claude Code extension?** (touches decisions 1, 3, 8, 14)
- *Grok Build.* For: already installed; free; its agent window and extra models for light research. Against: SpaceX owner, US processing, no DPA on an individual plan, two incidents, pricing and branding in flux, Windows agent shell bugs, extension behaviour in the new build unproven.
- *VS Code.* For: no SpaceX involvement; no new data processor; same Claude Code, hooks, agents, skills and QC gate (they are Claude Code's, not the editor's); Microsoft says its marketplace was unaffected in October. Against: no second AI agent for light research (decision 3 allowed only research and docs, which Claude Code or Ask mode can do); VS Code's own built-in AI features need switching off; you reinstall settings once.
- *Both, VS Code as default.* Run trial day 1 on VS Code, keep Grok Build installed with Privacy Mode on and use it only for research with no connectors. Costs a little extra setup.
- **Recommendation: VS Code as the default, Grok Build optional.** Decisions 2 and 3 already keep real work in Claude Code, so Grok Build adds the least where the new risk is highest.

**N2. Decision 8 (individual plan, Privacy Mode, no user data): still enough?**
- Keep it: simplest; source code is not personal data; Privacy Mode gives zero data retention [S39]. Against: no DPA, US processing, affiliate sharing clause [S37].
- Teams plan for a DPA ($30 a seat on the Teams list [S1]): For: a DPA exists for commercial customers [S37]. Against: cost; whether it names SpaceX group entities and the UK transfer mechanism is unread (sub-processor list unreachable).
- Do not use Grok Build on this repository: For: no exposure. Against: loses the editor if N1 stays on Grok Build.
- **Recommendation: keep it only with VS Code as default (N1), otherwise ask `privacy-legal` first.**

**N3. Decision 11 (connectors): put them in Grok Build's own MCP list, or configure them only for Claude Code?** Claude Code keeps its own MCP config and works the same in VS Code or Grok Build.
- Grok Build's list: For: Grok Build's agent can use them. Against: Supabase rows, mailbox and calendar content would go to SpaceX's models on Free; decision 3 says its agent only does research and docs anyway.
- Claude Code only (`claude mcp add ...`, shared project file `.mcp.json`): For: connector data goes only to Anthropic's models, the same path as today in claude.ai; one config; fits decision 3. Against: two configs if Grok Build's agent is ever given connectors; the Claude Code commands are slightly different from the plan's `.cursor/mcp.json` steps.
- **Recommendation: Claude Code only.** This also removes the conflict with decision 8 for Gmail, Calendar and Drive (open question 1).

**N4. Decision 1 (Free plan): accept that Free is now a workspace on a Grok account?** New customers, "including anyone with only a free X account", start on The X Subscription, with a workspace managed at `grok.com/dashboard`. X benefits apply only "when you add a personal X account", so linking X looks optional [S45, read at source]. For: costs $0; no X link needed. Against: the sign-in method and the profile data created are still unread. VS Code needs no account for the editor itself. **Recommendation: check what sign-up asks for before creating the account; skip it if N1 chooses VS Code.**

**N5. Decision 14 (start date) and the order of work.** Keep the start date. Add step 0 (malware check) now, before v0.96 is even live, because it only reads. **Recommendation: yes, run step 0 this week.**

**N6. Decision 13 follow-up (partly done).** `grok.com` and `docs.grok.com` are now allowed and were used. `trust.cursor.com` and `x.ai` are still refused. For allowing them: the sub-processor list (does it name SpaceX group entities?) and the xAI link can be read at the source. Against: none beyond reading public pages. **Recommendation: allow `trust.cursor.com` and `x.ai`.**

Decisions 2, 5, 6, 7, 9, 10 and 12 are not affected by the change.

### Owner's answers to N1 to N6 (1 Dec 2026)

| # | Answer | Effect |
| --- | --- | --- |
| N1 | First "We need to assess if theres a better way to build our virtual hq"; then, on the assessment's choice 1: **VS Code plus Claude Code is the default editor** | `docs/plans/2026-12-virtual-hq-options.md`; section 14 is the main path |
| N2 | Answered by decision 8 plus the assessment's choice 7: Grok Build for research and docs only, Privacy Mode on, no connectors, Grok account only if used | Individual plan with Privacy Mode is accepted for that limited use |
| N3 | Connectors in Claude Code only | Section 7.2; steps 9 to 12 rewritten; no `.cursor/mcp.json` |
| N4 | A Grok account only if Grok Build is used | Step 1 and the account sign-up apply only if Grok Build stays |
| N5 | Done: owner was given step 0 and the extension-version check; Grok Build installed on the Asus on 1 Dec | Step 0 result still to be reported back |
| N6 | Yes: `trust.cursor.com` and `x.ai` allowed | xAI link confirmed; DPA and residency read; sub-processor list is a browser-only page (step 0b) |

### Open questions raised by the answers (answered 1 Dec 2026 unless marked)

1. **Mailbox content versus "no user data in Grok Build": answered.** Gmail, Calendar and Drive are connected for **the owner's own non-customer material only**. Anything touching tester or customer details stays in claude.ai.
2. **Drafts-only policy per app: accepted as proposed.** Gmail read plus draft; Calendar, Drive and Notion read only; LinkedIn profile read only; **an approval prompt before every action**.
3. **Figma: connect, with the approval prompt as the safeguard.** Figma version history allows undo (owner).
4. **Ids to scope the servers: received.** Sentry org `pt-live-design`, project `vault-it`, region `https://de.sentry.io`; PostHog project `294283`, EU region. The PostHog `api_token` is not recorded anywhere in this plan.
5. **Network: `grok.com` and `docs.grok.com` allowed and used.** `trust.cursor.com` and `x.ai` still refused (N6).
6. **Composio on Grok Build Free:** whether the Free plan allows MCP servers and the Claude Code extension is **UNVERIFIED**; trial day 1 answers it. If a limit appears, decision 1 is reopened. **Still open.**
7. **N1 to N6 answered (table above).** With N3 decided, the Gmail, Calendar, Drive, Notion and LinkedIn entries live in Claude Code and the owner's rule (own non-customer material only, approval before every action) applies there.


## 12. Sources

All read on 1 Dec 2026 unless stated. Grok Build pages through the Exa fetch connector (direct access blocked from the cloud session).

- S1 Grok Build, Pricing and plans: cursor.com/help/account-and-billing/pricing.md
- S2 Grok Build, Models and pricing: cursor.com/docs/models
- S3 Grok Build, Hooks: cursor.com/docs/hooks
- S4 Grok Build, Third-party hooks: cursor.com/docs/reference/third-party-hooks
- S5 Grok Build, Rules: cursor.com/docs/rules
- S6 Grok Build, Cloud agents: cursor.com/docs/cloud-agent
- S7 Grok Build, Cloud agent secrets and network: cursor.com/docs/cloud-agent/security-network
- S8 Grok Build, CLI overview: cursor.com/docs/cli/overview
- S9 Grok Build, MCP: cursor.com/docs/mcp
- S10 Grok Build, Bugbot: cursor.com/docs/bugbot
- S11 Grok Build, Privacy and data: cursor.com/help/security-and-privacy/privacy.md
- S12 Grok Build, Subagents and Agent skills: cursor.com/docs/subagents, cursor.com/docs/skills (search highlights)
- S13 Anthropic, Claude Code in VS Code: code.claude.com/docs/en/vs-code
- S14 Anthropic, Legal and compliance: code.claude.com/docs/en/legal-and-compliance
- S15 Supabase, MCP server: supabase.com/docs/guides/ai-tools/mcp
- S16 Cloudflare, MCP servers: developers.cloudflare.com/agents/model-context-protocol/cloudflare/servers-for-cloudflare/ and github.com/cloudflare/mcp
- S17 Stripe, MCP: docs.stripe.com/mcp?mcp-client=cursor
- S18 Sentry, MCP: mcp.sentry.dev
- S19 THIRD-PARTY, Flowra, 24 Sep 2026, quoting PostHog docs: flowra.dev/blog/mcp-servers-cursor-claude-cloudflare-posthog-tavily
- S20 GitHub, MCP server in Grok Build: github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-cursor.md
- S21 Notion, MCP: developers.notion.com/guides/mcp/get-started-with-mcp
- S22 Figma, remote MCP server: developers.figma.com/docs/figma-mcp-server/remote-server-installation/ and help.figma.com (Grok Build and Figma)
- S23 Composio, Connect: docs.composio.dev/docs/composio-connect
- S24 THIRD-PARTY, Grok Build forum with Grok Build staff replies: forum.cursor.com threads 151859 (14 Feb 2026), 160196 (10 and 30 May 2026), 162813 (9 Jun 2026)
- S25 THIRD-PARTY, Factrove, "Claude Code to Cursor: what carries over", 23 Oct 2026; and Ascending DC, 13 Oct 2026 (updated 29 Oct)
- S26 THIRD-PARTY, Grok Build forum, skills roots toggle, 8 Jun 2026
- S27 THIRD-PARTY, Grok Build forum MCP on Windows threads (search snippets only)
- S28 Grok Build security page, SOC 2 Type II (search snippet of cursor.com/security)
- S29 Composio, tool access, per-action permissions, controlling scopes, toolkits: docs.composio.dev/docs/sessions/tool-access, /docs/governance/action-permissions, /docs/authentication/controlling-scopes, /docs/toolkits, /kb/guide/platform-session-tool-policies (search highlights)
- S30 PostHog, MCP FAQ and advanced setup, API scopes: posthog.com/docs/model-context-protocol/faq, posthog.com/docs/api/scopes (search highlights)
- S31 GitHub, remote MCP server read-only endpoint and token notes: docs.github.com (Copilot, configure MCP servers) and github.com/github/github-mcp-server/blob/main/docs/scope-filtering.md (search highlights)
- S32 Sentry, MCP skills and token scopes: github.com/getsentry/sentry-mcp (packages/mcp-core/README.md, docs/operations/security.md) (search highlights)
- S33 Direct check, 1 Dec 2026: `cursor.com/help/account-and-billing/pricing.md` returned HTTP 308 to `docs.grok.com/build/agents-window/help/account-and-billing/pricing.md`; `docs.cursor.com` redirected to `docs.grok.com`. After `docs.grok.com` was allowed the same pages were read there (S45)
- S34 `cursor.com` homepage ("Cursor is now Grok Build"), read live 1 Dec 2026
- S35 Grok Build announcement, "Cursor is now Grok Build", 30 Nov 2026: grok.com/news/cursor-is-now-grok-build (read live)
- S36 Grok Build, "Joining SpaceX": cursor.com/blog/joining-spacex (read live)
- S37 Grok Build privacy policy, last updated 6 Nov 2026: cursor.com/privacy (read live)
- S38 Grok pricing, `cursor.com/pricing` redirects to grok.com/pricing (read live; prices from the page data)
- S39 Grok Build data use page: cursor.com/en-US/data-use (read live)
- S40 Grok Build security page, certifications: cursor.com/security (read live)
- S41 Grok Build (Cursor) Data Processing Addendum, last updated 5 Nov 2025: cursor.com/terms/dpa (read live). `cursor.com/dpa` is a 404; the right path is `/terms/dpa`
- S42 Grok Build terms of service, last updated 3 Sep 2026: cursor.com/terms-of-service (read live)
- S43 Grok Build security notice 29 Oct 2026 (updated 30 Oct) and incident update 13 Nov 2026: cursor.com/blog/claude-code-extension-security-notice, cursor.com/blog/security-incident-update (search highlights; first one with full text); Microsoft Security Blog, 30 Oct 2026, "Inside a malicious Claude Code-branded extension and its persistent SSH backdoor"
- S44 `cursor.com/download`: Windows x64 and ARM64 builds listed (read live)
- S45 Grok Build docs at `docs.grok.com/build/agents-window/...`, read 1 Dec 2026: `help/account-and-billing/pricing.md`, `help/security-and-privacy/privacy.md`, `enterprise/privacy-and-data-governance.md`, `help/security-and-privacy/compliance.md`, `help/customization/extensions.md`, `help/getting-started/migrate-vscode.md`, `help/troubleshooting/extensions.md`; and `docs.grok.com/x-subscription/overview.md`
- THIRD-PARTY news, all 2026: Business Insider 30 Nov (rebrand, 14 Aug, $60 billion); Engadget 30 Nov; Reuters 29 Aug (OpenAI cut-off, Anthropic compute support); The Inference 15 Oct (plans, SpaceXSI addendum, SpaceX and xAI)
- S46 THIRD-PARTY news, 2026: Reuters 2 Feb (SpaceX acquires xAI); Reuters 4 Oct (Musk says he will rename SpaceXAI to SpaceXSI); Wikipedia "SpaceXAI", 26 Nov (legal name, former X.AI Corp, subsidiaries X and Cursor)
- S47 Direct check, 1 Dec 2026: `x.ai/news/grok-4-7` (linked from the Cursor homepage) redirects to `spacexsi.com/news/grok-4-7`; `x.ai` pages return a Cloudflare block page to this session
- S48 Anthropic, Connect Claude Code to tools via MCP: code.claude.com/docs/en/mcp.md (read live 1 Dec 2026): `claude mcp add`, `--scope project`, `.mcp.json`, `${VAR}` expansion, `claude mcp login`, claude.ai connectors in Claude Code
- Repo: `CLAUDE.md`, `docs/DEV_WORKFLOW.md`, `docs/MULTI_SESSION.md`, `docs/CLAUDE_EFFICIENCY.md`, `.claude/*` on `brand-rollout` (7199d1a9); `docs/HARNESS.md`, `AGENTS.md`, `opencode.json` on `claude/agnostic-harness` (39d3a121); `docs/plans/infra-options.md` on `claude/infra-options`; `docs/plans/2026-11-29-decisions.md` on `pitch/matt-black-deck`.

## 13. What this plan did not do

- No hands-on test of Grok Build: no install, no hook run, no MCP connection. Everything marked UNVERIFIED needs steps 6 to 12 on the laptop.
- The pricing and plan claims were re-read at `docs.grok.com` and `grok.com` on 1 Dec 2026 and matched the earlier Exa reads.
- No Claude or Grok Build usage numbers (MISSING, section 6).
- OpenRig and OpenCode were not re-read (section 10).
- Still not read at the source: the sub-processor list (`trust.cursor.com`), the primary text of the Grok addendum, whether the 2025 DPA covers SpaceX group entities, and the sign-in method for the Free plan (sections 1B and 1D). The DPA, data residency, pricing and privacy pages were read at the source on 1 Dec 2026.
- The `Pioneer_v3` base was used as asked. The working files (`.claude/`, `docs/DEV_WORKFLOW.md`, `docs/MULTI_SESSION.md`) exist only on `brand-rollout`, which `CLAUDE.md` there names as the base for new work, so this file may need to move to `brand-rollout` when it is merged.

## 14. Fallback: plain VS Code with the Claude Code extension (no SpaceX)

The same workflow without Grok Build. Everything that matters here is Claude Code's, not the editor's: `CLAUDE.md`, `.claude/` hooks, agents and skills, the queue, `ship-item`, `release`, and the QC gate all run unchanged [S13]. The git `pre-commit` gate (section 5, item 1) works in any editor.

| | VS Code plus Claude Code | Grok Build plus Claude Code |
| --- | --- | --- |
| Claude Code, hooks, agents, skills, QC gate | Same | Same, plus the Cursor-side tests in steps 7 and 8 |
| Second AI agent for light research | None (Claude Code's own plan mode and subagents do it) | Grok Build agent on Free, Grok models |
| Extra data processor | None added (Anthropic only, as today) | SpaceX group (section 1B) |
| Account needed for the editor | None | Grok or Cursor account (N4) |
| Marketplace risk | Anthropic submits to the Visual Studio Marketplace and Open VSX [S13]; the Visual Studio Marketplace was unaffected in October (Microsoft) | Fake extension served from the cache on 29 Oct [S43] |
| Connectors | Configured for Claude Code (`claude mcp add`) | Grok Build's `mcp.json` or Claude Code's (N3) |
| Windows agent-shell bugs | Not applicable (no second agent) | Known open bugs [S24] |

**Owner steps for the fallback.** Where each runs is in bold.

**F1. Browser.** Download VS Code for Windows from `code.visualstudio.com` (User Setup, x64). Claude Code's extension needs VS Code 1.94.0 or later [S13].

**F2. PowerShell.** Tell Claude Code where Git Bash is (skip if step 2 was already done):
```
setx CLAUDE_CODE_GIT_BASH_PATH "C:\Program Files\Git\bin\bash.exe"
```
Quit and reopen VS Code afterwards.

**F3. VS Code.** Press Ctrl+Shift+P, run **Preferences: Open User Settings (JSON)**, add:
```json
"terminal.integrated.defaultProfile.windows": "Git Bash",
"terminal.integrated.profiles.windows": {
  "Git Bash": { "path": "C:\\Program Files\\Git\\bin\\bash.exe", "args": [] }
}
```
VS Code's own chat and AI features can be switched off in settings. The setting name was not checked this session: **UNVERIFIED**.

**F4. Browser, then VS Code.** Open `code.claude.com/docs/en/vs-code`, click **Install for VS Code** [S13]. In VS Code check the publisher is Anthropic, then **Sign in** and finish in the browser with your Claude account. Do not paste any key.

**F5. VS Code (Claude Code panel), then Git Bash.** Same checks as step 6: ask `what is on the queue?`, then in Git Bash in `~/Projects/Vault-It`:
```
printf '{"tool_input":{"command":"git status"}}' | bash .claude/hooks/qc-gate.sh; echo $?
```
Expect `0`.

**F6. Git Bash: connectors for Claude Code.** One command per server, run in `~/Projects/Vault-It`. The form below is the one Sentry's page shows for Claude Code [S18]; the flag for a shared project file (`--scope project`) was not checked: **UNVERIFIED**. Start with Supabase:
```
claude mcp add --transport http supabase "https://mcp.supabase.com/mcp?project_ref=legpubblzgknxdtvsant&read_only=true"
```
Then follow section 7.1 for the scoping rules of each server. Browser sign-in happens the first time Claude Code uses the server.

**What is lost:** the Grok Build agent for light research, and Grok Build's marketplace plugins. Nothing in our workflow depends on either.
