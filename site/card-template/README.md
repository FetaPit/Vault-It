# Digital business card template

A copy of the vault-it.co/pete card with every personal detail swapped for a `{{PLACEHOLDER}}`. Not built, not routed and not published: `tools/build_site.js` does not list this folder, and `tests/test_card_template.js` checks that.

To make a card for someone else, on its own branch:
1. Copy this folder to `site/<slug>/` and fill every placeholder: `{{NAME}}`, `{{FIRST_NAME}}`, `{{LAST_NAME}}`, `{{SHORT_NAME}}`, `{{ROLE}}`, `{{COMPANY}}`, `{{STRAPLINE}}`, `{{EMAIL}}`, `{{PHONE_E164}}`, `{{PHONE_DISPLAY}}`, `{{WHATSAPP_DIGITS}}`, `{{LINKEDIN_URL}}`, `{{LINKEDIN_SHORT}}`, `{{WEBSITE_URL}}`, `{{WEBSITE_SHORT}}`, `{{FOOTER}}`, `{{LEGAL_LINE}}`, `{{SLUG}}`, `{{HERO_IMAGE}}`, `{{VCF_FILE}}`, `{{QR_PATH}}`.
2. Rename `card.vcf.template` to the `{{VCF_FILE}}` name and fill it. Add the hero image and the 192 and 512 px icons.
3. Draw the QR code for `https://vault-it.co/<slug>` and paste its path into the page (the card's own QR is in `site/pete/index.html`, 29 by 29 modules).
4. Restyle: the colours, fonts and the neon tagline in the page's CSS are Vault-It's. Swap in the person's brand.
5. Add the page, its files and `<slug>-sw.js` to `tools/build_site.js` and the route to `worker/index.mjs`, and copy `tests/test_pete_card.js` for the new card.
6. A finished example: `site/chrisbowser/` (vault-it.co/chrisbowser), with its test `tests/test_chris_card.js`.
7. Do not copy Pete's text, links, QR code or the "Not regulated by the FCA" line unless they apply to the new card.

Only the owner pushes a release.
