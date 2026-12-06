#!/usr/bin/env node
// Vault-It Trust Center builder. Writes trust-center/dist/ (index.html, subprocessors.html, fonts/) from the copy in this file.
//   node trust-center/build.js           draft build: noindex, "Draft" in the print header (default until the owner approves the wording)
//   node trust-center/build.js --live    approved build: indexable, "Final" in the print header (also when trust-center/APPROVED exists)
// Every statement here comes from the privacy notice (29 Nov 2026, src/app/shell/legal.js on release/pioneer-v2), the beta runbook,
// the Worker (security headers) or the edge functions. See trust-center/CLAIMS.md for the evidence line behind each claim.
// House rules: British English, no em dashes, never "secure", "compliant" or "certified" except the one allowed sentence, no invented badges.
const fs = require('fs'), path = require('path');
// Approval switch: the page stays noindex and marked Draft until the owner approves the wording, by running with --live or by committing
// an empty trust-center/APPROVED file (one line, reversible). tools/build_site.js calls this builder with no flag.
const LIVE = process.argv.includes('--live') || fs.existsSync(path.join(__dirname, 'APPROVED'));
const OUT = path.join(__dirname, 'dist');
const REVIEWED = '6 December 2026';
const PRIVACY_DATE = '29 November 2026', TERMS_DATE = '13 November 2026';
const BASE = 'https://trust.vault-it.co';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// ── shared style ──────────────────────────────────────────────────────────────────────────────────────────────
const CSS = `
@font-face{font-family:"Chakra Petch";font-style:normal;font-weight:700;font-display:swap;src:url(fonts/chakra-petch-700.woff2) format("woff2")}
:root,[data-theme="dark"]{color-scheme:dark;--bg:#080808;--panel:#080D14;--panel2:#0A1A1C;--line:#102221;--line2:#15302F;--text:#E8E8E8;--muted:#9AA0A6;--faint:#2D8882;--teal:#44C0B9;--gold:#E8C56A;--on-gold:#1A1400;--green:#3ECF8E;--red:#E05C5C;--tglow:0 0 18px rgba(68,192,185,.35);--dglow:0 0 10px rgba(68,192,185,.6);--paper:repeating-linear-gradient(0deg,rgba(68,192,185,.025) 0 1px,transparent 1px 4px);--paper-size:auto}
[data-theme="light"]{color-scheme:light;--bg:#F1F5F4;--panel:#F8FBFA;--panel2:#E8EFEE;--line:#C3D3D1;--line2:#A2BBB8;--text:#0B1F22;--muted:#3A5052;--faint:#215451;--teal:#185550;--gold:#60480B;--on-gold:#FFFFFF;--green:#135738;--red:#951919;--tglow:none;--dglow:none;--paper:linear-gradient(rgba(0,127,123,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(0,127,123,.05) 1px,transparent 1px);--paper-size:32px 32px}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;scroll-padding-top:84px}
html,body{overflow-x:clip}
body{margin:0;background:var(--bg);color:var(--text);font:17px/1.6 "DM Sans","Helvetica Neue",Arial,sans-serif;-webkit-font-smoothing:antialiased;background-image:var(--paper);background-size:var(--paper-size)}
a{color:var(--teal)}
a:hover{text-decoration-thickness:2px}
:focus-visible{outline:2px solid var(--gold);outline-offset:3px;border-radius:4px}
.skip{position:absolute;left:12px;top:-60px;background:var(--gold);color:var(--on-gold);padding:10px 14px;border-radius:8px;font-weight:700;z-index:10}
.skip:focus{top:10px}
.wrap{max-width:860px;margin:0 auto;padding:0 20px}
header.bar{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
header.bar .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px}
.brand{display:flex;align-items:baseline;gap:12px;min-width:0}
.wm{font:800 22px "Syne","Helvetica Neue",Arial,sans-serif;letter-spacing:-.02em;color:var(--text);text-decoration:none;display:inline-flex;align-items:baseline;white-space:nowrap}
.wm b{font-weight:inherit;color:var(--teal);text-shadow:var(--tglow)}
.wm .dot{display:inline-block;width:.3em;height:.17em;background:var(--teal);border-radius:2px;margin:0 .07em;transform:translateY(-.06em);box-shadow:var(--dglow)}
.tag{font:12px/1 "Share Tech Mono",ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);white-space:nowrap}
.tools{display:flex;align-items:center;gap:8px}
.btn,.tgl{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 14px;border-radius:10px;font:700 12px/1 "Chakra Petch","Helvetica Neue",Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;white-space:nowrap;cursor:pointer}
.btn{background:var(--gold);color:var(--on-gold);border:0}
.tgl{background:transparent;color:var(--text);border:1px solid var(--line2)}
.tgl:hover{border-color:var(--teal)}
h1,h2,h3{font-family:"Chakra Petch","Helvetica Neue",Arial,sans-serif;font-weight:700;line-height:1.1;letter-spacing:-.01em;margin:0}
h1{font-size:clamp(36px,7vw,56px);margin:44px 0 12px}
h2{font-size:24px;margin:0 0 10px}
h3{font-size:17px;margin:18px 0 4px}
.lede{color:var(--muted);font-size:19px;margin:0 0 20px;max-width:640px}
.meta{font:13px/1.5 "Share Tech Mono",ui-monospace,Menlo,monospace;color:var(--muted);margin:0 0 22px}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 22px;padding:0;list-style:none}
.chip{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border:1px solid var(--line2);border-radius:999px;background:var(--panel);font:13px/1.2 "Share Tech Mono",ui-monospace,Menlo,monospace;color:var(--text)}
.chip i{width:9px;height:9px;border-radius:50%;flex:none;background:var(--green)}
.chip.open i{background:transparent;border:2px solid var(--gold)}
.chip.no i{background:var(--red)}
nav.jump{margin:0 0 26px;padding:0}
nav.jump ul{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
nav.jump a{display:inline-flex;align-items:center;min-height:44px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--text);text-decoration:none;font-size:15px}
nav.jump a:hover{border-color:var(--teal);color:var(--teal)}
section.card{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:22px 24px;margin:0 0 14px}
section.card p{margin:0 0 10px;color:var(--muted)}
section.card p:last-child{margin-bottom:0}
section.card ul{margin:0 0 10px;padding-left:20px;color:var(--muted)}
section.card li{margin:0 0 6px}
section.card strong{color:var(--text)}
.note{border-left:3px solid var(--gold);padding:2px 0 2px 12px;margin:12px 0 0;color:var(--text)}
table{width:100%;border-collapse:collapse;margin:8px 0 4px;font-size:16px}
th,td{text-align:left;vertical-align:top;padding:10px 12px;border-bottom:1px solid var(--line)}
th{font:700 12px/1.2 "Share Tech Mono",ui-monospace,Menlo,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);border-bottom:1px solid var(--line2)}
td{color:var(--muted)}
td:first-child,th:first-child{color:var(--text)}
td:first-child{font-weight:700}
.st{display:inline-flex;align-items:center;gap:8px;color:var(--text);white-space:nowrap}
.st i{width:9px;height:9px;border-radius:50%;flex:none;background:var(--green)}
.st.open i{background:transparent;border:2px solid var(--gold)}
.st.no i{background:var(--red)}
.fca{display:block;color:var(--text);font-weight:700;margin:26px 0 8px}
footer.foot{padding:12px 0 56px;color:var(--muted);font-size:14px}
footer.foot a{color:var(--muted)}
.printhead{display:none}
@media (max-width:640px){
  .tag{display:none}
  table,thead,tbody,tr,th,td{display:block}
  thead{position:absolute;left:-9999px}
  tr{border:1px solid var(--line);border-radius:10px;padding:6px 4px;margin:0 0 10px;background:var(--panel2)}
  td{border:0;padding:6px 10px}
  td:first-child{padding-top:10px}
  td[data-l]::before{content:attr(data-l);display:block;font:12px/1.2 "Share Tech Mono",ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--faint);margin:0 0 2px}
  section.card{padding:18px 16px}
  .btn.hide-s{display:none}
}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
@media print{
  :root,[data-theme="dark"],[data-theme="light"]{--bg:#fff;--panel:#fff;--panel2:#fff;--line:#bbb;--line2:#888;--text:#111;--muted:#333;--faint:#333;--teal:#0b4f4b;--gold:#5a4208;--green:#135738;--red:#951919;--paper:none}
  body{font-size:11.5pt;background:#fff;background-image:none}
  header.bar,nav.jump,.skip,.tools{display:none!important}
  .printhead{display:block;border-bottom:1.5px solid #111;padding:0 0 8px;margin:0 0 6px;font:10pt/1.4 "Helvetica Neue",Arial,sans-serif}
  .printhead .wm{font-size:20pt;display:inline-flex}
  .printhead p{margin:2px 0 0;color:#333}
  h1{margin:14pt 0 6pt;font-size:30pt}
  section.card{break-inside:auto;border-color:#bbb;padding:12pt 14pt;margin:0 0 9pt}
  h2,h3{break-after:avoid}
  .chip,.st i,.chip i,.wm .dot{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  tr{break-inside:avoid}
  a{color:#111;text-decoration:none}
  footer.foot{padding-bottom:0}
  .pbreak{break-before:page}
}`;

