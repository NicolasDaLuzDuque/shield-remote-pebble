# Troubleshooting

**If you see “Result unknown”, look at the TV before pressing again.** The command may have arrived even though the reply didn’t. Repeating Play/Pause or Mute can undo the first press. **More → Refresh status** requests a fresh reading; it doesn’t repeat the command.

## The watch can’t reach the TV

| Watch message | What to check |
| --- | --- |
| **Phone disconnected** or **Connecting to phone** | Check that the Pebble app on the phone can see the watch over Bluetooth. Reopen the watch app once connected. |
| **Set TV IP in Pebble** | Enter the TV’s private address and HTTP port in [watch app settings](installation.md). Save both fields. |
| **Check LAN permission** | Confirm that Pebble TV Remote has Local Network permission and that the server permits the request. |
| **TV Remote unreachable** or **TV Remote timed out** | Open the address shown by TV Remote in the phone’s browser. Check Wi-Fi, guest network isolation, the TV’s current address and whether the server is running. |
| **Unexpected reply** | Check the HTTP port. If you see Kodi or another service in the browser, you’ve reached the wrong app. |
| **TV ADB disconnected** | The TV app isn’t connected to Android’s controls. Check the TV Remote setup and authorisation on the TV. |
| **TV display off** | Wake the device with its usual remote and refresh. |
| **TV Remote error** | Check TV Remote on the TV and confirm the requested app is installed. |

The address field accepts private IPv4 numbers in `10.x.x.x`, `172.16.x.x` through `172.31.x.x` or `192.168.x.x`. It doesn’t accept hostnames or full URLs. If the address changes after reboot, a DHCP reservation on your router can keep it stable. Don’t forward ports to solve a connection problem.

## The TV responds, but nothing happens

**Command sent** means TV Remote acknowledged the command. It doesn’t prove the video player acted on a key or an app opened. Check the foreground app, [audio setup](compatibility.md#what-can-vary) or the shortcut’s package ID.

An empty **Apps** screen means no shortcuts are enabled. Choose at least one in [App shortcuts](user-guide.md#change-the-list) on your phone and save. If you upgraded, SmartTube may need to be enabled manually.
