#!/usr/bin/env bash
# Asks for each reader's name and password, then encrypts the private deck (tools/encrypt_deck.js, docs/DECK_PRIVATE.md).
# What you type here stays out of the shell history and out of every file in the project.
# Run:  bash tools/encrypt_deck.sh <plain deck.html>
set -euo pipefail
deck="${1:?usage: bash tools/encrypt_deck.sh <plain deck.html>}"
[ -f "$deck" ] || { echo "no such file: $deck" >&2; exit 1; }
export MSYS2_ENV_CONV_EXCL='DECK_'   # Git Bash must not rewrite a password that looks like a file path
n=0
while :; do
  label=''
  IFS= read -r -p "Reader $((n + 1)): name for the watermark (press Enter on its own to finish): " label || true
  [ -n "$label" ] || break
  IFS= read -rs -p "Password for this reader: " first || true; echo
  IFS= read -rs -p "Same password again: " second || true; echo
  if [ "$first" != "$second" ]; then echo "Those did not match. Enter this reader again."; continue; fi
  n=$((n + 1))
  export "DECK_LABEL_$n=$label" "DECK_PASSWORD_$n=$first"
done
[ "$n" -gt 0 ] || { echo "No readers entered. Nothing written." >&2; exit 1; }
node "$(dirname "$0")/encrypt_deck.js" "$@"