const THEME_JS = `(function(){var d=document.documentElement,k="vi-theme";try{var t=localStorage.getItem(k);if(!t&&window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches)t="light";if(t==="light")d.setAttribute("data-theme","light")}catch(e){}
window.addEventListener("DOMContentLoaded",function(){var b=document.getElementById("theme");if(!b)return;function paint(){var l=d.getAttribute("data-theme")==="light";b.textContent=l?"Night":"Daylight";b.setAttribute("aria-label",l?"Switch to Night theme":"Switch to Daylight theme")}paint();b.addEventListener("click",function(){var l=d.getAttribute("data-theme")==="light";if(l)d.removeAttribute("data-theme");else d.setAttribute("data-theme","light");try{localStorage.setItem(k,l?"dark":"light")}catch(e){}paint()})})})();`;

// ── page frame ────────────────────────────────────────────────────────────────────────────────────────────────
function frame({ file, title, desc, body }) {
  return `<!DOCTYPE html>
<html lang="en-GB">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<link rel="canonical" href="${BASE}/${file === 'index.html' ? '' : file.replace(/\.html$/, '')}" />
<meta name="theme-color" content="#080808" />${LIVE ? '' : '\n<meta name="robots" content="noindex, nofollow" />'}
<script>${THEME_JS}</script>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Syne:wght@800&family=DM+Sans:opsz,wght@9..40,400;9..40,700&family=Share+Tech+Mono&display=swap" rel="stylesheet" />
<style>${CSS}</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="bar"><div class="wrap">
  <div class="brand"><a class="wm" href="https://vault-it.co" aria-label="Vault-It home">Vault<i class="dot"></i><b>It</b></a><span class="tag">Trust Center</span></div>
  <div class="tools"><button class="tgl" id="theme" type="button" aria-label="Switch to Daylight theme">Daylight</button><a class="btn hide-s" href="https://app.vault-it.co/?utm_source=trust.vault-it.co&amp;utm_medium=website&amp;utm_campaign=trial&amp;utm_content=trust">Start 30 days free</a></div>
</div></header>
<div class="printhead wrap"><span class="wm">Vault<i class="dot"></i><b>It</b></span> <strong>Trust Center</strong> · ${LIVE ? 'Final' : 'Draft'} · reviewed ${REVIEWED}
  <p>Vault-It Ltd, company number 17616791. Not regulated by the FCA. Not financial advice. ${BASE.replace('https://', '')}</p></div>
<main id="main" class="wrap">
${body}
</main>
<footer class="foot wrap">
  Vault-It is run by PT Live Design, A57, 11 St Mary’s Street, Lincoln LN5 7EQ · <a href="mailto:hello@vault-it.co">hello@vault-it.co</a><br />
  <a href="https://vault-it.co">Home</a> · <a href="https://vault-it.co/privacy">Privacy notice</a> · <a href="https://vault-it.co/terms">Beta terms</a> · <a href="/subprocessors">Suppliers</a> · <a href="/.well-known/security.txt">security.txt</a> · © 2026 PT Live Design.
</footer>
</body>
</html>
`;
}

