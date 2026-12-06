// Data dummy untuk demo pameran. Semua nama lomba, laporan, mentor, dan mahasiswa fiktif.
// Struktur kolom mengikuti SPIKE-Competition-Searching (Competition Report) dan SPIKE-RAG (laporan evaluasi).

window.SPIKE_DATA = {
  competitions: [
    { id: "CMP-000001", nama: "Lomba Rencana Bisnis Nusantara", jenis: "Business Plan", grade: "A", penyelenggara: "Universitas Contoh Jakarta", skala: "Nasional", pelaksanaan: "Hybrid", tempat: "Jakarta", regStart: "2026-11-20", deadline: "2026-12-20", status: "Valid", sumber: "@infolomba.contoh" },
    { id: "CMP-000002", nama: "Kompetisi Studi Kasus Strategi Digital", jenis: "Business Case", grade: "A", penyelenggara: "Himpunan Manajemen Contoh", skala: "Nasional", pelaksanaan: "Online", tempat: "-", regStart: "2026-11-25", deadline: "2026-12-28", status: "Valid", sumber: "keyword: business case" },
    { id: "CMP-000003", nama: "Esai Pemuda untuk Ekonomi Hijau", jenis: "Essay", grade: "B", penyelenggara: "Komunitas Esai Contoh", skala: "Nasional", pelaksanaan: "Online", tempat: "-", regStart: "2026-12-01", deadline: "2027-01-05", status: "Valid", sumber: "@lombaesai.contoh" },
    { id: "CMP-000004", nama: "Asia Student Case Challenge", jenis: "Business Case", grade: "A", penyelenggara: "Contoh Business School", skala: "Internasional", pelaksanaan: "Offline", tempat: "Kuala Lumpur", regStart: "2026-12-01", deadline: "2027-01-15", status: "Valid", sumber: "keyword: case competition" },
    { id: "CMP-000005", nama: "Karya Tulis Ilmiah Inovasi Desa", jenis: "Karya Tulis Ilmiah", grade: "B", penyelenggara: "BEM Fakultas Contoh", skala: "Nasional", pelaksanaan: "Hybrid", tempat: "Yogyakarta", regStart: "2026-12-03", deadline: "2027-01-20", status: "Valid", sumber: "@infolomba.contoh" },
    { id: "CMP-000006", nama: "Startup Pitch Mahasiswa Indonesia", jenis: "Business Plan", grade: "B", penyelenggara: "Inkubator Contoh", skala: "Nasional", pelaksanaan: "Offline", tempat: "Bandung", regStart: "2026-12-05", deadline: "2027-02-01", status: "Valid", sumber: "keyword: business plan" },
    { id: "CMP-000007", nama: "Esai Kebijakan Publik Muda", jenis: "Essay", grade: "C", penyelenggara: "Lembaga Kajian Contoh", skala: "Nasional", pelaksanaan: "Online", tempat: "-", regStart: "2026-12-06", deadline: "2027-02-10", status: "Belum Diperiksa", sumber: "keyword: lomba esai" },
    { id: "CMP-000008", nama: "International Sustainability Paper Award", jenis: "Karya Tulis Ilmiah", grade: "A", penyelenggara: "Contoh Research Society", skala: "Internasional", pelaksanaan: "Online", tempat: "-", regStart: "2026-12-04", deadline: "2027-02-15", status: "Belum Diperiksa", sumber: "@lombaKTI.contoh" },
    { id: "CMP-000009", nama: "Business Model Canvas Sprint", jenis: "Business Plan", grade: "C", penyelenggara: "UKM Kewirausahaan Contoh", skala: "Nasional", pelaksanaan: "Online", tempat: "-", regStart: "2026-12-05", deadline: "2027-01-10", status: "Belum Diperiksa", sumber: "keyword: bmc" },
    { id: "CMP-000010", nama: "Webinar Persiapan Lomba (bukan lomba)", jenis: "Lainnya", grade: "-", penyelenggara: "Akun Contoh", skala: "Nasional", pelaksanaan: "Online", tempat: "-", regStart: "2026-12-02", deadline: "2026-12-12", status: "Belum Diperiksa", sumber: "keyword: lomba mahasiswa" }
  ],

  // Potongan laporan evaluasi (bagian yang boleh masuk RAG: ringkasan, evaluasi tim, saran).
  reports: [
    { id: "RPT0001", nama: "Lomba Rencana Bisnis Nasional 2025", tahun: 2025, capaian: "Juara 1", jenis: "Business Plan",
      chunks: [
        { bagian: "Evaluasi Tim", teks: "Juri menilai validasi pasar kami kuat karena kami mewawancarai 40 calon pelanggan sebelum menyusun proyeksi keuangan. Kelemahan kami ada di analisis kompetitor yang terlalu umum." },
        { bagian: "Saran Pengembangan", teks: "Mulai dari masalah pelanggan, bukan dari produk. Siapkan proyeksi keuangan tiga skenario (optimis, moderat, pesimis) dan latih pitch 5 menit minimal sepuluh kali." }
      ] },
    { id: "RPT0002", nama: "Kompetisi Inovasi Bisnis Mahasiswa 2024", tahun: 2024, capaian: "Finalis", jenis: "Business Plan",
      chunks: [
        { bagian: "Evaluasi Tim", teks: "Proposal kami lolos ke final, tetapi saat pitching juri mempertanyakan asumsi harga dan biaya akuisisi pelanggan yang tidak didukung data. Pembagian peran saat tanya jawab juga belum rapi." },
        { bagian: "Saran Pengembangan", teks: "Tetapkan satu juru bicara per topik saat sesi tanya jawab. Setiap angka di proposal harus punya sumber atau hasil survei yang bisa ditunjukkan." }
      ] },
    { id: "RPT0003", nama: "Kompetisi Studi Kasus Konsultan 2025", tahun: 2025, capaian: "Juara 2", jenis: "Business Case",
      chunks: [
        { bagian: "Evaluasi Tim", teks: "Kekuatan tim ada di struktur jawaban yang memakai kerangka MECE dan rekomendasi yang disertai rencana implementasi bertahap. Waktu analisis 24 jam membuat kami kurang tidur dan slide terakhir kurang rapi." },
        { bagian: "Saran Pengembangan", teks: "Kesalahan umum tim business case adalah langsung memberi solusi tanpa mendefinisikan akar masalah. Bagi waktu: 30% riset, 40% analisis, 30% slide dan latihan presentasi." }
      ] },
    { id: "RPT0004", nama: "Kompetisi Kasus Fintech Nasional 2024", tahun: 2024, capaian: "Finalis", jenis: "Business Case",
      chunks: [
        { bagian: "Evaluasi Tim", teks: "Rekomendasi kami dianggap terlalu banyak (tujuh inisiatif) sehingga tidak fokus. Juri menyarankan prioritas berdasarkan dampak dan kemudahan implementasi." },
        { bagian: "Saran Pengembangan", teks: "Pilih maksimal tiga rekomendasi utama dan tunjukkan matriks dampak-usaha. Sertakan risiko dan mitigasi untuk setiap rekomendasi." }
      ] },
    { id: "RPT0005", nama: "Lomba Esai Kebangsaan 2025", tahun: 2025, capaian: "Juara 3", jenis: "Essay",
      chunks: [
        { bagian: "Evaluasi Tim", teks: "Esai kami unggul di gagasan orisinal tentang koperasi digital desa, tetapi juri mencatat argumen kurang didukung data primer dan kutipan akademik." },
        { bagian: "Saran Pengembangan", teks: "Gunakan struktur masalah, gagasan, dan langkah implementasi. Dukung klaim dengan minimal lima referensi jurnal dan patuhi batas kata secara ketat." }
      ] },
    { id: "RPT0006", nama: "Pekan Karya Tulis Ilmiah Terapan 2024", tahun: 2024, capaian: "Juara Harapan", jenis: "Karya Tulis Ilmiah",
      chunks: [
        { bagian: "Evaluasi Tim", teks: "Metodologi penelitian dinilai jelas, tetapi jumlah sampel kecil sehingga kesimpulan terlalu luas. Presentasi poster kami juga terlalu padat teks." },
        { bagian: "Saran Pengembangan", teks: "Konsultasikan metode statistik dengan dosen pembimbing sejak awal. Batasi kesimpulan sesuai data, dan buat poster dengan satu grafik utama." }
      ] },
    { id: "RPT0007", nama: "Simposium Riset Energi Terbarukan 2025", tahun: 2025, capaian: "Most Aspiring", jenis: "Karya Tulis Ilmiah",
      chunks: [
        { bagian: "Evaluasi Tim", teks: "Topik dinilai relevan dan aplikatif. Kendala terbesar adalah pembagian tugas penulisan yang tidak merata sehingga gaya bahasa antarbab berbeda." },
        { bagian: "Saran Pengembangan", teks: "Tunjuk satu editor akhir untuk menyamakan gaya bahasa. Buat jadwal internal dengan tenggat per bab minimal dua minggu sebelum deadline." }
      ] },
    { id: "RPT0008", nama: "Lomba Esai Kebijakan Publik 2024", tahun: 2024, capaian: "Finalis", jenis: "Essay",
      chunks: [
        { bagian: "Evaluasi Tim", teks: "Gagasan kebijakan kami realistis, tetapi pembukaan esai terlalu panjang dan juri baru menemukan inti gagasan di halaman kedua." },
        { bagian: "Saran Pengembangan", teks: "Tulis inti gagasan di paragraf pertama. Minta feedback dari mentor minimal dua kali sebelum mengirim, dan baca ulang pedoman penilaian juri." }
      ] }
  ],

  mentors: [
    { nama: "Mentor Alumni A", bidang: "Business Plan", peran: "Alumni · Juara nasional 2024", slot: 2 },
    { nama: "Mentor Alumni B", bidang: "Business Case", peran: "Alumni · Konsultan manajemen", slot: 1 },
    { nama: "Dosen Pembimbing C", bidang: "Karya Tulis Ilmiah", peran: "Dosen · Metodologi penelitian", slot: 3 },
    { nama: "Mentor Alumni D", bidang: "Essay", peran: "Alumni · Penulis esai kebijakan", slot: 2 },
    { nama: "Dosen Pembimbing E", bidang: "Business Case", peran: "Dosen · Strategi bisnis", slot: 0 },
    { nama: "Mentor Alumni F", bidang: "Business Plan", peran: "Alumni · Founder startup", slot: 1 }
  ],

  executions: [
    { id: "EXE-0005", notebook: "02_routine_scraping", mulai: "2026-12-05 08:00", status: "Success", ditemukan: 84, baru: 21, sukses: 21, gagal: 0 },
    { id: "EXE-0004", notebook: "02_routine_scraping", mulai: "2026-11-28 08:00", status: "Partial", ditemukan: 77, baru: 18, sukses: 16, gagal: 2 },
    { id: "EXE-0003", notebook: "03_keyword_evaluation", mulai: "2026-11-27 09:30", status: "Success", ditemukan: 0, baru: 0, sukses: 0, gagal: 0 },
    { id: "EXE-0002", notebook: "02_routine_scraping", mulai: "2026-11-21 08:00", status: "Success", ditemukan: 69, baru: 15, sukses: 15, gagal: 0 },
    { id: "EXE-0001", notebook: "01_initial_scraping", mulai: "2026-11-14 10:12", status: "Success", ditemukan: 412, baru: 412, sukses: 405, gagal: 7 }
  ],

  keywords: [
    { kata: "business case competition", status: "Aktif", kategori: "Core", relevansi: 0.82 },
    { kata: "lomba business plan", status: "Aktif", kategori: "Core", relevansi: 0.76 },
    { kata: "lomba esai nasional", status: "Aktif", kategori: "Core", relevansi: 0.71 },
    { kata: "karya tulis ilmiah mahasiswa", status: "Aktif", kategori: "Core", relevansi: 0.64 },
    { kata: "lomba mahasiswa", status: "Aktif", kategori: "Discovery", relevansi: 0.31 },
    { kata: "call for paper", status: "Kandidat", kategori: "Discovery", relevansi: null },
    { kata: "student case challenge", status: "Kandidat", kategori: "Discovery", relevansi: null }
  ],

  requests: [
    { id: "REQ-001", tipe: "Mentoring", tim: "Tim Contoh Alpha", lomba: "CMP-000002", catatan: "Butuh review kerangka analisis.", status: "Baru", mentoringSelesai: false },
    { id: "REQ-002", tipe: "Pengajuan Anggaran", tim: "Tim Contoh Beta", lomba: "CMP-000001", catatan: "Biaya pendaftaran dan transport final.", status: "Diperiksa", mentoringSelesai: true },
    { id: "REQ-003", tipe: "Pengajuan Anggaran", tim: "Tim Contoh Gamma", lomba: "CMP-000004", catatan: "Biaya registrasi internasional.", status: "Baru", mentoringSelesai: false },
    { id: "REQ-004", tipe: "Pelaporan Prestasi", tim: "Tim Contoh Delta", lomba: "CMP-000003", catatan: "Juara 2, catatan juri terlampir.", status: "Baru", mentoringSelesai: true }
  ],

  documents: [
    { id: "RPT0001", file: "evaluasi_RPT0001.pdf", status: "Selesai" },
    { id: "RPT0002", file: "evaluasi_RPT0002.pdf", status: "Selesai" },
    { id: "RPT0003", file: "evaluasi_RPT0003.pdf", status: "Selesai" },
    { id: "RPT0004", file: "evaluasi_RPT0004.pdf", status: "Selesai" },
    { id: "RPT0005", file: "evaluasi_RPT0005.pdf", status: "Selesai" },
    { id: "RPT0006", file: "evaluasi_RPT0006.pdf", status: "Selesai" },
    { id: "RPT0007", file: "evaluasi_RPT0007.pdf", status: "Selesai" },
    { id: "RPT0008", file: "evaluasi_RPT0008.pdf", status: "Selesai" },
    { id: "RPT0011", file: "evaluasi_RPT0011_scan.pdf", status: "Proses gagal", catatan: "PDF hasil scan, teks tidak terbaca" },
    { id: "RPT0012", file: "evaluasi_RPT0012.pdf", status: "Belum diproses" }
  ],

  achievements: [
    { tim: "Tim Contoh Beta", lomba: "Lomba Rencana Bisnis Nasional 2025", capaian: "Juara 1", jenis: "Business Plan" },
    { tim: "Tim Contoh Epsilon", lomba: "Kompetisi Studi Kasus Konsultan 2025", capaian: "Juara 2", jenis: "Business Case" },
    { tim: "Tim Contoh Zeta", lomba: "Lomba Esai Kebangsaan 2025", capaian: "Juara 3", jenis: "Essay" },
    { tim: "Tim Contoh Eta", lomba: "Simposium Riset Energi Terbarukan 2025", capaian: "Most Aspiring", jenis: "Karya Tulis Ilmiah" }
  ],

  // Pre-test minat: setiap pilihan menambah skor ke satu cabang lomba.
  quiz: [
    { q: "Kegiatan mana yang paling kamu nikmati?", opsi: [["Merancang produk atau usaha baru", "Business Plan"], ["Memecahkan masalah perusahaan dengan data", "Business Case"], ["Menulis opini dan gagasan", "Essay"], ["Meneliti dan menguji hipotesis", "Karya Tulis Ilmiah"]] },
    { q: "Dalam tim, kamu biasanya berperan sebagai…", opsi: [["Penggagas ide dan pitching", "Business Plan"], ["Analis angka dan strategi", "Business Case"], ["Penulis dan penyunting", "Essay"], ["Pengumpul dan pengolah data", "Karya Tulis Ilmiah"]] },
    { q: "Format kerja yang kamu suka:", opsi: [["Proyek beberapa minggu sampai demo", "Business Plan"], ["Sprint 24–72 jam yang intens", "Business Case"], ["Kerja mandiri dengan tenggat jelas", "Essay"], ["Riset bertahap dengan metodologi", "Karya Tulis Ilmiah"]] },
    { q: "Hasil akhir yang paling ingin kamu banggakan:", opsi: [["Bisnis yang bisa benar-benar jalan", "Business Plan"], ["Rekomendasi yang dipakai perusahaan", "Business Case"], ["Tulisan yang dibaca banyak orang", "Essay"], ["Temuan yang bisa dipublikasikan", "Karya Tulis Ilmiah"]] }
  ]
};
