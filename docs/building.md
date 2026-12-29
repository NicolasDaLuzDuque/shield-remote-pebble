# Building Pebble TV Remote

## Fedora setup

Tested with Pebble Tool **5.3.0**, SDK **4.44** and the **Emery** target. Use an x86-64 Fedora system with Python 3.12 and Node.js 20 or newer. [Official SDK installation guide](https://developer.repebble.com/sdk/)

```sh
sudo dnf install uv nodejs npm python3.12 SDL2 glib2 pixman zlib sndio
uv tool install --python python3.12 'pebble-tool==5.3.0'
uv tool update-shell
# Open a new shell if ~/.local/bin is not on PATH.
pebble sdk install 4.44
pebble sdk activate 4.44
```

## Build and inspect

Run these commands from the repository root with the toolchain active. You’ll also need `unzip` for the package checks. No `npm install` is required.

```sh
pebble --version
node --test
python3 -B -m unittest discover -s tests
pebble build
pbw="build/$(basename "$PWD").pbw"
unzip -t "$pbw"
unzip -Z1 "$pbw"
unzip -p "$pbw" appinfo.json
sha256sum "$pbw"
```

In a checkout called `shield-remote-pebble`, the package is `build/shield-remote-pebble.pbw`. The name can change with the checkout directory. Check the build output for the actual path. The SDK embeds timestamps, so rebuilding can change the archive hash.

Verify the Time 2 (`emery`) target, the existing UUID in [package.json](../package.json), the launcher icon and `LocalNetwork` as the sole Pebble permission. See the [test procedure](../TESTING.md) before distributing a build.

To install on your own test watch, enable the [Pebble Developer Connection](https://developer.repebble.com/guides/tools-and-resources/developer-connection/) and run `pebble install --phone PHONE_IP "$pbw"` in the same shell, replacing `PHONE_IP` with the phone’s address. This is separate from the TV address used in the remote’s settings. For normal use, [install the published app](installation.md) instead.
