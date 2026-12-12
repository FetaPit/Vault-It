// Edge function imports must be pinned to an exact version (security review, 12 Dec 2026).
// A floating import such as https://esm.sh/@supabase/supabase-js@2 is fetched at run time, so a new upstream release (or a compromised
// one) would reach production on the next cold start with no change in this repo. Every URL, npm: and jsr: import under
// supabase/functions must name an exact x.y.z. Relative imports are fine.
// Run: node tests/test_function_imports_pinned.js
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../supabase/functions');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : /\.(ts|tsx|js|mjs)$/.test(e.name) ? [path.join(d, e.name)] : []);
// every module specifier: import x from '..', import '..', export ... from '..', import('..'), and Deno-style require-less forms
const SPEC = /(?:\bfrom\s*|\bimport\s*\(?\s*)(['"])([^'"\n]+)\1/g;
// A remote specifier is pinned when its package name carries an exact x.y.z (optionally a pre-release or build tail), nothing floating.
const EXACT = /@\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?(?=[/?#]|$)/;
const remote = (s) => /^(https?:|npm:|jsr:|node:|data:)/.test(s) && !s.startsWith('node:') && !s.startsWith('data:');
const pinned = (s) => {
  if (/^https?:\/\/[^/]*\/[^?#]*\/(latest|next|canary|beta)(?:[/?#]|$)/.test(s) || /@(latest|next|canary|beta|rc)\b/.test(s)) return false;
  if (/^https?:\/\/(deno\.land\/x|deno\.land\/std)\//.test(s)) return /(?:@|\/std@)\d+\.\d+\.\d+/.test(s);
  return EXACT.test(s);
};

// the checker itself, on known good and bad specifiers
ok(pinned('https://esm.sh/@supabase/supabase-js@2.119.2') && pinned('https://esm.sh/@supabase/supabase-js@2.119.2/dist/module.js') && pinned('npm:@supabase/supabase-js@2.119.2') && pinned('jsr:@std/path@1.0.8'), 'checker accepts exact versions');
ok(!pinned('https://esm.sh/@supabase/supabase-js@2') && !pinned('https://esm.sh/@supabase/supabase-js@2.119') && !pinned('https://esm.sh/@supabase/supabase-js') && !pinned('https://esm.sh/@supabase/supabase-js@latest') && !pinned('npm:@supabase/supabase-js') && !pinned('npm:@supabase/supabase-js@^2.119.2') && !pinned('https://esm.sh/@supabase/supabase-js@2.x') && !pinned('https://deno.land/std/path/mod.ts'), 'checker rejects floating major, minor, none, latest, ranges and unversioned URLs');

const files = walk(ROOT); ok(files.length > 10, 'found the function sources (' + files.length + ' files)');
let remotes = 0; const bad = [];
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const m of src.matchAll(SPEC)) {
    const spec = m[2];
    if (!remote(spec)) continue;
    remotes++; if (!pinned(spec)) bad.push(path.relative(ROOT, f) + ': ' + spec);
  }
}
ok(remotes >= 10, 'checked ' + remotes + ' remote imports');
ok(bad.length === 0, 'every remote import is pinned to an exact version' + (bad.length ? ' (unpinned: ' + bad.join('; ') + ')' : ''));
// one version of supabase-js across all functions, so they cannot drift apart
const vers = new Set(files.flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/supabase-js@(\d+\.\d+\.\d+)/g)].map((m) => m[1])));
ok(vers.size === 1, 'all functions use the same supabase-js version (' + [...vers].join(', ') + ')');
console.log(fails ? `FAILURES ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
