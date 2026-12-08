"""Titik masuk fungsi serverless Vercel. vercel.json mengarahkan semua path ke sini;
path asli dikembalikan oleh middleware RestoreOriginalPath di app/main.py."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.main import app  # noqa: E402,F401
