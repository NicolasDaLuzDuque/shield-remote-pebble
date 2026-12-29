# SPDX-License-Identifier: GPL-3.0-only
"""Exercise the emulator fixture over HTTP without opening a listening port."""

import json
from http.client import HTTPResponse
from pathlib import Path
import socket
import subprocess
import unittest
from unittest.mock import patch

from mock_tv_remote import make_handler


def request(method, path, mode="ok"):
    class Handler(make_handler(mode)):
        def log_message(self, *args):
            pass

    client, server = socket.socketpair()
    with client, server:
        client.settimeout(2)
        client.sendall(f"{method} {path} HTTP/1.0\r\n\r\n".encode("ascii"))
        client.shutdown(socket.SHUT_WR)
        Handler(server, ("localhost", 0), None)
        server.shutdown(socket.SHUT_WR)
        with HTTPResponse(client) as response:
            response.begin()
            return response.status, json.load(response)


class FixtureTest(unittest.TestCase):
    def test_companion_launch_routes(self):
        # Use the real route builder so changes to the wire format reach this test.
        routes = subprocess.check_output(["node", "-e", """
            const remote = require('./src/pkjs/remote');
            const routes = remote.APPS.map(app => remote.route(100 + app.id));
            const settings = remote.defaultConfig();
            settings.apps.push({id: 9, enabled: true, name: 'Jellyfin', package: 'org.jellyfin.androidtv'});
            routes.push(remote.route(109, settings));
            console.log(JSON.stringify(routes));
        """], cwd=Path(__file__).resolve().parents[1])
        for route in json.loads(routes):
            with self.subTest(path=route['path']):
                self.assertEqual(request(**route), (200, {"ok": True}))

    def test_package_format_and_length(self):
        for package in ("org.Example2.player_TV", "a." + "b" * 158):
            with self.subTest(package=package):
                self.assertEqual(request("POST", "/api/launch/" + package), (200, {"ok": True}))
        for package in ("", "unknown", "a..b", "a.1b", "a.b.", "a.b/c", "a.b-c", "a." + "b" * 159):
            with self.subTest(package=package):
                self.assertEqual(request("POST", "/api/launch/" + package), (404, {"ok": False}))

    def test_existing_controls(self):
        self.assertEqual(request("GET", "/api/state"), (200, {"ok": True, "screen": "ON", "app": "org.xbmc.kodi"}))
        self.assertEqual(request("GET", "/api/state", "asleep")[1]["screen"], "OFF")
        self.assertEqual(request("POST", "/api/key/85"), (200, {"ok": True}))
        self.assertEqual(request("POST", "/api/key/999"), (404, {"ok": False}))
        self.assertEqual(request("POST", "/api/launch/kodi"), (200, {"ok": True}))

    def test_launch_uses_fixture_modes(self):
        path = "/api/launch/org.xbmc.kodi"
        self.assertEqual(request("POST", path, "adb")[0], 500)
        self.assertEqual(request("POST", path, "invalid"), (200, "not a TV Remote object"))
        with patch("mock_tv_remote.time.sleep") as sleep:
            self.assertEqual(request("POST", path, "slow"), (200, {"ok": True}))
            sleep.assert_called_once_with(4)
