# Virtual HQ options: editor, build lane, harness and visibility

Research and plan only. Written 1 Dec 2026 by a cloud Research session, on the same branch as `docs/plans/2026-12-cursor-workflow.md`. No app code, deploys, accounts, purchases, Supabase changes or secrets.

Owner's ask (1 Dec 2026), after the Grok Build (formerly Cursor) findings: "We need to assess if theres a better way to build our virtual hq." Scope given: editor (VS Code with Claude Code, Grok Build, others worth a look), claude.ai cloud sessions and our multi-session model, OpenCode and the agnostic harness, Agent HQ live status and visualiser, Venture Control and its overhaul, and anything newer.

Evidence tags [V1] and so on point to section 9. Dates are 1 Dec 2026 unless stated. **MISSING** means no data in the repo or on the vendor page. **UNVERIFIED** means I could not check it. Nothing is guessed.

**Owner's answers (1 Dec 2026): all seven choices in section 8 taken as recommended.** The owner's day-after-v0.96 checklist is `docs/plans/2026-12-day-after-v096-checklist.md`.

## 1. Recommendation: one setup

**A Claude-native HQ, with Grok Build optional and nothing else new.**

| Layer | Choice | Why in one line |
| --- | --- | --- |
| Editor | **VS Code plus the official Claude Code extension** (the Claude desktop app's Code tab is a drop-in alternative) | Same Claude Code, hooks, agents, skills and QC gate. No new data processor. Microsoft's marketplace was untouched in October [V12] |
| Build lane | **claude.ai cloud sessions as now, plus a two-week trial of Claude Projects** | Projects dispatches parallel cloud threads and shows which need you, which is the part of our HQ we were hand-building [V3] |
| Rules and harness | **`CLAUDE.md` stays master; generated `AGENTS.md` and drift test merged after v0.96; OpenCode, Scaleway and DigitalOcean stay parked** | Cheap insurance against lock-in without running a second stack |
| Visibility | **Venture Control v2 as the business board; Agent HQ status hooks finished (steps 1 and 2) and the laptop live layer (step 3) frozen for four weeks** | Keep what is built and cheap, stop before duplicating Anthropic's native features |
| Contract | **Switch off "improve Claude" training now; move to a Claude Team plan before any customer or tester personal data can reach a session** | Team is on commercial terms with a DPA, the UK Addendum and no training by default [V6, V7] |
| Grok Build | **Optional: research and docs only, Privacy Mode on, no connectors, a Grok account only if used** | Already installed; limited exposure while the processor facts in the Grok Build plan stand |

Cost, privacy, effort and what changes day to day are in sections 5 to 7. The short choice list for the owner is section 8.

## 2. What the HQ is today

| Piece | State | Where |
| --- | --- | --- |
| Build lane | claude.ai cloud sessions on `fetapit/vault-it`, phone-taskable, Linux like CI; laptop Claude Code in Git Bash; one item, one session, one branch (`docs/MULTI_SESSION.md`) | Live |
| Task truth | `docs/QUEUE.md` on `brand-rollout`, printed by `.claude/hooks/queue.sh` | Live |
| Guard rails | `ship-item`, `release`, `rollout-qc`, `qc-gate.sh`, agents and skills in `.claude/` | Live; QC gate is Claude Code only |
| Venture Control v1 | claude.ai artifact reading the queue | Live |
| Venture Control v2 | Worker plus D1 (EU) at `ventures.ptlive.design`, own private repo `FetaPit/venture-control`. Not done: Google Tasks sync, Cloudflare Access (link-key sign-in for now), queue and session feeds | Stage 1 built (queue, 29 Nov) |
| Agent HQ | `docs/agents/hq.html` reads `docs/agents/status.json` through the GitHub connector; `claude/hq-hooks` adds `hq-status.sh` and four hooks that write a status entry with no model tokens and no prompt text; status moves to branch `hq-status` | Built on `claude/hq-live` and `claude/hq-hooks`, not merged. Owner step pending: exclude `hq-status` from Workers Builds previews |
| Agnostic harness | `AGENTS.md` generated from `CLAUDE.md`, drift test, `opencode.json` (Scaleway and Ollama, no Claude) | On `claude/agnostic-harness`, not merged. OpenCode lane on hold (owner, 1 Dec) |
| Infra options | Scaleway, DigitalOcean runner, Lettermint | Research done; DigitalOcean "not yet" (owner, 29 Nov) |
| Editor | Grok Build installed on the Asus on 1 Dec | Trial not started |

## 3. What the market and the vendors now offer

**Claude Code itself has grown into most of an HQ** [V1, V2, V3, V4]. All from Anthropic's docs, read 1 Dec 2026:

| Feature | What it does | Status | Overlaps our |
| --- | --- | --- | --- |
| Desktop app, Code tab | Parallel sessions with Git isolation, pane layout, diff, terminal; Windows and Windows ARM64 builds [V4] | Released | Editor, session juggling |
| Projects | One ongoing conversation that starts parallel cloud threads sharing repositories, instructions and memory, and "shows you which ones need you". Threads run in the cloud, or on your computer through Remote Control [V3] | **Public beta**; Pro, Max, Ultra, Team, Enterprise; Pro and Max roll out gradually [V3] | Agent HQ "Waiting on you", hand-started sessions |
| Agent view (`claude agents`) | One screen to dispatch and monitor background sessions [V2] | Research preview [V2] | Agent HQ tower |
| Agent teams | A lead coordinates worker sessions with a shared task list [V2] | Experimental, off by default [V2] | Custom orchestration |
| Cross-session messaging | Sessions list and message each other, on this machine, another machine or in the cloud [V2] | Released; we already use it | Our session hand-offs |
| Remote Control | Steer a laptop session from the phone [V1] | Released | `docs/MULTI_SESSION.md` link |
| Cloud sessions | Anthropic-managed VMs; environments control network, variables and setup scripts [V5] | Released | Our build lane |
| Scheduled tasks, channels, GitHub Actions, Slack (Claude Tag) | Recurring runs, event push, `@claude` in PRs and Slack [V1] | Released | Stale-claim sweeps |
| claude.ai connectors in Claude Code | Connectors added in claude.ai appear in Claude Code automatically when signed in with the claude.ai account [V8] | Released | Our connector plan |

Limit worth stating: in every one of these the workers are Claude sessions; to involve another tool you expose it as an MCP server [V2]. None of them shows non-Claude agents, human tasks or business ventures. That gap is the only thing our own HQ pieces do that Anthropic's do not.

**Other options worth a look**

- **GitHub Agent HQ** (GitHub's name, not ours). Claude, Codex and Copilot run as agents inside github.com, GitHub Mobile and VS Code; you assign an issue or pull request to them and review the draft PR. Claude and Codex went into public preview on Copilot Pro+ ($39 a user a month) and Enterprise on 4 Feb 2026, and a changelog of 26 Feb 2026 widens them to Pro and Business; the current plans table lists the delegation row for Pro+ and Max only, so which plans have it today is **UNVERIFIED** [V9]. Each session uses credits and Actions minutes [V9]. Our hooks, QC gate and `CLAUDE.md` rules are not evidenced there: **UNVERIFIED**.
- **Zed** with Claude through the Agent Client Protocol. Claude runs as an external agent and "owns its own authentication and billing" [V10]. It wraps the Claude SDK [V10]; Anthropic says products built on the Agent SDK should use API keys, not Claude plan sign-in [V11]. So in Zed Claude would likely be pay-per-token: **UNVERIFIED legal reading**. Not recommended.
- **Grok Build** (formerly Cursor): see `docs/plans/2026-12-cursor-workflow.md`. Owned by SpaceX; US processing; no DPA on an individual plan; two incidents in Oct and Nov 2026.
- **OpenCode** with Scaleway and Ollama: still installs from npm; the docs now say "Windows package managers are not supported" and offer standalone binaries [V13]. This corrects `docs/HARNESS.md`, which listed Scoop and Chocolatey. Not re-assessed beyond that.
- **OpenRig**: not re-read; stands as parked in `docs/HARNESS.md`.

## 4. Options compared (whole setups)

| | A. Claude-native (recommended) | B. A plus Grok Build as default editor | C. GitHub-centred | D. Agnostic harness first |
| --- | --- | --- | --- | --- |
| Editor | VS Code or Claude desktop Code tab, with Claude Code | Grok Build with Claude Code extension | Any, agents run on GitHub | Grok Build or VS Code, plus OpenCode |
| Build lane | claude.ai cloud sessions, Projects trial | Same | GitHub Agent HQ sessions on issues and PRs | OpenCode on a VPS runner, Claude for app code |
| Guard rails | Unchanged (hooks, QC gate, queue) | Unchanged in Claude Code; Cursor-side tests needed | Unproven: **UNVERIFIED** | Not enforced in OpenCode |
| Data processors added | None (Anthropic as today) | SpaceX group | GitHub and Microsoft (already host the code) | Scaleway, a VPS provider |
| Extra monthly cost | $0 (Team plan optional, section 5) | $0 on Free | $39 per user (Pro+) [V9] | VPS $12 to $24 [V14] plus model usage (**MISSING**) |
| Effort to set up | Small (section 7) | Small, plus connector and hook tests | Medium: new flow, policies, enable agents | Large: account, VPS, runner, security baseline |
| Day to day change | Open VS Code instead of Grok Build | None beyond today's plan | Work through issues and PRs, not queue lines | Two lanes to manage |
| Main risk | Depends on Anthropic's pace; Projects is beta | Section 1B of the Grok Build plan | Preview features; rules may not apply | Cost and care for little gain now |

Reading: A has no new processor, no new bill and no new surface to secure, and it uses the features already built for the way we work. B adds the SpaceX group for features the owner has already limited to research. C duplicates the queue and the guard rails in a different system. D is the right shape later, if a job needs an always-on runner, but today nothing needs one (`docs/plans/infra-options.md`, section 6).

## 5. Cost

All prices are the vendors' own pages, read 1 Dec 2026, excluding tax [V6, V9, V14].

| Item | Monthly | Note |
| --- | --- | --- |
| VS Code, Claude Code extension | $0 | The extension runs on the Claude plan [V1] |
| **Claude plan today** | **MISSING** | Which plan, and your real usage, are not in the repo |
| Claude Pro | $17 (annual) or $20 | More usage than Free; includes Claude Code [V6] |
| Claude Max | $100 | 5x Pro usage [V6] |
| Claude Ultra | $200 | 10x Pro weekly usage [V6] |
| **Claude Team, 2 standard seats (minimum 2, up to 150)** | **$40 annual or $50 monthly** | Standard seat: Claude Code included, more usage than Pro, central billing, no training by default [V6] |
| Claude Team, premium seats | $100 (annual) or $125 each | 5x standard usage [V6] |
| Grok Build Free | $0 | Limited agent requests; no third-party models [V15] |
| GitHub Copilot Pro+ (option C) | $39 per user | Plan that lists delegating to Claude and Codex agents today; Pro, Max and Business entitlements conflict between the changelog and the plans table: **UNVERIFIED** [V9] |
| DigitalOcean VPS (option D) | $12 or $24 | Confirmed 29 Nov [V14] |
| Venture Control v2 hosting | $0 expected on Cloudflare's free plan | D1 limits not checked: **UNVERIFIED** |

The decision that moves cost is the Claude plan. Team seats are a fixed $40 to $50 for two. Whether one standard seat gives the owner enough usage for the cloud sessions plus the laptop is **MISSING** until usage is measured; premium seats would be $200 to $250 for two. Send the current plan name and the usage screens and I will price it properly.

## 6. Privacy and GDPR for a UK fintech

Plain reading, not legal advice (run `privacy-legal`). Source code is not personal data. Personal data reaches a tool through pasted material, connectors that return rows or messages, and queue or task text.

| Component | Contract and data path | Gap |
| --- | --- | --- |
| Claude, consumer plan (Free, Pro, Max, Ultra) | You choose whether data trains future models; allowed means 5-year retention, not allowed means 30 days [V7]. Consumer Terms apply [V7] | **No DPA.** If the training setting is on, code and prompts are used for training |
| Claude Team, Enterprise, API | Commercial Terms with the DPA incorporated automatically on acceptance [V16]; EU SCCs (modules 2 and 3) and the UK Addendum version B.1.0 [V16]; no training on Claude Code content under commercial terms; 30-day retention [V7]. Contracting entity for UK customers: Anthropic Ireland, Limited (THIRD-PARTY, Janus Compliance, 27 Oct 2026, quoting the terms) | Data is stored in the US and first-party plans have no UK or EU storage option (THIRD-PARTY). Zero data retention is not in standard plans [V7] |
| Claude cloud sessions | Run on Anthropic-managed VMs; repository cloned in; transcript stored under the account's retention rules; you can delete sessions [V7, V5] | Same plan rules as above |
| Grok Build | See `docs/plans/2026-12-cursor-workflow.md` sections 1B to 1D | No DPA on individual plans; sub-processors unread (step 0b) |
| GitHub Agent HQ (option C) | GitHub's Copilot terms; Claude agent uses the Claude Agent SDK under the Copilot subscription [V9] | Terms not read |
| Venture Control v2 | Worker plus D1 in the EU, link-key sign-in for now; Cloudflare Access not enabled (queue, 29 Nov) | Sign-in is weaker than Access until Zero Trust is switched on |
| Queue and task text | `docs/QUEUE.md` can hold third-party personal details (for example a contact's phone number on a business-card item) | Keep such details out of any tool that is not on a commercial contract; this is a clean-up item for the queue |

Two findings that stand whatever editor is chosen:

1. **If the owner is on a consumer Claude plan, the baseline has no DPA.** Every cloud session and laptop session sends code and queue text to Anthropic under consumer terms. Free fix: switch the "improve Claude" setting off (30-day retention). Better fix before real user data can appear: Team, which is on commercial terms [V6, V7, V16].
2. **Connectors can bring personal data into a session** (Supabase rows, mailbox, calendar). The owner's rule (own non-customer material only, approval before every action, read-only where possible) matters more than the editor.

## 7. Effort, and what the owner does differently

**Setup**

| Step | Who | Size |
| --- | --- | --- |
| Install VS Code and the Claude Code extension (steps F1 to F5, section 14 of the Grok Build plan) | Owner | About 30 minutes |
| Switch off "improve Claude"; check the plan; decide on Team | Owner | 15 minutes plus the decision. The settings path was not checked: **UNVERIFIED** |
| Run step 0 (malware check) and step 0b (sub-processor list) | Owner | 10 minutes |
| Merge the harness branch, the git `pre-commit` QC gate, `.mcp.json`, drift tests | Build sessions after v0.96 | Small each (Phase B in the Grok Build plan) |
| Trial Projects for two weeks | Owner, with a Build session | Small; plan-gated, so first check the owner's plan shows it [V3] |
| Finish Agent HQ hooks (steps 1 and 2); freeze step 3 | Build session | Small; branches already built |

**Day to day, compared with today**

- **Laptop:** open VS Code with the Claude Code panel instead of Grok Build. Everything else (Git Bash terminal, `/ship-item`, `/release`, the QC gate, the queue) is unchanged. Optional: try the Claude desktop app's Code tab for parallel sessions with Git isolation [V4].
- **Phone:** the Claude app's Code tab starts cloud sessions as now. With Projects on, one conversation dispatches several threads and lists the ones that need you [V3], instead of naming and starting each session by hand.
- **Visibility:** Venture Control stays the business board. Agent HQ shows the status file for sessions and jobs; its "Waiting on you" list is where the owner's decisions collect.
- **Decisions and hand-offs:** unchanged: the queue line and the commit body. Releases stay with the owner on the laptop.
- **What stops:** daily use of Grok Build for app work (it was never for app commits), and any new connector in Grok Build's own list (decision N3).

## 8. Owner choice list

Each choice has a recommendation.

**Owner's answers, 1 Dec 2026: all seven as recommended.**

| # | Choice | Owner's answer |
| --- | --- | --- |
| 1 | Default editor | VS Code plus Claude Code |
| 2 | Claude contract | Training off now; move to Team before tester or customer data can reach a session, and before public launch |
| 3 | Build lane | Two-week Claude Projects trial |
| 4 | Agent HQ | Finish the hooks (steps 1 and 2); pause the visualiser for four weeks |
| 5 | Venture Control | Keep it, narrowed to the business board |
| 6 | Harness | Merge `AGENTS.md` generation and the drift test after v0.96; park OpenCode, Scaleway and DigitalOcean |
| 7 | Grok Build | Keep for research and docs only: Privacy Mode on, no connectors, a Grok account only if used |

The options and their pros and cons stay below as the record.

1. **Default editor.**
   - *VS Code plus Claude Code* [recommended]. For: no new processor; same guard rails; Microsoft's marketplace unaffected in October [V12]. Against: no second agent for light research; VS Code's own AI features to switch off (setting name **UNVERIFIED**).
   - *Claude desktop app Code tab.* For: parallel sessions with Git isolation, Windows build [V4]. Against: less of a classic editor; newer.
   - *Grok Build.* For: installed; Free. Against: SpaceX group as processor; no DPA on an individual plan; two incidents; branding and prices in flux.
2. **Claude contract.**
   - *Stay on the current plan, training off.* For: no extra cost. Against: no DPA.
   - *Move to Team (2 seats, $40 to $50).* For: commercial terms, DPA, UK Addendum, no training by default [V6, V16]. Against: cost; seat usage unproven. **Recommendation:** training off now, Team before customer or tester personal data can reach a session, and in any case before public launch.
3. **Build lane.**
   - *Add a two-week Projects trial* [recommended]. For: native dispatch and "needs you" view [V3]. Against: public beta; plan-gated.
   - *Keep hand-started sessions.* For: nothing new. Against: more manual work for the owner.
   - *GitHub Agent HQ.* For: runs inside GitHub, review in PRs [V9]. Against: $39 a user, preview, our rules unproven.
4. **Agent HQ.**
   - *Finish hooks (steps 1 and 2), freeze step 3 for four weeks* [recommended]. For: cheap, built, no tokens. Against: some overlap with Projects.
   - *Continue the full build (laptop live layer).* For: the visualiser the owner wants. Against: likely duplicates features Anthropic is shipping.
   - *Stop.* For: least upkeep. Against: loses the cross-tool view and the "Waiting on you" list.
5. **Venture Control.**
   - *Keep v2 as the business board, narrow* [recommended]. For: owner's choice on 29 Nov; EU hosting; fits ventures beyond Vault-It. Against: Access and sync still to do.
   - *Move to Notion or Asana.* For: less to maintain. Against: contradicts the owner's stated wish to perfect it.
6. **Harness.**
   - *Merge `AGENTS.md` generation and the drift test after v0.96, park OpenCode, Scaleway and DigitalOcean* [recommended]. For: lock-in insurance at almost no cost. Against: the second lane waits.
   - *Invest in OpenCode on a VPS now.* For: always-on runner. Against: nothing needs one today.
7. **Grok Build.**
   - *Keep for research and docs only, Privacy Mode on, no connectors, Grok account only if used* [recommended if you like it]. For: no sunk install. Against: still a SpaceX-group processor.
   - *Remove it.* For: no exposure. Against: loses a free second agent.

## 9. Sources

All read 1 Dec 2026 unless stated.

- V1 Anthropic, Claude Code platforms and Remote Control: code.claude.com/docs/en/platforms.md, /remote-control.md
- V2 Anthropic, Run agents in parallel: code.claude.com/docs/en/agents.md
- V3 Anthropic, Projects: code.claude.com/docs/en/claude-projects.md
- V4 Anthropic, Claude Code desktop: code.claude.com/docs/en/desktop.md
- V5 Anthropic, Claude Code in the cloud: code.claude.com/docs/en/claude-code-on-the-web.md
- V6 Anthropic, pricing: claude.com/pricing (read live)
- V7 Anthropic, Claude Code data usage: code.claude.com/docs/en/data-usage.md
- V8 Anthropic, MCP in Claude Code (claude.ai connectors, `claude mcp add`): code.claude.com/docs/en/mcp.md
- V9 GitHub, "Pick your agent: Use Claude and Codex on Agent HQ" (4 Feb 2026), changelog (26 Feb 2026), third-party coding agents docs, Copilot plans: github.blog, docs.github.com, github.com/features/copilot/plans (search highlights)
- V10 Zed, External Agents: zed.dev/docs/ai/external-agents; Zed blog, 3 Sep 2025 (search highlights)
- V11 Anthropic, Legal and compliance (authentication and credential use): code.claude.com/docs/en/legal-and-compliance
- V12 Microsoft Security Blog, 30 Oct 2026, malicious Claude Code-branded extension; Cursor security notice 29 Oct 2026 and update 13 Nov 2026 (cited in the Grok Build plan, S43)
- V13 OpenCode, install and rules pages: opencode.ai/docs/ (read live)
- V14 `docs/plans/infra-options.md` on `claude/infra-options` (29 Nov 2026; DigitalOcean prices marked CONFIRMED there)
- V15 Grok pricing and Grok Build docs: grok.com/pricing; docs.grok.com (cited in the Grok Build plan, S38 and S45)
- V16 Anthropic Data Processing Addendum (effective 24 Feb 2025), Privacy Center article on signing the DPA (16 Mar 2026), Commercial Terms: assets.claude.com, privacy.claude.com (search highlights); Janus Compliance, 27 Oct 2026 (THIRD-PARTY)
- Repo: `docs/QUEUE.md` lines for the agnostic harness, Agent HQ, Venture Control and this item; `docs/MULTI_SESSION.md`, `docs/DEV_WORKFLOW.md`, `docs/agents/STATUS.md` (`claude/hq-hooks`), `docs/plans/2026-11-29-venture-control-rebuild.md`, `docs/HARNESS.md` (`claude/agnostic-harness`)

## 10. What this assessment did not do

- No hands-on test of any option; no install, no account, no purchase.
- Claude plan, usage and spend are MISSING; the Team comparison needs them.
- Projects was not tried, so its fit with our queue and rules is **UNVERIFIED**.
- GitHub Agent HQ was read from announcements and docs only; whether it applies our rules and hooks is **UNVERIFIED**.
- OpenRig and OpenCode beyond the install note were not re-read.
- The sub-processor list for Grok Build is still unread (browser-only page).
