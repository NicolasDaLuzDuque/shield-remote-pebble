# Network safety and privacy

**Keep TV Remote on a trusted network.** Its HTTP interface accepts commands without authentication. Anyone who can reach that service may be able to control your TV. The connection is not encrypted.

- Don’t forward the HTTP or debugging ports on your router or publish them through an unrestricted proxy. Keep untrusted devices and guests away from those services.
- The [TV Remote Android app](https://github.com/Legvan/tv-remote#on-device-apk) uses Android Debug Bridge (ADB) on the TV. Only approve debugging requests you recognise. Check the TV’s developer settings before using it on a shared network.
- A private IP address limits which addresses the watch app accepts. It is not a substitute for access controls on the network.

## What the watch app stores and sends

The watch talks to your phone over Bluetooth. The phone stores the TV address, HTTP port and shortcut configuration. It sends commands over your local network and receives TV status, including the foreground app when available. The watch receives shortcut labels and IDs rather than the configured package identifiers.

The settings page is bundled with the app. The watch app requests **Local Network** permission and uses no cloud relay or separate account. See [how it works](docs/architecture.md).

## Reporting a concern

For a problem you can safely describe in public, [open an issue](https://github.com/NicolasDaLuzDuque/shield-remote-pebble/issues). Leave out private addresses, personal information, unredacted logs and sensitive technical details. If details need to stay private, ask for a private contact channel without posting them.
