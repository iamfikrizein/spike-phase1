"""Tes mesin RAG tanpa model asli: embedding diganti bag-of-words, LLM diganti fungsi palsu."""

import math
import re

import pytest

from app import config, rag


def fake_embed(texts, kind="document"):
    vecs = []
    for t in texts:
        v = [0.0] * 256
        for w in re.findall(r"[a-z]+", t.lower()):
            v[hash(w) % 256] += 1.0
        n = math.sqrt(sum(x * x for x in v)) or 1.0
        vecs.append([x / n for x in v])
    return vecs


@pytest.fixture
def engine(monkeypatch):
    monkeypatch.setattr(config, "SIMILARITY_THRESHOLD", 0.0)
    return rag.RagEngine(embed=fake_embed, llm=None)


def test_redact_pii():
    out = rag.redact_pii("NIM 1352000123, HP 081234567890, email a.b@kampus.ac.id")
    assert "1352000123" not in out and "081234567890" not in out and "kampus" not in out
    assert out.count(config.PII_REDACTION_REPLACEMENT) == 3


def test_detect_type():
    assert rag.detect_type("kesalahan umum tim business case") == "Business Case"
    assert rag.detect_type("tips menulis esai") == "Essay"
    assert rag.detect_type("cara jadi juara") is None


def test_pii_question_is_refused(engine):
    res = engine.answer("NIM saya 1352000123, lomba apa yang cocok?")
    assert res["mode"] == "guardrail" and res["sources"] == []


def test_retrieval_filters_by_type(engine):
    res = engine.answer("Apa kesalahan umum tim business case?")
    assert res["mode"] == "retrieval"
    assert res["sources"] and all(s["jenis"] == "Business Case" for s in res["sources"])
    assert "[S1]" in res["answer"]


def test_max_chunks_per_report(engine):
    res = engine.answer("saran evaluasi tim business plan pitch proyeksi")
    ids = [s["report_id"] for s in res["sources"]]
    assert all(ids.count(i) <= config.RETRIEVAL_MAX_CHUNKS_PER_REPORT for i in ids)


def test_llm_answer_and_bad_citations_removed(monkeypatch):
    monkeypatch.setattr(config, "SIMILARITY_THRESHOLD", 0.0)
    seen = {}

    def fake_llm(system, user):
        seen["user"] = user
        return "• Definisikan akar masalah dulu [S1][S9]"

    engine = rag.RagEngine(embed=fake_embed, llm=fake_llm)
    res = engine.answer("kesalahan tim business case")
    assert res["mode"] == "llm"
    assert "[S1]" in res["answer"] and "[S9]" not in res["answer"]
    assert seen["user"].startswith("<konteks>") and "Pertanyaan:" in seen["user"]


def test_llm_failure_falls_back(monkeypatch):
    monkeypatch.setattr(config, "SIMILARITY_THRESHOLD", 0.0)

    def broken_llm(system, user):
        raise RuntimeError("timeout")

    engine = rag.RagEngine(embed=fake_embed, llm=broken_llm)
    assert engine.answer("tips esai")["mode"] == "retrieval"


def test_off_topic_question_is_rejected(engine):
    assert engine.answer("Resep nasi goreng enak")["mode"] == "no_match"


def test_llm_without_citation_means_no_match(monkeypatch):
    monkeypatch.setattr(config, "SIMILARITY_THRESHOLD", 0.0)
    engine = rag.RagEngine(embed=fake_embed, llm=lambda s, u: "Belum ada laporan evaluasi yang relevan.")
    res = engine.answer("strategi lomba untuk tim baru")
    assert res["mode"] == "no_match" and res["sources"] == []


def test_gemini_falls_back_to_second_model(monkeypatch):
    from google import genai

    calls = []

    class FakeModels:
        def generate_content(self, model, contents, config):
            calls.append(model)
            if model == "model-utama":
                raise RuntimeError("404 model not found")
            return type("Resp", (), {"text": "• Bagi waktu riset dan analisis [S1]"})()

    class FakeClient:
        def __init__(self, **kwargs):
            self.models = FakeModels()

    monkeypatch.setattr(genai, "Client", FakeClient)
    monkeypatch.setattr(config, "GEMINI_API_KEY", "kunci-palsu")
    monkeypatch.setattr(config, "LLM_MODEL_NAME", "model-utama")
    monkeypatch.setattr(config, "LLM_FALLBACK_MODEL_NAME", "model-cadangan")
    monkeypatch.setattr(config, "SIMILARITY_THRESHOLD", 0.0)
    engine = rag.RagEngine(embed=fake_embed)
    res = engine.answer("kesalahan tim business case")
    assert calls == ["model-utama", "model-cadangan"]
    assert res["mode"] == "llm" and res["model"] == "model-cadangan"


