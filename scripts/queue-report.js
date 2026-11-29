#!/usr/bin/env node
// Read-only reports over docs/QUEUE.md. Never edits the queue.
//   node scripts/queue-report.js stale [--days 7] [--today YYYY-MM-DD]
//   node scripts/queue-report.js decisions [--today YYYY-MM-DD]
// Dates come from the text of each line ("29 Nov 2026", "claimed 19 Nov"); a line with none is shown as undated.
const fs = require('fs');
const path = require('path');

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
const DATE_RE = /\b(\d{1,2})(?:st|nd|rd|th)? (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?(?: (20\d\d))?/g;
const DAY = 86400000;

function parseArgs(argv) {
  const o = { cmd: argv[0], days: 7, today: null, file: null, limit: 15 };
  for (let i = 1; i < argv.length; i++) {
    if (argv[i] === '--days') o.days = Number(argv[++i]);
    else if (argv[i] === '--today') o.today = argv[++i];
    else if (argv[i] === '--file') o.file = argv[++i];
    else if (argv[i] === '--limit') o.limit = Number(argv[++i]);
  }
  return o;
}

// Split the queue into sections: [{title, lines:[{n, text}]}]
function sections(src) {
  const out = [];
  let cur = { title: '(top)', lines: [] };
  src.split('\n').forEach((text, i) => {
    const m = /^## (.*)/.exec(text);
    if (m) { out.push(cur); cur = { title: m[1].trim(), lines: [] }; return; }
    cur.lines.push({ n: i + 1, text });
  });
  out.push(cur);
  return out;
}

function dates(text, today) {
  const found = [];
  let m;
  DATE_RE.lastIndex = 0;
  while ((m = DATE_RE.exec(text))) {
    const year = m[3] ? Number(m[3]) : today.getUTCFullYear();
    let d = new Date(Date.UTC(year, MONTHS[m[2].toLowerCase()], Number(m[1])));
    if (!m[3] && d > today) d = new Date(Date.UTC(year - 1, d.getUTCMonth(), d.getUTCDate()));
    if (d <= today) found.push(d);
  }
  return found;
}

const latest = (ds) => (ds.length ? new Date(Math.max(...ds)) : null);
const iso = (d) => d.toISOString().slice(0, 10);
const short = (s, n) => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

// "- [~] (cloud, Build) Title (owner, 29 Nov: "...")" -> readable title
function title(text) {
  let t = text.replace(/^- (\[[ ~x]\]\s*)?/, '').replace(/^(\([^)]*\)\s*)+/, '');
  t = t.replace(/\s*\((owner|instructed)[^)]*\).*$/, '');
  return short(t || text.replace(/^- (\[[ ~x]\]\s*)?/, ''), 110);
}
function where(text) {
  const m = /^- \[[ ~x]\]\s*\(([^)]*)\)/.exec(text);
  return m ? m[1].split(',')[0].trim() : '?';
}

// Explicit hand-back phrases only. "owner" alone is too common: every line quotes the owner's instruction.
const OWNER_WAIT = /(waits? (for|on) the owner|waiting on the owner|awaiting (the )?owner|owner'?s (phone check|yes|go)\b[^.]{0,20}(due|needed|required|first)|owner phone check|needs the owner|owner to (decide|confirm|answer|approve|pick|say|check))/i;

function stale(secs, today, days) {
  const rows = [];
  for (const s of secs) {
    const inOpen = /^Open/i.test(s.title);
    for (const l of s.lines) {
      if (!/^- \[~\]/.test(l.text)) continue;
      const last = latest(dates(l.text, today));
      const age = last ? Math.floor((today - last) / DAY) : null;
      const filed = inOpen ? '' : ` (filed under "${short(s.title, 30)}")`;
      if (age !== null && age <= days && inOpen) continue;
      let propose;
      if (!inOpen) propose = 'misfiled: a claim outside Open. Move it to Open, or tick it done if it shipped';
      else if (OWNER_WAIT.test(l.text)) propose = 'waiting on the owner: move the ask to "Waiting on the owner", release the claim';
      else if (/branch\s+`|\b[0-9a-f]{7,}\b|\b[a-z0-9]+\/[a-z0-9._-]+\b/.test(l.text)) propose = 'check the named branch or commit: merged means tick done; unmerged means reassign';
      else propose = 'no branch or commit named: release (back to [ ]) unless its session is still running';
      rows.push({ n: l.n, age, last, where: where(l.text), title: title(l.text), propose, filed });
    }
  }
  rows.sort((a, b) => (b.age ?? 9999) - (a.age ?? 9999));
  return rows;
}

function decisions(secs, today) {
  const rows = [];
  for (const s of secs) {
    const waiting = /^Waiting on the owner/i.test(s.title);
    const open = /^Open/i.test(s.title);
    if (!waiting && !open) continue;
    for (const l of s.lines) {
      if (!/^- /.test(l.text)) continue;
      const claim = /^- \[[ ~]\]/.test(l.text);
      if (waiting && claim) continue; // queue items filed here are work, not owner questions
      if (open && !(claim && OWNER_WAIT.test(l.text))) continue;
      const ds = dates(l.text, today);
      const hit = OWNER_WAIT.exec(l.text);
      const ask = hit ? short(l.text.slice(Math.max(0, hit.index - 40), hit.index + 100), 140) : '';
      rows.push({ n: l.n, last: latest(ds), source: waiting ? 'waiting' : 'open item', title: title(l.text), ask });
    }
  }
  rows.sort((a, b) => (b.last ? b.last.getTime() : -1) - (a.last ? a.last.getTime() : -1));
  return rows;
}

function main() {
  const o = parseArgs(process.argv.slice(2));
  if (!['stale', 'decisions'].includes(o.cmd)) {
    console.error('usage: queue-report.js stale|decisions [--days N] [--today YYYY-MM-DD] [--file path]');
    process.exit(2);
  }
  const file = o.file || path.join(__dirname, '..', 'docs', 'QUEUE.md');
  const src = fs.readFileSync(file, 'utf8');
  const now = o.today ? new Date(o.today + 'T00:00:00Z') : new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const secs = sections(src);

  if (o.cmd === 'stale') {
    const rows = stale(secs, today, o.days);
    console.log(`STALE CLAIMS (${iso(today)}, older than ${o.days} days or misfiled): ${rows.length}`);
    for (const r of rows) {
      const age = r.age === null ? 'undated' : `${r.age}d, last ${iso(r.last)}`;
      console.log(`- L${r.n} [${r.where}] ${r.title} (${age})${r.filed}\n    propose: ${r.propose}`);
    }
    console.log('Nothing was changed. The owner (or a session they name) releases or reassigns.');
  } else {
    const rows = decisions(secs, today);
    console.log(`OPEN OWNER QUESTIONS (${iso(today)}, newest first): ${rows.length}`);
    for (const r of rows.slice(0, o.limit)) {
      console.log(`- ${r.last ? iso(r.last) : 'undated   '} L${r.n} ${short(r.title, 90)}${r.ask ? `\n    ask: …${r.ask}…` : ''}`);
    }
    if (rows.length > o.limit) console.log(`... and ${rows.length - o.limit} older. Use --limit ${rows.length} for all.`);
  }
}

if (require.main === module) main();
module.exports = { sections, dates, stale, decisions };
