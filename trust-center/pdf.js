// Prints out/print.html to data-room/09-trust-center_v1_<date>[_DRAFT].pdf. Run after build.js: node trust-center/pdf.js
const { chromium } = require('playwright'); const path = require('path');
const LIVE = process.argv.includes('--live'), D = '2026-12-06';
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await pg.goto('file://' + path.join(__dirname, 'out', 'print.html'));
  await pg.emulateMedia({ media: 'print' });
  const dir = path.join(__dirname, 'data-room'); require('fs').mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `09-trust-center_v1_${D}${LIVE ? '' : '_DRAFT'}.pdf`);   // layout: docs/marketing/DATA_ROOM_LAYOUT.md, folder "09 Security and trust", NN-short-title_vN_YYYY-MM-DD.pdf
  await pg.pdf({ path: file, format: 'A4', margin: { top: '16mm', bottom: '16mm', left: '15mm', right: '15mm' }, printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<div></div>', footerTemplate: '<div style="font:8px Arial;color:#555;width:100%;padding:0 15mm;display:flex;justify-content:space-between"><span>Vault-It Trust Center · ' + (LIVE ? 'Final' : 'Draft') + ' · 6 December 2026 · Not regulated by the FCA. Not financial advice.</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>' });
  console.log(file); await b.close();
})();
