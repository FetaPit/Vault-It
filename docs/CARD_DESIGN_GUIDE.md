# Card design guide: house style for the next card

Distilled from 41 rounds on Chris Bowser's card (`docs/CARD_DESIGN_JOURNAL.md` has the history and the reasons). Pedro reads this when writing a brief; the card builder reads it before building; `brief-qc` checks the brief against it. Procedure lives in `docs/VIRTUAL_CARD_SOP.md`.

## Defaults (use unless the client's brand says otherwise)
- **Palette:** a near-black card with gold, front and back. The reverse uses gold with black type and a black band across the top third. A client with a strong brand colour swaps gold for it, keeping the same structure.
- **Front:** portrait in a circle on near-black, no glow on the photo, face centred; the signature logo (the client's own) written by the quill; name and role bottom left; one typed line under the card.
- **Reverse:** top third black with name and roles centred in gold; contact rows left, QR right at equal height, no boxes; black icons, bigger than you think; brushed gold built in CSS only, diagonal grain, banded, subtle, about 3% darker than first instinct.
- **Type:** headline and name in the client's face; typed copy in a face that matches the trade (Courier Prime for a copywriter); body 10.5px minimum; no outside fonts beyond what the page embeds.
- **Glow:** two soft planes inside the 3D card, one per face, `backface-visibility:hidden`; never a flat blurred box and never `filter` on an ancestor of a `preserve-3d` element. Start 25% weaker than feels right.
- **Controls:** a small circular flip icon under the card, right; no big buttons. Footer: a whisper credit "Published by PT Live Design" with the logo, and a teal outline "Get yours" button with a black fill.

## Motion
- Order: quill appears, lifts off, writes the letters along the real pen line, hops to the underline, draws it left to right, flies home; then the typewriter starts. One thing moves at a time. About 5 seconds.
- Runs once per visit; flipping the card never replays it.
- Trace the pen path from the artwork on a canvas (1000+ points); split the logo into letters, underline and quill layers by pen order, so strokes where the underline crosses a letter belong to the letters.
- Typewriter: one click per letter, shorter than the gap; sound silent until the first touch (browsers block autoplay), low volume after.
- Honour `prefers-reduced-motion`.
- Drag turns the card on both axes freely and settles back to the nearest upright face.

## QR
- Short address first (`cbcopy.ptlive.design` set the size); byte mode, lowercase, level Q, 29x29.
- A logo or quill in the middle is cut out of the modules around it (the tilt is part of the design); black on gold, quiet zone kept to 320px wide.
- Decode it with a real reader (zxing) at several sizes before trusting it. Never ship an unscanned QR.

## Claims and content
- Only say what exists: SCAN, not "tap or scan", until there is an NFC tag.
- Words are the client's. Do not invent a role, tagline or testimonial; the role line is the same on both faces. If the client gave none, ASK.
- WhatsApp and similar marks are traced, not downloaded; no outside hosts.
- Footer credit on every card; the "Get yours" link goes to ptlive.design/digital-business-card.

## Install and hosting
- Subdomain per client (`<slug>.ptlive.design`), flat files, manifest, 192/512/maskable icons, favicon from the client's mark, a service worker on the client's host only. Cloudflare Worker; the Squarespace apex is never touched.

## Where rounds were spent (and how to save them)
| Area | Rounds | Do this first time |
|---|---|---|
| Signature path | 16, 19, 28, 32, 35 | Trace the pen line; layer by pen order; test the layers partition the artwork |
| Glow | 10, 13, 16, 18, 34 | Build the two-plane glow, start weak |
| Reverse | 23 to 31 | Black band + brushed gold + equal-height details and QR from the start |
| Dark and contrast | 7, 10, 23, 34 | Start at the darkest comfortable black |
| Typing speed | 18, 21, 26, 31, 32 | Start at the final pace: about 40% faster than a naive default |

## Review checklist (Pedro and brief-qc)
1. Every fact on the card is in the enquiry or the client's assets.
2. Front and back match: same black, same role line, same texture.
3. Nothing shifts when the card flips or text types.
4. The glow follows the card at every angle.
5. The QR decodes; the address is short.
6. Mobile first: check at 390px; controls are quiet; the page never scrolls sideways.
7. No em dashes, British English, sentence case.
8. The owner's three gates (quote, preview, handover) are untouched.
