# Email media (media.vault-it.co)

Images that e-mail signatures and templates load: the three animated footers (`*-footer-v2.gif`, with a still `*-footer-v2.png` of frame one; v2 is the brand-book footer of 27 Nov, the old `*-footer.gif` files stay so emails already sent do not change), the name and PT mark pictures, the WhatsApp card (`whatsapp-card.mp4`, `.gif`) and `founder.jpg`.
They are built by `../founder-email/build.js` and served by a small Worker of their own, `vault-it-email-media`, so they stay up whatever happens to the site.

Deploy after a rebuild (Git Bash):

    cd ~/Projects/Vault-It/docs/marketing/email-media
    npx wrangler deploy

Mail clients cache images, so a changed footer can take a day to show everywhere. To force it, rename the file and the signatures that use it.
