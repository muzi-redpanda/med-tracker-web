#!/usr/bin/env python3
"""用 Python 托管 Vue 构建产物 dist/。

用法：
    python serve.py            # 默认 127.0.0.1:8080
    python serve.py 8080       # 指定端口
"""

import http.server
import socketserver
import os
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist")

if not os.path.isdir(DIST):
    print("dist 目录不存在，请先运行 npm run build")
    sys.exit(1)


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIST, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


with socketserver.TCPServer(("127.0.0.1", PORT), Handler) as httpd:
    print(f"吃药打卡已在 http://127.0.0.1:{PORT} （目录：{DIST}）")
    httpd.serve_forever()
