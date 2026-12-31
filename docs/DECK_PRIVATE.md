# The private investor deck (password page)

The deck lives at `vault-it.co/investor`. The repository is public, so only an encrypted copy is committed
(`site/investor/index.html`). The readable deck is a private file in Google Drive and is never committed.
The page is `noindex`, disallowed in `robots.txt` and left out of the sitemap.

Until you run the steps below, the page holds a placeholder. Do not release before encrypting the real deck.

## Choose the password
- Use at least four or five random words. At least 12 characters is enforced.
- Anyone can copy the encrypted page and try passwords at their own pace, so the password is the only lock.
- Do not tell Claude the password, and do not put it in a file in the project.
- Send it to the reader separately from the link.

## Encrypt it (plain Git Bash on the laptop, not inside Claude)
1. In a browser, download `vault-it-investor-deck-PRIVATE.html` from Google Drive into `Downloads`.
2. In plain Git Bash, one line at a time:

```
cd ~/Projects/Vault-It
git fetch origin claude/deck-private
git switch claude/deck-private
git pull
read -rs -p "Deck password: " DECK_PASSWORD; export DECK_PASSWORD; echo
node tools/encrypt_deck.js ~/Downloads/vault-it-investor-deck-PRIVATE.html
unset DECK_PASSWORD
git add site/investor/index.html
git commit -m "Deck: encrypted page updated"
git push
```

3. Delete the downloaded file from `Downloads`.

## Check, then release
1. In a browser, open the preview link for the branch (if Cloudflare preview builds are on) and add `/investor`.
   Or in plain Git Bash, `npm run build:site` must finish without errors.
2. Release as usual (`/release` in Claude Code on the laptop). Nothing goes live until you do.
3. In a browser, open `vault-it.co/investor`, enter the password and click through every slide.

## Changing the deck or the password
Run the steps again and release. Old encrypted copies stay in the git history and on any reader's machine,
and they still open with the old password. If a password leaks, assume that version of the deck is readable.
