// node score.mjs answers.json  -> mention rate per assistant and the most cited hosts
import { readFileSync } from 'node:fs';
export const named = a => /\bvault[-·]it\b/i.test(a.text || '') || (a.sources || []).some(u => /\/\/(www\.|app\.)?vault-it\.co([/?#]|$)/i.test(u));
export function score(answers) {
  const by = {}, hosts = {};
  for (const a of answers) {
    if (a.id === 9) continue; // the name query always names us
    const s = (by[a.assistant] ||= { named: 0, asked: 0 });
    s.asked++; if (named(a)) s.named++;
    for (const h of new Set((a.sources || []).map(u => new URL(u).hostname.replace(/^www\./, '')))) hosts[h] = (hosts[h] || 0) + 1;
  }
  return { by, hosts: Object.entries(hosts).sort((x, y) => y[1] - x[1]).slice(0, 10) };
}
if (process.argv[2]) console.log(JSON.stringify(score(JSON.parse(readFileSync(process.argv[2], 'utf8')))));
