"""Serve the static site and its public HLS films on loopback."""

import json
import re
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import urlopen


ROOT = Path(__file__).resolve().parents[1]
OSS = "https://amap-cvlab.oss-cn-zhangjiakou.aliyuncs.com/github/"
FILMS = {
    project["id"]: project["video_url"].rsplit("/", 1)[0]
    for project in json.loads((ROOT / "profile/content.json").read_text(encoding="utf-8"))
    if project["media_type"] == "hls" and project["video_url"].startswith(OSS)
}
HLS_FILE = re.compile(
    r"/_films/(\w+)/(master\.m3u8|(?:v\d+/)?(?:\d+p|audio-\d+)/(?:index\.m3u8|init\.mp4|seg\d+\.m4s))"
)


class Preview(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".m3u8": "application/vnd.apple.mpegurl", ".m4s": "video/iso.segment"}

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            # Seeking or switching films cancels in-flight segment requests.
            pass

    def send_head(self):
        path = urlsplit(self.path).path
        if path in ("/", "/index.html"):
            # OSS allows the production origin. Only local previews need same-origin URLs.
            html = (ROOT / "index.html").read_text(encoding="utf-8")
            for key, base in FILMS.items():
                html = html.replace(base + "/master.m3u8", f"/_films/{key}/master.m3u8")
            page = html.encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(page)))
            self.end_headers()
            return BytesIO(page)
        if not path.startswith("/_films/"):
            return super().send_head()
        match = HLS_FILE.fullmatch(path)
        if not match or match[1] not in FILMS:
            return self.send_error(404)
        try:
            response = urlopen(f"{FILMS[match[1]]}/{match[2]}", timeout=15)
        except HTTPError as error:
            return self.send_error(error.code)
        except OSError:
            return self.send_error(502)
        self.send_response(response.status)
        self.send_header("Content-Type", self.guess_type(path))
        for header in ("Content-Length", "Cache-Control", "ETag", "Last-Modified"):
            if response.headers.get(header):
                self.send_header(header, response.headers[header])
        self.end_headers()
        return response


if __name__ == "__main__":
    handler = partial(Preview, directory=str(ROOT))
    with ThreadingHTTPServer(("127.0.0.1", 8766), handler) as server:
        print("Preview at http://127.0.0.1:8766/", flush=True)
        server.serve_forever()
