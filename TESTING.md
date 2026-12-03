# Verification report

Built on December 2, 2026 with Pebble Tool 5.3.0 and SDK 4.44. The Emery package installed in the SDK emulator. The embedded manifest declares `LocalNetwork` as its sole Pebble permission.

| Check | Result |
| --- | --- |
| `node --test` | 10 passed. Includes allowlisted command routes, private IPv4 and port validation, settings submission, HTTP and JSON errors, timeout behavior, and duplicate AppMessage suppression. |
| Launcher icon static validation | `node --test tests/launcher-icon.test.js` verifies the menu icon is a nonempty 24×24 indexed 1-bit mask with a transparent background and opaque black glyph for launcher inversion. Nick also tested the patched build on his physical watch and confirmed that the launcher icon fix works. |
| Startup and settings | The bundled settings page opened from the emulator. Submitting a private address, port 18081 and shortcut order YouTube → Kodi → Netflix produced the expected requests, status, and order. |
| Media and navigation buttons | One POST per accepted press or hold for Play/Pause, Volume Up/Down, Mute, D-pad Up/Down/Left/Right, OK, TV Back, and TV Home. Long presses produced no corresponding short-press action. |
| Launcher | The fixture received one POST each for YouTube, Kodi, and Netflix, in the configured order. |
| Server and response errors | Verified display-off status, ADB disconnected, unreachable server, unexpected reply, and timeout feedback. The slow fixture saw exactly one POST, and the watch reported the result as unknown. |
| Bluetooth toggle | Attempted. The SDK emulator kept its PebbleKit JS bridge attached and delivered a command during the simulated disconnect, so this check needs a real watch and phone. |
| Real hardware | Pending. The emulator fixture cannot verify Android WebView LAN access on a Pixel, actual media playback, CEC or soundbar volume, or Time 2 touchscreen behavior. Follow the [physical acceptance checklist](README.md#physical-acceptance-on-pebble-time-2). |

The emulator's companion reached the HTTP fixture through a loopback test proxy in the isolated test environment. The fixture recorded requests addressed to the configured private IPv4 and custom port. The proxy was test-only. Normal hardware use connects directly from the phone to TV Remote.

Emery captures use the mock Shield's Kodi foreground state.

![Media screen](docs/screenshots/media.png)
![TV navigation screen](docs/screenshots/navigation.png)
