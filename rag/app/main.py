"""SPIKE RAG API (FastAPI). Dipanggil dari demo/ di GitHub Pages, di-hosting di Vercel."""

import logging
import threading
import time
from collections import defaultdict, deque
from pathlib import Path
from typing import Deque, Dict, Optional
from urllib.parse import parse_qsl, urlencode

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app import config
from app.rag import NotConfigured, RagEngine

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("spike.api")

_engine: Optional[RagEngine] = None
_engine_lock = threading.Lock()
_hits: Dict[str, Deque[float]] = defaultdict(deque)
_last_error: Optional[str] = None


def _describe(e: Exception) -> str:
    """Ringkasan galat tanpa key, untuk diagnosis lewat /health."""
    msg = str(e)
    if config.GEMINI_API_KEY:
        msg = msg.replace(config.GEMINI_API_KEY, "[KEY]")
    return f"{type(e).__name__}: {msg[:300]}"

PATH_PARAM = "__path"


class RestoreOriginalPath:
    """vercel.json mengarahkan semua path ke /api/index?__path=<path asli>.
    Middleware ini mengembalikan path asli sebelum routing FastAPI."""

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


app = FastAPI(title="SPIKE RAG API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
app.add_middleware(RestoreOriginalPath)  # ditambahkan terakhir = dijalankan paling awal


def get_engine() -> RagEngine:
    """Bangun indeks saat permintaan pertama. Di serverless, startup event tidak selalu dijalankan."""
    global _engine
    if _engine is None:
        with _engine_lock:
            if _engine is None:
                _engine = RagEngine()
    return _engine


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=config.CHAT_MAX_INPUT_CHARS)


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    return forwarded.split(",")[0].strip() or (request.client.host if request.client else "unknown")


def _rate_limited(ip: str) -> bool:
    now = time.monotonic()
    q = _hits[ip]
    while q and now - q[0] > 60:
        q.popleft()
    if len(q) >= config.RATE_LIMIT_PER_MINUTE:
        return True
    q.append(now)
    return False


@app.get("/")
@app.get("/health")
def health():
    return {
        "status": "ok",
        "configured": bool(config.GEMINI_API_KEY),
        "indexed_chunks": _engine.chunk_count if _engine else 0,
        "model": _engine.model_used if _engine else config.LLM_MODEL_NAME,
        "embedding": config.EMBEDDING_MODEL_NAME,
        "corpus_found": Path(config.CORPUS_PATH).exists(),
        "last_error": _last_error,
    }


@app.post("/chat")
def chat(body: ChatRequest, request: Request):
    if _rate_limited(_client_ip(request)):
        raise HTTPException(status_code=429, detail="Terlalu banyak pertanyaan. Coba lagi sebentar lagi.")
    try:
        engine = get_engine()
        return engine.answer(body.question)
    except NotConfigured:
        raise HTTPException(status_code=503, detail="Server RAG belum dikonfigurasi (GEMINI_API_KEY kosong).")
    except Exception as e:  # embedding gagal: kuota habis, key salah, jaringan
        global _last_error
        _last_error = _describe(e)
        log.warning("Embedding gagal: %s", _last_error)
        raise HTTPException(status_code=503, detail="Layanan embedding sedang tidak tersedia.")

