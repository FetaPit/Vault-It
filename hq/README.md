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

## Not built yet

- **A live pulse.** A hook on skill and agent calls can append a line to a log, and the building lights the desk that is working. Not wired.
- **The other departments.** Product, support, finance, legal and operations are listed and not mapped.
- **The picture.** Nothing draws this file yet.

The shape of `floor.json` is a first proposal. Change it freely once HQ exists.

## Handovers

`handover/` holds one file per working session, so a new session can pick the work up cold. Start with `handover/marketing-session.md`.
