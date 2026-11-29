# Venture Control (ventures.ptlive.design)

One Cloudflare Worker (`worker.js`) with a D1 database (`schema.sql`, EU). It serves the page and a small API. No outside hosts except the Google Tasks sync (below).

- **Sign-in:** the owner opens `/?key=<PETE_KEY>` once; the Worker sets an HttpOnly cookie. Machines send `Authorization: Bearer <INGEST_TOKEN>`. Both are Worker secrets, never in this repo. Cloudflare Access is the planned replacement once Zero Trust is on.
- **API:** `GET /api/state`, `POST /api/tasks` (upsert by `id` or `external_key`), `POST /api/deps` (reason required; real dependencies only), `POST /api/ingest/status` (Agent HQ `status.json`), `POST /api/sync[?dry=1]`, `POST /api/events`.
- **Data model:** ventures, tasks (title in the owner's words, `quote`, `source`, `owner`, `state` inbox/next/doing/waiting/blocked/review/done, tags, `stale`), deps, events, archive, meta.
- **Migration:** `node seed.mjs <old board snapshot.json> <QUEUE.md> --json` builds the task list: Vault-It tasks come from `docs/QUEUE.md`, other ventures' open tasks are kept for manual review, done and seeded Vault-It tasks stay in the old board.

## Google Tasks sync
A cron (`*/10 * * * *`) runs `syncGoogle`. It does nothing until the secret `COMPOSIO_API_KEY` exists. It pushes the owner's waiting and in-progress, non-stale tasks into the Google list "Venture Control" (as `[VC] title`), marks tasks done when ticked on the phone, and brings phone-made tasks into the inbox (tag `from-phone`). It reaches Google through Composio's connected account. The Composio request shape was written without docs access: run `POST /api/sync?dry=1` after setting the key and fix `gt()` if it differs.

## Deploy
Reference config in `wrangler.jsonc`. Create the secrets first (`wrangler secret put ...`), apply `schema.sql` to the D1 database, then `wrangler deploy`. A more specific route `ventures.ptlive.design/*` was needed because `*.ptlive.design/*` already points at another Worker.
