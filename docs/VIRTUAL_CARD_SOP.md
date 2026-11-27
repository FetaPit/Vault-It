# Virtual business card: standard operating procedure

Written 27 Nov 2026 from building Chris Bowser's card (`site/chrisbowser/`, live at `cbcopy.ptlive.design`) and the PT Live Design enquiry form (`ptlive.design/digital-business-card`). It records what was made, in what order, with which tools, and every trap hit on the way, so the next card takes hours of review time instead of 40 rounds of changes. Commercial side and automation: `docs/VIRTUAL_CARD_SERVICE.md`.

**Creative direction:** the house style and defaults are in `docs/CARD_DESIGN_GUIDE.md`; the round-by-round record of how Chris's card was refined (and which rounds a first pass can save) is `docs/CARD_DESIGN_JOURNAL.md`. Read the guide before Phase 2 and again before review.

**Rules that never change** (owner's standing rules, `CLAUDE.md`): every ask goes in `docs/QUEUE.md` first; failing test before the change; named tests plus screenshots; the independent `rollout-qc` agent must PASS before any commit; nothing goes to production, a client or a shared service without the owner's yes; no invented facts, testimonials or figures; British English, sentence case, no em dashes; never clear data on a user's device.

## What a finished card is (the deliverable)
One page on the client's own address, installable like an app, with:
- a front: name, role, photo in a round gold-ringed frame, a hand-signed animated signature (the real logo drawn along its pen line by a quill), and the client's brand colours and fonts;
- a back: contact rows with icons, a QR code with the client's mark cut into the middle, and the same finish;
- 3D: drag to turn on both axes, tap or button to flip, snaps back to a flat face, a soft glow that follows the card;
- a typewriter strapline with soft key clicks (can be switched off, silent until the first tap);
- Save contact (a `.vcf` file), WhatsApp, LinkedIn, email buttons, and a footer line "Would you like a virtual business card for your business?" with Get yours linking to the enquiry form;
- a manifest, icons, an offline helper and a favicon, so it installs to the home screen and opens with no signal;
- tests, screenshots, a QC pass, and a Cloudflare deployment on the client's subdomain.

> **Automation:** phase 0 is now run by the `card-intake` skill and `brief-qc` agent (they write `cards/<slug>/brief.md`), and phases 1 to 7 by the `make-card` skill. The ladder, the owner's three gates and the safety rules are in `docs/CARD_PIPELINE.md`. The text below stays the detailed reference those skills point to.

## Phase 0: intake (owner, 15 minutes)
1. Enquiry arrives (form email to `pete@ptlive.design`, subject `Card enquiry: <business> (<name>)`).
2. Reply with the client questionnaire (below) and the quote. Take a deposit before building (see the service doc).
3. Collect, in one message: logo (PNG with transparent background, or vector), a photo (head and shoulders, plain or removable background), the exact text for name, role and strapline, email, phone/WhatsApp (E.164), LinkedIn and website URLs, preferred address (`<slug>.ptlive.design`), brand colours/fonts if any, and written permission to use all of it.
4. Add the job to `docs/QUEUE.md` (client name, slug, deposit received, deadline).

**Client questionnaire**: name as printed; role/title (one line, sentence case; "Founder | Copywriter" style); strapline (max about 90 characters, three short lines); contact rows to show (email, phone, LinkedIn, website, WhatsApp); colour (gold on black is our house finish; tell us if they need something else); should there be a typed strapline with sound; signature or script logo available as an image?; do they want an NFC tag or printed card (an extra, quoted separately).

## Phase 1: set up (10 minutes)
1. Branch from the working branch: `v09x/card-<slug>` (never a release branch).
2. Copy `site/chrisbowser/` to `site/<slug>/` (it is the finished example; `site/card-template/` is the older plain template). Replace every personal detail: name, role, strapline, links, photo, `.vcf`.
3. Rename asset folder references (`chrisbowser/...` paths in the page) to `<slug>/...`.
4. Register the page in `tools/build_site.js` (page, assets, manifest, icons, favicon, `<slug>-sw.js`) and the host in `worker/index.mjs` (see Phase 8). Copy `tests/test_chris_card.js` to `tests/test_<slug>_card.js` and edit the expected strings.
5. Ask `queue-keeper` before starting; claim the queue line `[~] (cloud)` and push it to `brand-rollout` (queue lines only).

## Phase 2: photo (30 minutes, judgment needed)
1. Cut the person out of their background to a transparent WebP (`chris-cutout.webp`, about 480 by 720, under 40 KB). Use `mcp__Canva__remove-background` or a local tool. Never alter the face.
2. The card shows the cutout inside a round frame with a thin gold ring, a dark scene behind and a slight 3D parallax (`.pc-photo`, `.pc-scene`, `.pc-subj`). Check the head is not cropped at the top of the circle and the shoulders fill the lower part. Tune `.pc-subj` top/width.

## Phase 3: signature layers (the hard part, 1 to 3 hours)
The signature is the client's own logo. It is drawn as three transparent PNG layers on a 1200 by 406 canvas (the same canvas size for all layers):
1. `logo.png`: the full logo (white or any single colour on transparent).
2. `logo-letters.png`: the writing, without the underline and the feather.
3. `logo-underline.png`: the underline flourish, including any run-on strokes and a dot at its end.
4. `quill.png`: the feather only, at the same canvas coordinates (it rests at x 176 to 236, y 0 to 190 for Chris).
5. **The three layers must be an exact partition of the logo**: every logo pixel in exactly one layer, none in two. The test (`partition`) checks union equals the logo minus nothing and no overlap. Where strokes cross (the underline through a C or p), the crossing pixels stay in the letters layer and the strokes are completed so nothing is left blank when all three are shown.
6. Lessons learned (round 28 and 35): the first split missed crossings and left blank gaps; fixed with explicit stroke segments. The underline's run-on past the last letters was inside the letters layer and appeared early; move it with `tools/card-kit/move_underline_tail.py`. Always view the layers in false colour (letters white, underline red) before trusting them.

## Phase 4: pen paths (1 to 2 hours)
The quill follows the real ink. Two polylines, "x,y;x,y,0;..." strings (a `,0` third value marks a pen-up move), embedded in the page script (`PL` letters, `PU` underline):
1. Trace the centre line of each layer: skeletonise, prune short spurs, build a graph of strokes, then walk it in writing order (`tools/card-kit/trace_helpers.py`). Choose the start (top of the first letter), then follow direction continuity; defer edges that end near the end point so the walk finishes where the real signature finishes. Insert separate marks (i-dots, full stops) as pen-up hops.
2. Resample every 3 logo pixels (Chris: 1289 points on the letters, 340 on the underline against 21 hand-marked points in the first, poor version).
3. Check coverage: a brush of radius 8 logo pixels along the path must cover at least 99% of the ink.
4. The underline path goes left to right and ends at its last flourish; the quill then flies home along a curve.
5. The timeline (ms): hold 400, lift 560, write 2100, hop 420, underline 840, back 680 (total 5000). The canvas redraws incrementally: a reveal mask per layer, gold gradient and moving sheen applied on top. Keep `window.__pcSig` (the tests seek the timeline through it).

## Phase 5: front and back (1 hour)
1. Fonts: Syne for the name, DM Sans for body, Share Tech Mono for small labels (already loaded; no other hosts except Google Fonts). Gold: `#7A5A1B #C9A24A #F3DC8A #B8862E #E9CB74`. The front face is near pure black (`#050402 / #010101 / #000`) with a very light gold sheen that moves as the card turns.
2. The back: top third black with name (Syne) and roles in gold; lower two thirds brushed gold (layered gradients and a rotated fine-noise texture); contact rows left (icon + text, black on gold), QR right.
3. All sizes use container units (`cqw`) so the card scales from 320 to 1100 px wide. Never let the text overflow: the longest row must fit at 320 px.
4. The strapline types itself in three centred lines with a block cursor and soft key sounds (WebAudio, nothing downloaded). Delay per character is 23 to 55 ms; the typing test window is 2.3 to 4.2 s. It starts after the signature finishes.

## Phase 6: QR code and icons (30 minutes)
1. `python3 tools/card-kit/make_qr.py https://<slug>.ptlive.design site/<slug>/quill.png` prints the SVG path. Address must be 32 characters or fewer to stay at 29 by 29 (version 3, error correction Q). Paste the path into the page and give the `<image>` the tilt (`rotate(25 14.5 14.5)`).
2. `python3 tools/card-kit/make_icons.py site/<slug>/quill.png site/<slug>` writes the 192/512 icons, the maskable icon and the favicon set. The favicon is a black disc with a gold ring.
3. **Decode with a real reader before sign-off** (`zxing-cpp` in a Python venv) at 320, 390, 1100 px and 2x/3x pixel densities. Never trust a generated code unscanned.
4. Install the manifest (`manifest.webmanifest`, standalone, black), the apple-touch icon, and register `sw.js` only on the client's own host.

## Phase 7: tests, screenshots, QC (1 hour, mostly automatic)
1. Run: `bash scripts/run-tests.sh test_<slug>_card test_worker_routes test_ptlive_export test_vcard_form`.
2. Screenshots at 390 and 1100 px: front at rest, mid-signature, signature finished, back with the QR, mid-turn, edge-on, the favicon, the icon. Use `shots/qc/` (never committed).
3. Send the diff to the `rollout-qc` agent with the owner's words and the evidence. Only a PASS writes `shots/qc/QC_PASS`, which the commit gate requires. Fix and repeat on FIX.
4. Commit (never `-a`), push the branch, publish a private preview artifact.

## Phase 8: hosting (30 minutes once, 5 minutes per card after)
Today (one client): the Worker `cbcopy` serves one subdomain from branch `v09x/vcard-form` through Workers Builds (config `wrangler.cbcopy.jsonc`). The domain `cbcopy.ptlive.design` is a Worker custom domain (zone `ptlive.design`, same Cloudflare account). The form is a Worker route `ptlive.design/digital-business-card*`. The apex stays on Squarespace; those two route rules are the only things we touch.
For many clients, do it once properly (proposal, see the service doc): one multi-card Worker with a per-client folder and one wildcard custom domain, so a new client is a folder, a test and a line in a table, never a new deployment.
Steps per card on the current set-up: add host to `HOSTS` in `worker/index.mjs` (only the card page, `/sw.js`, `/favicon.ico` and flat `/chrisbowser/<file>` assets are served; everything else 404), add the route tests, build, push, attach the custom domain (`PUT /accounts/{id}/workers/domains`), and open the page on a phone.

## Phase 9: review and handover (owner, 20 minutes)
1. Owner opens the preview on a phone, checks: signature drawn correctly and finishes, typing and sound in step, flip and drag both ways, Save contact adds the right contact, every link, QR scans, install works, the favicon, the footer link opens the form.
2. Fix rounds (aim for under 6; Chris took about 40 because the design was found by iteration. This SOP is what lets us skip that).
3. Send the client: the address, a one-page "how to add to your home screen", and a QR PNG for print (generate from the same path).
4. Invoice the balance; diarise the annual renewal.

## Gotchas collected (read before starting)
- Never edit `index.html` at the repo root or the app parts for a card; cards live in `site/<slug>/`.
- Keep a card page dependency-free: no outside host except Google Fonts. `tests/test_ptlive_export.js` fails otherwise.
- `localStorage` and cookies: none used; nothing is stored on the visitor's device except the offline cache for the client's own host.
- Page-level 3D: do not put `filter` on any ancestor of a `preserve-3d` element (it flattens). The glow is two soft planes inside the card, one behind each face with `backface-visibility:hidden`, never a flat blurred box behind it (a flat box looked wrong when the card turned).
- Pointer dragging on a phone: `touch-action:none` on the card means a finger on the card turns it; the page scrolls only from outside it. Mention this to the client.
- QR in alphanumeric mode needs capitals; lowercase needs byte mode. Plan the address length (cbcopy was chosen partly because "chrisbowsercopy" was too long).
- Squarespace apex: a Worker route on `ptlive.design/<path>*` coexists with it; never repoint the apex.
- Test flakiness: timing tests can fail once under load and pass on re-run (the runner re-runs failures alone). Do not loosen a test to hide a real failure.
- Large edits to a tracked file while `rollout-qc` is reviewing invalidate its hash; wait for the marker, then edit.
- The commit gate blocks a commit of staged app files without a PASS even from a temp worktree; queue-only commits pass straight through.
- Cloudflare MCP: reconnect it if it says "needs reconnect". The sandbox cannot open the client's domain (proxy blocks it); verification of the live page is by the owner on a phone, or by the API, not curl.

## Time and effort
First card (Chris): about 40 rounds of owner feedback over two days. Target for the next one with this SOP and the card kit: about 3 to 5 hours of Claude working time, 3 review points for the owner (design preview, final preview, post-launch check) and under an hour of owner time in total.