const st = (kind, word) => `<span class="st ${kind}"><i aria-hidden="true"></i>${word}</span>`;
const OK = (w = 'In place') => st('', w), OPEN = (w = 'Not yet') => st('open', w), NO = (w) => st('no', w);

// ── index ─────────────────────────────────────────────────────────────────────────────────────────────────────
const INDEX = `
  <h1>Trust Center</h1>
  <p class="lede">How Vault-It looks after your information, in plain words. We say only what is true today, and we say what is not done yet.</p>
  <p class="meta">Last reviewed ${REVIEWED} · covers the Vault-It app and its suppliers</p>
  <ul class="chips" aria-label="Status at a glance">
    <li class="chip"><i aria-hidden="true"></i>EU data storage</li>
    <li class="chip open"><i aria-hidden="true"></i>Building towards ISO 27001</li>
    <li class="chip no"><i aria-hidden="true"></i>No penetration test yet</li>
    <li class="chip no"><i aria-hidden="true"></i>Not end-to-end encrypted</li>
  </ul>
  <nav class="jump" aria-label="On this page"><ul>
    <li><a href="#glance">At a glance</a></li><li><a href="#data">Your data</a></li><li><a href="#suppliers">Suppliers</a></li><li><a href="#protect">How we protect it</a></li>
    <li><a href="#rights">Your rights</a></li><li><a href="#incident">If something goes wrong</a></li><li><a href="#report">Report a vulnerability</a></li><li><a href="#assurance">Assurance status</a></li><li><a href="#documents">Documents</a></li>
  </ul></nav>

  <section class="card" id="glance"><h2>At a glance</h2>
    <table>
      <thead><tr><th>Question</th><th>Answer</th></tr></thead>
      <tbody>
      <tr><td>Where is my data stored?</td><td data-l="Answer">With Supabase in Frankfurt, in the EU. Some of our server functions run on Supabase’s network and may run outside the EU.</td></tr>
      <tr><td>Do you sell my data?</td><td data-l="Answer">No. We use your figures only to show you your dashboard and keep your devices in step.</td></tr>
      <tr><td>Do you connect to my bank?</td><td data-l="Answer">No. The bank, broker and exchange connections in Settings are locked and connect to nothing.</td></tr>
      <tr><td>Do you see my card details?</td><td data-l="Answer">No. Stripe takes payments. We never see or store card details.</td></tr>
      <tr><td>Is my data encrypted?</td><td data-l="Answer">Yes in transit (HTTPS) and at rest, by our database provider. It is <strong>not</strong> end-to-end encrypted: the person running Vault-It has technical access to the database for support and security. The working copy in your browser is not encrypted by us.</td></tr>
      <tr><td>Can I get my data out, or delete it?</td><td data-l="Answer">Yes, both, in Settings. See <a href="#rights">Your rights</a>.</td></tr>
      <tr><td>Do you use advertising trackers?</td><td data-l="Answer">No. The website and app contain no advertising trackers, pixels or third-party analytics. The app records how it is used in our own database, never your figures or what you type, and you can switch that off in Settings.</td></tr>
      <tr><td>Does Vault-It hold a security standard?</td><td data-l="Answer">No. We are building towards ISO 27001. We are not certified.</td></tr>
      <tr><td>Has it had a penetration test?</td><td data-l="Answer">Not yet. See <a href="#assurance">Assurance status</a>.</td></tr>
      <tr><td>Is Vault-It regulated?</td><td data-l="Answer">Not by the FCA. Vault-It is a tracking and organising tool and is not financial advice.</td></tr>
      </tbody>
    </table>
  </section>

  <section class="card" id="data"><h2>Your data</h2>
    <h3>What we hold, and why</h3>
    <ul>
      <li><strong>Your email address and profile</strong>, so we can create your account and send your sign-in codes and service messages.</li>
      <li><strong>Your plan and payment references</strong>, so the app knows what you have bought.</li>
      <li><strong>The figures you enter</strong> (income, spending, assets, debts, house plans, net-worth history), so we can show your dashboard and keep your devices in step. This is financial information. We do not use it for anything else.</li>
      <li><strong>Security records</strong>: sign-in times, IP addresses and failed-attempt counters, to keep accounts safe.</li>
      <li><strong>Saved versions</strong> of your data, so you can restore one if something goes wrong. We aim to clear them after about 180 days.</li>
    </ul>
    <h3>What we never hold</h3>
    <ul>
      <li>Your bank login. Vault-It does not connect to your bank.</li>
      <li>Your card details. Stripe holds them.</li>
      <li>Your PIN in a readable form. It is kept only as a salted, peppered one-way hash that we cannot read.</li>
      <li>Full-size photos. They stay on your device.</li>
    </ul>
    <h3>Where it lives</h3>
    <p>The database and your private 3D model files are with Supabase in Frankfurt (EU). The app also keeps a working copy in your browser’s storage so it runs quickly and offline.</p>
    <p class="note">The full wording, including the lawful bases and what each optional feature sends, is in the <a href="https://vault-it.co/privacy">privacy notice</a> (last updated ${PRIVACY_DATE}). If this page and the privacy notice ever differ, the privacy notice is the one that applies.</p>
  </section>

  <section class="card" id="suppliers"><h2>Who handles it for us</h2>
    <p>Supabase (database, file storage and sign-in), Cloudflare (web hosting, DNS and the “are you human” check), Stripe (payments) and Resend (sign-in, beta-list and trial emails). Google, only if you choose Continue with Google. Some optional features send limited information to other companies, such as Anthropic for reading a screenshot you upload.</p>
    <p>The <a href="/subprocessors">full supplier list</a> says what each one receives and when. We have not yet put signed data processing terms on file for every supplier, so this page does not claim it.</p>
  </section>

  <section class="card" id="protect"><h2>How we protect it</h2>
    <p>Each line below is in place today. What is not in place is listed under <a href="#assurance">Assurance status</a>.</p>
    <h3>In transit and in the browser</h3>
    <ul>
      <li>HTTPS only. Plain web addresses are redirected, and browsers are told to insist on HTTPS (HSTS).</li>
      <li>A Content Security Policy is enforced on vault-it.co, app.vault-it.co and trust.vault-it.co: the browser refuses any script, connection, image, font or frame from a host we have not listed, and those pages cannot be shown inside another website. The older GitHub Pages address cannot send these headers.</li>
      <li>An automated test fails if the app talks to an outside host that the privacy notice does not name.</li>
      <li>The code that serves our pages keeps no log of request addresses or visitor IPs. Cloudflare, which hosts it, still sees your IP address, as the privacy notice says.</li>
    </ul>
    <h3>Keeping one user’s data from another</h3>
    <ul><li>Database rules (row-level security) are on every table and stop one signed-in user reading another’s data. Your 3D model files sit in a private folder that only your own sign-in can open.</li></ul>
    <h3>Sign-in</h3>
    <ul>
      <li>You sign in with an emailed code, or Continue with Google. A PIN is optional.</li>
      <li>A PIN is six digits, stored only as a salted one-way hash with a secret “pepper” that lives outside the database. After five wrong tries the account locks for 15 minutes, and the lock doubles with every further five.</li>
      <li>PIN tries are counted before the PIN is checked, so parallel guesses cannot beat the lock. Deleting an account needs your PIN or a sign-in from the last 15 minutes.</li>
      <li>Sign-in emails are rate limited per address, per network and overall. A Cloudflare Turnstile “are you human” check is built and is being switched on.</li>
      <li>Abuse counters store salted hashes, never raw email addresses or IPs. Your data download leaves out sign-in tokens, PIN markers and API keys.</li>
    </ul>
    <h3>Secrets, backups and changes</h3>
    <ul>
      <li>Keys and secrets live in the secret stores of our suppliers (Supabase, GitHub, Cloudflare). They are not kept in the code.</li>
      <li>Our database provider takes daily backups.</li>
      <li>The full automated test suite runs on every code change, and the release process takes a backup branch before production moves.</li>
    </ul>
    <p class="note">One person runs Vault-It today. That means we do not yet have separation of duties or an independent internal audit. We say so rather than imply otherwise.</p>
  </section>

  <section class="card" id="rights"><h2>Your rights and controls</h2>
    <ul>
      <li><strong>Download your data:</strong> Settings, Your data, Download my data (your figures, profile and latest 200 saved versions). Email us for photos and security records.</li>
      <li><strong>Delete your account:</strong> Settings, Danger Zone, Delete my account. It erases your account, data, saved versions, PIN and 3D models straight away, along with the copy on the device you use. Copies in our providers’ backups and logs clear within days.</li>
      <li><strong>Usage tracking:</strong> switch off Share usage in Settings.</li>
      <li><strong>Anything else</strong> under UK GDPR (see, correct, restrict, object, withdraw consent): email <a href="mailto:hello@vault-it.co">hello@vault-it.co</a> and we will reply within one month.</li>
      <li><strong>Complaints:</strong> you can complain to the Information Commissioner’s Office (<a href="https://ico.org.uk">ico.org.uk</a>, 0303 123 1113). We would like the chance to put things right first.</li>
    </ul>
  </section>

  <section class="card" id="incident"><h2>If something goes wrong</h2>
    <p>Unless a personal data breach is unlikely to put people at risk, we will report it to the ICO within 72 hours. If the risk to people is high, we will also tell them. We write down what happened, when, and who is affected, whether or not it has to be reported.</p>
    <p>If you think someone else has got into your account, tell us straight away at <a href="mailto:hello@vault-it.co">hello@vault-it.co</a>.</p>
  </section>

  <section class="card" id="report"><h2>Report a vulnerability</h2>
    <p>Email <a href="mailto:hello@vault-it.co?subject=Security%20report">hello@vault-it.co</a> with the subject “Security report”. Our <a href="/.well-known/security.txt">security.txt</a> says the same. Tell us what you found, where, and the steps to reproduce it.</p>
    <ul>
      <li>Please give us reasonable time to fix a problem before you share it.</li>
      <li>Please do not access other people’s data, run load or denial-of-service tests, or use anyone’s real account.</li>
      <li>Test only your own account.</li>
    </ul>
    <p>We will reply to your report. A dedicated security address is not live yet.</p>
  </section>

  <section class="card" id="assurance"><h2>Assurance status</h2>
    <p>What has been done, and what has not. We will not claim a standard until an accredited body has awarded it.</p>
    <table>
      <thead><tr><th>Item</th><th>Status</th><th>Detail</th></tr></thead>
      <tbody>
      <tr><td>Automated code and dependency scanning</td><td data-l="Status">${OPEN('Being set up')}</td><td data-l="Detail">Set up on our code, with findings still to be reviewed.</td></tr>
      <tr><td>Turnstile “are you human” check on sign-in</td><td data-l="Status">${OPEN('Being switched on')}</td><td data-l="Detail">Built. Not yet enforced on every sign-in path.</td></tr>
      <tr><td>ISO 27001</td><td data-l="Status">${OPEN('Building towards')}</td><td data-l="Detail">We are building towards ISO 27001. We are not certified.</td></tr>
      <tr><td>Penetration test</td><td data-l="Status">${NO('None yet')}</td><td data-l="Detail">No independent penetration test has been done. We intend to commission one from an accredited tester and will publish a short summary here when it has been done.</td></tr>
      <tr><td>Data protection impact assessment</td><td data-l="Status">${OPEN()}</td><td data-l="Detail">Planned for the money data we sync, including the AI screenshot step.</td></tr>
      <tr><td>Written security policies and risk register</td><td data-l="Status">${OPEN()}</td><td data-l="Detail">Being written as part of the ISO 27001 work.</td></tr>
      <tr><td>Independent legal review of privacy notice and terms</td><td data-l="Status">${OPEN()}</td><td data-l="Detail">Planned.</td></tr>
      <tr><td>FCA authorisation</td><td data-l="Status">${NO('Not regulated')}</td><td data-l="Detail">Vault-It is not authorised or regulated by the FCA and gives no financial advice.</td></tr>
      </tbody>
    </table>
  </section>

  <section class="card" id="documents"><h2>Documents</h2>
    <table>
      <thead><tr><th>Document</th><th>Status</th><th>Detail</th></tr></thead>
      <tbody>
      <tr><td><a href="https://vault-it.co/privacy">Privacy notice</a></td><td data-l="Status">${OK('Available')}</td><td data-l="Detail">Last updated ${PRIVACY_DATE}.</td></tr>
      <tr><td><a href="https://vault-it.co/terms">Beta terms</a></td><td data-l="Status">${OK('Available')}</td><td data-l="Detail">Last updated ${TERMS_DATE}.</td></tr>
      <tr><td><a href="/subprocessors">Supplier list</a></td><td data-l="Status">${OK('Available')}</td><td data-l="Detail">Who receives what, and when.</td></tr>
      <tr><td><a href="/.well-known/security.txt">security.txt</a></td><td data-l="Status">${OK('Available')}</td><td data-l="Detail">How to reach us about a vulnerability.</td></tr>
      <tr><td>This Trust Center as a PDF</td><td data-l="Status">${OK('On request')}</td><td data-l="Detail">Email us and we will send it.</td></tr>
      <tr><td>Penetration test summary</td><td data-l="Status">${OPEN()}</td><td data-l="Detail">None exists yet.</td></tr>
      <tr><td>DPIA summary</td><td data-l="Status">${OPEN()}</td><td data-l="Detail">Not written yet.</td></tr>
      <tr><td>Security policies</td><td data-l="Status">${OPEN()}</td><td data-l="Detail">Not written yet.</td></tr>
      </tbody>
    </table>
  </section>

  <section class="card" id="changes"><h2>Changes to this page</h2>
    <table>
      <thead><tr><th>Date</th><th>Change</th></tr></thead>
      <tbody><tr><td>${REVIEWED}</td><td data-l="Change">First version of the Trust Center.</td></tr></tbody>
    </table>
  </section>

  <strong class="fca">Not regulated by the FCA. Not financial advice.</strong>`;

