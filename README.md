# Pebble TV Remote

![Android TV control from your wrist. Requires TV Remote on your Android TV device.](docs/store/pebble-tv-remote-banner.png)

[![Latest release](https://img.shields.io/github/v/release/NicolasDaLuzDuque/shield-remote-pebble)](https://github.com/NicolasDaLuzDuque/shield-remote-pebble/releases/latest) [![Pebble Time 2](https://img.shields.io/badge/Pebble-Time%202-555555)](docs/compatibility.md) [![Licence: GPL-3.0-only](https://img.shields.io/badge/license-GPL--3.0--only-blue)](LICENSE)

Pause a film, turn down the volume or open Kodi without reaching for the TV remote. **Pebble TV Remote** puts playback controls, a directional pad and your favourite Android TV apps on your Pebble Time 2. Use the watch buttons or tap the screen.

![Playback, volume and mute](docs/store/pebble-tv-remote-main.png) ![TV navigation with Back and Home](docs/store/pebble-tv-remote-TV-nav.png) ![Customisable app shortcuts](docs/store/pebble-tv-remote-apps.png)

*The first screenshot shows the app’s original name, Shield Remote. A Shield isn’t required.*

I’ve been using Pebble TV Remote regularly on my **Pebble Time 2** with an **NVIDIA Shield** since before the first release. See [compatibility](docs/compatibility.md) for what to expect on other setups.

## Get started

1. **On your Android TV device**, install [TV Remote](https://github.com/Legvan/tv-remote#on-device-apk) and start its server.
2. **On your Android phone**, use the official Pebble app to install [Pebble TV Remote from the Pebble Appstore](https://apps.repebble.com/c7c35134ac804b58bd5503e0) or [download the latest watch app](https://github.com/NicolasDaLuzDuque/shield-remote-pebble/releases/latest). Allow **Local Network** and enter the TV’s address and HTTP port in the watch app’s settings.
3. **On your watch**, open Pebble TV Remote. Press **Select** to play or pause. Hold **Select** for navigation and app shortcuts.

> [!IMPORTANT]
> Use a trusted home network. TV Remote accepts commands without a password. Don’t expose it to the internet. [Network safety](SECURITY.md)

[Installation](docs/installation.md) · [Controls and shortcuts](docs/user-guide.md) · [Troubleshooting](docs/troubleshooting.md)

## Contributing

[Report a problem or suggest a feature](https://github.com/NicolasDaLuzDuque/shield-remote-pebble/issues). To work on the app, see the [contributing guide](CONTRIBUTING.md) and [test results](TESTING.md).

## License

The original code in this revision is licensed under the [GNU General Public License, version 3 only](LICENSE) (`GPL-3.0-only`).

See the [licensing history](CONTRIBUTING.md#licensing-history) for the rights granted under MIT on earlier copies.

The Pebble SDK JavaScript module `_pkjs_shared_additions.js` bundled in the watch package (Copyright 2024 Google LLC) is licensed separately under [Apache-2.0](docs/Apache-2.0.txt). Keep this notice and the Apache license with the package.

This project is independent of Google, NVIDIA, Core Devices and TV Remote.
