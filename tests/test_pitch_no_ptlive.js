// Owner, 6 Dec 2026: "Make sure all the decks are updated as well with this incorporation date, and there's no mention of PT Live Design."
// Node-only. Every investor deck page under site/pitch-eligent (and the PDF copies, when pdftotext is on the machine) must not say PT Live Design,
// and every deck must say Vault-It Ltd, company 17616791, incorporated 3 December 2026 (3 Dec 2026 on the older pages).
const fs = require('fs'), path = require('path'), cp = require('child_process');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const DIR = path.join(__dirname, '..', 'site', 'pitch-eligent');
const PT0 = /PT[\s ]*Live[\s ]*Design/i, PT = { test: (x) => PT0.test(String(x).replace(/linkedin\.com\/in\/ptlivedesign/gi, '')) }, STALE = /incorporation submitted|certificate due|published by/i;
const flat = (h) => h.replace(/<[^>]+>/g, ' ');   // tags out, so "PT Live <span>Design</span>" cannot hide
const pages = fs.readdirSync(DIR).filter((f) => f.endsWith('.html')).sort();
ok(['alternate.html', 'answers.html', 'index.html', 'matt.html', 'presenter.html'].every((f) => pages.includes(f)), 'the deck pages are all there: ' + pages);
for (const f of pages) {
  const h = fs.readFileSync(path.join(DIR, f), 'utf8'), t = flat(h);
  ok(!PT.test(h) && !PT.test(t), f + ' does not mention PT Live Design');
  ok(!STALE.test(t), f + ' has no "incorporation submitted", "certificate due" or "published by" wording');
  ok(/Vault-It Ltd/i.test(t) && /17616791/.test(t) && /(3 December|3 Dec) 2026/i.test(t), f + ' states Vault-It Ltd, company 17616791, incorporated 3 December 2026');
  ok(!/paying customers?|\bcertified\b(?!\W+audit)|\bcompliant\b/i.test(t.replace(/not certified/gi, '')), f + ' never says paying customers, certified or compliant');
}
for (const f of fs.readdirSync(path.join(DIR, 'pitch')).filter((n) => n.endsWith('.js'))) ok(!PT.test(fs.readFileSync(path.join(DIR, 'pitch', f), 'utf8')), 'pitch/' + f + ' does not mention PT Live Design');
try { cp.execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch (e) { console.log('skip: pdftotext is not installed, PDF copies not scanned'); }
let have = true; try { cp.execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch (e) { have = false; }
if (have) for (const f of fs.readdirSync(path.join(DIR, 'pitch')).filter((n) => n.endsWith('.pdf'))) {
  const t = cp.execFileSync('pdftotext', [path.join(DIR, 'pitch', f), '-'], { encoding: 'utf8', maxBuffer: 1 << 26 });
  ok(!PT.test(t), 'pitch/' + f + ' (PDF) does not mention PT Live Design');
  ok(/Vault-It Ltd/i.test(t) && /17616791/.test(t) && /3 December 2026|3 Dec 2026/i.test(t), 'pitch/' + f + ' (PDF) states Vault-It Ltd, company 17616791, incorporated 3 December 2026');
}
console.log(fails ? 'FAILURES ' + fails : 'PASS');
process.exit(fails ? 1 : 0);
