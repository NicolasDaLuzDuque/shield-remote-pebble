# Contributing to Pebble TV Remote

## Report a problem

Check [existing issues](https://github.com/NicolasDaLuzDuque/shield-remote-pebble/issues) first. Tell us which watch, phone, Android TV device, video app and TV Remote version you used. Include the watch message, the control you pressed and what happened on the TV. For audio problems, mention whether you use TV speakers, a receiver or a soundbar. Leave out private network details. See [network safety](SECURITY.md).

## Make a change

1. Start a branch from `main`. Read [how it works](docs/architecture.md) and [how to build](docs/building.md).
2. Reproduce the problem with a failing test where possible. Use the mock TV for repeatable checks. Keep shortcut IDs stable and avoid replaying commands after a timeout.
3. Run [the relevant tests](TESTING.md). For UI changes, show the screen at native size. Distinguish automated, emulator and physical results in the pull request.
4. Update the [user guide](docs/user-guide.md) or setup instructions if behaviour changed. Submit the pull request against `main`.

Contribute original code under [GPL-3.0-only](LICENSE). Discuss dependencies and other licences before adding them. Preserve the [historical and SDK notices](README.md#license).

## Publish a release

- Update `package.json` and the matching version assertion in `tests/branding.test.js`. Keep the UUID unchanged. Merge the reviewed changes into `main` before tagging the tested commit.
- Test and inspect the exact PBW you’ll publish. Record its SHA-256 and publish that file with release notes, corresponding source and licence notices. Keep release-specific detail out of the README.
- Verify that the tag is part of `main` with `git merge-base --is-ancestor "$tag" origin/main` after fetching both refs and setting `tag` to the release tag. Confirm the public download matches the tested package.
- For a Pebble Appstore update, use the [listing copy](docs/store/listing.md), [artwork](docs/store/README.md) and [publishing guide](https://developer.repebble.com/guides/appstore-publishing/). Check the public listing and package separately.

## Licensing history

**Earlier versions:** The initial commit (`bd96120`) used MIT. Tags `v0.1.0` and `v0.1.1` contain a GPLv3 license file but name MIT in the README and package metadata. In `v0.2.0` the license file and package metadata agree on GPLv3 only. The [original MIT notice](docs/historical-MIT.txt) is preserved for those earlier copies. Rights already granted under MIT remain in effect.
