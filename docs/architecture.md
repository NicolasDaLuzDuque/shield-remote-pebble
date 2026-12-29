# How a button press reaches the TV

**Pebble Time 2 → Bluetooth → Android phone → local HTTP → TV Remote on Android TV.** The TV app uses its own loopback ADB controller to send Android key events or launch an app. The watch never connects to ADB directly.

## Watch and phone

- [The C watch app](../src/c/shield-remote-pebble.c) handles buttons, taps, menus and the command queue. It sends an action ID and a request ID over AppMessage.
- [PebbleKit JS](../src/pkjs/index.js) keeps the last 16 request IDs to suppress duplicate messages. A settings change invalidates outstanding callbacks and resets the watch’s queue. Newer actions supersede stale background status reads.
- [The request layer](../src/pkjs/remote.js) maps actions to keys or enabled shortcuts. The Fetch path rejects redirects, omits credentials and disables caching. The emulator can use XMLHttpRequest instead.

## Shortcuts

[The bundled settings page](../src/pkjs/settings.js) edits built-in and custom shortcuts. The phone stores the configuration in `shield-remote-settings-v2`, migrating older `shield-remote-settings-v1` choices without reordering them. The old default Settings package migrates to `com.android.tv.settings`.

The phone sends at most eight enabled `ID:label` entries to the watch. IDs remain stable when the list is reordered. When a shortcut is selected, the phone resolves its ID to an enabled package. Package names must use dotted ASCII segments; labels are bounded to 20 UTF-8 bytes and escaped when rendered in settings.

## TV Remote API

The watch app uses the existing [TV Remote Android app](https://github.com/Legvan/tv-remote#on-device-apk). No changes to the server are required.

| APK route | Contract | Client use |
| --- | --- | --- |
| `GET /api/state` | `{ok, screen, app}` with screen `ON` or `OFF`. Failure returns HTTP 500 and `{ok:false,error}`. | Startup/reconnect, manual refresh, and after Home or app launches. |
| `GET /api/config` | `{name, host, port}`. Its `port` is the ADB port. | Read the HTTP port from the TV app instead. |
| `GET /api/adb` | `{connected}` for the current ADB session. The server can reconnect during subsequent actions. | Available for diagnostics. |
| `POST /api/key/{code}` and `POST /api/launch/{package}` | Bodyless commands. Success returns `{ok:true}`. An invalid key code returns 400. A thrown ADB error returns 500 with `{ok:false,error}`. | Media, navigation, and strictly validated Android package launches. |
| `POST /api/text` and `POST /api/assistant` | Text takes `{"text":"…"}` and returns 400 on empty or invalid input. Assistant takes no body. ADB outcomes use the same result shape. | Outside this app's control set. |

## Timing and delivery

The companion times out HTTP operations after 2.6 seconds. The watch gives the companion up to six seconds to reply and drops queued actions on transport failure. There is no periodic poll. Recent request IDs suppress duplicate AppMessages and the Pebble client never retries a POST. TV Remote can independently retry its ADB shell command while reconnecting, and its success response does not establish that the foreground app acted on a key or that a launch activity actually started. Known Android package names appear as app names when TV Remote reports them.

See [network safety](../SECURITY.md) for the risks of unauthenticated HTTP and [testing](../TESTING.md) for the emulator fixture.
