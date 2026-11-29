# Harness setup: Cursor, Claude Code, OpenCode, local models

For Pete's Windows Asus laptop. Written 29 Nov 2026 by Session A. Items marked **UNCONFIRMED** could not be checked against the vendor's own page (this cloud session could not reach opencode.ai, docs.ollama.com or scaleway.com), so a search snippet or a third party is the source. Check those on the day.

**Where commands run.** Every command below runs in **Git Bash, in `~/Projects/Vault-It`** (your checkout of the repo), unless the step says otherwise. Open it with: Cursor, Terminal, New Terminal (once step 1.3 is done).

## The shape

| Lane | Tool | Use it for | Never for |
| --- | --- | --- | --- |
| Main | Claude Code (Cursor extension, CLI, or a cloud session) | All app code, releases, anything that must pass the QC gate | n/a |
| Second | OpenCode (terminal) on Claude, Scaleway or Ollama | Read-only research, summaries, docs drafts, offline work, cheap triage | App code commits, deploys, Supabase, secrets, money or deposit logic |

Both lanes read one rulebook. `CLAUDE.md` is the source; `AGENTS.md` is generated from it (section 7).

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

Config caveat: OpenCode has a V1 and a V2 docs set with different config shapes (V2 permissions use an action/resource/effect array). Our `opencode.json` is written for the V1 shape. If a fresh install complains, check which version you have and tell the next session. **UNCONFIRMED** for the current release.

## 3. OpenCode: choose a model

Inside OpenCode, `/connect` adds a provider and `/models` picks the model. Keys are stored by OpenCode in your user folder, never in the repo. Never paste a key into chat or a file in the repo.

### 3a. Claude
- `/connect`, choose Anthropic, paste an **API key** from console.anthropic.com. Default in our config: Sonnet (`anthropic/claude-sonnet-5-5`), with Haiku (`anthropic/claude-haiku-5-5`) as `small_model` and for the `scout` agent.
- Do not assume your Claude app subscription login works inside OpenCode. **UNCONFIRMED** whether it is allowed or supported; use an API key unless Anthropic's terms say otherwise.

### 3b. Scaleway Generative APIs (EU hosted open models)
1. Scaleway console, create an API key (IAM). Note the secret key; you will not see it again.
2. Put it in your Git Bash profile so it is not in any file in the repo:
   ```bash
   echo 'export SCW_SECRET_KEY="paste-key-here"' >> ~/.bashrc
   source ~/.bashrc
   ```
3. Our `opencode.json` already defines the provider: base URL `https://api.scaleway.ai/v1` (confirmed on several Scaleway pages, OpenAI compatible), key read from `SCW_SECRET_KEY`.
4. Model ids: the config lists `gpt-oss-120b` (default for `eu-scout`, about EUR 0.15 in and 0.60 out per million tokens), `mistral-small-3.2-24b-instruct-2506` (cheapest, about 0.15 / 0.35) and `gemma-4-26b-a4b-it`. Prices and ids come from Session C's search snippets (`docs/plans/infra-options.md` on `claude/infra-options`); the first 1M tokens are reported free. All **UNCONFIRMED**: check Scaleway's model catalogue (scaleway.com/en/docs/managed-inference/reference-content/model-catalog) and fix the `models` block if an id has changed.
5. Scaleway also documents an OpenCode integration ([integrating Generative APIs with popular tools](https://www.scaleway.com/en/docs/generative-apis/reference-content/integrating-generative-apis-with-popular-tools/)). Read it once; I could not open it.
6. EU data residency and the data processing terms: **UNCONFIRMED**. Session C is researching this; run the `privacy-legal` plugin over Scaleway's DPA before putting anything sensitive through it. Until then, treat it as "no real user data".
7. Cost: pay per token, no minimum seen in the search results (**UNCONFIRMED**). Set a billing alert in the Scaleway console before the first run.

### 3c. Local model with Ollama
1. Install Ollama on Windows: download `OllamaSetup.exe` from ollama.com and run it. It runs in the tray and serves `http://localhost:11434`.
2. Pull a model that fits your RAM (picks in `docs/LOCAL_MODELS.md`):
   ```bash
   ollama pull qwen2.5-coder:14b
   ```
3. Raise the context window. Ollama's default is small and tool use breaks when it is too small. In **PowerShell** (not Git Bash), once:
   ```
   setx OLLAMA_CONTEXT_LENGTH 32768
   ```
   Quit Ollama from the tray and start it again. Check with `ollama ps` that the PROCESSOR column is not mostly CPU for a model that should fit ([Ollama FAQ](https://docs.ollama.com/faq), via search, **UNCONFIRMED**).
4. Our `opencode.json` already defines the `ollama` provider at `http://localhost:11434/v1` and a `local-scout` agent. In OpenCode run `/models` and pick `ollama/qwen2.5-coder:14b`.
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
| `CLAUDE.md` | Yes | No (**UNCONFIRMED**) | Detected since VS Code 1.109 ([Visual Studio Magazine](https://visualstudiomagazine.com/articles/2026/05/04/special-embrace-vs-code-adapts-to-claude-codes-ecosystem.aspx)) | Falls back to it only if there is no `AGENTS.md` (docs, via search) |
| `AGENTS.md` | Not needed | Yes (**UNCONFIRMED**, check Cursor docs) | Not checked | Yes, first choice |
| `.claude/hooks` (queue, QC gate) | Yes | No | **UNCONFIRMED** | No (**UNCONFIRMED**) |
| `.claude/agents` | Yes | No | Detected 1.109, not run the same way (**UNCONFIRMED**) | Own agent format; ours not read (**UNCONFIRMED**) |
| `.claude/skills` | Yes | No | Detected 1.109 | Yes, read from `.claude/skills` (OpenCode docs; `OPENCODE_DISABLE_CLAUDE_CODE_SKILLS` turns it off) |
| QC gate on app commits | Yes | No | No | No |

Plain reading: only Claude Code enforces the queue and the QC gate. So everything that touches app code goes through it. A skill loaded in OpenCode may name a hook or agent that does not exist there; if so, stop and hand it to Claude Code.

## 6. First-run smoke test (10 minutes, laptop)

1. Git Bash, `~/Projects/Vault-It`: `git pull`, then `node tests/test_agents_md.js` should end `ALL PASS`.
2. Cursor, Claude Code panel: "what is on the queue?" shows queue lines.
3. `opencode`, then `/models`, pick Sonnet, ask: "Using AGENTS.md, what must you not do in this repo?" It should list no app commits, no deploys, no secrets.
4. `/models`, pick `ollama/qwen2.5-coder:14b`, ask: "List the files in docs/." Slow is fine; it should answer.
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

1. Asus specs received 29 Nov (in `docs/LOCAL_MODELS.md`). Still needed: Task Manager, Performance, GPU numbers and free disk. App Control for Business is enforced on the laptop and may block installers; tell the next session if anything is blocked.
2. Say whether Scaleway should be used for EU hosted models in dev sessions (needs Session C's data residency answer first).
3. Confirm you want the Claude API key route for OpenCode (a separate Anthropic API bill) rather than only the app subscription.
4. Allow `opencode.ai`, `docs.ollama.com` and `www.scaleway.com` in the cloud environment's network settings if you want a session to check the **UNCONFIRMED** items above.
