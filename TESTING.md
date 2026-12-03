# Verification report

The prior Shield-specific release was built on December 2, 2026 with Pebble Tool 5.3.0 and SDK 4.44. This generic-branding correction has automated test and build evidence only; the new branding has not been tested on a physical device. The embedded manifest declares `LocalNetwork` as its sole Pebble permission.

| Check | Result |
| --- | --- |
| `node --test` | Current correction: 14 passed, including metadata, rendered settings, and watch-facing generic branding. The remaining command, validation, HTTP, timeout, duplicate-AppMessage, and icon coverage is retained from the prior suite. |
| Launcher icon static validation | Current: `node --test tests/launcher-icon.test.js` verifies the menu icon is a nonempty 24×24 indexed 1-bit mask with a transparent background and opaque black glyph for launcher inversion. Historical physical-watch result: the launcher icon fix works. |
| Build and package validation | Current correction: SDK 4.44 built `build/pebble-tv-remote.pbw`; `unzip -t` passed and its manifest confirms version `0.1.1`, display name `Pebble TV Remote`, the existing UUID, and the `LocalNetwork` permission. |
| Emulator behavior | Historical result: the bundled settings page opened from the emulator. Submitting a private address, port 18081 and shortcut order YouTube → Kodi → Netflix produced the expected requests, status, and order. |
| Media and navigation buttons (historical emulator) | One POST per accepted press or hold for Play/Pause, Volume Up/Down, Mute, D-pad Up/Down/Left/Right, OK, TV Back, and TV Home. Long presses produced no corresponding short-press action. |
| Launcher (historical emulator) | The fixture received one POST each for YouTube, Kodi, and Netflix, in the configured order. |
| Server and response errors (historical emulator) | Verified display-off status, ADB disconnected, unreachable server, unexpected reply, and timeout feedback. The slow fixture saw exactly one POST, and the watch reported the result as unknown. |
| Bluetooth toggle (historical emulator) | Attempted. The SDK emulator kept its PebbleKit JS bridge attached and delivered a command during the simulated disconnect, so this check needs a real watch and phone. |
| Real hardware | The existing launcher-icon fix was tested on a watch. Generic Android TV device compatibility and the new branding are pending. The emulator fixture cannot verify Android WebView LAN access on a phone, actual media playback, CEC or soundbar volume, or Time 2 touchscreen behavior. Follow the [physical acceptance checklist](README.md#physical-acceptance-on-pebble-time-2). |

The emulator's companion reached the HTTP fixture through a loopback test proxy in the isolated test environment. The fixture recorded requests addressed to the configured private IPv4 and custom port. The proxy was test-only. Normal hardware use connects directly from the phone to TV Remote.

Emery captures use the mock TV Remote fixture's Kodi foreground state.

![Media screen](docs/screenshots/media.png)
![TV navigation screen](docs/screenshots/navigation.png)