// ── suppliers ─────────────────────────────────────────────────────────────────────────────────────────────────
const ALWAYS = 'Always', OPT = 'Only if you use the feature', BRW = 'Your browser contacts them directly';
const SUPPLIERS = [
  ['Supabase', 'Database, file storage for your 3D models, sign-in and our server functions.', 'Your account, profile and figures. Hosted in Frankfurt (EU). The server functions run on Supabase’s network and may run outside the EU.', ALWAYS],
  ['Cloudflare', 'Serves our web pages and domain (DNS). Provides the Turnstile “are you human” check, which is being switched on.', 'Your IP address.', ALWAYS],
  ['Stripe', 'Takes payments for plans and the Lifetime licence.', 'Your email address, card details and Vault-It account reference. Sends us a signed record of the payment. We never see your card.', 'When you pay'],
  ['Resend', 'Delivers sign-in emails and beta-list emails. If it is unavailable, Supabase’s own mailer is used for sign-in emails.', 'Your email address and the message.', ALWAYS],
  ['Google (sign-in)', 'Confirms it is you if you choose Continue with Google.', 'Google sends Supabase your name, email address and profile picture address. We ask for nothing else and never see your Google password.', 'Only if you choose Google sign-in'],
  ['GitHub Pages', 'Serves the older web address. It cannot send the security headers the other addresses do.', 'Your IP address.', 'Only on the older address'],
  ['jsDelivr and Google Fonts', 'Deliver code libraries and fonts to your browser.', 'Your IP address.', BRW],
  ['Google (logos)', 'Small bank, provider, company and ticker logos.', 'Your IP address, and the website of each bank, card, investment provider or company you add.', BRW],
  ['ExchangeRate-API', 'Exchange rates.', 'Your IP address, each time you open the app.', BRW],
  ['CoinGecko and metals.live', 'Live crypto and metals prices.', 'Your IP address. CoinGecko learns which coins you hold.', 'Only if you use Live Prices'],
  ['Openverse (WordPress.org)', 'Photo search for wealth items.', 'Your IP address and your search words.', 'Only if you use photo search'],
  ['Anthropic (Claude)', 'Sorts the feedback you send, answers help questions the guide has no ready answer for, and reads the screenshot you upload to find your holdings.', 'Feedback: your words, rating, screen and last few taps, never your figures. Help questions: your question with amounts removed. Screenshots: the whole image, so crop out names and account numbers first. It may keep a screenshot for a limited period under its own terms. Vault-It does not store it.', OPT],
  ['Yahoo Finance', 'Share prices, via our server.', 'Ticker symbols and search words. Never your name or email.', OPT],
  ['Discogs', 'Asking prices for records on a wealth item.', 'Item words you can edit, its kind and condition, via our server. We keep only the resulting numbers.', OPT],
  ['Alpha Vantage and metals-api.com', 'Prices, only if an earlier version of the app saved a key on your device.', 'Your IP address and that key, from your browser.', 'Only in that case'],
  ['eBay, Reverb and PriceCharting', 'Second-hand price search for wealth items, once switched on.', 'The same item words, kind and condition as Discogs, via our server. Never your name, email or figures.', 'Not yet switched on'],
  ['Meshy', '3D house designs from text you type.', 'The text you type, via our server.', 'Only if you use it'],
];
const SUBS = `
  <h1>Suppliers</h1>
  <p class="lede">Every company that handles data for Vault-It, what it receives, and when.</p>
  <p class="meta">Last reviewed ${REVIEWED} · built from the privacy notice of ${PRIVACY_DATE} · <a href="/">Back to the Trust Center</a></p>
  <section class="card"><h2>List</h2>
    <table>
      <thead><tr><th>Company</th><th>What it does for us</th><th>What it receives</th><th>When</th></tr></thead>
      <tbody>
${SUPPLIERS.map(([n, d, r, w]) => `      <tr><td>${esc(n)}</td><td data-l="What it does for us">${esc(d)}</td><td data-l="What it receives">${esc(r)}</td><td data-l="When">${esc(w)}</td></tr>`).join('\n')}
      </tbody>
    </table>
    <p class="note">Some of these companies are in the United States. Where data goes outside the UK it relies on the safeguards those companies provide, such as approved contract terms. We have not yet put signed data processing terms on file for every supplier.</p>
    <p>Other services named in the privacy notice (the Stripe billing page, links that open eBay or Discogs in a new tab, and owner-only connections) either send nothing from your account or do nothing unless someone enters keys for them. Bank, broker and exchange connections are locked and connect to nothing.</p>
  </section>
  <section class="card"><h2>Changes to this list</h2>
    <table>
      <thead><tr><th>Date</th><th>Change</th></tr></thead>
      <tbody><tr><td>${REVIEWED}</td><td data-l="Change">First version, built from the privacy notice of ${PRIVACY_DATE}.</td></tr></tbody>
    </table>
    <p>A test checks the app’s outside hosts against the privacy notice, and this list is built from the notice.</p>
  </section>
  <strong class="fca">Not regulated by the FCA. Not financial advice.</strong>`;

