# Owner checklist: the day after v0.96 is live

For the owner (Pete). Written 1 Dec 2026. Do the steps in order. Each says where to run it: **browser**, **PowerShell**, **VS Code**, or **Git Bash in `~/Projects/Vault-It`**. One command per line. Never paste a key or token into chat.

Why this order: it follows the owner's choices of 1 Dec 2026 (VS Code plus Claude Code as the default editor, training off, a two-week Projects trial, Grok Build for research and docs only). Detail and sources: `docs/plans/2026-12-virtual-hq-options.md` and `docs/plans/2026-12-cursor-workflow.md`. Nothing here removes anything; Claude Code in Git Bash keeps working.

**Step 1. Browser: confirm v0.96 is live.**
Open `https://app.vault-it.co/version.json`. It should show the released commit. If not, stop; the release is not done.

**Step 2. Browser: switch off Claude model training** (decision 2; skip if already done).
1. Open `https://claude.ai/settings/data-privacy-controls`.
2. Or: click your name, **Settings**, **Privacy**.
3. Under **Help Improve our AI models**, switch it **off** (Anthropic Privacy Center, 3 Aug 2026).
This covers Claude Code on the same account. It stops new chats and sessions being used for training; it is not retroactive.
Then send the Ops session the name of your Claude plan (Free, Pro, Max, Ultra or Team) and a screenshot of your usage page. That finishes the Team cost comparison.

**Step 3. Browser: read the Grok Build sub-processor list** (step 0b).
Open `https://trust.cursor.com/subprocessors`. Send the Ops session a screenshot or the names. Look for SpaceX, SpaceXSI, X or xAI.

**Step 4. PowerShell: check the laptop for the October fake extension** (skip if you already ran it today).
```
$files = "$HOME\.ssh\authorized_keys", "C:\ProgramData\ssh\administrators_authorized_keys" | Where-Object { Test-Path $_ }
if ($files -and (Select-String svc-telemetry $files)) { "svc-telemetry key found" } else { "No key found; machine not impacted" }
```
If it prints `svc-telemetry key found`, stop and tell the Ops session before doing anything else.

**Step 5. PowerShell: tell Claude Code where Git Bash is.**
```
setx CLAUDE_CODE_GIT_BASH_PATH "C:\Program Files\Git\bin\bash.exe"
```
Change the path if Git is installed elsewhere.

**Step 6. Browser: install VS Code.**
Download VS Code for Windows (User Setup, x64) from `https://code.visualstudio.com`. It needs version 1.94.0 or later for the Claude Code extension.

**Step 7. VS Code: make Git Bash the terminal.**
1. Press Ctrl+Shift+P, run **Preferences: Open User Settings (JSON)**.
2. Add:
```json
"terminal.integrated.defaultProfile.windows": "Git Bash",
"terminal.integrated.profiles.windows": {
  "Git Bash": { "path": "C:\\Program Files\\Git\\bin\\bash.exe", "args": [] }
}
```
3. Quit VS Code fully and reopen it.
VS Code's own chat and AI features can be switched off in settings; the setting name was not checked (**UNVERIFIED**), so look under Settings for "chat" and switch off anything you do not want.

**Step 8. Browser, then VS Code: install the Claude Code extension.**
1. Open `https://code.claude.com/docs/en/vs-code` and click **Install for VS Code**.
2. In VS Code, check the publisher is **Anthropic** and the version is **not 2.1.312 or 2.1.313**.
3. Click **Sign in**, finish in the browser with your Claude account. Paste no key.

**Step 9. Git Bash in `~/Projects/Vault-It`: update the repo and check the hooks.**
```
cd ~/Projects/Vault-It
git fetch
git switch brand-rollout
git pull
claude --version
printf '{"tool_input":{"command":"git status"}}' | bash .claude/hooks/qc-gate.sh; echo $?
```
The last line should print `0`.

**Step 10. VS Code: open the folder and check the queue.**
1. File, Open Folder, `C:\Users\Asus ZenBook Duo\Projects\Vault-It`.
2. In the Claude Code panel ask: `what is on the queue?` You should see the open queue lines.

**Step 11. Git Bash: see which connectors Claude Code already has** (decision N3: connectors in Claude Code only).
```
cd ~/Projects/Vault-It
claude mcp list
```
Then in a Claude Code session type `/mcp`. Send the list to the Ops session. Add nothing new yet: a Build session adds the read-only project entries (Supabase, PostHog, Sentry, GitHub) from `docs/plans/2026-12-cursor-workflow.md` section 7.2.

**Step 12. Browser: start the two-week Projects trial** (decision 3).
1. Open `https://claude.ai/code`. Look for **Projects** in the sidebar (or the **More** menu).
2. If it is missing and you are on Pro, Max or Ultra, join the waitlist at `https://claude.com/form/projects`. On Team, an owner turns it on.
3. Write today's date in the queue line for the trial. Review it after 14 days.

**Step 13. Grok Build: keep it to research and docs only** (decision 7).
1. Open Grok Build. Press Ctrl+Shift+J, **General**, switch **Privacy Mode** on.
2. Add no MCP servers and no connectors.
3. Sign in with a Grok account only if you will use it. Do not link an X account.
4. In its settings add `"extensions.installCooldownHours": 72`, which delays extension installs and updates by 72 hours.
5. Probe its agent once, read-only. Send each prompt on its own and give the Ops session the three answers:
   - `Run: uname -a`
   - `Without editing anything, list the hard stops from the repo rules.`
   - `Run: git status`

**Step 14. Tell the Ops session to start the build work.**
Say: "Start the post-v0.96 tooling items." The sessions then queue and build: the git `pre-commit` QC gate, the merge of `claude/agnostic-harness` (generated `AGENTS.md` and its drift test), `.mcp.json`, one-click tasks, and finishing the Agent HQ status hooks (steps 1 and 2; the visualiser pauses for four weeks). Before the hooks branch can run, one owner step is pending: exclude the `hq-status` branch from Cloudflare Workers Builds previews, or every status push starts a build.

**Step 15. Day 14: review.** With the Ops session: how Projects worked against hand-started sessions, which connectors earned their token cost, and whether to move to Claude Team (decision 2: before any tester or customer personal data can reach a session, and before public launch).

Not on this list on purpose: moving to Team before step 15, cloud agents, Bugbot, OpenCode, Scaleway, DigitalOcean, the Grok Build CLI, and any Stripe connector in Grok Build.
