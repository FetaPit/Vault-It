# Local models on the Asus

Ollama (simplest, command line) or LM Studio (point and click, also serves an OpenAI style API on localhost). Setup steps for Ollama are in `docs/HARNESS.md` section 3c. Where a size is marked **UNCONFIRMED**, check ollama.com/library for the current tag before you pull.

## Owner's laptop specs (29 Nov 2026)

- Model: ASUS Zenbook Duo UX8406MA, Windows 11 Home (build 26200)
- Processor: Intel Core Ultra 9 185H, 16 cores, 22 threads (integrated Intel graphics and NPU, no dedicated GPU listed; Task Manager GPU page not yet sent)
- Installed RAM: 32 GB (31.4 GB usable; only 8.6 GB free when the report was taken, so about 23 GB was already in use)
- Free disk: not sent (each model is 5 to 20 GB)
- Security: App Control for Business policy is **Enforced** and virtualisation-based security is running. This can block unsigned programs. If Ollama, OpenCode or a model runner will not start, that is the first suspect (**UNCONFIRMED**, not tested on this laptop).

Result: 32 GB, CPU and shared memory only. Close the browser and other heavy apps before loading a big model, or the model will spill into the page file and crawl. Send the Task Manager, Performance, GPU numbers to confirm there is no dedicated graphics memory.

## Picks for this laptop (Core Ultra 9 185H, 32 GB, integrated graphics)

Aim from the owner: integrates well with the setup (Ollama into OpenCode), cost efficient, room to grow. Ollama's OpenCode page says OpenCode needs a **64k or larger context**, so every pick is judged with a 64k context window. Set `OLLAMA_CONTEXT_LENGTH=65536` (steps in `docs/HARNESS.md` 3c). Ollama's GPU page does not name Intel Arc, so expect CPU speed (**UNCONFIRMED**; check `ollama ps`).

| Role | Pick | Size | Why | Status |
| --- | --- | --- | --- | --- |
| Default | `qwen3-coder:30b` | 19 GB (Q4_K_M), 30.5B total, 3.3B active, 256K context, tools badge | Mixture of experts: only 3.3B parameters work per word, so a CPU can keep up far better than a dense 30B. Built for code and tool use, which OpenCode needs. | Size, active parameters, context and tools badge from the Ollama registry via search results, **not a live page read** |
| Fallback, safe on RAM | `qwen2.5-coder:14b` | about 9 GB | Dense 14B: slower per word than the default but far lighter on memory. Use it when you cannot close other apps. | Size **UNCONFIRMED** |
| Fast and small | `qwen2.5-coder:7b` | about 5 GB | Sorting, tagging, one-line answers. | Size **UNCONFIRMED** |
| Later, if you add a graphics card or a bigger machine | `qwen3-coder:30b` at higher quality, or a 70B | 40 GB and up | Not for this laptop. Use Scaleway's hosted models instead. | n/a |

Memory budget for the default: 19 GB for the model plus the 64k context cache (a few GB; less with `OLLAMA_KV_CACHE_TYPE=q8_0`, saving **UNCONFIRMED**) leaves about 8 GB for Windows. On the day of your report 23 GB was already in use, so **close the browser and other heavy apps first** or use the 14B fallback. If `ollama ps` shows the model spilling to disk, drop to the fallback.

Why not the others: `gpt-oss:20b`, `gemma` and `mistral-small` could not be checked (ollama.com library pages were not reachable from the cloud session), so they are not recommended until a session or you check their tags and sizes at ollama.com/library. Growth path: start local, move heavier read-only work to Scaleway (`gpt-oss-120b`, `qwen3-coder-30b-a3b-instruct`), keep Claude for app code.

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