// ── write ─────────────────────────────────────────────────────────────────────────────────────────────────────
const pages = [
  { file: 'index.html', title: 'Trust Center · Vault-It', desc: 'How Vault-It looks after your information, in plain words: what we hold and why, what we never hold, where it lives, who handles it and what has and has not been independently checked.', body: INDEX },
  { file: 'subprocessors.html', title: 'Suppliers · Vault-It Trust Center', desc: 'Every company that handles data for Vault-It, what it receives and when.', body: SUBS },
];
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'fonts'), { recursive: true });
for (const p of pages) fs.writeFileSync(path.join(OUT, p.file), frame(p));
for (const f of ['chakra-petch-700.woff2', 'OFL.txt']) fs.copyFileSync(path.join(__dirname, 'fonts', f), path.join(OUT, 'fonts', f));
// one combined file for the data-room PDF (not deployed): the Trust Center, then the supplier list on a new page. Printed by pdf.js.
const outDir = path.join(__dirname, 'out'); fs.mkdirSync(outDir, { recursive: true });
const printPage = frame({ ...pages[0], body: pages[0].body + '\n<div class="pbreak"></div>' + SUBS.replace('<h1>Suppliers</h1>', '<h1 id="suppliers-print">Suppliers</h1>') });
fs.writeFileSync(path.join(outDir, 'print.html'), printPage.replace('url(fonts/', 'url(../dist/fonts/'));
console.log((LIVE ? 'LIVE' : 'DRAFT') + ' build → ' + OUT + ': ' + pages.map((p) => p.file).join(', '));
