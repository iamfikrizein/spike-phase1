"""SPIKE RAG API (FastAPI). Dipanggil dari demo/ di GitHub Pages."""

import logging
import time
from collections import defaultdict, deque
from contextlib import asynccontextmanager
from typing import Deque, Dict

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app import config
from app.rag import RagEngine

logging.basicConfig(level=logging.INFO)

state: Dict[str, RagEngine] = {}
_hits: Dict[str, Deque[float]] = defaultdict(deque)


@asynccontextmanager
async def lifespan(_: FastAPI):
    state["engine"] = RagEngine()
    yield


app = FastAPI(title="SPIKE RAG API", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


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
    engine = state.get("engine")
    return {
        "status": "ok" if engine else "starting",
        "chunks": engine.chunk_count if engine else 0,
        "llm": bool(engine and engine.llm_enabled),
        "model": engine.model_used if engine else config.LLM_MODEL_NAME,
        "embedding": config.EMBEDDING_MODEL_NAME,
    }


@app.post("/chat")
def chat(body: ChatRequest, request: Request):
    if _rate_limited(_client_ip(request)):
        raise HTTPException(status_code=429, detail="Terlalu banyak pertanyaan. Coba lagi sebentar lagi.")
    engine = state.get("engine")
    if engine is None:
        raise HTTPException(status_code=503, detail="Server sedang memuat model.")
    return engine.answer(body.question)
