# Google Play (Trusted Web Activity)

Plan: wrap the PWA at https://app.vault-it.co as a Trusted Web Activity for Google Play. iPhone stays web. Queue item: "Google Play listing for the web app".

## Done so far (8 Dec 2026, branch `v098/play-prep`)
- `manifest.webmanifest` has a stable `id` ("/"), `scope`, `lang` en-GB, `dir`, `categories` (finance, lifestyle). Name, colours and `start_url` are unchanged.
- Maskable icons (192 and 512 PNG, `purpose: maskable`, logo inside the central 80 percent on #080808) are `img/icons/maskable-*.png`, made by `python3 tools/build_maskable_icons.py` (Pillow). `--preview out.png` draws the circle and squircle crops. The existing `any` icons stay.
- No `screenshots` entry yet: there are no real screenshot files served from the app host. Play listing screenshots are uploaded in Play Console, so the manifest does not need them.

## Digital Asset Links (served by the Worker from 23 Dec 2026: package co.vaultit.app with the Play App Signing fingerprint, tests/test_assetlinks.mjs)
The TWA only opens without a browser address bar if https://app.vault-it.co/.well-known/assetlinks.json names the Android app and its signing certificate. `assetlinks.template.json` here is the placeholder. Do not publish it as it stands: the fingerprint does not exist until the app is created in Play Console.

**26 Dec 2026:** the real signing certificate was read from the signed universal APK downloaded from the Play Console (App bundle explorer, Downloads) with `apksigner verify --print-certs`: SHA-256 `D7:A9:6C:17:...:7F:E1`. It differed from both fingerprints copied earlier, so it is now listed first. Method for any future build: download the signed universal APK and run `java -jar <sdk>/build-tools/<ver>/lib/apksigner.jar verify --print-certs <apk>`.

**25 Dec 2026:** the file now lists both certificate fingerprints from the Play app signing page (the app signing key certificate `F8:7B...` and the second certificate `CC:0E...`), because the owner's phone check still showed a browser address bar and it was not clear which certificate signs the Play build. Both are public. Once the real one is confirmed, the other can be removed. The detailed launcher icon for build 2 is served at `https://app.vault-it.co/img/icons/android-launcher-512.png` (the brand mark on the near-black background at 88% size, so a round mask does not clip the ring); set `iconUrl` and `maskableIconUrl` in `twa-manifest.json` to it, then `bubblewrap update` and `bubblewrap build`.

Where the fingerprint comes from: Play Console, the app, Test and release, **App integrity** (App signing tab), "App signing key certificate", **SHA-256 certificate fingerprint**. With Play App Signing on (the default) use that one, not the upload key. If you also sideload a build signed with the upload key for testing, add its fingerprint as a second entry in `sha256_cert_fingerprints`. `package_name` is the application id chosen when the Play app and the wrapper are created.

How it is served (implemented 23 Dec 2026):
- It must answer at `/.well-known/assetlinks.json` on `app.vault-it.co` (the TWA origin) with `Content-Type: application/json` and a 200, no redirect.
- `worker/index.mjs`: add it next to the `security.txt` branch (same reason: a dot-folder in the assets upload is not reliable), as a string constant returned for `/.well-known/assetlinks.json` when `hostKind` is `app`, with `Content-Type: application/json; charset=utf-8` and a short `Cache-Control`. Keep it out of the `landing` host. `tests/test_site.js` and `tests/test_security_quick_wins.mjs` show how the `security.txt` route is tested.
- `tools/build_site.js` needs no change if the Worker returns it. If it should be a file instead, it must be listed in `SITE.app` (the build copies only listed files), the folder must survive the assets upload, and `tests/test_site.js` has an exact file list for `dist/app` that must gain the entry. The Worker route is the safer choice.
- After it is live, check it with Google's Digital Asset Links tester and Play Console's "domain verification" before submitting.
