# Verification report

The custom shortcut integration was unit-tested and built on December 2, 2026 with Pebble Tool 5.3.0 and SDK 4.44. Except for the specifically recorded real-hardware result below, the integration corrections in this worktree have not been installed in an emulator or on physical hardware. Media/navigation, launcher, response-error, Bluetooth, proxy, and screenshot observations below are historical results from before this correction. The embedded manifest declares `LocalNetwork` as its sole Pebble permission.

| Check | Result |
| --- | --- |
| `node --test` | Release-preparation run: 24 passed, including generated editor inline validation and accessible markup. Covers v1→v2 shortcut migration and restart persistence, SmartTube stable defaults, strict package and Unicode-label validation, edited custom-app save/load/launch, generated settings-form submission, pending request/probe configuration races, duplicate AppMessage suppression, Fetch/XHR HTTP handling, and bounded watch protocol packing. |
| Launcher icon static validation | Historical: `node --test tests/launcher-icon.test.js` verifies the menu icon is a nonempty 24×24 indexed 1-bit mask with a transparent background and opaque black glyph for launcher inversion. Historical physical-watch result: the launcher icon fix works. |
| Build and package validation | Historical integration build: SDK 4.44 built `build/shield-remote-pebble.pbw`; `unzip -t` passed and its manifest contained the existing UUID and the `LocalNetwork` permission. This report does not claim a new package or physical test for the current worktree. |
| Emulator behavior | Historical result: the bundled settings page opened from the emulator. Submitting a private address, port 18081 and shortcut order YouTube → Kodi → Netflix produced the expected requests, status, and order. |
| Media and navigation buttons (historical emulator) | One POST per accepted press or hold for Play/Pause, Volume Up/Down, Mute, D-pad Up/Down/Left/Right, OK, TV Back, and TV Home. Long presses produced no corresponding short-press action. |
| Launcher (historical emulator) | The fixture received one POST each for YouTube, Kodi, and Netflix, in the configured order. |
| Server and response errors (historical emulator) | Verified display-off status, ADB disconnected, unreachable server, unexpected reply, and timeout feedback. The slow fixture saw exactly one POST, and the watch reported the result as unknown. |
| Bluetooth toggle (historical emulator) | Attempted. The SDK emulator kept its PebbleKit JS bridge attached and delivered a command during the simulated disconnect, so this check needs a real watch and phone. |
| Real hardware | The user physically installed `build/pebble-tv-remote-0.2.0-integrated.pbw` from candidate `9fa0130e12bccbf067ffd904d25b48603e3c684c5df2412f99e7630c092ee0a0` and confirmed the “no apps” case correctly. This is the only reported physical result for that candidate; it does not establish other control, connectivity, device, or compatibility behavior. The existing launcher-icon fix was also historically tested on a watch. The emulator fixture cannot verify Android WebView LAN access on a phone, actual media playback, CEC or soundbar volume, or Time 2 touchscreen behavior. Follow the [physical acceptance checklist](README.md#physical-acceptance-on-pebble-time-2). |

The emulator's companion reached the HTTP fixture through a loopback test proxy in the isolated test environment. The fixture recorded requests addressed to the configured private IPv4 and custom port. The proxy was test-only. Normal hardware use connects directly from the phone to TV Remote.

Emery captures use the mock TV Remote fixture's Kodi foreground state.

![Media screen](docs/screenshots/media.png)
![TV navigation screen](docs/screenshots/navigation.png)
