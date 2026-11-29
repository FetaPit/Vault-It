# Vision trial: Scaleway open model against Anthropic, for reading portfolio screenshots

Owner ask (29 Nov 2026, decisions questionnaire c2): "Run a side-by-side test" of an open model on Scaleway Generative APIs (EU hosted) against the current Anthropic model. Queue: Session E under "Agnostic agent harness". Status: harness built and tested offline; nothing has run against either provider yet.

Nothing here touches production. No change to `portfolio-vision`, no deploy, no Supabase change.

## 1. What the function does today

`supabase/functions/portfolio-vision/index.ts`

- In: 1 to 4 images (JPEG, PNG, WebP, up to about 2 MB each) from a signed-in user. Allowance per plan is taken before the model call and given back if the AI service fails.
- Request: one Anthropic Messages call, `claude-sonnet-5-5` (secret `VISION_MODEL`), `max_tokens` 4096, one tool `report_holdings`, no forced `tool_choice`. A JSON object in a text reply is accepted as a fallback.
- Prompt: extract every fully visible row, no duplicates across overlapping screenshots, plain numbers (`-£2.26 (41.17%)` gives pl -2.26), never invent share counts, Yahoo ticker only if confident, name the platform.
- Output schema: `portfolio`, `accountValue`, `platform`, `currency`, `holdings[]` of `name`, `ticker`, `value`, `shares`, `pl`, `weightPct` (only `name` and `value` required).
- Validation is light: the reply needs a `holdings` array; rows without a name are dropped; any non-number becomes null; names cut to 80 characters, at most 60 rows. **There is no cross-check of the figures.** The model's reading of every digit goes to the user, who reviews it in the app (`stkShotReview`). That is why figure accuracy is the deciding measure.
- After the model: Yahoo search adds ticker candidates. This is independent of the model and stays as it is.

## 2. The harness (`tools/vision-trial/`)

| File | Job |
|---|---|
| `prompt.js` | Reads the prompt and tool schema out of the function source, so the trial cannot drift from production. |
| `gen_samples.js` | Draws synthetic investing-app screenshots with Playwright, with the exact answer in `samples/truth.json`. No real user data. |
| `providers.js` | Anthropic adapter (same request shape as production) and Scaleway adapter (OpenAI-compatible `chat/completions`, tool call with JSON-in-text fallback). Keys from environment variables only. |
| `score.js` | Scoring, in whole pence. |
| `prices.json` | Token prices, typed in by hand on the day. |
| `run.js` | Runs each configured provider over every sample N times and prints and saves the table. |
| `tests/test_vision_trial.js` | Offline checks of the scoring, the adapters and the prompt link. Runs in `server` tests. |

Samples (5 images, 4 cases): dark pie app with truncated names and negative P/L; light broker with share counts to four decimals; five-figure values with thousands separators; a scrolled pair where two rows repeat across both screenshots and each has a half-visible edge row that must be skipped.

Scored per run: every figure exact to the penny (value, shares, P/L, weight, account value), wrong figures, missing figures, **invented figures** (a share count where none is printed), rows found, duplicates, extra rows (the half-visible ones), tickers right and tickers wrong (counted apart from null), schema valid, latency (median), cost per image (from reported tokens and `prices.json`).

Commands (Git Bash, `~/Projects/Vault-It`, or any cloud session):

```
node tools/vision-trial/gen_samples.js            # only if you change the samples
node tools/vision-trial/run.js --dry              # proves the harness: must say 100%
node tools/vision-trial/run.js --providers anthropic
node tools/vision-trial/run.js                    # both, 3 repeats each
```

Results land in `tools/vision-trial/results/` (git-ignored).

## 3. What Pete must do

I can run neither side until these are done. Keys never go in chat or the repo.

1. **Scaleway account and key (Pete does this, in a browser).** Create an account at scaleway.com, open Generative APIs, create an API key. Pick the Paris region if asked (EU). Check on scaleway.com which vision models are listed and their price per million tokens; I saw `mistral-small-3.2-24b-instruct-2506` (about 0.15 EUR in, 0.35 EUR out) and newer Qwen vision models in search results, but the pages would not load for me, so treat every id and price as unconfirmed.
2. **Put the key in the cloud environment as a secret** named `SCALEWAY_API_KEY` (claude.ai, environment settings, secrets). Say "done" in the session. Do not paste it.
3. **Anthropic key for the trial.** No `ANTHROPIC_API_KEY` is set in this environment, and the one in Supabase secrets is not reachable from here. Add a separate, low-limit key as an environment secret `ANTHROPIC_API_KEY`, or tell me to skip the Anthropic side and use your numbers.
4. **Prices.** Type today's Anthropic price (input and output per million tokens) into `prices.json`, or send me the figures. I will not guess them.
5. **Optional, better evidence:** two or three real screenshots you are happy to share, with names and account numbers blurred. Without them the verdict is on synthetic images only, which are cleaner than real phone screenshots.

Cost of a run is pennies: 5 images, 3 repeats, per provider.

If Scaleway is chosen later, check with the privacy notice: it names every outside host the app talks to (`tests/test_beta_client.js`), and screenshots would go to a new processor (EU hosted). That needs the notice and any processor list updated, and Pete's yes, before any switch.

## 4. Decision rule

Compare Scaleway with Anthropic on the same samples and repeats (at least 3 each). Switch only if **all** hold:

1. Figures exact (percentage) is at least equal to Anthropic's.
2. Invented figures are no more than Anthropic's, and wrong figures are not worse. A confident wrong number is worse than a missing one, because the user may not spot it.
3. Schema valid is 100%.
4. Rows found is at least equal, and duplicates plus extras are no more than Anthropic's.
5. Tickers right is within 5 points (tickers are checked again by the Yahoo step, so this is a softer test).
6. Median latency under 15 seconds and no more than twice Anthropic's.
7. Cost per image is lower. If it is not, there is no reason to switch.

Otherwise keep Anthropic. If it only fails rule 1 by a small margin on synthetic images, run again with the real approved screenshots before deciding. A pass is a recommendation for a follow-up build item (a `VISION_PROVIDER` secret in the function, with a failing test first, `rollout-qc`, and the owner's yes to deploy), not a switch.

## 5. Results template (fill in after a run)

Run date: ____ . Repeats: ____ . Samples: synthetic (5 images) / plus approved real: ____ .
Anthropic model: ____ . Scaleway model id (confirmed from the models list): ____ . Prices entered on: ____ .

| provider | model | exact samples | figures exact | wrong | missing | invented | rows found | duplicates | extra | tickers right | schema valid | median ms | cost per image |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| anthropic | | | | | | | | | | | | | |
| scaleway | | | | | | | | | | | | | |

Worst misses (from the saved JSON, `perSample.*.wrong`): ____

| Rule | Pass? | Note |
|---|---|---|
| 1 Figures exact at least equal | | |
| 2 Invented and wrong no worse | | |
| 3 Schema 100% | | |
| 4 Rows, duplicates, extras | | |
| 5 Tickers within 5 points | | |
| 6 Latency | | |
| 7 Cheaper | | |

Verdict: switch / keep Anthropic / rerun with real screenshots. Decided by: ____ on ____ .
