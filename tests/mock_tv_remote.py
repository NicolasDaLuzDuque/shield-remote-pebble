"""Local fixture for the Pebble emulator. Prints each request without storing any data."""
import argparse
import json
import re
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit


def make_handler(mode):
    class Handler(BaseHTTPRequestHandler):
        def reply(self, status, data):
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            try:
                self.wfile.write(json.dumps(data).encode("utf-8"))
            except (BrokenPipeError, ConnectionResetError):
                pass

        def do_GET(self):
            if urlsplit(self.path).path != "/api/state":
                self.reply(404, {"ok": False})
                return
            if mode != "adb":
                self.reply(200, {
                    "ok": True, "screen": "OFF" if mode == "asleep" else "ON",
                    "app": "org.xbmc.kodi",
                })
            else:
                self.adb_error()

        def adb_error(self):
            self.reply(500, {"ok": False, "error": "ADB not connected — enable ADB over network"})

        def do_POST(self):
            if not re.fullmatch(
                r"/api/(key/(85|24|25|164|19|20|21|22|23|4|3|89|90)"
                r"|launch/(kodi|netflix|youtube|prime|disney|spotify|settings))", urlsplit(self.path).path
            ):
                self.reply(404, {"ok": False})
            elif mode == "adb":
                self.adb_error()
            elif mode == "invalid":
                self.reply(200, "not a TV Remote object")
            else:
                if mode == "slow":
                    time.sleep(4)
                self.reply(200, {"ok": True})

    return Handler


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--bind", required=True, help="Private IPv4 address of the emulator host")
    parser.add_argument("--port", type=int, default=18080)
    parser.add_argument("--mode", choices=["ok", "adb", "asleep", "invalid", "slow"], default="ok")
    args = parser.parse_args()
    with ThreadingHTTPServer((args.bind, args.port), make_handler(args.mode)) as server:
        server.serve_forever()
