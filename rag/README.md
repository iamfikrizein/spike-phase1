# SPIKE RAG API

Backend chatbot **Tanya Pengalaman** di demo SPIKE. Menjawab pertanyaan mahasiswa dari laporan evaluasi lomba terdahulu, lengkap dengan sitasi sumber.

| Bagian | Pilihan |
| --- | --- |
| Embedding | Gemini `gemini-embedding-001` (768 dimensi, `RETRIEVAL_DOCUMENT` / `RETRIEVAL_QUERY`) |
| Pencarian | Kemiripan kosinus di memori. Indeks dibangun saat permintaan pertama dari `corpus/reports.json` |
| LLM | Gemini `gemini-3.5-flash-lite` (cadangan `gemini-2.5-flash-lite`), sama dengan SPIKE-Competition-Searching |
| Server | FastAPI sebagai fungsi serverless di Vercel (gratis) |

Rancangan awalnya mengikuti repo [SPIKE-RAG](https://github.com/fajrialfarizy/SPIKE-RAG), yaitu e5 + ChromaDB. Keduanya diganti embedding Gemini dan pencarian di memori karena hosting Python gratis tidak cukup untuk model lokal. Untuk korpus kecil (puluhan laporan), hasilnya setara. Kalau laporan sudah ratusan, pertimbangkan kembali ke vector database.

## Alur jawaban

1. **Guardrail data pribadi.** Pertanyaan yang berisi NIM, email, atau nomor HP ditolak.
2. **Penyaring topik.** Pertanyaan di luar topik lomba (misalnya resep masakan) langsung dijawab "belum ada laporan yang relevan".
3. **Retrieval.** Jika cabang lomba disebut (Business Plan/Case, Esai, KTI), pencarian dibatasi ke cabang itu. Maksimal 4 potongan, 2 per laporan.
4. **LLM.** Gemini menyusun jawaban hanya dari potongan tersebut dan wajib menulis sitasi `[S1]`, `[S2]`. Jawaban tanpa sitasi dianggap tidak ada laporan relevan.
5. **Cadangan.** Kalau model utama gagal, dicoba model cadangan. Kalau keduanya gagal, API mengembalikan kutipan langsung dari laporan. Kalau embedding gagal atau key belum diatur, API membalas 503 dan demo kembali ke mode simulasi.

## Endpoint

- `GET /health` — status, apakah key sudah diatur, dan jumlah potongan terindeks.
- `POST /chat` — body `{"question": "..."}` (maks. 1000 karakter). Balasan:
  `{"answer": "...", "sources": [{"label": "S1", "report_id": "RPT0003", ...}], "mode": "llm" | "retrieval" | "no_match" | "guardrail"}`

Batas 20 pertanyaan per menit per IP. CORS hanya mengizinkan `https://iamfikrizein.github.io` dan `http://localhost:8765` (ubah lewat `ALLOWED_ORIGINS`).

## Deploy ke Vercel

1. **Buat API key Gemini** di https://aistudio.google.com/apikey (login dengan akun Google, klik **Create API key**).
2. Buka https://vercel.com/signup dan **daftar dengan GitHub** (paket Hobby, gratis).
3. Klik **Add New… → Project**, lalu pilih repo `iamfikrizein/spike-phase1` dan klik **Import**.
4. Di halaman konfigurasi:
   - **Root Directory**: klik **Edit**, pilih folder `rag`.
   - **Framework Preset**: biarkan **Other**.
   - **Environment Variables**: tambahkan `GEMINI_API_KEY` dengan isi key Gemini.
5. Klik **Deploy** dan tunggu sampai selesai (1–2 menit).
6. Buka `https://<nama-project>.vercel.app/health`. Pastikan `"configured": true`.
7. Isi alamat itu (tanpa `/health`) di `demo/config.js` sebagai `ragApiUrl`, commit, dan push.

Setelah itu, setiap push ke `main` otomatis men-deploy ulang API. Fungsi serverless tidak tidur seperti hosting gratis lain, tapi permintaan pertama setelah lama tidak dipakai butuh beberapa detik untuk membangun indeks.

## Menjalankan secara lokal

```bash
cd rag
uv venv -p 3.12 .venv
uv pip install -p .venv/bin/python -r requirements.txt pytest httpx
GEMINI_API_KEY=isi_key_anda .venv/bin/uvicorn api.index:app --port 7860
```

Tes (tanpa internet dan tanpa key): `.venv/bin/python -m pytest`

## Mengganti korpus

Laporan ada di `corpus/reports.json` (saat ini **dummy**, salinan dari `demo/data.js`). Untuk laporan asli, isi hanya bagian yang boleh diproses (ringkasan, evaluasi tim, saran pengembangan). NIM, nomor HP, dan email tetap disamarkan otomatis sebelum diindeks.

Ambang kemiripan (`SIMILARITY_THRESHOLD`, bawaan 0.5) sudah dicoba dengan key asli: pertanyaan relevan mendapat skor 0.60–0.82, tetapi pertanyaan di luar topik bisa mencapai 0.6. Karena itu penyaring utamanya adalah daftar istilah lomba dan penilaian Gemini (balasan `TIDAK_RELEVAN`), bukan ambang. Jangan menaikkan ambang di atas 0.55 karena pertanyaan relevan akan ikut tertolak.
