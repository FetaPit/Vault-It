# The private investor deck (password page)

Address once released: `https://vault-it.co/n2qqwgenk52t`

The repository is public, so only an encrypted copy of the deck is committed (`site/investor/index.html`).
The readable deck is a private file in Google Drive and is never committed. The page is `noindex`, disallowed
in `robots.txt`, left out of the sitemap and not linked from any page.

The address is not a secret: it is written in this public repository and in `robots.txt`.
**A password is the only lock.** Each reader has their own.

Until you do steps 1 to 9, the page holds a placeholder.

## Readers and passwords
- One password per reader, four or more words (or 16 characters). The tool warns if it is weaker and refuses under 12.
- With each password you give a name for that reader. After they open the deck, a faint "Confidential · name · date"
  runs in the corner and across every slide, including in presenter view and on print. The date is the day you encrypt.
- Names and passwords are typed at a prompt. Never type them to Claude and never save them in a file in the project.
- Anyone can copy the encrypted page and try passwords at their own pace, so do not use a phrase that can be guessed.
  The page does not show who the readers are, but someone technical can count how many there are.
- Send each password to its reader separately from the link.

The watermark and the notice discourage copying and help you trace a leak. They do not stop a screenshot, and a
technical reader who has the password can remove them.

Everything below is run in **plain Git Bash on the laptop (not inside Claude)**, in `~/Projects/Vault-It`,
one line at a time, unless a step says "in a browser".

## 1. Get the branch
```
cd ~/Projects/Vault-It
git status --short
git fetch origin
git switch claude/deck-private
git pull --ff-only
git merge --no-edit origin/release/pioneer-v2
npm install
```
`git status --short` should print nothing. If it lists files, stop and ask Claude. The `merge` line brings in anything released
since; if it reports a conflict, run `git merge --abort` and ask Claude.

## 2. Get the deck
**Check who each reader is first.** The v7 deck may only go to some readers: read the top of the "Deck v7" note in
Google Drive. If any reader is not cleared for it, use `vault-it-investor-deck-PRIVATE-v6-core.html` instead, here and
at steps 3 and 6.

In a browser: open Google Drive, search for `vault-it-investor-deck-PRIVATE-v7-core.html`, choose Download and
save it in your `Downloads` folder under that name. Then in Git Bash:
```
ls -l ~/Downloads/vault-it-investor-deck-PRIVATE-v7-core.html
```

## 3. Encrypt it
```
bash tools/encrypt_deck.sh ~/Downloads/vault-it-investor-deck-PRIVATE-v7-core.html
```
It asks for a reader's name, then their password twice (the password does not show as you type). It asks again for the
next reader: press Enter on its own to finish. Enter **every** reader who should have access, each time you run it.
Nothing you type goes into the shell history. It should print `wrote site/investor/index.html`.

## 4. Run the tests
```
bash scripts/run-tests.sh test_deck_private test_site
```
Both should say `ok`. They use their own throwaway password, not yours. If it says `Cannot find module 'playwright'`,
carry on: GitHub runs the same tests at step 7.

## 5. Try it on the laptop
```
npm run build:site
npx wrangler dev --local-upstream localhost
```
In a browser, open `http://localhost:8787/n2qqwgenk52t`.
1. Type a wrong password. It should say the password did not open the deck.
2. Type each reader's password (reload the page in between). The confidentiality notice appears: read it and choose "I understand and agree". Check that the faint name matches that reader, then the slides, the moving house, the 3D charts and the Present button.

Back in Git Bash, press Ctrl+C to stop.

## 6. Commit the encrypted page only, and push
```
git add site/investor/index.html
git status --short
git commit -m "Deck: encrypted page updated"
git push origin claude/deck-private
```
`git status --short` should show one line starting `M`: `site/investor/index.html`. Anything else, stop.
Now delete the downloaded deck:
```
rm ~/Downloads/vault-it-investor-deck-PRIVATE-v7-core.html
```

## 7. Checks before release
In a browser: open `https://github.com/fetapit/vault-it/actions` and wait until the run for your commit is all green.
Red means stop and ask Claude. Then in Git Bash:
```
git fetch origin
git merge-base --is-ancestor origin/release/pioneer-v2 HEAD && echo "ok to release"
```
If it does not print `ok to release`, production has moved on since step 1: run the `git merge` line from step 1,
`git push origin claude/deck-private`, and start step 7 again.

To see what will go live (it should be the private deck page and nothing you did not expect):
```
git log --oneline origin/release/pioneer-v2..HEAD
```
No database or server function changes are part of this.

## 8. Check on your phone
```
npm run dev:phone
```
On the phone (same Wi-Fi), open `https://<the laptop address it prints>:8787/n2qqwgenk52t` (one slash before the
last part). Accept the certificate
warning, enter the password and go through the deck. Press Ctrl+C on the laptop when done.

## 9. Back up, then release (this puts it live for everyone)
First, in Claude Code on the laptop, type: `run queue-keeper: release claude/deck-private`. If it says STOP or ADD,
do what it says before going on. Then in plain Git Bash:
```
git fetch origin
B=backup/release-pioneer-v2-$(date +%Y%m%d-%H%M)
git branch "$B" origin/release/pioneer-v2
git push origin "$B"
git push origin HEAD:release/pioneer-v2
```
Wait a few minutes, then:
```
curl -s https://app.vault-it.co/version.json
git rev-parse HEAD
```
The two commit codes should match. In a browser, open `https://vault-it.co/n2qqwgenk52t`, try a wrong password,
then the right one. To record the release in the work queue, tell Claude it is live.

## The confidentiality notice
The reader must accept it, every time, before the first slide. The wording is a draft for your solicitor. It is in
`tools/encrypt_deck.js` under `CONFIDENTIALITY NOTICE`: give Claude the approved text, then do steps 1 to 9 again.

## Add a reader, remove one, or change a password
Do steps 1 to 9 again. At step 3, enter the list you want from now on: add the new reader, leave out the one you are
removing, or type the new password for the one you are changing. You need every remaining reader's password, so keep
them in your own password manager. The address stays the same.

Old copies of the page stay in the public git history and on any reader's machine, and they still open with the
passwords they were made with. Removing a reader stops them opening later versions, not the copy they could already
open. If a password leaks, treat that version of the deck as readable.

## Take the page down
This replaces the deck with a locked page that holds nothing. Then release it.
```
cd ~/Projects/Vault-It
git fetch origin
git switch claude/deck-private
git pull --ff-only
git merge --no-edit origin/release/pioneer-v2
printf '<!doctype html><title>Taken down</title><body><p>This page has been taken down.</p></body>' > ~/Downloads/taken-down.html
DECK_LABEL_1=nobody DECK_PASSWORD_1="$(openssl rand -base64 24)" node tools/encrypt_deck.js ~/Downloads/taken-down.html
rm ~/Downloads/taken-down.html
git add site/investor/index.html
git commit -m "Deck: page taken down"
git push origin claude/deck-private
```
If the `merge` line reports a conflict, run `git merge --abort` and ask Claude.
Then do steps 7 and 9. Nobody needs the random password. It does not remove older copies from the git history.
To remove the address altogether, ask Claude.
