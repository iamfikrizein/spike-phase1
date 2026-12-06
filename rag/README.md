---
title: SPIKE RAG API
emoji: 📚
colorFrom: blue
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
---

# SPIKE RAG API

Backend chatbot **Tanya Pengalaman** di demo SPIKE. Menjawab pertanyaan mahasiswa dari laporan evaluasi lomba terdahulu, lengkap dengan sitasi sumber.

Rancangannya mengikuti repo [SPIKE-RAG](https://github.com/fajrialfarizy/SPIKE-RAG):

| Bagian | Pilihan |
| --- | --- |
| Embedding | `intfloat/multilingual-e5-small` (prefix `passage:` / `query:`) |
| Vector store | ChromaDB (dibangun ulang dari `corpus/reports.json` saat server menyala) |
| LLM | Groq `openai/gpt-oss-20b` |
| Server | FastAPI, di-hosting di Hugging Face Spaces (Docker) |

## Alur jawaban

1. **Guardrail data pribadi.** Pertanyaan yang berisi NIM, email, atau nomor HP ditolak.
2. **Penyaring topik.** Pertanyaan di luar topik lomba (misalnya resep masakan) langsung dijawab "belum ada laporan yang relevan".
3. **Retrieval.** Jika cabang lomba disebut (Business Plan/Case, Esai, KTI), pencarian dibatasi ke cabang itu. Maksimal 4 potongan, 2 per laporan.
4. **LLM.** Groq menyusun jawaban hanya dari potongan tersebut dan wajib menulis sitasi `[S1]`, `[S2]`. Jawaban tanpa sitasi dianggap tidak ada laporan relevan.
5. **Cadangan.** Tanpa `GROQ_API_KEY`, atau kalau Groq gagal, API mengembalikan kutipan langsung dari laporan.

## Endpoint

- `GET /health` — status, jumlah potongan terindeks, dan apakah LLM aktif.
- `POST /chat` — body `{"question": "..."}` (maks. 1000 karakter). Balasan:
  `{"answer": "...", "sources": [{"label": "S1", "report_id": "RPT0003", ...}], "mode": "llm" | "retrieval" | "no_match" | "guardrail"}`

Batas 20 pertanyaan per menit per IP. CORS hanya mengizinkan `https://iamfikrizein.github.io` dan `http://localhost:8765` (ubah lewat `ALLOWED_ORIGINS`).

## Deploy ke Hugging Face Spaces

1. **Buat API key Groq** di https://console.groq.com/keys.
2. **Buat Space** di https://huggingface.co/new-space: nama misalnya `spike-rag`, SDK **Docker**, template **Blank**, hardware **CPU basic (gratis)**.
3. Di Space: **Settings → Variables and secrets → New secret**, nama `GROQ_API_KEY`, isi dengan key Groq.
4. **Buat token HF** di https://huggingface.co/settings/tokens dengan akses **Write**.
5. Di repo GitHub `iamfikrizein/spike-phase1`: **Settings → Secrets and variables → Actions**
   - tab *Secrets*: tambah `HF_TOKEN` berisi token HF;
   - tab *Variables*: tambah `HF_SPACE` berisi `namaanda/spike-rag`.
6. Buka tab **Actions → Sync RAG ke Hugging Face Space → Run workflow**. Setelah itu, setiap perubahan di folder `rag/` dikirim otomatis.
7. Tunggu build Space selesai (beberapa menit), lalu cek `https://namaanda-spike-rag.hf.space/health`.
8. Isi alamat itu di `demo/config.js` (`ragApiUrl`), commit, dan push.

Space gratis akan tidur setelah lama tidak dipakai. Buka `/health` beberapa menit sebelum pameran supaya server sudah bangun.

## Menjalankan secara lokal

```bash
cd rag
uv venv -p 3.12 .venv
uv pip install -p .venv/bin/python --extra-index-url https://download.pytorch.org/whl/cpu --index-strategy unsafe-best-match -r requirements.txt pytest
GROQ_API_KEY=isi_key_anda .venv/bin/uvicorn app.main:app --port 7860
```

Tes (tanpa model dan tanpa internet): `.venv/bin/python -m pytest`

## Mengganti korpus

Laporan ada di `corpus/reports.json` (saat ini **dummy**, salinan dari `demo/data.js`). Untuk laporan asli, isi hanya bagian yang boleh diproses (ringkasan, evaluasi tim, saran pengembangan). NIM, nomor HP, dan email tetap disamarkan otomatis sebelum diindeks.
