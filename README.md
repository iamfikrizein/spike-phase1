# SPIKE Phase 1

Flowchart alur layanan dan Gantt chart inisiasi **SPIKE** (Student Performance Improvement & Knowledge Exchange).

| File | Isi |
| --- | --- |
| `index.html` | Beranda, berisi tautan ke kedua grafik |
| `flowchart.html` | Flowchart alur layanan SPIKE |
| `gantt.html` | Gantt chart inisiasi 12 minggu |

Semua file berupa HTML + CSS biasa, tanpa build step. Buka langsung di browser untuk melihat hasilnya.

## Cara berkontribusi

1. Minta akses kolaborator ke pemilik repo, atau fork repo ini.
2. Edit file HTML langsung (lewat GitHub atau editor apa pun).
3. Commit ke branch baru, lalu buka pull request.

Tips mengedit:

- **Gantt chart** — posisi bar memakai persen: 1 minggu = `8.3333%`. Untuk kegiatan mulai minggu *s* selama *d* minggu, pakai `left: (s-1) × 8.3333%` dan `width: d × 8.3333%`.
- **Flowchart** — setiap kotak dan panah diposisikan dengan `left`/`top` dalam piksel. Kalau kotak dipindah, panah yang terhubung perlu disesuaikan juga.
