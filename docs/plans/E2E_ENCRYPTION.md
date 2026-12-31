# End-to-end encryption for Vault-It: plan for the owner's approval

Status: **plan only, 31 Dec 2026**. Nothing is applied, deployed or released, and no app code has changed. Read against `brand-rollout` at 467bdf0. The live database was not opened, so check what is applied there before any build.

## Short answer

1. It can be done, and it breaks less than expected: **no server function reads a user's saved figures today**. Sync, history, export and recovery change; prices, payments, PIN sign-in and email do not.
2. The real cost is **key loss**. If someone loses their devices and their recovery code, nobody can get their figures back, including Vault-It.
3. Supabase cannot provide this by itself. Its encryption features keep the key on the server, so Vault-It could still read the data. The locking has to happen in the app.
4. Recommended: lock the figures on the device, starting with new sponsored accounts, and keep a small readable record of who has a place.

## What we know and do not know

- Owner, 31 Dec 2026: "we progress end-to-end encryption for Vaulted via Supabase."
- Owner, 31 Dec 2026: Vault-It itself is the sponsor until a sponsor is onboarded. So today no outside company needs access to anything.
- **Unconfirmed** (passed on by another session, not seen in writing): about 125 places paid for 2 years, 25 for 1 year, 50 discounted.
- **Unknown**: what the form asks, and whether anyone at Vault-It must read the answers to award a place. This decides the design, see decision 1.

## 1. What true end-to-end encryption would change

True end-to-end means the key exists only on the user's devices. Supabase, the edge functions and the owner hold scrambled text.

### Where readable data sits today

| Place | Holds | Under this plan |
| --- | --- | --- |
| `vault_data` | 14 synced areas: budget, assets, debts, house, business, journey, profile, settings (`sync.js`, `_VAULT_KEYS`) | Locked |
| `vault_data_history` | Earlier versions, 180 days (006) | Readable copies deleted when an account is locked; new history is locked |
| `profiles` | Name, phone, job, dream, goal, saving and spending style, plus plan and Stripe references | Phone, job, dream, goal and styles blanked. Name and plan stay readable |
| `nw_history` | Net worth by date. The app reads it for export; no code that writes it was found | Deleted for locked accounts |
| `tester_feedback`, `tester_events` | What people send, and screens opened | No change, stays readable |
| Supabase backups | Copies of all the above | Old readable copies remain until backups expire (confirm the period) |
| The user's own browser | Readable figures in `localStorage`, plus backups `vi_bak_*` and `vi_snap_*` | No change: this protects the cloud copy, not an unlocked phone |

### Feature by feature

| Feature | Effect |
| --- | --- |
| `pin-auth` | Keeps working. **The PIN cannot be the key**: it is sent to our server at sign-in, and has only a million combinations. "Forgot PIN" by email gets a person into the account, but no longer into their figures on a new device |
| Sync | Must lock before upload and unlock after download. The "blank area" and "is the cloud newer" checks (`_isBlankArea`, `_hydrateFromSupabase`) must run on unlocked data |
| Older app copies | The main data-loss risk. An older copy would read a locked row as an empty area and upload its own version over it. The draft uses a separate table and makes the server refuse readable rows once an account is locked |
| Version history and restore | Works, but lists must be unlocked on the device to show the summaries |
| `recover.html` | Reads and writes `vault_data` directly. Must learn the key or it will be useless for locked accounts |
| Download my data | Must unlock first. Without the key it can only supply scrambled text, and must say so |
| Delete my account | Works without the key. `erase_user_data` must cover the new tables |
| `portfolio-vision` | Works, but the user sends a whole screenshot through our server to Anthropic. That is **not** end-to-end, and the wording must say so |
| `stock-quotes`, `secondhand-estimate`, `help-ask`, `house-3d` | Work. Tickers, item words, questions and design text still pass through our server when used |
| `stripe-webhook`, sign-in emails, waitlist | No effect |
| `tester-feedback`, `feedback-digest` | No effect. They read the name, feedback and activity, never the figures |
| Support | We could no longer see or repair saved figures. The 10 Nov 2026 clean-up of sample data in testers' rows could not have been done by us |
| Sponsor reporting | Places taken: yes. Anything about money ("average deposit saved"): no, unless each person chooses to send a figure |

### A limit that always applies to a web app

Vault-It is a web page we serve. A changed page, or a changed script from an outside host, could read the figures or the key while the app is open. Today `supabase-js` and three.js load from jsDelivr with no integrity check, and the script rules in the page's security policy are report-only (`worker/index.mjs`). Before any end-to-end claim: serve those libraries ourselves or pin them with integrity hashes, and enforce the list of allowed hosts. This reduces the risk; it does not remove trust in us.

