// The public privacy and terms pages for vault-it.co (owner, 7 Nov 2026), built from the app's own Privacy notice and
// Beta terms (showPrivacy / showTerms in index.html), so the website can never say something the app does not.
// Used by tools/build_site.js; writes nothing itself.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..');

// run the app's notice functions with a stand-in modal, and return { privacy: {title, body}, terms: {title, body} }
function noticeBodies(indexHtml) {
  const start = indexHtml.indexOf('var VI_LEGAL_DATE'), fn = indexHtml.indexOf('function showTerms()', start);
  const end = fn > -1 ? indexHtml.indexOf('\n}\n', fn) : -1;
  if (start < 0 || fn < 0 || end < 0) throw new Error('build_legal: showPrivacy / showTerms not found in index.html');
  const got = [];
  const ctx = { showLegalModal: (title, body) => got.push({ title, body }) };
  vm.runInNewContext(indexHtml.slice(start, end + 2) + '\nshowPrivacy(); showTerms();', ctx, { timeout: 2000 });
  if (got.length !== 2) throw new Error('build_legal: expected two notices, got ' + got.length);
  return { privacy: got[0], terms: got[1] };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function page(slug, n, other) {
  const del = slug === 'delete-account';
  const desc = del ? 'How to delete your Vault-It account and data, in the app or by email.' : slug === 'privacy' ? 'How Vault-It, run by Vault-It Ltd, uses your personal data.' : 'The terms for using the Vault-It beta.';
  return '<!DOCTYPE html>\n<html lang="en-GB"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0">'
    + '<meta name="theme-color" content="#080808"><meta name="description" content="' + esc(desc) + '">'
    + '<script>(function(){try{var t=localStorage.getItem("vi-theme");if(!t&&window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches)t="light";if(t==="light")document.documentElement.setAttribute("data-theme","light")}catch(e){}})();</script>'
    + '<title>' + esc(n.title) + ' · Vault-It</title><link rel="canonical" href="https://vault-it.co/' + slug + '">'
    + '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
    + '<link href="https://fonts.googleapis.com/css2?family=Syne:wght@700;800&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Share+Tech+Mono&display=swap" rel="stylesheet">'
    + '<link rel="stylesheet" href="sign-up/style.css">'
    // the notice's own markup colours itself with the app's names (--em, --t3): map them to the site's tokens
    + '<style>:root{--em:var(--teal);--t3:var(--muted)}.legal{overflow-wrap:anywhere}.legal p,.legal li{margin:0 0 12px}.legal ul{margin:0 0 12px 22px!important}.legal strong{color:var(--text)}'
    + '.legal p[style*="--em"]{font-family:var(--font-display);font-size:1.1rem;margin:26px 0 8px!important}.legal ol{margin:0 0 12px 22px}.legal ol li{margin:0 0 8px}.legal-alt{margin-top:28px;color:var(--muted);font-size:.95rem}</style></head>\n'
    + '<body><header><div class="bar"><a class="lockup" href="/" aria-label="Vault-It home"><span class="wm">Vault<i class="dot"></i><b>It</b></span></a></div></header>\n'
    + '<main><h1>' + esc(n.title) + '</h1>\n<div class="legal">' + n.body + '</div>\n'
    + (del ? '<p class="legal-alt">See also the <a href="/' + other.slug + '">' + esc(other.title) + '</a>.</p></main>\n'
      : '<p class="legal-alt">The same ' + (slug === 'privacy' ? 'notice' : 'terms') + ' can be opened inside the app. See also the <a href="/' + other.slug + '">' + esc(other.title) + '</a>.</p></main>\n')
    + '<footer><strong class="fca">Not regulated by the FCA. Not financial advice.</strong><br>Vault-It is a product of Vault-It Ltd, registered in England and Wales, company number 17616791. Registered office: 116 Cannon St, Lincoln, LN2 5EF. · '
    + '<a href="mailto:hello@vault-it.co">hello@vault-it.co</a><br><a href="/">Home</a> · <a href="/privacy">Privacy notice</a> · <a href="/terms">Beta terms</a> · <a href="/delete-account">Delete your account</a><br>© 2026 Vault-It Ltd. All rights reserved.</footer>\n'
    + '</body></html>\n';
}


// vault-it.co/delete-account (owner, 8 Dec 2026): the public page Google Play asks for, where anyone can see how to delete their
// account and data, in the app or by email. The steps are the app's own (src/app/auth/your-data.js, Settings > Danger zone) and the
// retention facts are the Privacy notice's ("How long we keep it", "Your rights"), so it cannot say more than the app does.
// Deleting cancels the plan (owner, 2 Jan 2027; pin-auth). <!-- OWNER TO CONFIRM: how long Stripe keeps its own payment records is not stated here. -->
const DELETE_BODY = '<!-- OWNER TO CONFIRM: how long Stripe keeps its own payment records is not stated in the Privacy notice, so it is not described here. -->'
  + '<p>This page is for anyone with a Vault-It account who wants it, and the data in it, deleted. Vault-It is run by Vault-It Ltd, a company registered in England and Wales, company number 17616791, registered office 116 Cannon Street, Lincoln LN2 5EF. We are the controller of your data. There are two ways to do it.</p>'
  + '<p class="del-h" style="--em:1">Option 1: delete it yourself in the app</p>'
  + '<p>This is the quickest. It takes effect straight away.</p>'
  + '<ol>'
  + '<li>Open <a href="https://app.vault-it.co">app.vault-it.co</a> and sign in.</li>'
  + '<li>Open <strong>Settings</strong>.</li>'
  + '<li>Go to the <strong>Danger zone</strong> and press <strong>Delete my account permanently</strong>.</li>'
  + '<li>If you want a copy first, press <strong>Download my data first</strong>.</li>'
  + '<li>Enter your 6-digit PIN (leave it empty only if you never set one) and type <strong>DELETE</strong> to confirm.</li>'
  + '<li>Press <strong>Delete everything</strong>.</li>'
  + '</ol>'
  + '<p>If the app says you need to have signed in within the last 15 minutes, sign out, sign back in with an emailed code and delete straight away.</p>'
  + '<p class="del-h" style="--em:1">Option 2: ask us by email</p>'
  + '<p>If you cannot get into the app, email <a href="mailto:hello@vault-it.co?subject=Delete%20my%20account">hello@vault-it.co</a> from the email address you signed up with, with the subject <strong>Delete my account</strong>. We use that to check the request is yours. We aim to reply within one month, which is the time UK GDPR gives us.</p>'
  + '<p class="del-h" style="--em:1">What is deleted</p>'
  + '<p>Your account and everything in it: your budget, debts, assets, house plan, net worth history, saved versions and PIN, in the cloud and, if you delete in the app, on the device you use. It cannot be undone, so download your data first if you want to keep it. Other devices where you have used Vault-It keep their local copy until you clear it there.</p>'
  + '<p class="del-h" style="--em:1">Your plan</p>'
  + '<p>Deleting your account in the app cancels any monthly or yearly plan you pay for on the web straight away, so you are not charged again. If the plan cannot be cancelled, nothing is deleted and you can try again. If you ask us by email, we cancel the plan before we delete the account. What you have already paid, including a Lifetime licence, is not refunded automatically; your legal rights are not affected.</p>'
  + '<p>A plan bought in the Android app is billed by Google Play and we cannot cancel it. Cancel it in the Play Store, under Payments and subscriptions.</p>'
  + '<p class="del-h" style="--em:1">What is kept, and for how long</p>'
  + '<p>Our email and hosting providers keep short-lived backups and delivery or access logs (which include your email address and IP address). These clear out within days. If you joined the beta list, we keep just your address on a do-not-email list so we do not write to you again.</p>'
  + '<p class="del-h" style="--em:1">More</p>'
  + '<p>To see how we use your data, read the <a href="/privacy">Privacy notice</a>. You can also complain to the Information Commissioner’s Office (ico.org.uk, 0303 123 1113), though we would like the chance to put things right first.</p>';

function deletePage() { return page('delete-account', { title: 'Delete your Vault-It account', body: DELETE_BODY }, { slug: 'privacy', title: 'Privacy notice' }); }

// { 'privacy.html': '<!DOCTYPE html>…', 'terms.html': '…' }
function legalPages(indexHtml) {
  const n = noticeBodies(indexHtml || fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'));
  return {
    'privacy.html': page('privacy', n.privacy, { slug: 'terms', title: n.terms.title }),
    'delete-account.html': deletePage(),
    'terms.html': page('terms', n.terms, { slug: 'privacy', title: n.privacy.title }),
  };
}

module.exports = { legalPages, noticeBodies };
