# Release: take down the old public decks

All in **plain Git Bash on the laptop**, in `~/Projects/Vault-It`, one line at a time, unless a step says "in a browser".
This branch releases on its own. Do it **before** the private deck (`docs/DECK_PRIVATE.md` on `claude/deck-private`).

## 1. Get the branch and check it on your phone
```
cd ~/Projects/Vault-It
git status --short
git fetch origin
git switch claude/take-down-old-decks
git pull --ff-only
npm install
npm run dev:phone
```
`git status --short` should print nothing. On the phone, open `https://<the laptop address it prints>:8787/pete`
(the card has no deck button) and `.../pitch-Eligent` (not found). Press Ctrl+C on the laptop.

## 2. CI
In a browser: `https://github.com/fetapit/vault-it/actions`. The run for this branch must be all green. If only
`test_emergency_fund` is red on 31 December, press "Re-run failed jobs" on 1 January. Anything else red: stop.

## 3. Back up, then release (this changes the live site)
In Claude Code on the laptop, type `run queue-keeper: release claude/take-down-old-decks` and obey a STOP or ADD.
Then in plain Git Bash:
```
git fetch origin
git merge-base --is-ancestor origin/release/pioneer-v2 HEAD && echo "ok to release"
```
If it does not print `ok to release`, stop and ask Claude. Otherwise carry on:
```
B=backup/release-pioneer-v2-$(date +%Y%m%d-%H%M)
git branch "$B" origin/release/pioneer-v2
git push origin "$B"
git push origin HEAD:release/pioneer-v2
```

## 4. Check it is live (wait a few minutes)
```
curl -s https://app.vault-it.co/version.json
git rev-parse HEAD
curl -s -o /dev/null -w "%{http_code}\n" https://vault-it.co/pitch-Eligent
```
The first two commit codes should match, and the last line should print `404`. Then tell Claude it is live, so the
private deck branch can be brought up to date before you encrypt. The two branches change some of the same files.

The old files stay in the public git history and in the backup branch.
