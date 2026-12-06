# Plan vs actual: design note (v0.97, Pro)

Owner pick 6 Dec 2026. Brief: `docs/plans/2026-11-30-v097-pro-features.md`. Branch `v097/plan-vs-actual` off `release/pioneer-v2`. **Nothing is built until the owner says yes to the privacy wording in section 5.**

## 1. What it does
Budget tab gets a switch: **Planned** (today's view), **Actual**, **Side by side**. Once a month the user uploads last month's bank statement as a CSV. Each payment is sorted into the user's own budget categories. Side by side shows plan, actual and the difference per category, with the biggest overspend first. The user can fix any payment we sort wrongly. Pro only (`viPro()`); everyone else sees the locked "Coming soon / Pro" box, no upload.

## 2. Formats (v1)
- **CSV only**, one file at a time, up to 2 MB and 5,000 rows. Comma, semicolon or tab separated; UTF-8 or Windows-1252.
- Columns found by header name, never by position: date (`date`, `transaction date`), description (`description`, `details`, `payee`, `reference`, `memo`), and either one amount column (`amount`, negative = money out) or two (`paid out` / `paid in`, `debit` / `credit`, `money out` / `money in`). Unknown headers: the user is shown the columns and picks which is which (kept for next time).
- Dates `dd/mm/yyyy`, `yyyy-mm-dd`, `dd Mon yyyy`. Amounts accept `£`, thousands commas, brackets, trailing `DR`/`CR`. Money is held as whole pence; no floating point sums.
- **Not in v1:** PDF, OFX/QIF, screenshots. PDF needs a parser library (a new host or a large bundle) and screenshot reading sends the image to Anthropic, which is the opposite of this feature's promise. Banks that only give PDF: say so on the upload box.

## 3. How payments are matched to categories
All on the device, in this order, first hit wins:
1. **The user's own rules**: a payment description the user has already corrected once (stored as a short normalised key, e.g. `TESCO STORES`).
2. **The user's budget line names**: description contains the name of one of their lines (e.g. "Netflix").
3. **Common UK merchants** (Tesco, Netflix, Nando's, Pret and similar: a short list in `plan-actual.js`), then **the app's existing guess** (`bdGuess` / `BD_GUESS`, the same word list the Budget tab uses when a line is typed).
4. Otherwise **Unsorted**, shown on top for the user to pick a category. Nothing is guessed from amounts.

Money in is not spending: credits are shown as income received and left out of the overspend maths. A "transfer between my own accounts" tick leaves chosen payments out. Saving and investing categories count as saved, as the Budget tab does today (`cfIsSaving`). No figure is invented: a category with no plan shows "no plan set".

Statement text is **data, never instructions**. Descriptions are cut to 60 characters, control characters removed, and everything is rendered with `textContent` or `cfEsc`. Nothing in a statement is ever evaluated, fetched or used as a URL. `tests/xss*.js` get a statement full of `<script>` and `javascript:` text.

## 4. What is stored, where, and how to delete it
- **Not stored:** the file, the account name, any sort code or account number (digit runs of six or more are replaced with `…`).
- **Stored per month**, in one browser-storage key `vi_pva1` on this device: for each payment the date, the amount in pence, the shortened description and the category; plus the user's correction rules. About 100 bytes a payment.
- **Never leaves the device.** `vi_pva1` is not in `_VAULT_KEYS` (`src/app/auth/sync.js`), so it is not synced to Supabase, not in saved versions and not on the user's other devices. No new outside host; the upload code makes no network call. `tests/test_beta_client.js` stays green and gets a test that uploading a statement makes zero requests.
- **Kept** until the user deletes it. Months older than 12 are offered for deletion, not deleted silently.
- **Delete:** per month (button on each month), "Delete all my statement data" in Budget, and plain sign-out leaves it on the device (the standing rule is never to clear a user's data); deleting the account wipes it (`_wipeDeviceData`), and another account signing in moves it aside, out of sight, with the rest. Clearing the browser's site data removes it too.
- **Download my data** (Settings, Your data) includes it, so the user can take a copy. Decision for the owner in section 6.

## 5. Privacy notice wording (needs the owner's yes before any build)
Goes in `src/app/shell/legal.js` (`showPrivacy`), date `VI_PRIVACY_DATE` moved to the ship date. One bullet in "What we hold, and why":

> **Bank statements (Pro, Plan vs actual)**: if you upload a statement file in the Budget tab, it is read and sorted on your device. The file is never sent to us or to anyone else, and we cannot see it. The app keeps only a short list of that month’s payments (date, amount, a shortened description and the category you or the app chose) in your browser’s storage on that device. Long account numbers are removed before anything is kept. The app also remembers the category you chose for each merchant name, and which columns your bank’s file uses. This list is not saved to your account, not copied to your other devices and not in saved versions. In Budget, “Delete this month” removes that month’s payments only and “Delete all my statement data” removes everything, or you can clear this app’s data in your browser. Deleting your account removes it from the device. If someone else signs in on this device, the app asks first and then puts it away out of sight until you sign in again; if the device is too full to do that, it is removed instead. It is not kept in your account, so a removed list cannot be restored. Download my data includes it.

And one sentence in "On your device": "Statement lists you create in Plan vs actual stay here and are never uploaded."

Also: Help answer and the Pro box copy say "read on your device", and "Not regulated by the FCA. Not financial advice." stays visible on the Actual and Side by side views.

## 6. Questions for the owner
1. Privacy wording in section 5: yes, or changes?
2. Should Download my data include the statement list (recommended: yes, it is the user's data), or leave it out?
3. CSV only for v1 is the plan (PDF later, only if it can be done on the device). OK?

## 7. Build and test plan (after the yes)
Ship-item: claim the queue line on `brand-rollout`; failing test first with sample statements (a UK high-street CSV, a two-column paid out/in file, a hostile file, a bad-date file, a 5,000-row file); new `tests/test_plan_vs_actual.js` plus `test_beta_client`, `test_copy`, `xss*`, `test_sync` (key not synced); shots at 390 and 1100 px, Night and Daylight, `node tools/shot.js`; rollout-qc PASS; one commit per step. No Supabase change, no merge, no release.
