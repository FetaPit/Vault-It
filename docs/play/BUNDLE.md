# Build the Android bundle (.aab) for Google Play

For the owner, on the Windows laptop. Every step says where it runs. One command per line, ready to paste.

Fixed values (do not change them):
- Package id: `co.vaultit.app`
- Web address wrapped: `https://app.vault-it.co`
- Manifest: `https://app.vault-it.co/manifest.webmanifest`
- Working folder: `~/Projects/vaultit-android` (outside the Vault-It repo, so keys and build files never enter git)

Not in this runbook (separate items): serving `assetlinks.json` from the Worker, and Play Billing. Do not turn on Play Billing when Bubblewrap asks; answer no.

Needs first: the production app must serve `manifest.webmanifest` with the Play fields (the `v098/play-release` changes live). Check in a browser: open https://app.vault-it.co/manifest.webmanifest and look for `"id": "/"` and `maskable` icons. If they are missing, stop: the release has not gone out.

## 1. Tools (Git Bash, any folder)
```
node --version
```
Needs Node 18 or newer. If it prints an older version or an error, install Node LTS from nodejs.org, then reopen Git Bash.
```
npm view @bubblewrap/cli version
npm install -g @bubblewrap/cli
bubblewrap --version
```
The first command shows the current Bubblewrap release (the last check, 11 Dec 2026, saw 1.22.5). Use whatever it prints. Bubblewrap needs a JDK and the Android command line tools. On first run it offers to download both; say yes and accept the licences. If it asks for paths instead, run `bubblewrap doctor` and follow what it prints.
```
bubblewrap doctor
```
It must finish without errors.

## 2. Create the project (Git Bash)
```
mkdir -p ~/Projects/vaultit-android
cd ~/Projects/vaultit-android
bubblewrap init --manifest=https://app.vault-it.co/manifest.webmanifest
```
Answer the prompts:
- Domain: `app.vault-it.co`
- Start URL: accept the default from the manifest
- Application name: `Vault-It`. Short name: `Vault-It`
- **Application ID: `co.vaultit.app`** (type it exactly, lower case, no spaces)
- Starting version: `1`
- Display mode, theme colours, icons: accept the manifest defaults (maskable icon is used)
- Notifications: no
- **Play Billing: no** (this item does not do billing; Digital Goods and Play Billing are a later item. Bubblewrap supports them by a `playBilling` switch in `twa-manifest.json` and `bubblewrap update`, and the web side uses the Digital Goods API, which needs HTTPS)
- Signing key: when it asks for a key store path, accept `./android.keystore` in this folder. Key alias: `vaultit-upload`. It asks you to set the passwords.

## 3. Upload keystore and password (keep OFF the repo and OFF the cloud)
The keystore `android.keystore` made in step 2 is your Play **upload key**. Play re-signs the app with its own key (Play App Signing), so the upload key can be replaced through Play support if lost, but do not lose it.
- Stays only in `~/Projects/vaultit-android`. Never copy it into `~/Projects/Vault-It`, never commit it, never put it in Google Drive, OneDrive, Dropbox, email, a chat or a Claude session.
- Write the keystore password and key password in your password manager (not a file in a synced folder).
- Make one offline copy: an encrypted USB stick kept at home.
- Never type either password to Claude.

Check Git cannot see it (Git Bash):
```
cd ~/Projects/Vault-It
git status --short
```
Nothing about `android.keystore` should appear (it is in a different folder).

## 4. Build the .aab (Git Bash)
```
cd ~/Projects/vaultit-android
bubblewrap build
```
It asks for the keystore and key passwords. It writes `app-release-bundle.aab` (the file for Play) and `app-release-signed.apk` (for a phone test) in this folder.
```
ls -l app-release-bundle.aab
```

## 5. Play Console (browser, https://play.google.com/console, signed in as the developer account)
1. All apps, Create app. Name `Vault-It`, default language English (United Kingdom), App, Free. Accept the declarations.
2. Open the app, then Test and release, Testing, **Internal testing**. Create new release.
3. **Play App Signing**: when it asks, choose Use Play App Signing (the default). Keep it on.
4. Upload `app-release-bundle.aab` from `C:\Users\Asus ZenBook Duo\Projects\vaultit-android\`. Play checks the package id is `co.vaultit.app`.
5. Release name: anything (for example `1 (1.0)`). Save, Next, Start rollout to Internal testing.
6. Testers tab: create an email list with your own Google account, save, and copy the opt-in link. (Internal testing needs the app's Store listing basics only; Production needs the rest later.)
7. **Copy the fingerprint**: Test and release, Setup, **App signing** (also shown as App integrity). Under "App signing key certificate" copy the **SHA-256 certificate fingerprint** (32 pairs like `AA:BB:...:FF`). This is the one that goes in `assetlinks.json`. Do not use the Upload key certificate one for the live file.

## 6. Put the fingerprint into assetlinks.json
Not done by hand on the site. Give the fingerprint to Claude in a session on the repo (Claude Code in Git Bash on the laptop, or a phone session), saying "assetlinks fingerprint is AA:BB:...". The fingerprint is public by design; the keystore and passwords are not, never send those. Claude then does the separate assetlinks item: fills `docs/play/assetlinks.template.json` (package `co.vaultit.app`, that fingerprint), serves it at `https://app.vault-it.co/.well-known/assetlinks.json` from the Worker, tests it, and you release from the laptop as usual.

If you also want to test the signed `.apk` from step 4 (signed with the upload key), its fingerprint can be added as a second entry. Get it (Git Bash):
```
cd ~/Projects/vaultit-android
keytool -list -v -keystore android.keystore -alias vaultit-upload
```
`keytool` asks for the keystore password. Copy the `SHA256:` line. This line is a fingerprint, safe to share; the password is not.

## 7. Phone check (Android phone)
1. After the assetlinks file is live, open https://app.vault-it.co/.well-known/assetlinks.json in the phone's Chrome. It must show the JSON with `co.vaultit.app` and the fingerprint.
2. Open the Internal testing opt-in link from step 5, accept, then install Vault-It from the Play Store page it shows.
3. Open the installed Vault-It app. **No browser address bar or Chrome strip may show at the top.** The app fills the screen under the status bar.
4. If a bar with the address does show, the link check failed: the fingerprint does not match, or assetlinks is not live, or Play has not finished (wait up to an hour after a new upload and install again). Do not release; tell Claude what the phone shows.
5. Sign in and look at Overview, Budget and Settings once to confirm it works as the web app does.

## 8. Later builds
Each new upload to Play needs a higher version code. Bump it, then rebuild (Git Bash):
```
cd ~/Projects/vaultit-android
bubblewrap update
bubblewrap build
```
The same keystore is used each time.

## Sources
- Bubblewrap and Trusted Web Activity quick start: https://developer.chrome.com/docs/android/trusted-web-activity/quick-start
- Play Billing in a Trusted Web Activity (for the later billing item): https://developer.chrome.com/docs/android/trusted-web-activity/play-billing
- Bubblewrap on npm: https://www.npmjs.com/package/@bubblewrap/cli
