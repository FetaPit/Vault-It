# Card design journal: Chris Bowser, rounds 1 to 41

The record of how the first card was refined, round by round: what the owner asked (his words where we have them), what was decided, why, and the rule it left. Read with `docs/CARD_DESIGN_GUIDE.md` (the distilled rules) and `docs/VIRTUAL_CARD_SOP.md` (the procedure). Commit ids are on `v09x/friend-card` (rounds 1 to 20) and `v09x/vcard-form` (21 on). Rounds 1 to 6 and 8 were small and were not queued one by one; only the commits survive, so they are not itemised here.

## How the work ran
- The owner dictated short asks on his phone, one to four at a time. Each was queued in `docs/QUEUE.md` first, then built, tested and shown. He signed off per round ("Looks good", "Signed off").
- Pedro (creative director) did one crit at round 13; most direction came straight from the owner's eye.
- Total: 41 rounds across about two days. About 20 of them were polish on the same three things: the signature animation, the glow, and the reverse of the card. A first pass that gets those three right removes about half the rounds (see the guide).

## Rounds 7 to 15: the look settles (26 Nov)
| Round | Ask / change | Decision and reason | Rule left |
|---|---|---|---|
| 7 (b47d343) | Near-black card, gold reflection, gold glow, traced WhatsApp logo | Dark card with gold is the house look for a premium personal brand | Black and gold, never white cards |
| 9 (a3d8d5e) | Sound on by default at low volume, two-line copy, no border | Typewriter clicks give the page life; borders fought the glow | Sound is subtle; later made silent until first touch (browsers block autoplay) |
| 10 (c450a5a) | Darker card, subtle reflection, visible outer glow | More contrast | Dark, then darker again at round 34 |
| 11 (a6d4487) | Larger typewriter copy, two lines justified edge to edge | Reads as a deliberate pitch line | Copy is the client's own words, set to a measure |
| 12 (4a7c7b9) | Quill first frame, then signature signs, logo completes before the copy types | Sequence: quill, signature, then typing | One thing moves at a time |
| 13 (fbfb5ce) | Pedro's crit: glow all round, no layout jump, 10.5px type floor | Nothing may shift when the card flips or text types | Reserve space before animating; type never under 10.5px |
| 14 (d44aaaa) | PT Live Design credit and link to the form in the footer | Every card is an advert for the service | Footer credit on every card |
| 15 (1674d09) | Courier Prime for the typed copy ("Yeah, change to Courier Prime") | A real typewriter face suits a copywriter | Typed copy matches the client's trade |

## Rounds 16 to 22: the signature and the footer (26 Nov)
| Round | Owner's ask | Decision and reason | Rule left |
|---|---|---|---|
| 16 (e6f78de) | "It should start with the quill, and then the quill should lift off and animate to write the signature and then fall back into the correct place"; glow responsive, full width face on, only meeting the edges when turned | Signature is written, not faded in | The signature animation is the card's hero moment |
| 17 (818ced1) | Smaller footer credit, "Published by PT Live Design", teal "Get yours" button "quite subtle" | The client is the focus, the credit is a whisper | Credit and button never compete with the profile |
| 18 (a79704d) | Smoother quill, teal outline button with black fill, glow minus 25%, run the signature and typing only once | Replays on every flip felt noisy | Intro animations run once per visit |
| 19 (fff3272) | After the letters, underline and return home | The underline is a second stroke after the writing | Order: letters, underline, home |
| 20 and 21 (a83877f) | SCAN not "tap or scan" (no NFC tag yet); quill 25% faster; three centred lines at +2pt; name and role bottom left | Do not promise what the card cannot do | Only claim features that exist today |
| 22 (89d86ae) | Remove the flip button; a small circular flip icon under the card, right | "Very subtle" | Controls are small and quiet |

