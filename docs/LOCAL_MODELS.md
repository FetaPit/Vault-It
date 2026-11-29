# Local models on the Asus

Ollama (simplest, command line) or LM Studio (point and click, also serves an OpenAI style API on localhost). Setup steps for Ollama are in `docs/HARNESS.md` section 3c. Model names and sizes below come from 2026 roundups and are **UNCONFIRMED**: check ollama.com/library for the current tag and size before you pull.

## Owner's laptop specs (29 Nov 2026)

- Model: ASUS Zenbook Duo UX8406MA, Windows 11 Home (build 26200)
- Processor: Intel Core Ultra 9 185H, 16 cores, 22 threads (integrated Intel graphics and NPU, no dedicated GPU listed; Task Manager GPU page not yet sent)
- Installed RAM: 32 GB (31.4 GB usable; only 8.6 GB free when the report was taken, so about 23 GB was already in use)
- Free disk: not sent (each model is 5 to 20 GB)
- Security: App Control for Business policy is **Enforced** and virtualisation-based security is running. This can block unsigned programs. If Ollama, OpenCode or a model runner will not start, that is the first suspect (**UNCONFIRMED**, not tested on this laptop).

Result: use the **32 GB tier** below, with CPU and shared memory only. Close the browser and other heavy apps before loading a big model, or the model will spill into the page file and crawl. Send the Task Manager, Performance, GPU numbers to confirm there is no dedicated graphics memory.

## Picks by RAM

Without a dedicated graphics card the model runs on the CPU and shared memory. Expect a few words a second, not instant. Mixture-of-experts models (the "a4b" or "30b-a3b" style names) are faster for their size. Leave 6 to 8 GB of RAM free for Windows and Cursor.

| RAM | Pick | Approx. size | Notes |
| --- | --- | --- | --- |
| 16 GB | `qwen2.5-coder:14b` | about 9 GB | Steady all-rounder for reading and summarising code. Our default in `opencode.json`. |
| 16 GB | `gpt-oss:20b` | fits in 16 GB per one roundup | Worth a trial for reasoning; check it leaves room for the context window. |
| 16 GB | a 7B to 8B model (`qwen2.5-coder:7b`) | about 5 GB | Fastest; for sorting, tagging, short drafts. |
| 32 GB | `qwen3-coder:30b` | about 19 GB | The roundups' coding pick, but they assume a 24 to 32 GB GPU or a 32 GB Mac. It is a mixture-of-experts model, so it may be tolerable on the 185H CPU; try it second, with other apps closed, and only if free RAM is above 22 GB. |
| 32 GB | `qwen2.5-coder:32b` | about 20 GB | Older reference model. Slow on CPU. |
| 32 GB | `qwen2.5-coder:14b` with a 32k context | about 9 GB plus context | **Start here on this laptop.** Best speed to quality trade, leaves room for Windows and Cursor. |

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
