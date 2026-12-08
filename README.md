# SPIKE Phase 1

Flowchart alur layanan dan Gantt chart inisiasi **SPIKE** (Student Performance Improvement & Knowledge Exchange).

| File | Isi |
| --- | --- |
| `index.html` | Beranda, berisi tautan ke kedua grafik |
| `flowchart.html` | Flowchart alur layanan SPIKE |
| `gantt.html` | Gantt chart inisiasi 12 minggu |
| `demo/` | Demo web statis untuk pameran (tampilan Mahasiswa dan Staff) |
| `rag/` | Backend RAG untuk chatbot (FastAPI + ChromaDB + Gemini), di-deploy ke Hugging Face Spaces |

Semua file berupa HTML + CSS biasa, tanpa build step. Buka langsung di browser untuk melihat hasilnya.

## Demo web (`demo/`)

Demo statis tanpa server, semua datanya dummy. Tombol **Lihat sebagai: Mahasiswa / Staff** di kanan atas berpindah antara dua tampilan.

- **Mahasiswa:** katalog lomba, chatbot *Tanya Pengalaman*, pre-test minat, formulir layanan, galeri prestasi.
- **Staff:** dashboard, kurasi lomba, monitoring scraping, antrian layanan, dokumen RAG, database mentor.

Catatan:

- Data ada di `demo/data.js`. Strukturnya mengikuti repo [SPIKE-Competition-Searching](https://github.com/fajrialfarizy/SPIKE-Competition-Searching) dan [SPIKE-RAG](https://github.com/fajrialfarizy/SPIKE-RAG), jadi nanti bisa diganti data asli.
- Chatbot memakai **RAG asli** dari folder `rag/` bila `ragApiUrl` di `demo/config.js` diisi. Jika kosong atau server tidak terjangkau, chatbot otomatis kembali ke mode simulasi. Cara deploy: [`rag/README.md`](rag/README.md).
- Kiriman formulir dan hasil kurasi tersimpan di browser yang dipakai (localStorage). Pakai tombol **Reset data demo** di Dashboard Staff sebelum pengunjung berikutnya.

## Cara berkontribusi

1. Minta akses kolaborator ke pemilik repo, atau fork repo ini.
2. Edit file HTML langsung (lewat GitHub atau editor apa pun).
3. Commit ke branch baru, lalu buka pull request.

Tips mengedit:

- **Gantt chart** — posisi bar memakai persen: 1 minggu = `8.3333%`. Untuk kegiatan mulai minggu *s* selama *d* minggu, pakai `left: (s-1) × 8.3333%` dan `width: d × 8.3333%`.
- **Flowchart** — setiap kotak dan panah diposisikan dengan `left`/`top` dalam piksel. Kalau kotak dipindah, panah yang terhubung perlu disesuaikan juga.
