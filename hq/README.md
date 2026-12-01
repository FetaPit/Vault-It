# Vault·It floor

`floor.json` is this venture's floor in PT Live Design HQ. Each venture repo carries its own. The building stacks whatever floors it finds.

| In the file | What it is | What the building can draw |
| --- | --- | --- |
| `departments` and `desks` | Every job on the floor and who sits there: an agent, a person, a tool, or nobody | One desk per job, coloured by seat and status |
| `people` | The humans | Who covers which desks |
| `open_roles` | Proposed hires, each with a verdict: agent, tool or person | Empty desks with a sign on them |
| `breaks` | Where the work stopped, why, and what fixed it | Warning lights. Three open breaks on one desk is a hire |
| `hiring_rule` | How we choose between an agent, a tool and a person | The key |

## How the team is built

- **Staff** are agents in `.claude/agents/`. Call one by name in Claude Code.
- **Training** is skills in `.claude/skills/`. An agent's `skills` line lists what it is trained in.
- **Memory** is `marketing/brain/`.

A desk in `floor.json` points at its agent file and lists its skills, so the building and the team read the same thing.

## The picture

`floor.html` draws `floor.json` with the camera and block drawing from `vault-it-3d-engine.js`. Open it through a web server, not as a file. "Whole floor" shows every department. Pick a department to see its desks by name. Tap a desk for its job, evidence, open role and breaks.

## What is mapped

All six departments, 54 desks. Marketing was mapped by the marketing session. The other five were mapped on 1 December 2026 from a scan of past sessions, which read the latest pages of each transcript and not every word. A desk that says "not known" means nobody has confirmed its status.

This repo is public. Where the evidence is private, the desk says the detail is in the private handover for that department, and nothing more.

## Not built yet

- **A live pulse.** A hook on skill and agent calls can append a line to a log, and the building lights the desk that is working. Not wired here.
- **The tower.** One floor is drawn. Other ventures have no floor file yet.

The shape of `floor.json` is a first proposal. Change it freely once HQ exists.

## Handovers

`handover/` holds one file per working session, so a new session can pick the work up cold. Start with `handover/marketing-session.md`.
