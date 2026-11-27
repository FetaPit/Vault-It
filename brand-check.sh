#!/usr/bin/env bash
# Fails if Syne is used for anything other than the wordmark.
cd "$(dirname "$0")" || exit 1
fail=0
bad(){ echo "FAIL $1"; fail=1; }
grep -qE -e '--font-display:[^;]*Syne' vault-it-tokens.css vault-it-brand-book.html && bad "--font-display must be DM Sans"
grep -qE '"display": *"Syne' vault-it-tokens.json && bad "tokens.json display font must be DM Sans"
grep -qE "display: *\['Syne" tailwind.vault-it.js && bad "tailwind display font must be DM Sans"
for f in vault-it-components.css vault-it-brand-book.html print/vault-it-trial-card.src.html; do
  hits=$(grep -nE "font-family:['\"]?Syne" "$f" | grep -vE '\.wm|@font-face')
  [ -n "$hits" ] && bad "$f sets Syne outside .wm:
$hits"
done
[ $fail = 0 ] && echo "brand-check: OK, Syne is wordmark only" || exit 1