## 2. Options

| | A. Locked on the device | B. Supabase Vault or pgsodium | C. Locked to a named reviewer | D. Counts only for sponsors |
| --- | --- | --- | --- | --- |
| Who can read | The user only | The user, and Vault-It through the database | The user, and whoever holds the reviewer key | The sponsor sees totals only |
| End-to-end? | Yes | **No** | Yes, between user and reviewer | Not encryption, an access rule |
| Protects if the database leaks | Yes | Partly: not from anyone with database admin rights | Yes, unless the reviewer key leaks too | Limits what a sponsor sees |
| If a key is lost | Figures gone | No effect for users | Applications unreadable | No effect |
| Effort | Large: sync, history, export, recovery | Small to medium | Medium | Small |
| Fits | Budget, debts, assets, house plan | Storing our own server secrets | Form answers a person must review | Any future sponsor |

Notes:
- **A, how the key is made.** The app creates a strong random key on the device, then wraps it with a second key made from a recovery code. A passphrase the user invents is the alternative, but people pick weak ones and a stolen database can be guessed against offline. The recovery code is random, so it does not have that weakness.
- **B.** Supabase's own documentation says pgsodium is pending deprecation and not recommended, points to Supabase Vault instead, and notes that projects are already encrypted at rest. Vault suits server secrets. It would add little here and must never be described as end-to-end.
- **C.** Needs someone to guard the reviewer key and a plan for its loss. Avoid it if the form can ask less.
- **D.** Totals can still expose people in small groups. Counts under 10 are withheld in the draft, and repeated reports can still reveal one person joining or leaving, so report on fixed dates only.

## 3. Losing the key, and what we promise

### How people get back in

| Situation | Result |
| --- | --- |
| New phone, old one still works | Recovery code. Later: approve from the old device |
| Forgot PIN | Email code signs in. This device still has the key, so nothing is lost |
| Browser data cleared, or new device, code saved | Enter the code, figures return |
| All devices and the code lost | **Figures cannot be recovered.** They keep the account, plan and place, and start again |
| Code seen by someone else | They still need to sign in as well. The person makes a new code. A full key change is a later step |

Safari needs care. WebKit has said it deletes a site's stored data after seven days of Safari use without a visit, with home screen apps treated separately ([WebKit, 2020](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). Current iPhone behaviour is untested here. Today the cloud copy quietly restores everything; with locking, those people would be asked for their code. So the code must be compulsory: locking does not finish until the person has typed part of it back.

We do **not** keep a spare copy of anyone's key. If we did, we could read the data and the claim would be false.

### Wording: true today

Keep "It is not end-to-end encrypted" in the privacy notice, `help.js`, `landing.html` and `TESTER_GUIDE.md` until the feature is live. No announcement, sponsor pitch or form may suggest otherwise. For the form in the meantime:

> Your answers are encrypted in transit and at rest. They are not end-to-end encrypted: the person running Vault-It can technically access them.

### Wording: only once live, and only for locked accounts (draft)

> **Your saved figures are locked on your device before they are uploaded.** The key stays on your devices, so we cannot read the figures saved in your account. We can still see your email address, name, plan, sponsored place, when you save and roughly how much. If you use a feature that sends something out, such as reading a screenshot or fetching a share price, that item is not covered. Feedback you send us is not covered. We supply the app itself, so you are still trusting us to supply it honestly.
>
> **If you lose your devices and your recovery code, we cannot get your figures back.** Nobody can.

Rules: never say "Vault-It is end-to-end encrypted" without that scope, never "only you can ever see it", never "compliant", "certified", "bank-grade" or "unbreakable". Accounts not yet locked must see the current wording, so the notice needs both states.

What else must change in the same release:
- `tests/test_beta_client.js` currently requires "not end-to-end encrypted" and bans the phrase on the sign-in card. Change it to test both states, never just delete the check. Its outside-host check stays: this design adds no host.
- `docs/BETA_RUNBOOK.md`: support can no longer see figures, what to say to someone who has lost their code, and the deletion steps. It already asks for a solicitor's read of the notice and an ICO fee check; do both before collecting sponsored data.
- A data protection impact assessment is sensible here, as this is financial information from people who may be in debt. Use the `legal-dpo` agent, then a professional.
- The notice in the app names PT Live Design. `DECISIONS.md` (11 Dec 2026) says Vault-It Ltd is the controller. Settle that first.

## 4. Recommendation

**A for figures, a small readable record for places, D when a real sponsor signs. Not B. C only if someone must read the answers.**

Split the form in two:
1. **Place record, readable by Vault-It:** email, place type, start and end dates, agreement to terms. Nothing about money.
2. **Everything about money:** goes into the person's own vault, locked. Vault-It does not see it.

