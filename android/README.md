# Android app (Google Play, Trusted Web Activity)

The Android app is a thin wrapper that opens https://app.vault-it.co full screen. All app content ships through the normal web release. Package name `co.vaultit.app` is permanent. Config: `twa-manifest.json` (Bubblewrap). Background and the address-bar rule: `docs/play/README.md`.

## What was checked
Bubblewrap README (github.com/GoogleChromeLabs/bubblewrap, `packages/cli/README.md`, main branch, read 11 Dec 2026). npm `@bubblewrap/cli` latest at that date: 1.28.1. The README does not state its own version.

| Field in `twa-manifest.json` | Status |
|---|---|
| `packageId`, `host`, `name`, `launcherName`, `startUrl`, `themeColor`, `backgroundColor`, `display`, `orientation`, `fallbackType`, `iconUrl`, `maskableIconUrl`, `webManifestUrl`, `signingKey` (`path`, `alias`), `appVersionCode` | Confirmed in the README's field table |
| `features.playBilling.enabled: true` | Confirmed (README: enables Play Billing so the web app can use the Digital Goods API) |
| `appVersionName` | UNVERIFIED: the README table calls it `appVersion`. `bubblewrap update` / `build` will tell you if it is wrong (it rewrites the file). |
| `themeColorDark`, `navigationColor`, `navigationColorDark`, `enableNotifications`, `generatorApp` | UNVERIFIED: not in the README table I read; recalled from the CLI's own generated files. Delete any line `bubblewrap` rejects. |

`iconUrl` and `maskableIconUrl` both point at `maskable-512.png`, because the manifest's other icons are inline data URIs and Bubblewrap needs a web address. `startUrl` is `/?src=twa`, the marker for Android mode. The app does not read it yet.

## Play Billing: the purchase must carry the account tag (owner, 12 Dec 2026)
The web app (`src/app/paywall/play-buy.js`, branch `feat/play-buy`) buys with the Payment Request API and passes `obfuscatedAccountId` (the lowercase hex SHA-256 of the lower-case Supabase user id) in the method data. `play-verify` **refuses a purchase with no tag** (403 `no_account_tag`, nothing written, not acknowledged, so Google refunds it after three days). So the wrapper must be built with an android-browser-helper billing library (`com.google.androidbrowserhelper:billing`, which Bubblewrap pulls in for `features.playBilling`) that forwards `obfuscatedAccountId` to `BillingFlowParams.setObfuscatedAccountId`.
- Confirmed in the library's source on its main branch (`playbilling/.../provider/MethodData.java` and `PlayBillingWrapper.java`, read 12 Dec 2026; added by GitHub PR 622, with `obfuscatedProfileId` in PR 656, merged 10 Dec 2026).
- **UNVERIFIED: which published release carries it.** The main branch still says version 1.2.0, and Google's Maven was not reachable from the cloud session. Before building the .aab, check the release notes for a billing release after 10 Dec 2026 that names `obfuscatedAccountId`, and make sure Bubblewrap's generated `app/build.gradle` uses it (raise the version there by hand if needed). Keep this line UNVERIFIED until a release is confirmed.
- Check on the phone with a licence tester: a test purchase should open the vault. A 403 `no_account_tag` in the play-verify logs means the library dropped the tag.
- The library shows and buys only the first base plan of a product, so each plan is its own product (eight products, one base plan and one offer each; `supabase/functions/README.md`).

## Keys: never in the repo
`.gitignore` blocks `android/*.keystore`, `*.jks`, `*.p12`, `*.aab`, `*.apk`. The upload key lives only on the laptop and in your backup. Losing it means asking Google for an upload key reset (slow, but possible). Passwords go in your password manager, never in chat or a file in the repo.

## Laptop steps
All in **Git Bash on the laptop**, folder `~/Projects/Vault-It`, one line at a time. You need Node 18+ and a JDK 17 (Bubblewrap offers to download the JDK and Android SDK the first time).

1. Get the branch
```
cd ~/Projects/Vault-It
git fetch origin v098/play-wrapper
git checkout v098/play-wrapper
cd android
```
2. Install Bubblewrap
```
npm install -g @bubblewrap/cli
bubblewrap --version
```
3. Make the upload key (once). Pick a strong password, save it in your password manager, and note it is for the upload key only
```
keytool -genkeypair -v -keystore vault-it-upload.keystore -alias vault-it-upload -keyalg RSA -keysize 2048 -validity 10000
```
Back up `vault-it-upload.keystore` somewhere safe and off the laptop (password manager attachment or an encrypted drive). Do not `git add` it.

4. Build the bundle from the committed config (still in `~/Projects/Vault-It/android`)
```
bubblewrap update
bubblewrap build
```
`bubblewrap update` reads `twa-manifest.json` and generates the Android project. If it complains about a field, see the UNVERIFIED rows above. `bubblewrap build` asks for the keystore and key passwords and writes `app-release-bundle.aab` (and a test `.apk`). The first time on a fresh machine run `bubblewrap doctor` if it cannot find the JDK or SDK.

5. Upload to Play Console (a browser, play.google.com/console, the Vault-It app)
   - Test and release > Testing > **Internal testing** > Create new release > upload `app-release-bundle.aab` > save and roll out.
   - Accept Play App Signing when asked. Add yourself under Testers and open the opt-in link on your Android phone.

6. Get the signing fingerprint (Play Console)
   - The app > Test and release > **App integrity** > App signing > "App signing key certificate" > **SHA-256 certificate fingerprint**. Copy it (32 pairs, `AA:BB:...:FF`).
   - Use that one, not the upload key's. Only if you also sideload the `.apk` made in step 4, add the upload key's SHA-256 too (`keytool -list -v -keystore vault-it-upload.keystore -alias vault-it-upload`).

7. Put it in the Worker (a later commit, through `/release`)
   - In Claude Code on the laptop (or the app), paste the fingerprint(s) and ask: "put these in `ANDROID_CERT_SHA256` in `worker/index.mjs`, run `test_worker_assetlinks`". The list is empty until then, so the app opens in a browser bar, not full screen.
   - Then `/release` as normal. Nothing about this touches Supabase.

8. Check it
   - Open https://app.vault-it.co/.well-known/assetlinks.json in a browser: JSON with `co.vaultit.app` and your fingerprint.
   - Google's tester: https://developers.google.com/digital-asset-links/tools/generator (hosting site domain `app.vault-it.co`, app package `co.vaultit.app`, fingerprint) > Test statement. It should say the statement is linked.
   - On the phone, install from the Internal testing link. No address bar at the top means verification worked; a bar means the fingerprint or the file is wrong.

## When you need a new .aab
Only when the wrapper itself changes: icons, package settings, the Play Billing feature, the theme colours, or Google's yearly rule that raises the minimum target API level (check Play Console messages each summer; `bubblewrap update` picks up newer defaults). Raise `appVersionCode` by 1 in `twa-manifest.json` for every upload. App content changes (screens, prices, fixes) are not a new `.aab`: they go live through the normal web `/release` and the Android app shows them next launch.

## Not done here
No Play Console listing text, screenshots, content rating, data-safety answers or billing products (separate queue items), and no keystore in the repo.
