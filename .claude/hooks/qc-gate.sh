#!/bin/bash
# PreToolUse gate on Bash: a `git commit` that includes app code needs a rollout-qc PASS for exactly the staged change.
# App code = index.html, landing.html, recover.html, sw.js, manifest, src/, site/, worker/, supabase/.
# Docs, tests, tools and queue-only commits pass straight through. Exit 2 blocks the call and shows the reason to Claude.
input=$(cat)
# Windows often has no python3 (or only the Store stub): try python and py -3, else read the raw JSON so the gate never fails open
PY=""; for c in python3 python "py -3"; do $c -c "import json" >/dev/null 2>&1 && { PY=$c; break; }; done
if [ -n "$PY" ]; then
  cmd=$(printf '%s' "$input" | $PY -c 'import json,sys
try: print(json.load(sys.stdin).get("tool_input",{}).get("command",""))
except Exception: print("")' 2>/dev/null)
else cmd=$(printf '%s' "$input" | sed 's/\\"/"/g'); fi
printf '%s' "$cmd" | grep -qE '(^|[;&| "])git( -C [^ ]+)? commit\b' || exit 0
# Judge the tree the commit really runs in (30 Nov 2026: commits made in a git worktree under /tmp slipped through, because the
# gate looked at the project folder): start from the hook input's cwd, then follow `git -C <dir>` or the last `cd <dir>` in the command.
base=""; [ -n "$PY" ] && base=$(printf '%s' "$input" | $PY -c 'import json,sys
try: print(json.load(sys.stdin).get("cwd",""))
except Exception: print("")' 2>/dev/null)
cd "${base:-${CLAUDE_PROJECT_DIR:-.}}" 2>/dev/null || cd "${CLAUDE_PROJECT_DIR:-.}" 2>/dev/null || exit 0
tgt=$(printf '%s' "$cmd" | grep -oE 'git -C [^ ;&|]+' | head -1 | sed -E 's/^git -C //')
[ -z "$tgt" ] && tgt=$(printf '%s' "$cmd" | grep -oE '(^|[;&|(] *)cd +[^ ;&|)]+' | tail -1 | sed -E 's/^.*cd +//')
tgt=${tgt//\"/}; tgt=${tgt//\'/}; tgt=${tgt/#\~/$HOME}
if [ -n "$tgt" ]; then cd "$tgt" 2>/dev/null || { echo "QC gate: cannot open $tgt to check the staged change" >&2; exit 2; }; fi
git rev-parse --show-toplevel >/dev/null 2>&1 || exit 0
cd "$(git rev-parse --show-toplevel)" || exit 0
app=$(git diff --cached --name-only 2>/dev/null | grep -E '^(index\.html|landing\.html|recover\.html|sw\.js|manifest\.webmanifest|src/|site/|worker/|supabase/)')
[ -z "$app" ] && exit 0
if printf '%s' "$cmd" | grep -qE ' (-a|--all|-am)\b'; then
  echo "QC gate: commit without -a. Stage the files, run rollout-qc on the staged change, then commit." >&2; exit 2
fi
# index.html is built from src/app: a commit touching either must keep them byte for byte in step (docs/APP_SOURCE.md)
if printf '%s' "$app" | grep -qE '^(index\.html|src/app/)' && [ -f src/app/manifest.json ]; then
  node tools/build_app.js --check >/dev/null 2>&1 || { echo "Build gate: index.html does not match src/app. Edited the parts? run node tools/build_app.js. Edited index.html? run node tools/build_app.js --absorb. Then stage both." >&2; exit 2; }
fi
want=$(git diff --cached --binary | sha256sum | cut -d' ' -f1)
have=$(cat shots/qc/QC_PASS 2>/dev/null)
if [ "$want" != "$have" ]; then
  echo "QC gate: the staged app change ($(echo "$app" | wc -l) file(s)) has no rollout-qc PASS, or it changed after QC. Run the ship-item skill step 4 (rollout-qc agent) on the staged change, then commit." >&2
  exit 2
fi
exit 0
