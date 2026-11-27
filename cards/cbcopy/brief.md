---
slug: cbcopy
client: Chris Bowser
business: ChrisBowserCopy
tier: signature
status: draft            # draft | brief-ok | deposit-paid | building | preview | signed-off | live
enquiry: pasted (test fixture)
received: 2026-11-26
---

# Card brief: ChrisBowserCopy

## 1. Facts from the enquiry (verbatim, nothing added)
Write each field exactly as received. Anything the enquiry did not give is `MISSING`, never guessed.
| Field | Value |
|---|---|
| Name | Chris Bowser |
| Email | chrisbowsercopy@gmail.com |
| Business | ChrisBowserCopy |
| Website | https://www.chrisbowsercopy.com |
| Phone or WhatsApp | +447349889590 |
| What the card is for | A digital business card for my copywriting business. Name Chris Bowser, role "Founder \| Copywriter". Strapline: "Converting website traffic into paying subscribers for FinTech, Tax & Compliance tools." LinkedIn https://www.linkedin.com/in/chrisbowser. My logo is my handwritten signature in script (PNG on transparent attached). Head and shoulders photo attached. I confirm in writing that you may use my logo and photo for the card. Gold on black please. |
| Extras ticked | Animated signature or logo, QR code, Save contact button |
| Anything else | I would like to be able to add it to my phone like an app. |

## 2. Scope and price
Tier: Signature (animated signature, QR code and Save contact button, no NFC or team cards), per `docs/VIRTUAL_CARD_SERVICE.md` section 2b. Price £795 one-off and £150 a year (the owner's test price; founding discount not applied). Installing like an app is part of every tier. Deposit: 50% before work starts, not yet requested. Change rounds: two. Nothing is quoted separately.

## 3. Assets and rights
| Asset | Needed for | Status (received / requested / MISSING) |
|---|---|---|
| Logo (PNG on transparent, or vector) | signature and icons | received (handwritten script signature, PNG on transparent) |
| Photo (head and shoulders) | front of the card | received |
| Written permission to use both | rights | received, in the enquiry text |
| Exact name, role, strapline | the card text | received |
| Links: LinkedIn, website, WhatsApp, booking | buttons and rows | LinkedIn, website and WhatsApp (phone) received; no booking link asked for |

## 4. Design direction (written by Pedro, from the enquiry and the house style)
1. Look: house finish, gold on black, as the client asked ("Gold on black please"). Gold `#7A5A1B #C9A24A #F3DC8A #B8862E #E9CB74`, face `#050402 / #010101 / #000`, brushed gold back. Syne for the name, DM Sans for body, Share Tech Mono for small labels.
2. Photo: PROPOSED round gold-ringed cutout on a dark scene with slight parallax; face never altered.
3. Signature: the client's handwritten script signature, so the full quill animation applies: three partition layers (letters, underline, feather), traced pen paths, the quill writes letters then underline.
4. Copy: exactly as the client gave it: name "Chris Bowser", role "Founder | Copywriter", strapline "Converting website traffic into paying subscribers for FinTech, Tax & Compliance tools." typed in three centred lines.
5. Back of card: rows for email, phone, LinkedIn, website (client's links); QR to `https://cbcopy.ptlive.design` (the address is PROPOSED: `chrisbowsercopy` is too long for the 29 by 29 code); Save contact and WhatsApp buttons.
6. Install and favicon: manifest, icons, offline helper and a black disc favicon with a gold ring (the client asked to add it to the phone like an app).
7. Risks: signature crossings between the letters and the underline need explicit strokes; gold-on-black contrast for small text; QR cut-out must still scan.

## 5. Acceptance list
1. The three signature layers partition the logo exactly (card test).
2. The pen path covers at least 99% of the ink (tracing script).
3. Screenshots at 390 and 1100 px, front and back, show nothing clipped (screenshot review and `rollout-qc`).
4. The longest contact row fits at 320 px (card test).
5. The QR decodes with zxing-cpp at 320, 390 and 1100 px, and at 2x and 3x (decode script).
6. The owner scans the QR with a real phone (owner phone check).
7. The `.vcf` imports with the right name and number (owner phone check).
8. WhatsApp, email, LinkedIn and website buttons open the right place (owner phone check).
9. The card installs to the home screen and opens offline (owner phone check).
10. Reduced motion shows the finished signature with no animation (card test).
11. No sideways scroll at 390 px (card test).
12. The footer "Get yours" links to the enquiry form (`tests/test_ptlive_export.js`).
13. `rollout-qc` PASS before any commit (commit gate).

## 6. Open questions (one batched message to the client)
None: nothing is MISSING.

## 7. Next steps to execution
The gates in order: brief QC, owner approves quote, deposit, assets in, build, preview review, sign-off, go live, handover.
