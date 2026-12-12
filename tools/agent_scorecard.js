#!/usr/bin/env node
// Agent scorecard: five weekly numbers from git history and docs/QUEUE.md. Offline, no dependencies.
//   node tools/agent_scorecard.js [--since <date>]      default: the last 28 days
// Reads the current branch only. How to read it: docs/AUTONOMY.md.
'use strict';
const { execFileSync } = require('child_process');

const COLUMNS = ['done', 'qcPass', 'rework', 'ciFix', 'queued'];
const HEAD = { done: 'Done', qcPass: 'QC pass', rework: 'Rework', ciFix: 'CI fix', queued: 'Queued' };

// Monday (UTC) of the week a date falls in, as YYYY-MM-DD.
function weekStart(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return null;
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return m.toISOString().slice(0, 10);
}

const LINE = /^- \[( |~|x)\]\s*(.*)$/;
const keyOf = (text) => text.replace(/\s+/g, ' ').trim().slice(0, 40);

// Classify one commit's queue diff lines. Edits (same text removed and added) do not count as new work.
function queueMoves(added, removed) {
  const parse = (lines) => lines.map((l) => LINE.exec(l)).filter(Boolean).map((m) => ({ state: m[1], key: keyOf(m[2]) }));
  const a = parse(added), r = parse(removed);
  // same item if one key starts with the other (a line edited at its end is still the same item)
  const has = (list, key) => list.some((x) => x.key.startsWith(key) || key.startsWith(x.key));
  const removedDone = { has: (k) => has(r.filter((x) => x.state === 'x'), k) };
  const removedAny = { has: (k) => has(r, k) };
  return {
    done: a.filter((x) => x.state === 'x' && !removedDone.has(x.key)).length,
    queued: a.filter((x) => x.state !== 'x' && !removedAny.has(x.key)).length,
  };
}

// Pure: commits = [{date, subject, body, added:[], removed:[]}] -> { weekStart: {done, qcPass, rework, ciFix, queued} }
function scorecard(commits, since) {
  const out = {};
  const floor = since ? new Date(since) : null;
  for (const c of commits) {
    const wk = weekStart(c.date);
    if (!wk || (floor && new Date(c.date) < floor)) continue;
    const row = out[wk] || (out[wk] = { done: 0, qcPass: 0, rework: 0, ciFix: 0, queued: 0 });
    const subject = c.subject || '', all = subject + '\n' + (c.body || '');
    if (/rollout-qc PASS|QC PASS/i.test(all)) row.qcPass++;
    if (/^revert\b/i.test(subject) || /Round fix/i.test(subject)) row.rework++;
    if (/CI fix|Tests: CI/i.test(subject)) row.ciFix++;
    const q = queueMoves(c.added || [], c.removed || []);
    row.done += q.done; row.queued += q.queued;
  }
  return out;
}

function render(card) {
  const weeks = Object.keys(card).sort();
  if (!weeks.length) return 'No commits in range.';
  const w = Math.max(...COLUMNS.map((k) => HEAD[k].length)) + 2;
  const pad = (s) => String(s).padStart(w);
  const lines = ['Week (Mon)  ' + COLUMNS.map((k) => pad(HEAD[k])).join('')];
  const tot = { done: 0, qcPass: 0, rework: 0, ciFix: 0, queued: 0 };
  for (const wk of weeks) {
    lines.push(wk + '  ' + COLUMNS.map((k) => pad(card[wk][k])).join(''));
    COLUMNS.forEach((k) => { tot[k] += card[wk][k]; });
  }
  lines.push('Total       ' + COLUMNS.map((k) => pad(tot[k])).join(''));
  return lines.join('\n');
}

// Git input. Commit metadata in one call, QUEUE.md diffs in another, joined by hash.
function parseCommits(raw) {
  return raw.split('\x01').filter(Boolean).map((rec) => {
    const [hash, date, subject, body] = rec.split('\x02');
    return { hash, date, subject, body: (body || '').trim(), added: [], removed: [] };
  });
}
function attachQueueDiffs(commits, raw) {
  const by = new Map(commits.map((c) => [c.hash, c]));
  let cur = null;
  for (const line of raw.split('\n')) {
    if (line.startsWith('\x01')) { cur = by.get(line.slice(1).trim()) || null; continue; }
    if (!cur || line.startsWith('+++') || line.startsWith('---')) continue;
    if (line.startsWith('+')) cur.added.push(line.slice(1));
    else if (line.startsWith('-')) cur.removed.push(line.slice(1));
  }
  return commits;
}

function main(argv) {
  let since = new Date(Date.now() - 28 * 864e5).toISOString().slice(0, 10);
  const i = argv.indexOf('--since');
  if (i >= 0) {
    since = argv[i + 1];
    if (!since || isNaN(new Date(since))) { console.error('Usage: node tools/agent_scorecard.js [--since <date, e.g. 2026-12-01>]'); process.exit(2); }
  }
  const git = (args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const commits = parseCommits(git(['log', '--since=' + since, '--format=%x01%H%x02%aI%x02%s%x02%b']));
  attachQueueDiffs(commits, git(['log', '--since=' + since, '-p', '-U0', '--format=%x01%H', '--', 'docs/QUEUE.md']));
  console.log('Agent scorecard since ' + since + ' (current branch, weeks start Monday)');
  console.log(render(scorecard(commits, since)));
}

module.exports = { weekStart, queueMoves, scorecard, render, parseCommits, attachQueueDiffs };
if (require.main === module) main(process.argv.slice(2));
