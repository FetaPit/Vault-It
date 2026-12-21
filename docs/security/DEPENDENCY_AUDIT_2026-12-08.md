# Dependency audit: wrangler upgrade, 8 Dec 2026

Scope: an `npm audit` of the lockfile before and after upgrading the Cloudflare deploy tool. This is an automated dependency check against the public advisory database. It is not a penetration test, an audit of our code or a statement about the live service.

Owner approval: Pete, 8 Dec 2026, "Upgrade wrangler and re-run the audit". Branch `v098/wrangler-upgrade`, cut from `release/pioneer-v2` (1c880ce). Nothing was deployed.

## Before (as on production, wrangler 4.153.0)

| Command | Result |
|---|---|
| `npm audit --omit=dev` | 0 vulnerabilities |
| `npm audit` (full) | 3 high |

The three findings were one chain, all in the deploy tool and only present as dev dependencies:

- `ws` 8.21.0, high: memory exhaustion DoS via unbounded automatic pong responses (GHSA-37g9-w4hg-h9qr). Affects 8.0.0 to 8.22.2.
- `miniflare` 5.20261023.0-beta, high: depends on the vulnerable `ws`.
- `wrangler` 4.153.0, high: depends on the vulnerable `miniflare`.

None of these ship in the site or the Worker. They run on a build machine (local dev server and Workers Builds).

## Change

- `package.json`: `wrangler` pinned from `4.153.0` to `4.171.0` (exact). Nothing else in `package.json` changed.
- `package-lock.json`: 58 package entries changed, all under wrangler's own tree.
  - Upgraded: `wrangler` 4.153.0 to 4.171.0, `miniflare` 5.20261023.0-beta to 5.20261201.0-beta, `workerd` and the five `@cloudflare/workerd-*` binaries 1.20261023.1 to 1.20261201.1, `ws` 8.21.0 to 8.23.1, plus small bumps to `@cloudflare/kv-asset-handler`, `@jridgewell/resolve-uri`, `semver`, `tslib`, `undici`.
  - Added (new in wrangler 4.171.0, pulled in by `@cloudflare/workers-utils` and the `cloudflare` API client): 43 packages, mostly small transitive helpers (`node-fetch`, `form-data`, `mime-types`, `dotenv`, `chalk`, `@types/*`, `get-intrinsic` and friends). Full list in the commit diff.
  - Removed: `blake3-wasm`.
- 4.171.0 was used as asked. The audit tool's own suggestion was 4.171.1; 4.171.0 already clears the advisory (`ws` 8.23.1 is outside the affected range).
- Not changed: `wrangler.jsonc`, `worker/`, app code, secrets.

## After (wrangler 4.171.0)

| Command | Result |
|---|---|
| `npm audit --omit=dev` | 0 vulnerabilities |
| `npm audit` (full) | 0 vulnerabilities |

## Checks run

| Check | Result |
|---|---|
| `npm ci --dry-run` | lockfile consistent |
| `npm run build:site` | built, no errors |
| `npx wrangler deploy --dry-run` (reports wrangler 4.171.0, assets read, `env.ASSETS` binding) | worked, exited without deploying |
| `bash scripts/run-tests.sh server` | ALL PASSED (includes test_worker_routes, test_worker_demo_route, test_worker_trial_route, test_worker_starts, test_site, test_version) |
| `bash scripts/run-tests.sh test_sw test_worker_starts test_worker_routes test_worker_demo_route test_site` | ALL PASSED |

No real deploy was run. No browser suite was run: no app code changed.

## What is left

- Known findings: none, at the time of this audit.
- Limits: `npm audit` only knows published advisories for npm packages. It says nothing about our own code, the Supabase functions, configuration or the hosting account. The `workerd` binary is a prebuilt runtime from Cloudflare and is covered only as far as advisories exist for it.
- Risk to watch: the upgrade moves `workerd` and `miniflare` a few weeks forward and adds new transitive packages. The first Workers Builds run on `release/pioneer-v2` after this merges is the real proof; check that build and the live `version.json` after it.
- Re-run `npm audit` after any dependency change and before each release.
