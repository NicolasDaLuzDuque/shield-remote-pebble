# Install Pebble TV Remote

Two apps have similar names. **TV Remote** runs on the Android TV device. **Pebble TV Remote** runs on your watch and uses the official Pebble app on your Android phone to reach the TV. You don’t need a PC, a cloud relay or another account.

## 1. Set up the TV

Use a [trusted network](../SECURITY.md) that your phone and TV can both reach. If you have an NVIDIA Shield connected to a television, install TV Remote on the Shield.

1. Follow [TV Remote’s on-device installation instructions](https://github.com/Legvan/tv-remote#on-device-apk). Use the Android TV app, not the desktop server. The TV app needs permission to control the device through Android Debug Bridge (ADB).
2. Open **TV Remote** on the TV and choose **Start Server**. Note the address it displays.
3. Open that address in your phone’s browser. If the web remote loads, your phone can reach the server. If it doesn’t, [check the connection](troubleshooting.md) before configuring the watch.

## 2. Set up the phone and watch

Pair your Pebble Time 2 with the official Pebble app on Android. Install [Pebble TV Remote](https://apps.repebble.com/c7c35134ac804b58bd5503e0) through the Pebble Appstore. Alternatively, download the `.pbw` file under **Assets** in the [latest GitHub release](https://github.com/NicolasDaLuzDuque/shield-remote-pebble/releases/latest) on the phone and open it with the Pebble app.

Grant **Local Network** when prompted. Open **Pebble TV Remote → Settings** in the Pebble app. If the TV shows `http://192.168.1.25:8080`, fill in the two fields like this:

| Field | Example |
| --- | --- |
| TV private IPv4 address | `192.168.1.25` |
| TV Remote HTTP port | `8080` |

Use your TV’s numbers, not the example. Leave out `http://` and enter the port separately. Use the **HTTP port**, not the ADB port. If Kodi already uses 8080, choose a free HTTP port in TV Remote and enter the same number here. Tap **Save settings**.

## 3. Try it

Open **Pebble TV Remote** from the watch’s app menu. **TV Remote ready** means the phone got a valid status response. With a video playing, press **Select** once to pause it. Press again to resume.

If you prefer, assign the app to a Quick Launch button in watch settings. Either way opens the same controls.

[Learn the controls](user-guide.md) · [Fix a connection problem](troubleshooting.md)
