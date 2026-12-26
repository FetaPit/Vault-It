// Digital Asset Links for the Play wrapper (owner, 23 Dec 2026, after uploading build 1 to Internal testing and sending the Play
// App Signing SHA-256). https://app.vault-it.co/.well-known/assetlinks.json must answer 200 as application/json with no redirect,
// name package co.vaultit.app and carry that fingerprint, so the installed app opens without a browser address bar.
// Run: node tests/test_assetlinks.mjs
import worker from '../worker/index.mjs';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL:', m); } else console.log('ok  :', m); };
const FP = 'F8:7B:54:BC:75:06:F4:96:82:6A:19:5C:F0:07:80:97:41:26:CB:E1:77:B9:7B:CC:79:95:C2:7F:8A:31:BC:EC';
// 25 Dec 2026: the Play console page shows two certificates and the owner's screenshots left it unclear which one signs the Play build, so
// both public SHA-256 fingerprints are published (the other is the second certificate on the same Play app signing page).
const FP2 = 'CC:0E:C0:27:7D:BC:7E:36:C9:2B:9A:78:11:69:CA:A6:8C:E9:DC:1A:6C:D8:04:C2:ED:EE:B8:64:2A:37:90:00';
// 26 Dec 2026: the real signing certificate, read from the signed universal APK that Play serves (apksigner verify --print-certs on the APK
// downloaded from the Play Console App bundle explorer, Downloads). The two above did not match it, which is why the app kept its address bar.
const FP3 = 'D7:A9:6C:17:4C:C7:FA:F3:D6:EF:C6:B7:A3:DE:31:B5:13:F1:D2:C1:6D:08:40:3C:6B:37:B6:0F:37:61:7F:E1';
const env = { ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) } };   // a file in the assets would answer 404 here
const res = await worker.fetch(new Request('https://app.vault-it.co/.well-known/assetlinks.json'), env);
ok(res.status === 200, 'app host answers 200 (' + res.status + ')');
ok(/^application\/json/.test(res.headers.get('Content-Type') || ''), 'Content-Type is application/json (' + res.headers.get('Content-Type') + ')');
let j = null; try { j = JSON.parse(await res.text()); } catch (e) { ok(false, 'body is JSON'); }
if (j) {
  ok(Array.isArray(j) && j.length === 1, 'one statement');
  const s = j[0] || {};
  ok(Array.isArray(s.relation) && s.relation[0] === 'delegate_permission/common.handle_all_urls', 'relation is handle_all_urls');
  ok(s.target && s.target.namespace === 'android_app' && s.target.package_name === 'co.vaultit.app', 'target is android_app co.vaultit.app');
  ok(s.target && JSON.stringify(s.target.sha256_cert_fingerprints) === JSON.stringify([FP3, FP, FP2]), 'carries the real Play signing certificate first, then the two earlier fingerprints, 32 pairs each');
  ok(!/REPLACE/.test(JSON.stringify(j)), 'no template placeholder left');
}
const head = await worker.fetch(new Request('https://app.vault-it.co/.well-known/assetlinks.json', { method: 'HEAD' }), env);
ok(head.status === 200, 'HEAD answers 200');
const http = await worker.fetch(new Request('https://app.vault-it.co/.well-known/assetlinks.json'), env);
ok(!http.redirected && http.status !== 301 && http.status !== 302, 'no redirect');
for (const host of ['vault-it.co', 'www.vault-it.co']) {
  const r = await worker.fetch(new Request('https://' + host + '/.well-known/assetlinks.json'), env);
  ok(r.status !== 200, host + ': not published on the marketing host (' + r.status + ')');
}
console.log(fails ? 'FAILURES ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
