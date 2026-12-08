"""Titik masuk fungsi serverless Vercel.

vercel.json mengarahkan semua path ke /api/index?__path=<path asli>, karena fungsi
hanya menerima path tujuan rewrite. Pembungkus ini mengembalikan path asli sebelum
permintaan diteruskan ke FastAPI.
"""

import sys
from pathlib import Path
from urllib.parse import parse_qsl, urlencode

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.main import app as fastapi_app  # noqa: E402

PATH_PARAM = "__path"


class RestoreOriginalPath:
    def __init__(self, inner):
        self.inner = inner

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http":
            params = parse_qsl(scope.get("query_string", b"").decode("latin-1"), keep_blank_values=True)
            original = [v for k, v in params if k == PATH_PARAM]
            if original:
                path = "/" + original[0].lstrip("/")
                rest = urlencode([(k, v) for k, v in params if k != PATH_PARAM])
                scope = dict(scope, path=path, raw_path=path.encode(), query_string=rest.encode())
        await self.inner(scope, receive, send)


app = RestoreOriginalPath(fastapi_app)