## Rounds 23 to 31: the reverse (26 to 27 Nov)
| Round | Owner's ask | Decision and reason | Rule left |
|---|---|---|---|
| 23 (8f68551) | Darker portrait background with no glow, face centred, logo +10%, name up 5%, trim the back to name and role, copy re-broken in three lines | The portrait must sit in the dark, not glow | Photo background matches the card black; centre the face, not the frame |
| 24 (2541d42) | Reverse background gold, black text, QR bottom right, contact copy smaller | Black on gold makes the reverse the "metal" face | Front black and gold, back gold and black |
| 25 (6509c26) | "More metallish and brushed metal texture" | CSS only: banded gold, fine brushing, soft sheen | No new image files for texture |
| 26 (633a748) | Typing 25% faster; medium-weight contact rows with a thin stroke box; portrait 10% smaller for breathing space; grain diagonal | Details, not structure | Diagonal grain reads as brushed metal |
| 27 (1e5c159) | Gradient more subtle, gold 3% darker, QR and contact box same height, smoother signature entry | Restraint | Metal effects stay subtle; equal heights align |
| 28 (73222b2) | "Where the underline crosses over the main signature, the animation leaves that blank" | The artwork put the crossing strokes in the underline layer; moved 272 px into the letters layer, test checks the layers still partition the logo | Layer the logo by pen order, not by shape |
| 29 (3e1bbb4) | "Founder / Copywriter" on both sides | The role line is the client's | Role from the enquiry, same on both faces |
| 30 (7e87482) | Black top third on the reverse with name and roles in gold; remove SCAN; the quill in the middle of the QR | The reverse echoes the front; QR regenerated at level Q, decoded with a real reader | Never trust a QR you have not decoded |
| 31 (eeecee8) | Name centred in the band, band as dark as the front, no box round contact rows, bigger darker icons; typing 15% faster. The owner corrected himself twice ("cancel that", "remove that box altogether") | Later words win over earlier ones | When an ask contradicts an earlier one, the later one stands and the queue line says so |

## Rounds 32 to 35: signature, drag, glow, QR (27 Nov, all signed off)
| Round | Owner's ask | Decision and reason | Rule left |
|---|---|---|---|
| 32 (ae72c0b) | Typing 20% faster with sound in step; double the animation frames so the quill follows the real pen line: start top of the C, finish at the end of the y, restart under the first stroke and underline left to right | Redrawn on a canvas along a traced centre line (1000+ points vs 21); one click per letter | Trace the pen path from the artwork; keep the click shorter than the gap |
| 33 (ce3c1e7) | "Rotate along the y axis as well with a drag"; "Yes, queue it and build it with snap-back" | Two-axis drag, eases back to the nearest upright face | Free drag, always settles upright |
| 34 (009d6ba) | Darker front for contrast; the outer glow was "unnatural light" that did not follow the card when turned | Two soft planes inside the 3D card, one per face; never a flat blurred box, no filter on a preserve-3d ancestor | Glow belongs to the card's own geometry |
| 35 (b86a3da) | Run-on strokes at the y visible too early; quill in the QR tilted 25 degrees and the code redesigned around it | Strokes appear only when the underline reaches them; QR hole re-cut around the tilted quill and re-decoded | Reveal strokes in pen order |

## Rounds 36 to 41: shipping it (27 Nov)
| Round | Owner's ask | Decision and reason | Rule left |
|---|---|---|---|
| 36 (4f17f6f) | Host the card on its own address; first "chrisbowsercopy", then "change it to CB copy, because Chris Bowser copy is too long" | cbcopy.ptlive.design; the QR points to the same address | Short address first: it sets the QR size |
| 37 (d66de27) | The form on ptlive.design/digital-business-card | Worker route for that path only; the apex stays on Squarespace | Never repoint the apex |
| 38 (78d52b4) | "Need to be able to install this" (Chrome said it could not be installed) | Manifest, icons and an offline helper on the card host only | Install needs manifest, icons and a service worker |
| 39 (7fa73e3) | "His favicon of his gold quill with a circular border, black background" | Round gold border, black fill | Favicon from the client's mark |
| 40 (985abda) | Form on brand: logo top right, faint schematic lines, the grid, footer as the Vault-It site minus the Vault-It name | Same footer shape, PT Live Design lines | The form looks like the brand it sells |
| 41 | Enquiry function live (Resend), tested end to end; the owner received the email | Honeypot, rate limit, nothing stored | Enquiries go to the owner's inbox |

## What the owner kept saying (patterns)
1. Subtle: glow minus 25%, "very subtle" controls, subtler gradient, quiet credit.
2. Darker and more contrast, three times.
3. The signature is the hero: five rounds on the pen path alone (16, 19, 28, 32, 35).
4. Do not promise a feature that does not exist (NFC, scan wording).
5. Match the front and the back: same black, same texture, same role line.
6. Stay inside the form: the owner never asked for new fonts, hosts or effects beyond what the card needed.
