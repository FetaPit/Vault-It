#!/bin/bash
# Prints the open work queue (docs/QUEUE.md) so no instructed task is skipped. Runs at session start and on every
# prompt (short form). Reads only; never fails the session.
Q="${CLAUDE_PROJECT_DIR:-$(pwd)}/docs/QUEUE.md"
[ -f "$Q" ] || exit 0
MODE="${1:-start}"
open=$(awk '/^## Open/{f=1;next} /^## /{f=0} f && /^- \[[ ~]\]/' "$Q")
n=$(printf '%s\n' "$open" | grep -c '^- ' || true)
[ "$n" -gt 0 ] || { echo "Queue (docs/QUEUE.md): nothing open."; exit 0; }
if [ "$MODE" = "prompt" ]; then
  echo "Queue check (docs/QUEUE.md, $n open, owner's order; a new ask goes on the list this turn, after the open items unless the owner reorders):"
  # Titles only on every prompt (full text is in the file and printed at session start)
  printf '%s\n' "$open" | head -3 | sed 's/ (instructed.*//; s/^/  /' | cut -c1-160
  [ "$n" -gt 3 ] && echo "  ... and $((n-3)) more"
else
  echo "WORK QUEUE (docs/QUEUE.md): $n open item(s), in the owner's order. Do them top to bottom; add every new request to the file before starting it."
  printf '%s\n' "$open" | sed 's/^/  /'
  # Last decisions and lessons (docs/DECISIONS.md), so a new session starts from what earlier ones learned
  D="${CLAUDE_PROJECT_DIR:-$(pwd)}/docs/DECISIONS.md"
  if [ -f "$D" ]; then
    echo "RECENT DECISIONS AND LESSONS (docs/DECISIONS.md, newest last; private ones are in Drive: HQ decisions and lessons log):"
    grep -E '^[0-9]{4}-[0-9]{2}-[0-9]{2} \|' "$D" | tail -8 | cut -c1-240 | sed 's/^/  /'
  fi
  # Searchable memory (tools/memory.mjs, docs/plans/HQ_MEMORY_DESIGN.md): one line with the count and entries due for review
  M="${CLAUDE_PROJECT_DIR:-$(pwd)}/tools/memory.mjs"
  [ -f "$M" ] && command -v node >/dev/null 2>&1 && (cd "${CLAUDE_PROJECT_DIR:-$(pwd)}" && timeout 4 node "$M" status 2>/dev/null | head -1 | sed 's/^/  /') || true
fi
exit 0
