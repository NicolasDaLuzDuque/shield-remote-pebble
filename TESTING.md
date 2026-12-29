# Testing Pebble TV Remote

## On the watch

I’ve used Pebble TV Remote regularly on a physical **Pebble Time 2** with an **NVIDIA Shield** since before the first release. That’s everyday use of the app, not just an emulator run. The checks below record specific results for individual builds; they aren’t a complete list of what I’ve used.

- **Launcher:** the icon fix was confirmed on the watch.
- **Empty shortcut list:** I installed the [v0.2.0 watch package](https://github.com/NicolasDaLuzDuque/shield-remote-pebble/releases/tag/v0.2.0) and confirmed that disabling every shortcut correctly clears the Apps list. The tested file was `pebble-tv-remote-0.2.0-integrated.pbw` (SHA-256 `9fa0130e12bccbf067ffd904d25b48603e3c684c5df2412f99e7630c092ee0a0`).

Other TVs, video players and audio systems may respond differently. See [compatibility](docs/compatibility.md).

## Automated and build checks

Run both suites from the repository root with Node.js and Python 3.9 or later:

```sh
node --test
python3 -B -m unittest discover -s tests
```

The [fixture tests](tests/test_mock_tv_remote.py) send HTTP requests through a local socket pair. They use the companion’s actual route builder for every built-in shortcut and a custom app. No listening port, emulator or TV is needed. See [building](docs/building.md) for toolchain setup and package checks.

The release-preparation run passed 24 tests. They cover shortcut migration and persistence, SmartTube defaults, package and Unicode label validation, saving and launching custom apps, settings form validation and accessibility, configuration changes during requests, duplicate messages, Fetch/XHR handling, watch protocol limits, branding and launcher icon format.

The integration build used Pebble Tool 5.3.0 and SDK 4.44. The PBW passed `unzip -t` and retained the app UUID and `LocalNetwork` permission. The launcher test checks a 24 × 24 indexed 1-bit mask with a transparent background and opaque black glyph for inversion.

## Earlier emulator results

These checks used a simulated TV with Kodi in the foreground, before the final shortcut corrections. The test environment used a loopback proxy to reach the fixture. The installed app talks directly from the phone to the TV.

- Saving a private IPv4 address, port 18081 and a custom order produced the expected requests, status and shortcuts. YouTube, Kodi and Netflix each generated one launch request in that order.
- Play/pause, volume, mute, all four directions, OK, TV Back and TV Home generated one POST per accepted press or hold. Long presses didn’t also trigger short presses.
- Display off, ADB disconnected, unreachable server, unexpected reply and timeout produced distinct feedback. The slow fixture received one POST and the watch reported **Result unknown**.
- The emulator kept its JavaScript bridge attached during a simulated Bluetooth disconnect. That experiment was inconclusive; use a physical disconnect to check recovery and command replay.

![Earlier media screen](docs/screenshots/media.png) ![TV navigation](docs/screenshots/navigation.png)

## Repeat the emulator checks

Use an isolated development network and a free port. Start the [mock TV](tests/mock_tv_remote.py) in one terminal, replacing `YOUR_PRIVATE_IPV4` with the development machine’s private IPv4 address:

```sh
python3 tests/mock_tv_remote.py --bind YOUR_PRIVATE_IPV4 --port 18081
```

In another terminal, with the [built package](docs/building.md) and SDK available:

```sh
pebble install --emulator emery
pebble emu-app-config --emulator emery
```

Enter the fixture address and port in the settings window. Use the emulator's buttons or run `pebble emu-button --emulator emery click select`. For a long press, add `--duration 650`. In the fixture output check each HTTP request and confirm there is exactly one POST per accepted action, including long presses. Try fixture modes `--mode adb`, `asleep`, `invalid`, and `slow`. Stop the fixture to test an unreachable server. Override the fixture port and change the watchapp settings to match. Use `pebble emu-bt-connection --emulator emery --connected no` and then `yes` to simulate reattachment.

For **More → Apps**, check that Kodi sends `POST /api/launch/org.xbmc.kodi`. Try a custom shortcut too: a Jellyfin shortcut configured as `org.jellyfin.androidtv` should send `POST /api/launch/org.jellyfin.androidtv`. Both should return 200 in normal mode. The fixture still accepts the original aliases for older builds. It acknowledges requests without starting apps or changing the simulated foreground app. Confirm actual launches on a TV.

## Physical acceptance on Pebble Time 2

Use this checklist for a new build or setup. These are expected results, not a claim that every combination was tested. Record the watch, phone, TV, app versions, package checksum and actual results separately.

| Test | Expected outcome |
| --- | --- |
| Kodi, Netflix, and YouTube, each with a video playing | Tap SELECT twice with a pause between presses. Playback pauses and resumes on the Android TV. Confirm audio output and phone playback are unaffected except for the intended controls. |
| Volume and mute with the normal TV/soundbar setup | UP/DOWN change volume as routed by Android TV. Holding DOWN toggles mute once. HDMI-CEC and passthrough can change which device handles volume. |
| Android TV Home and Settings | Navigate vertically and horizontally, press OK, then test TV Back/Home. Repeat using touch, then with touch disabled. |
| Shortcuts | Hide and reorder a shortcut, reopen the list, and launch configured apps. Check the reported foreground app where available. |
| Android TV asleep, TV Remote stopped, or Wi-Fi unavailable | Expect display-off or a clear reachability/error state. Repeat after restoring access. |
| Bluetooth disconnected and reconnected | Expect phone-disconnected feedback. Reconnect and verify that a new press works without replaying older presses. |
| Alternative TV Remote port | Point settings at the configured HTTP port and confirm the startup probe and a media command. |
