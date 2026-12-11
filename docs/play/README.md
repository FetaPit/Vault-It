# Google Play (Trusted Web Activity)

Plan: wrap the PWA at https://app.vault-it.co as a Trusted Web Activity for Google Play. iPhone stays web. Queue item: "Google Play listing for the web app".

## Done so far (8 Dec 2026, branch `v098/play-prep`)
- `manifest.webmanifest` has a stable `id` ("/"), `scope`, `lang` en-GB, `dir`, `categories` (finance, lifestyle). Name, colours and `start_url` are unchanged.
- Maskable icons (192 and 512 PNG, `purpose: maskable`, logo inside the central 80 percent on #080808) are `img/icons/maskable-*.png`, made by `python3 tools/build_maskable_icons.py` (Pillow). `--preview out.png` draws the circle and squircle crops. The existing `any` icons stay.
- No `screenshots` entry yet: there are no real screenshot files served from the app host. Play listing screenshots are uploaded in Play Console, so the manifest does not need them.

## Digital Asset Links (not live yet)
The TWA only opens without a browser address bar if https://app.vault-it.co/.well-known/assetlinks.json names the Android app and its signing certificate. `assetlinks.template.json` here is the placeholder. Do not publish it as it stands: the fingerprint does not exist until the app is created in Play Console.

Where the fingerprint comes from: Play Console, the app, Test and release, **App integrity** (App signing tab), "App signing key certificate", **SHA-256 certificate fingerprint**. With Play App Signing on (the default) use that one, not the upload key. If you also sideload a build signed with the upload key for testing, add its fingerprint as a second entry in `sha256_cert_fingerprints`. `package_name` is the application id chosen when the Play app and the wrapper are created.

Served now (branch `v098/play-wrapper`): `worker/index.mjs` returns it on the app host only, package `co.vaultit.app`, with the fingerprint list in one constant (`ANDROID_CERT_SHA256`, empty until the first upload to Play; steps in `android/README.md`). `tests/test_worker_assetlinks.mjs` covers it. The notes below are how it was designed:
- It must answer at `/.well-known/assetlinks.json` on `app.vault-it.co` (the TWA origin) with `Content-Type: application/json` and a 200, no redirect.
- `worker/index.mjs`: add it next to the `security.txt` branch (same reason: a dot-folder in the assets upload is not reliable), as a string constant returned for `/.well-known/assetlinks.json` when `hostKind` is `app`, with `Content-Type: application/json; charset=utf-8` and a short `Cache-Control`. Keep it out of the `landing` host. `tests/test_site.js` and `tests/test_security_quick_wins.mjs` show how the `security.txt` route is tested.
- `tools/build_site.js` needs no change if the Worker returns it. If it should be a file instead, it must be listed in `SITE.app` (the build copies only listed files), the folder must survive the assets upload, and `tests/test_site.js` has an exact file list for `dist/app` that must gain the entry. The Worker route is the safer choice.
- After it is live, check it with Google's Digital Asset Links tester and Play Console's "domain verification" before submitting.
