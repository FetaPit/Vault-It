---
slug: vaultit
client: Pete Thickett
business: Vault-It
tier: studio
status: draft            # draft | brief-ok | deposit-paid | building | preview | signed-off | live
enquiry: 1a21afa048b6acc2
received: 2026-11-27
---

# Card brief: Vault-It

## 1. Facts from the enquiry (verbatim, nothing added)
Write each field exactly as received. Anything the enquiry did not give is `MISSING`, never guessed.
| Field | Value |
|---|---|
| Name | Pete Thickett |
| Email | pete@ptlive.design |
| Business | Vault-It |
| Website | not given |
| Phone or WhatsApp | +447470074133 |
| What the card is for | All |
| Extras ticked | Animated signature or logo, NFC tag or physical card, Booking link |
| Anything else | Yes |

## 2. Scope and price
Tier: Studio, because the enquiry ticks an NFC tag or physical card (Studio per `docs/VIRTUAL_CARD_SERVICE.md` section 2b); it also ticks the animated signature (Signature level). Price: from £1,495 one-off and £300 a year; NFC or printed cards are hardware at cost plus 30%, quoted separately once the number and type are known. Booking link is a button on the card: included. Deposit: 50% before work starts, not yet requested. Change rounds: three.

## 3. Assets and rights
| Asset | Needed for | Status (received / requested / MISSING) |
|---|---|---|
| Logo (PNG on transparent, or vector) | signature and icons | MISSING |
| Photo (head and shoulders) | front of the card | MISSING |
| Written permission to use both | rights | MISSING |
| Exact name, role, strapline | the card text | name and business received; role and strapline MISSING |
| Links: LinkedIn, website, WhatsApp, booking | buttons and rows | phone received; LinkedIn, website and booking link MISSING |

## 4. Design direction (written by Pedro, from the enquiry and the house style)
This enquiry is thin: "What the card is for" says "All" and "Anything else" says "Yes". Only name, business and phone are the client's words; everything else below is PROPOSED.
1. Look: PROPOSED house finish, gold on black. Gold `#7A5A1B #C9A24A #F3DC8A #B8862E #E9CB74`, face `#050402 / #010101 / #000`, brushed gold back. Syne for the name, DM Sans for body, Share Tech Mono for small labels. 3D drag and flip, a glow that follows the card, three change rounds. Switch to client colours only if a brand kit arrives (question 1).
2. Photo: PROPOSED round gold-ringed cutout (transparent WebP, about 480 by 720, under 40 KB) on a dark scene with slight parallax. Face never altered. No photo means no card front yet.
3. Signature: PROPOSED. Nothing is known about their logo. If it is a script logo with a clean file, use the full quill animation on three partition layers and traced pen paths. If it is not script (block, icon or wordmark), do not fake a pen line: use a draw-on or scan reveal with the same gold finish and timeline. If only a low-resolution file arrives, ask for vector or a larger PNG first. The animated signature is in scope (Signature level).
4. Copy: name "Pete Thickett" and business "Vault-It" are the client's words. Role and strapline are MISSING. We type only what they supply.
5. Back of card: PROPOSED rows are phone (+447470074133), email (pete@ptlive.design), WhatsApp and Save contact (.vcf). LinkedIn, website and the booking button are added only when the links arrive. The booking link is in scope as a button. The QR points to the card address (`https://vaultit.ptlive.design`, 29 characters, so it stays 29 by 29) with the client's mark cut into the middle. NFC tag or physical card is quoted separately (hardware at cost plus 30%), not built.
6. Install and favicon: PROPOSED manifest (standalone, black), 192 and 512 icons and a maskable icon, apple-touch icon, offline helper on the client's own host only. Favicon is a black disc with a gold ring.
7. Risks: logo quality or type, no photo, missing rights, long or missing links, a QR that fails to scan, low contrast of gold on black text, reduced motion, sound off until tapped. Also confirm whether "Pete Thickett" is the studio owner (same name and a ptlive.design address, sent from hello@vault-it.co): if so, confirm who approves and pays.

## 5. Acceptance list
1. Partition test passes: the three layers cover the whole logo with no overlap (or the reveal test, if not a script logo). Checked by the card test.
2. Pen-path coverage is at least 99% of the ink. Checked by the tracing script.
3. Screenshots at 390 and 1100 px, front and back, show nothing clipped. Checked by screenshot review and `rollout-qc`.
4. The longest contact row fits at 320 px. Checked by the card test.
5. The QR decodes with zxing-cpp at 320, 390 and 1100 px, and at 2x and 3x. Checked by the decode script.
6. The owner scans the QR with a real phone. Owner phone check.
7. The `.vcf` imports with the right name and number. Owner phone check.
8. WhatsApp, email and booking buttons open the right place. Owner phone check.
9. The card installs to the home screen and opens offline. Owner phone check.
10. Reduced motion shows the finished signature with no animation, and the typewriter sound is silent until tapped. Checked by the card test.
11. No sideways scroll at 390 px. Checked by the card test.
12. The footer "Get yours" links to the enquiry form. Checked by `tests/test_ptlive_export.js`.
13. Rights confirmed in writing before the build. Checked by `make-card` gate 2.
14. `rollout-qc` PASS before any commit. Checked by the commit gate.

## 6. Open questions (one batched message to the client)
1. Please send your logo (PNG on transparent, or vector) and say whether it is handwritten script.
2. Please send a head-and-shoulders photo, and confirm in writing that we may use the photo and logo.
3. What are your role and strapline, word for word?
4. Which links go on the card (LinkedIn, website, booking)?
5. What should the card be for, in one line, and what does "Anything else: Yes" refer to? Is this Pete's personal card, a Vault-It brand card or a PT Live Design card, and is the NFC tag or printed card really wanted?

## 7. Next steps to execution
The gates in order: brief QC, owner approves quote, deposit, assets in, build, preview review, sign-off, go live, handover.
