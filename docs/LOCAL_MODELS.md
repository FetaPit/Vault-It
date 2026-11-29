# Local models on the Asus

Ollama (simplest, command line) or LM Studio (point and click, also serves an OpenAI style API on localhost). Setup steps for Ollama are in `docs/HARNESS.md` section 3c. Model names and sizes below come from 2026 roundups and are **UNCONFIRMED**: check ollama.com/library for the current tag and size before you pull.

## Owner's laptop specs (slot, fill in)

- Model: Asus ZenBook Duo (exact model: ______)
- Processor: ______
- Installed RAM: ______ GB
- GPU (Task Manager, Performance, GPU): ______ , dedicated memory ______ GB
- Free disk: ______ GB (each model is 5 to 20 GB)

Once these are filled in, ask a session to pick from the tiers below and update this file.

## Picks by RAM

Without a dedicated graphics card the model runs on the CPU and shared memory. Expect a few words a second, not instant. Mixture-of-experts models (the "a4b" or "30b-a3b" style names) are faster for their size. Leave 6 to 8 GB of RAM free for Windows and Cursor.

| RAM | Pick | Approx. size | Notes |
| --- | --- | --- | --- |
| 16 GB | `qwen2.5-coder:14b` | about 9 GB | Steady all-rounder for reading and summarising code. Our default in `opencode.json`. |
| 16 GB | `gpt-oss:20b` | fits in 16 GB per one roundup | Worth a trial for reasoning; check it leaves room for the context window. |
| 16 GB | a 7B to 8B model (`qwen2.5-coder:7b`) | about 5 GB | Fastest; for sorting, tagging, short drafts. |
| 32 GB | `qwen3-coder:30b` | about 19 GB | The roundups' coding pick, but they assume a 24 to 32 GB GPU or a 32 GB Mac. On a laptop CPU it will be slow; try it, do not rely on it. |
| 32 GB | `qwen2.5-coder:32b` | about 20 GB | Older reference model. Slow on CPU. |
| 32 GB | `qwen2.5-coder:14b` with a 32k context | about 9 GB plus context | Probably the best speed to quality trade on this laptop. |

70B and bigger models need a GPU server (hourly rental on Scaleway or DigitalOcean). Not for the laptop.

## Use them for

- Summarising docs, queue lines, meeting notes and long pages.
- Searching and sorting the repo: "where is X", file lists, tag and triage.
- First drafts of docs, e-mails and release notes that you or Claude will edit.
- Anything offline, or anything you would rather keep on the laptop.

## Do not use them for

- App code that will ship: `index.html`, `src/`, `site/`, `worker/`, `supabase/`, `landing.html`. These go through Claude Code and the QC gate.
- Money logic: deposits, prices, brick value, mortgage and stamp duty maths. Wrong figures here are a product failure.
- 3D house builder geometry and level rules.
- Security, PIN, auth and privacy wording.
- Anything that commits, pushes, deploys or touches Supabase. Our `opencode.json` denies these and the local agent cannot edit.

## Habits

- One model loaded at a time. `ollama ps` shows what is loaded; `ollama stop <name>` frees memory.
- Set `OLLAMA_CONTEXT_LENGTH` (32768 is a start). Bigger context costs RAM.
- Treat local output as a draft. Never paste real user data into any model session.
