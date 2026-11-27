---
name: make-card
description: Build a virtual business card from a QC-passed brief, the PT Live Design way, following docs/VIRTUAL_CARD_SOP.md. Checks the brief marker, the deposit and the assets first, then builds in the SOP's phases with tests, screenshots and an independent rollout-qc PASS, publishes a private preview and stops for the owner's review. Use only when the owner says go on a specific card job.
argument-hint: "cards/<slug>"
disable-model-invocation: true
---

Job: $ARGUMENTS

This skill builds one card. It deploys nothing and sends nothing. Read `docs/CARD_DESIGN_GUIDE.md` first (house style, motion, QR, the checklist). Everything not scripted yet follows `docs/VIRTUAL_CARD_SOP.md`; read only the phase you are on (`grep -n '^## Phase' docs/VIRTUAL_CARD_SOP.md`, then `sed -n`), not the whole file. Sonnet; Haiku (`scout`, `grunt`) for searches and mechanical edits; Opus only if a signature variant needs real design. One fresh session per job. `/compact` at 35%.

## 0. Gates (stop and say which one fails)
1. `cards/<slug>/.brief-qc-pass` exists and equals `sha256sum cards/<slug>/brief.md`. If not: run the `card-intake` skill's QC step again. Never build from an unchecked or changed brief.
2. `status:` is `deposit-paid` or later, and assets are `assets-ok` (rights in writing). If not: stop and ask the owner.
3. `queue-keeper` agent with the job; claim the queue line `[~] (cloud)` and push it to `brand-rollout`.
4. Branch `v09x/card-<slug>` from the working branch. Never a release branch.

## 1. Build (SOP phases 1 to 6)
Work phase by phase, one commit per phase. Mark each in `cards/<slug>/status.md`.
- **Today manual, in this order:** copy `site/chrisbowser/` to `site/<slug>/`; replace every personal detail from the brief; photo cut-out (Canva `remove-background` or a local tool); signature layers and pen paths (`tools/card-kit/trace_helpers.py`, `move_underline_tail.py`; this is the long step, delegate it to a `card-builder`-style subagent with the SOP phases 3 and 4 and a one-paragraph result contract); `python3 tools/card-kit/make_qr.py https://<slug>.ptlive.design site/<slug>/quill.png`; `python3 tools/card-kit/make_icons.py site/<slug>/quill.png site/<slug>`.
- **Later, scripted:** a generator reads the brief and the assets and does all of the above (SOP "Many cards, one Worker" and the service doc's build order, steps 2 to 4). When it exists this skill becomes: run it, read the report.
- Failing test first (copy `tests/test_chris_card.js` to `tests/test_<slug>_card.js`, edit expected strings); named tests only (`bash scripts/run-tests.sh test_<slug>_card test_worker_routes test_ptlive_export`).

## 2. Evidence
Screenshots at 390 and 1100 px: front at rest, mid-signature, finished, back with QR, mid-turn, edge-on, favicon and icon. Make one composite sheet and open that, not every image. Decode the QR with `zxing-cpp` at 320, 390 and 1100 px (and 2x, 3x). Never trust an unscanned code.

## 3. QC and preview
`rollout-qc` on the staged change (owner's words = the brief's acceptance list). PASS before any commit. Commit without `-a`, push the branch, publish a private preview artifact. Then stop: notify the owner and wait. Changes come back as plain messages; keep a round count in `status.md`.

## 4. Never without the owner's yes
Hosting (a Worker host rule and custom domain), the Supabase function, sending the client anything, taking payment, releasing. After sign-off the owner says "go live" and the SOP's phases 8 and 9 follow.
