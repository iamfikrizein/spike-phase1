"""Konfigurasi terpusat SPIKE RAG API. Nilai bisa ditimpa lewat environment variable."""

import os
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
CORPUS_PATH = Path(os.getenv("CORPUS_PATH", BASE_DIR / "corpus" / "reports.json"))

# Embedding Gemini (lewat API, tanpa model lokal, supaya muat di fungsi serverless Vercel)
EMBEDDING_MODEL_NAME = os.getenv("EMBEDDING_MODEL", "gemini-embedding-001")
EMBEDDING_DIMENSION = 768
EMBEDDING_BATCH_SIZE = 100

# LLM (Gemini). Tanpa GEMINI_API_KEY, API tetap jalan dalam mode retrieval saja.
# Model sama dengan SPIKE-Competition-Searching: utama 3.5 Flash-Lite, cadangan 2.5 Flash-Lite.
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
LLM_MODEL_NAME = os.getenv("LLM_MODEL", "gemini-3.5-flash-lite")
LLM_FALLBACK_MODEL_NAME = os.getenv("LLM_FALLBACK_MODEL", "gemini-2.5-flash-lite")
LLM_TEMPERATURE = 0.2
LLM_MAX_OUTPUT_TOKENS = 1024
LLM_TIMEOUT_SECONDS = 30.0

# Retrieval
RETRIEVAL_CANDIDATES = 12
RETRIEVAL_MAX_SOURCES = 4
RETRIEVAL_MAX_CHUNKS_PER_REPORT = 2
# Ambang kemiripan kosinus, hanya penyaring kasar: skor pertanyaan relevan dan tidak relevan bisa
# tumpang tindih. Penyaring utamanya adalah DOMAIN_TERMS di bawah dan LLM yang wajib mengutip sumber.
# Nilai awal belum dikalibrasi dengan key asli; sesuaikan lewat env bila jawaban terlalu sering kosong.
SIMILARITY_THRESHOLD = float(os.getenv("SIMILARITY_THRESHOLD", "0.5"))

# Pertanyaan harus menyinggung topik lomba/persiapan agar diproses (kecuali cabang lomba disebut).
# Dicocokkan di awal kata, supaya "ide" tidak cocok dengan "presiden".
DOMAIN_TERMS = re.compile(
    r"\b(?:lomba|kompetisi|competition|juara|final|juri|tim\b|pitch|presentasi|proposal|esai|essay|"
    r"menulis|penulisan|tulisan|riset|penelitian|ilmiah|metod|data\b|survei|evaluasi|kesalahan|"
    r"kendala|kelemahan|kekuatan|tips|saran|persiapan|strategi|analisis|keuangan|proyeksi|pasar|"
    r"pelanggan|mentor|rekomendasi|poster|referensi|deadline|jadwal|slide|kasus|bisnis|ide\b|"
    r"gagasan|belajar)",
    re.I,
)

# API
CHAT_MAX_INPUT_CHARS = 1000
RATE_LIMIT_PER_MINUTE = int(os.getenv("RATE_LIMIT_PER_MINUTE", "20"))
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "https://iamfikrizein.github.io,http://localhost:8765").split(",")
    if o.strip()
]

# Penyamaran data pribadi (konteks Indonesia), sama dengan SPIKE-RAG
PATTERN_PII_NIM = re.compile(r"\b[0-9]{8,14}\b")
PATTERN_PII_PHONE = re.compile(r"(?:\+62|62|08)[0-9]{8,12}\b")
PATTERN_PII_EMAIL = re.compile(r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+")
PII_REDACTION_REPLACEMENT = "[DIREDAKSI]"

PATTERN_CITATION_TAG = re.compile(r"\[S([0-9]+)\]")
