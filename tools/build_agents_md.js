#!/usr/bin/env node
// Generates AGENTS.md (the rulebook other harnesses read, e.g. OpenCode) from CLAUDE.md.
// CLAUDE.md stays the only place rules are edited. Re-run after editing it:
//   node tools/build_agents_md.js          write AGENTS.md
//   node tools/build_agents_md.js --check  exit 1 if AGENTS.md is out of date
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const SRC = path.join(root, 'CLAUDE.md'), OUT = path.join(root, 'AGENTS.md');

const PREFACE = `<!-- GENERATED from CLAUDE.md by tools/build_agents_md.js. Do not edit; edit CLAUDE.md and re-run it. tests/test_agents_md.js fails if this file drifts. -->

> **Read this first if you are not Claude Code.** This file is for other harnesses (OpenCode, Cursor agents, local models). The rules below come from CLAUDE.md, but only Claude Code runs the \`.claude/\` hooks, agents and the QC gate. So in any other harness:
> - Read-only work only: research, summaries, docs drafts, search, triage. Do not commit app code (\`index.html\`, \`src/\`, \`site/\`, \`worker/\`, \`supabase/\`, \`landing.html\`); the QC gate would not fire.
> - No deploys, no releases, no Supabase changes, no secrets, no money or deposit logic.
> - Keep real user data out of the session. Everything you read is sent to your model provider.
> - Where the rules below mention hooks, skills, agents or \`ship-item\`, they apply to Claude Code; hand the work to a Claude Code session.

`;

function build() {
  const body = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n').replace(/\s+$/, '') + '\n';
  return PREFACE + body;
}

if (require.main === module) {
  const out = build();
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n') : '';
    if (cur !== out) { console.error('AGENTS.md is out of date. Run: node tools/build_agents_md.js'); process.exit(1); }
    console.log('AGENTS.md is up to date.');
  } else {
    fs.writeFileSync(OUT, out);
    console.log('Wrote AGENTS.md (' + out.split('\n').length + ' lines).');
  }
}
module.exports = { build };
