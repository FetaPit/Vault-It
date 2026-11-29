# Harness setup: Cursor, Claude Code, OpenCode, local models

For Pete's Windows Asus laptop. Written 29 Nov 2026 by Session A. Items marked **UNCONFIRMED** could not be checked against the vendor's own page (this cloud session could not reach opencode.ai, docs.ollama.com or scaleway.com), so a search snippet or a third party is the source. Check those on the day.

**Where commands run.** Every command below runs in **Git Bash, in `~/Projects/Vault-It`** (your checkout of the repo), unless the step says otherwise. Open it with: Cursor, Terminal, New Terminal (once step 1.3 is done).

## The shape

| Lane | Tool | Use it for | Never for |
| --- | --- | --- | --- |
| Main | Claude Code (Cursor extension, CLI, or a cloud session) | All app code, releases, anything that must pass the QC gate | n/a |
| Second | OpenCode (terminal) on Claude, Scaleway or Ollama | Read-only research, summaries, docs drafts, offline work, cheap triage | App code commits, deploys, Supabase, secrets, money or deposit logic |

Both lanes read one rulebook. `CLAUDE.md` is the source; `AGENTS.md` is generated from it (section 7).

## Choosing the harness (owner's pick: Cursor + OpenCode, 29 Nov)

Owner asked to look into "Open Rig" before choosing. It is **OpenRig** ([github.com/mvschwarz/openrig](https://github.com/mvschwarz/openrig), Apache-2.0, npm `@openrig/cli`, by Esoteric Labs). Its README says "A harness wraps a model. A rig wraps your harnesses." So it is not a harness like OpenCode; it is an orchestrator that runs several Claude Code, Codex and Pi sessions as one team (local daemon, CLI, terminal UI and MCP server on tmux and SQLite, teams defined in YAML).

| | Cursor | OpenCode | OpenRig |
| --- | --- | --- | --- |
| What it is | Editor with its own AI agent; also hosts the Claude Code extension | Terminal coding agent, any model | Orchestrator over Claude Code, Codex and Pi sessions |
| Cost | Hobby free; Pro about $20 a month (third-party blogs, **UNCONFIRMED**: cursor.com not reachable from the cloud session) | Free software; you pay the model provider | Free, Apache-2.0 |
| Windows | Native | Native via npm (Ollama's own docs use `npm install -g opencode-ai`) | **WSL2 only; native Windows and Git Bash are not supported** (README) |
| Models | Cursor's own plans; BYO key and custom base URL **UNCONFIRMED** | Claude (API key), Scaleway, Ollama, any OpenAI-compatible | Whatever Claude Code, Codex and Pi use. README does not mention local or Scaleway models |
| Runs our `.claude` hooks | Only inside the Claude Code extension | No | Yes in its Claude Code seats, but it writes `.claude/settings.local.json` and `~/.claude.json` and the README warns there is no complete rollback |
| Maturity | Established | Active, V1 and V2 config both supported | Pre-1.0 (v0.x), about 9k stars, 207 open issues, "under active development" |
| Good for us | Comfortable editor, Claude Code panel, our hooks | The cheap read-only lane on Scaleway or local models | Later, if we run many agents on the VPS |
| Against | Own Agent chat may ignore Git Bash | No hooks, no QC gate, V1 to V2 churn | Needs WSL2, tmux, a daemon; edits global Claude config; overkill for one owner and a few agents |

Verdict: Cursor plus OpenCode now, as chosen. Park OpenRig. Revisit it only on the always-on Linux VPS (Session C's plan), where tmux is native and it would run several Claude Code sessions. Sources: OpenRig README and repo page read 29 Nov; Cursor figures from search results only.

## 1. Cursor (or VS Code) with Claude Code

1. Install Git for Windows first if it is missing (git-scm.com). It provides Git Bash, which our hooks need.
2. Install Cursor from cursor.com (Windows installer, free Hobby plan to start). VS Code from code.visualstudio.com works the same way; every step below applies to both.
3. Make Git Bash the terminal. In Cursor press Ctrl+Shift+P, run **Terminal: Select Default Profile**, pick **Git Bash**. Or add this to Settings (JSON):
   ```json
   "terminal.integrated.defaultProfile.windows": "Git Bash"
   ```
4. Open the repo: File, Open Folder, `Projects\Vault-It`. (First time only, in Git Bash: `mkdir -p ~/Projects && cd ~/Projects && git clone https://github.com/fetapit/vault-it.git Vault-It`.)
5. Install the extension: Ctrl+Shift+X, search **Claude Code** (publisher Anthropic, id `anthropic.claude-code`), Install. Anthropic's page also has an "Install for Cursor" link: code.claude.com/docs/en/vs-code. Sign in when it asks.
6. Check the hooks run: open the Claude Code panel, send "what is on the queue?". The session-start hook prints the queue if hooks are working.

Known problems (all user reports, **UNCONFIRMED** as fixed in current versions):
- Cursor's own Agent chat can ignore the Git Bash default and run commands in PowerShell or WSL ([Cursor forum](https://forum.cursor.com/t/ai-agent-claude-4-runs-commands-in-powershell-even-when-default-terminal-is-git-bash/137164)). Our hooks only matter inside Claude Code, so do app work in the Claude Code panel, not in Cursor's Agent chat.
- The Claude Code extension can say it "requires git-bash" even when Git is installed ([issue 31100](https://github.com/anthropics/claude-code/issues/31100)). Fix: set the user environment variable `CLAUDE_CODE_GIT_BASH_PATH` to `C:\Program Files\Git\bin\bash.exe`, then fully quit and reopen Cursor. If it still fails, run `claude` in the Git Bash terminal instead; that is the same engine.
- Claude Code on a laptop only: releases go from the laptop (CLAUDE.md, "Work queue").

## 2. OpenCode: install

Rule from your CLAUDE.md: never pipe a download into a shell. So skip OpenCode's `curl ... | bash` installer. Use a package manager instead.

1. Check Node: `node -v` (v20 or newer is a safe bet; **UNCONFIRMED** minimum).
2. Install from the npm registry (package name is `opencode-ai`, not `opencode`):
   ```bash
   npm install -g opencode-ai
   ```
   Alternatives: `scoop install opencode` (Scoop) or `choco install opencode` (Chocolatey; that package is community made, not by the OpenCode team). Source: [install notes](https://github.com/aadorian/opencodeCLI/wiki/Installation), third party, **UNCONFIRMED** against opencode.ai.
3. If `opencode` is not found, add `%APPDATA%\npm` to PATH and reopen Git Bash.
4. Check it: `opencode --version`.
5. The OpenCode team reportedly recommends WSL for the best terminal experience on Windows (third party, **UNCONFIRMED**). Native Git Bash should work; if the screen glitches, try WSL later.
6. Updates: `autoupdate` is off in our `opencode.json`. Update on purpose with `npm install -g opencode-ai@latest`.

Start it from the repo: `cd ~/Projects/Vault-It && opencode`. It reads `opencode.json` (committed, no keys) and `AGENTS.md`.

Config shape: OpenCode's docs now show a V2 format (`providers`, `agents`, an array of `permissions`). OpenCode's migration page says "The V1 config format remains supported" and existing V1 config "is intended to keep working" ([migrate page](https://opencode.ai/docs/migrate-v1/)). Our `opencode.json` is V1 (`provider`, `agent`, `permission`, `small_model`), so it should keep working. If a future release drops V1, the V2 equivalents are: `provider` to `providers` (with `package` and `settings.baseURL`), `agent` to `agents`, `permission` to a `permissions` array of `{action, resource, effect}`, and `small_model` to `agents.title.model`.

## 3. OpenCode: choose a model

Inside OpenCode, `/connect` adds a provider and `/models` picks the model. Keys are stored by OpenCode in your user folder, never in the repo. Never paste a key into chat or a file in the repo.

### 3a. Claude (subscription: NOT ALLOWED in OpenCode; use an API key)
Owner asked to use the Claude subscription in OpenCode "if the app way is allowed". Checked 29 Nov 2026 against Anthropic's page, [Claude Code legal and compliance](https://code.claude.com/docs/en/legal-and-compliance), "Authentication and credential use":
- "OAuth authentication is intended exclusively for purchasers of Claude Free, Pro, Max, Ultra" and Team and Enterprise.
- "Anthropic does not permit third-party developers to offer Claude.ai login into their own applications ... or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users."
- The one exception: an end user signing in "to the unmodified Claude Code binary with their own Claude subscription".
- For other tools: "use API key authentication through Claude Console or a supported cloud provider."

**Verdict: not allowed.** OpenCode is not the unmodified Claude Code binary, so signing it in with the Pro or Max subscription breaks the rules, and community plugins that copy Claude Code's tokens do the same. OpenCode's own providers page ([opencode.ai/docs/providers](https://opencode.ai/docs/providers/)) lists a ChatGPT sign-in and GitHub Copilot but no Claude subscription option. Third-party blogs report Anthropic blocking this from January 2026; not needed for the verdict.

What to do instead:
- Keep the subscription for Claude Code (Cursor extension, terminal, phone and cloud sessions). That is the allowed route and it already covers everything that ships code.
- For OpenCode on Claude, make an API key at console.anthropic.com (a separate pay as you go bill, set a spend limit), then in OpenCode `/connect`, Anthropic, paste it. Or `export ANTHROPIC_API_KEY=...` in `~/.bashrc`. Never put it in the repo.
- Cheaper again: leave Claude out of OpenCode and use Scaleway or the local model for its read-only work.

### 3b. Scaleway Generative APIs (EU hosted open models), the agent lane's model provider
Owner's decision (c1): Scaleway is the AI model provider for the agent lane.
1. Scaleway console, IAM, create an API key. Note the secret key; you will not see it again. Set a billing alert first.
2. In Git Bash, once (keeps it out of the repo):
   ```bash
   echo 'export SCW_SECRET_KEY="paste-key-here"' >> ~/.bashrc
   source ~/.bashrc
   ```
3. `opencode.json` already defines the provider: base URL `https://api.scaleway.ai/v1`, key from `SCW_SECRET_KEY`. (Base URL confirmed in Scaleway search results; the integration page itself returned 403 to the cloud session.)
4. **Model ids confirmed** on Scaleway's [supported models page](https://www.scaleway.com/en/docs/generative-apis/reference-content/supported-models/) (read 29 Nov): `gpt-oss-120b` (128k context, text), `qwen3-coder-30b-a3b-instruct` (128k, code), `devstral-2-123b-instruct-2512` (200k, code), `mistral-small-3.2-24b-instruct-2506` (128k), `gemma-4-26b-a4b-it` (256k), `qwen3.6-35b-a3b` (256k, code). All listed as serverless. Our config lists the first five; `eu-scout` uses `gpt-oss-120b`.
5. **Not confirmed:** whether each model supports tool calling in OpenCode (the page does not say; test with one read-only task), and current prices. Session C's figures (about EUR 0.15 in and 0.60 out per million tokens for `gpt-oss-120b`, first 1M tokens free) came from search snippets; Scaleway's pricing page returned 403.
6. **EU residency and privacy (search results quoting Scaleway's docs, pages themselves not opened):** personal data stored in Paris, France; prompts for standard calls are not stored; customer data is not used to train the base models and is not accessible to the model creators; batch inputs are kept 24 hours; anonymised data is kept up to 6 months for monitoring. Sources: [data privacy](https://www.scaleway.com/en/docs/generative-apis/reference-content/data-privacy/), [security and reliability](https://scaleway.com/en/docs/generative-apis/reference-content/security-and-reliability). **A data processing agreement specific to Generative APIs is not confirmed**; Scaleway has a general DPA. Run the `privacy-legal` plugin over it before any real user data goes near it. Until then: no real user data.
7. Fit with the plan: Scaleway is the "second lane" model source, behind OpenCode. OpenRig, if ever used, wraps Claude Code and Codex, so it would not call Scaleway directly.

### 3c. Local model with Ollama
1. Install Ollama on Windows: download `OllamaSetup.exe` from ollama.com and run it. It runs in the tray and serves `http://localhost:11434`.
2. Pull the default for your laptop (picks in `docs/LOCAL_MODELS.md`):
   ```bash
   ollama pull qwen3-coder:30b
   ```
3. Raise the context window. Ollama's default is 4096 tokens and Ollama's OpenCode page says "OpenCode requires a context length of 64k or higher" ([Ollama FAQ](https://docs.ollama.com/faq), [OpenCode integration](https://docs.ollama.com/integrations/opencode)). In **PowerShell** (not Git Bash), once, one per line:
   ```
   setx OLLAMA_CONTEXT_LENGTH 65536
   setx OLLAMA_FLASH_ATTENTION 1
   setx OLLAMA_KV_CACHE_TYPE q8_0
   ```
   Quit Ollama from the tray and start it again. The last two settings are in the FAQ and shrink the memory the context needs; the RAM saving is **UNCONFIRMED**. `ollama ps` shows how much runs on CPU or GPU. Intel Arc graphics are not named on Ollama's GPU page; Vulkan is the only other route and whether the 185H's graphics are used is **UNCONFIRMED**, so plan on CPU speed.
4. Our `opencode.json` already defines the `ollama` provider at `http://localhost:11434/v1` and a `local-scout` agent on `ollama/qwen3-coder:30b`. In OpenCode `/models` picks it too. Model picks for this laptop: `docs/LOCAL_MODELS.md`. Ollama can also write the OpenCode config for you with `ollama launch opencode --config`; it does not overwrite an existing file.
5. Keep local models read-only. People report file-write and tool-call failures with Ollama in OpenCode ([report](https://dev.to/jovan_chan_9500711396d4e6/opencode-ollama-in-2026-the-setup-that-works-and-the-file-write-bug-you-need-to-know-about-5bi8)), and our config denies edits for them anyway.

### What our `opencode.json` does
- Default model Sonnet, small model Haiku.
- Edits ask first. `git push`, `git commit`, `npx wrangler` and `supabase` commands are denied.
- Three read-only subagents: `scout` (Haiku), `eu-scout` (Scaleway), `local-scout` (Ollama). Edits and most commands denied. Call one by typing `@scout find where the paywall is defined`.
- No keys. Scaleway's key comes from `SCW_SECRET_KEY`; Ollama needs none.

## 4. Tasking from your phone

- **Claude app, Code tab:** start a cloud session on `fetapit/vault-it`. Name the branch or say "off Pioneer_v3". Cloud sessions run the hooks and agents. One queue item per session (CLAUDE.md, "Work queue").
- **Queue:** every new ask goes into `docs/QUEUE.md` and the queue line is pushed to `brand-rollout`, so **Venture Control** shows it. The session does this for you; say "add to the queue" if it forgets.
- **Laptop folder from the phone:** needs the Claude desktop app updated on the laptop (plan, owner step 4). Until then cloud sessions work on the GitHub copy only.
- **OpenCode is not phone-reachable.** It runs only where you open a terminal. The always-on runner (a VPS that runs OpenCode and scheduled jobs) is Session C's plan; nothing to do until you approve it.

## 5. What each harness runs from `.claude` and the rules

| Thing | Claude Code (CLI, extension, cloud) | Cursor's own Agent | VS Code Copilot | OpenCode |
| --- | --- | --- | --- | --- |
| `CLAUDE.md` | Yes | No (**UNCONFIRMED**) | Detected since VS Code 1.109 ([Visual Studio Magazine](https://visualstudiomagazine.com/articles/2026/05/04/special-embrace-vs-code-adapts-to-claude-codes-ecosystem.aspx)) | Reads it only in a folder with no `AGENTS.md` (OpenCode rules page); `OPENCODE_DISABLE_CLAUDE_CODE_PROMPT=1` turns it off |
| `AGENTS.md` | Not needed | Yes (**UNCONFIRMED**, cursor.com not reachable) | Not checked | Yes, first choice (confirmed on opencode.ai/docs/rules) |
| `.claude/hooks` (queue, QC gate) | Yes | No | **UNCONFIRMED** | No (**UNCONFIRMED**) |
| `.claude/agents` | Yes | No | Detected 1.109, not run the same way (**UNCONFIRMED**) | Own agent format; ours not read (**UNCONFIRMED**) |
| `.claude/skills` | Yes | No | Detected 1.109 | Yes, read from `.claude/skills` (OpenCode docs; `OPENCODE_DISABLE_CLAUDE_CODE_SKILLS` turns it off) |
| QC gate on app commits | Yes | No | No | No |

Plain reading: only Claude Code enforces the queue and the QC gate. So everything that touches app code goes through it. A skill loaded in OpenCode may name a hook or agent that does not exist there; if so, stop and hand it to Claude Code.

## 6. First-run smoke test (10 minutes, laptop)

1. Git Bash, `~/Projects/Vault-It`: `git pull`, then `node tests/test_agents_md.js` should end `ALL PASS`.
2. Cursor, Claude Code panel: "what is on the queue?" shows queue lines.
3. `opencode`, then `/models`, pick Sonnet, ask: "Using AGENTS.md, what must you not do in this repo?" It should list no app commits, no deploys, no secrets.
4. `/models`, pick `ollama/qwen3-coder:30b`, ask: "List the files in docs/." Slow is fine; it should answer.
5. Tell the next session what failed, with the exact message.

## 7. Keeping the rulebook in step

`AGENTS.md` is generated. Do not edit it by hand.
```bash
node tools/build_agents_md.js            # rewrite AGENTS.md from CLAUDE.md
node tools/build_agents_md.js --check    # exit 1 if it is out of date
bash scripts/run-tests.sh test_agents_md # the drift test, also part of the server suite
```
After any change to `CLAUDE.md`, run the first command and commit both files.

## 8. Open items for the owner

1. Done: harness chosen (Cursor + OpenCode), Ollama chosen, Scaleway chosen as the agent lane's provider, Asus specs received.
2. OpenCode on Claude needs an Anthropic **API key and its own bill** (subscription login is not allowed, 3a). Yes or no? If no, OpenCode uses Scaleway and the local model only.
3. Scaleway: create the account and API key (3b step 1) and run `privacy-legal` over the DPA before any real data.
4. Send the Task Manager, Performance, GPU numbers and free disk space.
5. Allowed network hosts still blocking checks from the cloud session: cursor.com, dev.to, ollama.com (library pages) and scaleway.com docs pages other than supported-models (403).