### Steps, each a separate queue item after approval

| Step | What | Gate |
| --- | --- | --- |
| 0 | Confirm the form questions and cut them to what is needed. Use today's wording | Owner |
| 1 | Bring outside scripts in-house or pin them, and enforce the host list | `ship-item`, Michael |
| 2 | Locking code and recovery code screen, switched off, tested on sample data | `ship-item`, tests below |
| 3 | Database tables and rules | Owner's explicit yes, after a fresh backup |
| 4 | Owner's own test account, then a few volunteer testers for two weeks | Owner's phone check |
| 5 | New sponsored accounts locked from the start; new wording goes live with it | Owner, legal read |
| 6 | Existing users offered it, by choice | Owner |

An independent review of the locking code before step 5 is strongly advised.

If the form has to open before step 5, open it with today's honest wording. Do not hold the promise out as already true.

### Design in brief

- **Key:** random 256-bit AES-GCM key per account, made in the browser with the built-in Web Crypto tools. No new library or host.
- **On the device:** kept in IndexedDB as a key the app can use but not export. Removed on account switch and account deletion.
- **Recovery code:** 160 random bits shown as 32 characters, turned into a wrapping key with HKDF-SHA256. The server stores only the wrapped key.
- **Each saved area:** new random IV every time, and tied to the account, the area name and the key version, so a row moved elsewhere will not open.
- **Uploads:** compare unlocked content first, as every locking looks different and would otherwise fill the history.
- **Failure rule:** if a row will not open, show an error and keep both copies. Never treat it as empty and never overwrite it.
- **Still visible to us:** area names, sizes and times. The server could also withhold a row or return an older one. The design does not detect that.

### Moving an account over

Take a local snapshot, make the key, confirm the code, upload locked copies, read them back and open each one, then call one server step. That step refuses unless every area has a locked copy at least as new, and then removes the readable rows, their history and the profile answers. After it there is **no way back** except from the device, so it needs its own confirm screen.

### Draft database file

`docs/plans/e2e/DRAFT_sealed_vault.sql`. It sits outside `supabase/migrations` so nothing can pick it up, and part 8 lists what is unfinished. On 31 Dec it was run on a throwaway local Postgres (pglite) after every migration in the repo, and 14 behaviour checks passed, including: readable rows gone after locking, an older app copy refused, another user sees nothing, a new device opens the figures with the right code and not with a wrong one. This is a design check, not a test of the app.

## 5. Test plan

Server (pglite, in `tests/`):
- Everything checked on the draft, made permanent, plus two devices saving during the switch-over (pglite is single-connection, so this one needs a real Postgres).
- `erase_user_data` leaves nothing in the new tables, matching `test_008.mjs`.
- `test_hist`, `test_007`, `test_paid_gateway` still pass for unlocked accounts.
- Sponsor counts: under 10 withheld, no user access.

Browser:
- Capture every request and the mock database: no known figure appears in any upload.
- Two devices, offline edits, conflicts, emptied areas and the sample-data rules (`test_sync`, `test_safe`, `test_syncnow`), all repeated for a locked account.
- An older build against a locked account: refused, and its local data untouched.
- Wrong code, damaged row, cleared browser, account switch, sign out, delete.
- Interrupt the switch-over at every step: the readable copy survives until the last one.
- `recover.html`, download, version history and restore on a locked account.
- `test_beta_client`: correct wording in both states, no new host.
- Recovery screen at 390 and 1100 px, Night and Daylight.

By hand: iPhone Safari and home screen app, Android, and a cleared Safari after a week away.

Before release: full suite green on the exact commit, `michael`, `legal-dpo`, `rollout-qc`, then the owner's sign-off.

## 6. Decisions for the owner

1. **Must anyone at Vault-It read the form answers to award a place?** Recommended: no, first come first served. If yes, option C for those answers.
2. **What does the form ask?** Recommended: email, place type and agreement only.
3. **Do you accept that a lost code means lost figures, with no override?** Without this there is no end-to-end encryption.
4. **Who gets it first?** Recommended: new sponsored accounts, then existing users by choice.
5. **Does the form wait?** Recommended: no, open it with today's honest wording.
6. **Place numbers:** confirm 125 for 2 years, 25 for 1 year, 50 discounted.
7. **Independent review before the claim goes public?** Recommended: yes. It needs a budget.
8. **What will a future sponsor see?** Recommended: places taken only, in groups of 10 or more.

Sources: Supabase documentation, [pgsodium (pending deprecation)](https://supabase.com/docs/guides/database/extensions/pgsodium), read 31 Dec 2026. Everything else is from this repo.
