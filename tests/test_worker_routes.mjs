// Node-only: the Worker's route() picks the right folder for each host and path.
// Previews (*.workers.dev, localhost) serve the app at the root and the landing page under /landing/, except the
// /pitch/ asset files, which sit at the root as on vault-it.co. Run: bash scripts/run-tests.sh test_worker_routes
import { route } from '../worker/index.mjs';
let fails = 0;
const check = (host, path, want) => {
  const got = route(host, path);
  const ok = want.file ? got.file === want.file && got.site === want.site && got.prod === want.prod : !!got.notFound === !!want.notFound;
  if (!ok) { fails++; console.log('FAIL', host, path, JSON.stringify(got), 'wanted', JSON.stringify(want)); } else console.log('ok  ', host, path, '->', got.file || 'notFound');
};
const pre = 'abc12345-vault-it.ptlived.workers.dev';
check(pre, '/pitch-Eligent', { file: '/app/pitch-Eligent.html', site: 'app', prod: false });   // the old deck is gone: no special route
check(pre, '/pitch-Eligent-presenter', { file: '/app/pitch-Eligent-presenter.html', site: 'app', prod: false });   // the old deck is gone: no special route
check(pre, '/pitch-eligent', { file: '/app/pitch-eligent.html', site: 'app', prod: false });   // the old deck is gone: no special route
check(pre, '/pitch/nw3d-live.js', { file: '/landing/pitch/nw3d-live.js', site: 'landing', prod: false });
check(pre, '/pitch/house-build.mp4', { file: '/landing/pitch/house-build.mp4', site: 'landing', prod: false });
check('localhost', '/pitch-Eligent', { file: '/app/pitch-Eligent.html', site: 'app', prod: false });   // the old deck is gone: no special route
check(pre, '/', { file: '/app/index.html', site: 'app', prod: false });
check(pre, '/recover', { file: '/app/recover.html', site: 'app', prod: false });
check('app.vault-it.co', '/vendor/supabase-js-2.50.0.js', { file: '/app/vendor/supabase-js-2.50.0.js', site: 'app', prod: true });   // v0.96: supabase-js from our own address
check(pre, '/vendor/supabase-js-2.50.0.js', { file: '/app/vendor/supabase-js-2.50.0.js', site: 'app', prod: false });
check(pre, '/pitchy', { file: '/app/pitchy.html', site: 'app', prod: false });
check(pre, '/landing/', { file: '/landing/index.html', site: 'landing', prod: false });
check(pre, '/landing/pitch-Eligent', { file: '/landing/pitch-Eligent.html', site: 'landing', prod: false });
check('vault-it.co', '/pitch-Eligent', { file: '/landing/pitch-Eligent.html', site: 'landing', prod: true });
check('vault-it.co', '/', { file: '/landing/index.html', site: 'landing', prod: true });
check('app.vault-it.co', '/', { file: '/app/index.html', site: 'app', prod: true });
check('app.vault-it.co', '/pitch-Eligent', { file: '/app/pitch-Eligent.html', site: 'app', prod: true });
check('example.com', '/', { notFound: true });
check(pre, '/pitch/../app', { notFound: true });
console.log(fails ? `FAILURES ${fails}` : 'ALL PASSED');
process.exit(fails ? 1 : 0);
