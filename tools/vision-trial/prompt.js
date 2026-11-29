// Pulls the production prompt and tool schema straight out of the function source, so the trial can never drift from it.
'use strict'
const fs = require('fs'), path = require('path')
const SRC = fs.readFileSync(path.join(__dirname, '../../supabase/functions/portfolio-vision/index.ts'), 'utf8')
function grab(startRe, endRe) { const a = SRC.search(startRe); const b = SRC.slice(a).search(endRe); if (a < 0 || b < 0) throw new Error('portfolio-vision layout changed: ' + startRe); return SRC.slice(a, a + b) }
const TOOL = new Function('return (' + grab(/\{\s*\n\s*name: 'report_holdings'/, /\n\}\n\nconst PROMPT/).replace(/^/, '') + '\n})')()
const PROMPT = new Function('return ' + grab(/'These are screenshots/, /\n\nasync function candidates/))()
module.exports = { TOOL, PROMPT }
