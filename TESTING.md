# Verification report

The custom shortcut change was unit-tested and built on December 2, 2026 using isolated Pebble Tool 5.3.0 and SDK 4.44. The current PBW has not been installed in an emulator or on physical hardware. Media/navigation, launcher, response-error, Bluetooth, proxy and screenshot observations below are historical results from before this change.

| Check | Result |
| --- | --- |
| `node --test` | 16 passed, including generated editor inline validation and accessible markup. Covers v1→v2 shortcut migration and restart persistence, SmartTube stable defaults, strict package and Unicode-label validation, edited custom-app save/load/launch, generated settings-form submission, pending request/probe configuration races, duplicate AppMessage suppression, Fetch/XHR HTTP handling, and bounded watch protocol packing. |
| SDK build | Passed with Pebble Tool 5.3.0 / SDK 4.44, target Emery. `unzip -t build/shield-remote-pebble.pbw` passed; the bundled JS contains the corrected SmartTube stable package and settings validator dependency. One non-fatal linker warning: LOAD segment with RWX permissions. |
| Phone settings browser checks | Chromium with 320/360/390/430px emulated viewports: no horizontal overflow; light/dark screenshots inspected; visible buttons, switches and summaries have at least 44px height. Add/reorder/custom-entry cap exercised. Malformed IPv4 highlights/focuses host; invalid package opens its Advanced section and focuses the field. This is browser emulation, not an actual Android companion WebView test. |
| Media and navigation buttons | One POST per accepted press or hold for Play/Pause, Volume Up/Down, Mute, D-pad Up/Down/Left/Right, OK, TV Back, and TV Home. Long presses produced no corresponding short-press action. |
| Launcher | The fixture received one POST each for YouTube, Kodi, and Netflix, in the configured order. |
| Server and response errors | Verified display-off status, ADB disconnected, unreachable server, unexpected reply, and timeout feedback. The slow fixture saw exactly one POST, and the watch reported the result as unknown. |
| Bluetooth toggle | Attempted. The SDK emulator kept its PebbleKit JS bridge attached and delivered a command during the simulated disconnect, so this check needs a real watch and phone. |
| Real hardware | Pending. The emulator fixture cannot verify Android WebView LAN access on a Pixel, actual media playback, CEC or soundbar volume, or Time 2 touchscreen behavior. Follow the [physical acceptance checklist](README.md#physical-acceptance-on-pebble-time-2). |

The emulator's companion reached the HTTP fixture through a loopback test proxy in the isolated test environment. The fixture recorded requests addressed to the configured private IPv4 and custom port. The proxy was test-only. Normal hardware use connects directly from the phone to TV Remote.

Emery captures use the mock Shield's Kodi foreground state.

![Media screen](docs/screenshots/media.png)
![TV navigation screen](docs/screenshots/navigation.png)
