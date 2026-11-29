# Agent HQ status file

`docs/agents/status.json` is what Agent HQ shows live. It lives on the `hq-status` branch (until that exists, on `brand-rollout`); HQ reads it through the GitHub connector (same route as Venture Control), refreshing every minute.

## Automatic (hooks)
`scripts/hq-status.sh` writes your entry for you: `.claude/settings.json` hooks call it on session start and each prompt (`working`), on a notification (`waiting`, "Needs your input") and on stop (`done`). It uses a throwaway shallow clone, never touches your working tree, writes no prompt text, and changes nothing when the entry is already current (30 minute heartbeat). Set a real task and floor yourself with `bash scripts/hq-status.sh set <id> <state> "task" --name N --floor F --agent A --branch B`. One-off setup: `bash scripts/hq-status.sh init` creates the branch. Before that, exclude `hq-status` from Cloudflare Workers Builds preview builds (every push would start one).

## The rule (one line)
Each session or scheduled job updates its own entry in `docs/agents/status.json` on `brand-rollout` when it starts, changes state, or needs the owner, with a small status-only commit; never edit anyone else's entry.

## Entry
| field | values |
| --- | --- |
| `id` | stable, unique, kebab-case (`session-d`, `job-stale-claims`) |
| `kind` | `session`, `agent` or `job` |
| `name` | label shown in HQ |
| `floor` | `talent`, `mkt`, `design`, `eng`, `qa`, `ops`, `owner` |
| `agent` | optional agent id (`david`, `fin`, `qc` ...) so its desk pod lights; floor-only if omitted |
| `state` | `working`, `waiting` (waiting on the owner, shows in "Waiting on you"), `done`, `idle` |
| `task` | one short line; for `waiting`, the question the owner must answer |
| `branch` | branch or `-` |
| `updated` | ISO 8601 UTC. A `working` entry older than 6 hours shows as stale (no glow) |

Set `done` and leave the entry, or delete it when stale. No secrets, no personal data. British English, no em dashes.
