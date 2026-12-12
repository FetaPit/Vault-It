// Agent scorecard (tools/agent_scorecard.js): pure functions on fixture strings, no git, no browser.
const { weekStart, queueMoves, scorecard, render, parseCommits, attachQueueDiffs } = require('../tools/agent_scorecard');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };

// weeks start on Monday (UTC)
ok(weekStart('2026-12-07T10:00:00+00:00') === '2026-12-07', 'Monday is its own week start');
ok(weekStart('2026-12-13T23:30:00+00:00') === '2026-12-07', 'Sunday belongs to the week before');
ok(weekStart('nonsense') === null, 'bad date gives null');

// queue moves: an edit is not new work, a move to done counts once
const open = '- [ ] (cloud, Build) Fix the thing (owner, 1 Dec)';
const done = '- [x] (cloud, Build) Fix the thing (owner, 1 Dec)';
let m = queueMoves([done], [open]);
ok(m.done === 1 && m.queued === 0, 'open to done: one done, nothing queued');
m = queueMoves(['- [~] (cloud, Build) Fix the thing (owner, 1 Dec)'], [open]);
ok(m.done === 0 && m.queued === 0, 'claim edit [ ] to [~] is not a new line');
m = queueMoves([open, '- [ ] Another new ask'], []);
ok(m.queued === 2 && m.done === 0, 'two new open lines count as queued');
m = queueMoves([done + ' Done, abc123.'], [done]);
ok(m.done === 0, 'editing an already-done line is not a new done');
ok(queueMoves(['plain prose line', '## Heading'], []).queued === 0, 'non-item lines ignored');

// full scorecard on fixture commits
const commits = [
  { date: '2026-12-07T09:00:00Z', subject: 'Queue: add item', body: '', added: ['- [ ] New ask one', '- [ ] New ask two'], removed: [] },
  { date: '2026-12-08T09:00:00Z', subject: 'Fix thing', body: 'rollout-qc PASS\nCo-Authored-By: x', added: [], removed: [] },
  { date: '2026-12-09T09:00:00Z', subject: 'Tests: CI fix for shard 2', body: '', added: [], removed: [] },
  { date: '2026-12-09T11:00:00Z', subject: 'Round fix: spacing', body: 'QC PASS', added: [], removed: [] },
  { date: '2026-12-10T11:00:00Z', subject: 'Revert "Add widget"', body: '', added: [], removed: [] },
  { date: '2026-12-10T12:00:00Z', subject: 'Queue: done', body: '', added: [done], removed: [open] },
  { date: '2026-12-15T12:00:00Z', subject: 'Plain commit', body: '', added: [], removed: [] },
  { date: '2026-11-01T12:00:00Z', subject: 'Old CI fix', body: 'rollout-qc PASS', added: [], removed: [] },
];
const card = scorecard(commits, '2026-12-01');
const w1 = card['2026-12-07'];
ok(w1 && w1.queued === 2 && w1.done === 1, 'week 1: 2 queued, 1 done');
ok(w1.qcPass === 2, 'week 1: QC PASS in body or "rollout-qc PASS" counted (2)');
ok(w1.rework === 2, 'week 1: Round fix and revert counted as rework (2)');
ok(w1.ciFix === 1, 'week 1: "Tests: CI" counted once');
ok(card['2026-12-14'] && card['2026-12-14'].done === 0, 'week 2 present with zeros');
ok(!card['2026-11-02'], '--since drops older commits');
const text = render(card);
ok(/Week \(Mon\)/.test(text) && /Total/.test(text) && text.includes('2026-12-07'), 'render has header, week and total');
ok(render({}) === 'No commits in range.', 'empty range message');

// git output parsing
const raw = '\x01aaa\x022026-12-07T09:00:00Z\x02Queue: x\x02body line\n\x01bbb\x022026-12-08T09:00:00Z\x02Other\x02';
const parsed = parseCommits(raw);
ok(parsed.length === 2 && parsed[0].subject === 'Queue: x' && parsed[0].body === 'body line', 'parseCommits splits records');
attachQueueDiffs(parsed, '\x01aaa\n+++ b/docs/QUEUE.md\n--- a/docs/QUEUE.md\n+- [x] Item\n-- [ ] Item\n\x01bbb\n');
ok(parsed[0].added.length === 1 && parsed[0].removed.length === 1 && parsed[1].added.length === 0, 'attachQueueDiffs reads +/- lines, skips file headers');
ok(queueMoves(parsed[0].added, parsed[0].removed).done === 1, 'diff lines from git feed queueMoves');

console.log(fails ? 'FAILURES ' + fails : 'ALL PASS');
process.exit(fails ? 1 : 0);
