#!/bin/bash
# Agent HQ status writer. Sets ONE entry in docs/agents/status.json on the status branch (default `hq-status`) with a
# status-only commit, so Agent HQ shows who is working, waiting on the owner or done. Spec: docs/agents/STATUS.md.
#
#   bash scripts/hq-status.sh set <id> <state> ["task"] [--name N] [--floor F] [--agent A] [--branch B] [--kind K]
#   bash scripts/hq-status.sh hook <start|prompt|notify|stop>     # called by .claude hooks; reads the hook JSON on stdin
#   bash scripts/hq-status.sh init                                  # create the status branch from the current file (once)
#
# state: working | waiting (waiting on the owner) | done | idle. floor: talent mkt design eng qa ops owner.
# Env: HQ_STATUS_BRANCH (default hq-status), HQ_NAME, HQ_FLOOR, HQ_AGENT, HQ_SYNC=1 (do not background, for tests).
# Never fails the session: always exits 0. Uses a throwaway shallow clone, so it never touches your working tree.
# Changes nothing when the entry is already current (heartbeat every 30 minutes). No secrets, no prompt text is written.
BR="${HQ_STATUS_BRANCH:-hq-status}"
FILE="docs/agents/status.json"
ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
URL="$(git -C "$ROOT" remote get-url origin 2>/dev/null)" || exit 0
MODE="${1:-}"; shift || true

parse_flags() { # sets ID STATE TASK NAME FLOOR AGENT BRANCH KIND from "$@"
  ID="${1:-}"; STATE="${2:-}"; TASK=""; shift 2 2>/dev/null || true
  [ "${1:-}" ] && [ "${1#--}" = "$1" ] && { TASK="$1"; shift; }
  while [ $# -gt 1 ]; do
    case "$1" in
      --name) NAME="$2";; --floor) FLOOR="$2";; --agent) AGENT="$2";;
      --branch) BRANCH="$2";; --kind) KIND="$2";; esac
    shift 2
  done
}

NAME="${HQ_NAME:-}"; FLOOR="${HQ_FLOOR:-}"; AGENT="${HQ_AGENT:-}"; BRANCH=""; KIND=""
CUR_BRANCH="$(git -C "$ROOT" branch --show-current 2>/dev/null)"

case "$MODE" in
  set) parse_flags "$@";;
  hook)
    EVENT="${1:-}"
    INPUT="$(cat 2>/dev/null)"
    SID="$(printf '%s' "$INPUT" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{console.log(String(JSON.parse(s).session_id||"").replace(/[^A-Za-z0-9]/g,"").slice(0,8))}catch(e){console.log("")}})' 2>/dev/null)"
    [ -n "$SID" ] || SID="$(printf '%s' "$ROOT$CUR_BRANCH" | cksum | cut -d' ' -f1)"
    ID="s-$SID"; BRANCH="$CUR_BRANCH"; KIND="session"
    case "$EVENT" in
      start|prompt) STATE="working"; TASK="Working on ${CUR_BRANCH:-a branch}";;
      notify)       STATE="waiting"; TASK="Needs your input";;
      stop)         STATE="done";    TASK="Finished its turn on ${CUR_BRANCH:-a branch}";;
      *) exit 0;;
    esac;;
  init) ID="__init__";;
  *) echo "usage: hq-status.sh set|hook|init (see header)"; exit 0;;
esac
[ -n "${ID:-}" ] || exit 0

run() {
  tmp="$(mktemp -d 2>/dev/null)" || return 0
  trap 'rm -rf "$tmp"' RETURN
  cd "$tmp" || return 0
  git init -q . && git remote add origin "$URL" || return 0
  ident=(-c user.name=hq-status -c user.email=hq-status@users.noreply.github.com)
  for try in 1 2 3; do
    if git fetch -q --depth=1 origin "$BR" 2>/dev/null; then git checkout -q -B work FETCH_HEAD 2>/dev/null
    elif [ "$MODE" = "init" ]; then git checkout -q --orphan work
      mkdir -p docs/agents; git -C "$ROOT" show "origin/brand-rollout:$FILE" > "$FILE" 2>/dev/null || echo '{"format":1,"updated":"","entries":[]}' > "$FILE"
      git add "$FILE"; git "${ident[@]}" commit -q -m "HQ status: start the status branch" && git push -q origin "work:refs/heads/$BR" 2>/dev/null; return 0
    else echo "hq-status: branch $BR not found on origin (run: bash scripts/hq-status.sh init)" >&2; return 0; fi
    [ -f "$FILE" ] || { mkdir -p docs/agents; echo '{"format":1,"updated":"","entries":[]}' > "$FILE"; }
    changed="$(node -e '
const fs=require("fs"),[f,id,state,task,name,floor,agent,branch,kind,cur]=process.argv.slice(1);
const FLOORS=["talent","mkt","design","eng","qa","ops","owner"],STATES=["working","waiting","done","idle"];
if(!STATES.includes(state)){console.error("hq-status: bad state "+state);process.exit(0)}
const clean=(s,n)=>String(s||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,n);
let j;try{j=JSON.parse(fs.readFileSync(f,"utf8"))}catch(e){j={format:1,entries:[]}}
if(!Array.isArray(j.entries))j.entries=[];
const now=new Date(),iso=now.toISOString().replace(/\.\d+Z$/,"Z");
const old=j.entries.find(e=>e.id===id);
const e=Object.assign({id:clean(id,60),kind:"session"},old||{});
e.state=state;if(task)e.task=clean(task,240);else if(!e.task)e.task="";
if(name)e.name=clean(name,60);else if(!e.name)e.name=clean(branch||id,60);
if(kind)e.kind=clean(kind,20);
if(floor&&FLOORS.includes(floor))e.floor=floor;else if(!e.floor||!FLOORS.includes(e.floor))e.floor="ops";
if(agent)e.agent=clean(agent,40);
if(branch)e.branch=clean(branch,80);else if(!e.branch)e.branch="-";
if(old&&old.state===e.state&&old.task===e.task&&old.name===e.name&&old.floor===e.floor&&old.branch===e.branch&&now-Date.parse(old.updated)<1800e3){console.log("same");process.exit(0)}
e.updated=iso;
j.entries=j.entries.filter(x=>x.id!==id&&!(now-Date.parse(x.updated)>3*864e5&&x.state!=="working")).concat(e);
j.format=1;j.updated=iso;
fs.writeFileSync(f,JSON.stringify(j,null,2)+"\n");console.log("changed");
' "$FILE" "$ID" "$STATE" "$TASK" "$NAME" "$FLOOR" "$AGENT" "${BRANCH:-$CUR_BRANCH}" "$KIND" 2>&1)"
    [ "$changed" = "changed" ] || { [ "$changed" = "same" ] || echo "$changed" >&2; return 0; }
    git add "$FILE" && git "${ident[@]}" commit -q -m "HQ status: $ID $STATE" || return 0
    git push -q origin "work:refs/heads/$BR" 2>/dev/null && return 0
    sleep $((try * 2))
  done
  return 0
}

if [ "$MODE" = "hook" ] && [ -z "${HQ_SYNC:-}" ]; then
  ( run >/dev/null 2>&1 & ) >/dev/null 2>&1
else
  run
fi
exit 0
