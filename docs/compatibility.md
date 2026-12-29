# Compatibility

**Tested in regular use:** Pebble Time 2, the official Pebble app on Android and an NVIDIA Shield running TV Remote. I’ve used this setup since before the first release. The [test record](../TESTING.md) separates everyday use from checks tied to a particular build.

| Component | What you need |
| --- | --- |
| Watch | Pebble Time 2 (Emery). The package does not target the original Pebble Time or other models. |
| Phone | Android with the official Pebble companion, a Bluetooth connection to the watch and local network access. iOS support has not been established. |
| TV or set-top box | An Android TV device running the [TV Remote Android app](https://github.com/Legvan/tv-remote#on-device-apk). The watch uses that app’s interface, not a Shield-specific service. Other models can differ. |
| Network | The phone must reach the TV’s private IPv4 address and HTTP port over a trusted network. The TV can be wired while the phone uses Wi-Fi. |

## What can vary

Playback and seeking depend on how the foreground app handles Android media keys. HDMI-CEC, audio passthrough and a receiver or soundbar can affect volume and mute. A shortcut also needs the correct package ID for the installed app edition.

The watch app has no power button. A sleeping TV may report **TV display off** or stop responding until it wakes.

[Installation](installation.md) · [Troubleshooting](troubleshooting.md)