def test_no_gemini_key_means_retrieval_only(monkeypatch):
    monkeypatch.setattr(config, "GEMINI_API_KEY", "")
    monkeypatch.setattr(config, "SIMILARITY_THRESHOLD", 0.0)
    engine = rag.RagEngine(embed=fake_embed)
    assert not engine.llm_enabled
    assert engine.answer("tips esai")["mode"] == "retrieval"


def test_no_match_above_threshold(monkeypatch):
    monkeypatch.setattr(config, "SIMILARITY_THRESHOLD", 1.01)
    engine = rag.RagEngine(embed=fake_embed, llm=None)
    assert engine.answer("tips esai")["mode"] == "no_match"


def test_gemini_embedder_batches_and_task_types(monkeypatch):
    from google import genai

    calls = []

    class FakeModels:
        def embed_content(self, model, contents, config):
            calls.append((model, len(contents), config.task_type, config.output_dimensionality))
            return type("R", (), {"embeddings": [type("E", (), {"values": [1.0, 0.0]})() for _ in contents]})()

    class FakeClient:
        def __init__(self, **kwargs):
            self.models = FakeModels()

    monkeypatch.setattr(genai, "Client", FakeClient)
    monkeypatch.setattr(config, "GEMINI_API_KEY", "kunci-palsu")
    monkeypatch.setattr(config, "EMBEDDING_BATCH_SIZE", 10)
    embed = rag.RagEngine._load_gemini_embedder()
    assert len(embed(["a"] * 16, "document")) == 16
    embed(["tanya"], "query")
    assert [c[1] for c in calls] == [10, 6, 1]
    assert calls[0][2] == "RETRIEVAL_DOCUMENT" and calls[-1][2] == "RETRIEVAL_QUERY"
    assert calls[0][0] == config.EMBEDDING_MODEL_NAME and calls[0][3] == config.EMBEDDING_DIMENSION


def test_api_returns_503_without_key(monkeypatch):
    from fastapi.testclient import TestClient

    from app import main

    monkeypatch.setattr(config, "GEMINI_API_KEY", "")
    monkeypatch.setattr(main, "_engine", None)
    client = TestClient(main.app)
    assert client.get("/health").json()["configured"] is False
    res = client.post("/chat", json={"question": "tips esai"})
    assert res.status_code == 503


def test_api_chat_and_cors(monkeypatch):
    from fastapi.testclient import TestClient

    from app import main

    monkeypatch.setattr(config, "SIMILARITY_THRESHOLD", 0.0)
    monkeypatch.setattr(main, "_engine", rag.RagEngine(embed=fake_embed, llm=None))
    client = TestClient(main.app)
    res = client.post("/chat", json={"question": "kesalahan tim business case"},
                      headers={"Origin": "https://iamfikrizein.github.io"})
    assert res.status_code == 200 and res.json()["mode"] == "retrieval"
    assert res.headers["access-control-allow-origin"] == "https://iamfikrizein.github.io"
    assert client.post("/chat", json={"question": ""}).status_code == 422


def test_vercel_entrypoint_restores_original_path(monkeypatch):
    from fastapi.testclient import TestClient

    from api.index import app as vercel_app  # FastAPI dengan middleware path
    from app import main

    monkeypatch.setattr(config, "GEMINI_API_KEY", "")
    monkeypatch.setattr(main, "_engine", None)
    client = TestClient(vercel_app)
    assert client.get("/api/index?__path=health").json()["status"] == "ok"
    assert client.get("/api/index?__path=").status_code == 200
    assert client.post("/api/index?__path=chat", json={"question": "tips esai"}).status_code == 503


@pytest.mark.parametrize("reply", ["TIDAK_RELEVAN", "Belum ada laporan evaluasi yang relevan untuk itu [S1][S2]."])
def test_llm_not_relevant_with_citations_means_no_match(monkeypatch, reply):
    monkeypatch.setattr(config, "SIMILARITY_THRESHOLD", 0.0)
    engine = rag.RagEngine(embed=fake_embed, llm=lambda s, u: reply)
    res = engine.answer("tips belajar memasak kue")
    assert res["mode"] == "no_match" and res["sources"] == [] and res["answer"] == rag.NO_MATCH
