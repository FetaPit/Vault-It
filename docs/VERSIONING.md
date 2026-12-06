# Versioning and naming (owner, 29 Nov 2026: "naming conventions aligned with current update version (v0.96)")

## Source of truth
- `VERSION` at the repo root holds the current tag, for example `v0.96`. One line, form `v0.NN`.
- `app.vault-it.co/version.json` (built by `tools/build_site.js`) holds the released commit SHA, not the tag. Match the two when checking a release: the tag says which update, the SHA says which build.
- The queue already uses the tag: `docs/QUEUE.md` items shipped in an update carry `v0.96` in their brackets (see the Done list). Code comments use `v0.95:` the same way.
- `tests/test_version.js` fails if the footers and `VERSION` disagree.

## Where the tag appears
| Where | Form |
|---|---|
| Website footer (app and `landing.html`) | small, Share Tech Mono: `v0.96` |
| Queue lines | `(cloud, Build, v0.96)` |
| Venture Control items | same tag in the task's labels |
| Sessions (titles) | `Vault-It · Build: footer version [v0.96]` |
| Branches | `claude/v096-<topic>`, `models/...` keep their own prefix; the tag is optional on branches |
| Commits | subject may start `v0.96:` for an update item; queue commits stay `Queue: ...` |
| Backup branches | `backup/release-pioneer-v2-YYYYMMDD-HHMM`, unchanged; put the tag in the release note |
| Comms (emails, tester notes, posts) | "Vault-It v0.96" once, near the top or the sign-off |

## Which version a piece of work gets
- Work that goes out in the next release carries the **current** tag until that release is done.
- After a release, the next work carries the next tag (`v0.97`). A fix to a live update stays on its tag.

## Bumping at release
Done in the release session, in the same commit the owner moves to `release/pioneer-v2` (`/release`):
1. Edit `VERSION` (for example `v0.97`).
2. Update the footer text in `src/app/shell/footer.html` (`.footer-version`) and `landing.html` (`.ver`); run `node tools/build_app.js`.
3. `node tests/test_version.js` must pass.
4. After the live check, retag open sessions, queue lines and Venture Control items still in progress.
