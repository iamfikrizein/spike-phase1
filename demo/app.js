// SPIKE demo statis: tampilan Mahasiswa dan Staff dari satu halaman, tanpa server.
// Perubahan (kurasi, formulir, status dokumen) disimpan di localStorage browser ini saja.
(function () {
  "use strict";

  const SEED = window.SPIKE_DATA;
  const RAG_API_URL = ((window.SPIKE_CONFIG && window.SPIKE_CONFIG.ragApiUrl) || "").replace(/\/+$/, "");
  const RAG_TIMEOUT_MS = 30000;
  const STORE_KEY = "spike-demo-v1";
  const DAY = 86400000;

  // Tanggal data disusun per 7 Des 2026. Kalau demo dibuka belakangan, semua tanggal
  // digeser maju supaya hitung mundur deadline tetap masuk akal saat pameran.
  const BASE_DATE = new Date("2026-12-07T00:00:00");
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const shiftDays = Math.max(0, Math.round((today - BASE_DATE) / DAY));
  const shift = (iso) => {
    const d = new Date(iso + "T00:00:00");
    d.setDate(d.getDate() + shiftDays);
    return d.toISOString().slice(0, 10);
  };

  function freshDb() {
    const db = JSON.parse(JSON.stringify(SEED));
    db.competitions.forEach((c) => { c.regStart = shift(c.regStart); c.deadline = shift(c.deadline); });
    return { competitions: db.competitions, requests: db.requests, documents: db.documents, keywords: db.keywords };
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) { const db = JSON.parse(raw); if (db.shiftDays === shiftDays) return db; }
    } catch (e) { /* storage tidak tersedia: pakai data awal */ }
    const db = freshDb(); db.shiftDays = shiftDays; return db;
  }
  function saveDb() { try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch (e) { /* abaikan */ } }

  let db = loadDb();

  const state = {
    role: "mahasiswa",
    view: "beranda",
    filter: { q: "", jenis: "", skala: "" },
    chat: [],
    chatBusy: false,
    quiz: { step: 0, scores: {} },
    form: "mentoring",
    budgetWarn: false
  };

  const TABS = {
    mahasiswa: [["beranda", "Beranda"], ["katalog", "Katalog Lomba"], ["chatbot", "Tanya Pengalaman"], ["pretest", "Pre-test Minat"], ["layanan", "Layanan"], ["prestasi", "Prestasi"]],
    staff: [["dashboard", "Dashboard"], ["kurasi", "Kurasi Lomba"], ["scraping", "Monitoring Scraping"], ["antrian", "Antrian Layanan"], ["dokumen", "Dokumen RAG"], ["mentor", "Mentor"]]
  };

  // ---------- util ----------
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const fmt = (iso) => { const d = new Date(iso + "T00:00:00"); return d.getDate() + " " + BULAN[d.getMonth()] + " " + d.getFullYear(); };
  const daysLeft = (iso) => Math.round((new Date(iso + "T00:00:00") - today) / DAY);
  const typeClass = (j) => ({ "Business Plan": "t-bp", "Business Case": "t-bc", "Essay": "t-es", "Karya Tulis Ilmiah": "t-kti" }[j] || "");
  const statusClass = (s) => (/^(Valid|Selesai|Disetujui|Success|Aktif)$/.test(s) ? "s-ok" : /^(Tidak Valid|Proses gagal|Ditolak|Failed)$/.test(s) ? "s-bad" : "s-warn");
  const tag = (text, cls) => `<span class="tag ${cls || ""}">${esc(text)}</span>`;
  const compById = (id) => db.competitions.find((c) => c.id === id);

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function countdown(c) {
    const n = daysLeft(c.deadline);
    if (n < 0) return `<span class="countdown muted">Pendaftaran ditutup</span>`;
    if (n === 0) return `<span class="countdown urgent">Deadline hari ini</span>`;
    return `<span class="countdown ${n <= 7 ? "urgent" : ""}">${n} hari lagi</span>`;
  }

  function compCard(c) {
    return `<article class="card comp">
      <div class="meta">${tag(c.jenis, typeClass(c.jenis))}${tag(c.skala)}${tag("Grade " + c.grade)}</div>
      <h3>${esc(c.nama)}</h3>
      <p class="small muted">${esc(c.penyelenggara)} · ${esc(c.pelaksanaan)}${c.tempat !== "-" ? " · " + esc(c.tempat) : ""}</p>
      <div class="row between"><span class="small">Deadline <b>${fmt(c.deadline)}</b></span>${countdown(c)}</div>
      <div class="row"><button class="btn sm" data-action="ask-mentoring" data-id="${c.id}">Minta mentoring</button></div>
    </article>`;
  }

  const activeComps = () => db.competitions.filter((c) => c.status === "Valid" && daysLeft(c.deadline) >= 0).sort((a, b) => a.deadline.localeCompare(b.deadline));

  // ---------- simulasi RAG ----------
  // Retrieval sederhana berbasis kata kunci atas potongan laporan evaluasi, lalu jawaban
  // disusun dari potongan teratas beserta sitasi [S1], [S2], … seperti rancangan SPIKE-RAG.
  const STOP = new Set("yang dan di ke dari untuk dengan apa apakah bagaimana gimana cara ada itu ini atau saja juga kalau jika agar saat pada dalam tim kami kamu saya aku sih dong ya lomba kompetisi".split(" "));
  const SYN = { bp: "business plan", bc: "business case", kti: "karya tulis ilmiah", esai: "essay", pitching: "pitch", presentasi: "pitch", salah: "kesalahan", gagal: "kesalahan", kelemahan: "kesalahan", kurang: "kesalahan", tips: "saran", persiapan: "saran", keuangan: "proyeksi", juri: "juri", referensi: "referensi", data: "data", waktu: "waktu", jadwal: "jadwal" };
  const tokens = (s) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => SYN[w] || w);

  function retrieve(question) {
    const q = tokens(question);
    const typeHit = /business plan|\bbp\b|bisnis/i.test(question) ? "Business Plan" : /business case|\bbc\b|studi kasus|kasus/i.test(question) ? "Business Case" : /esai|essay/i.test(question) ? "Essay" : /kti|karya tulis|ilmiah|penelitian|riset/i.test(question) ? "Karya Tulis Ilmiah" : null;
    const hits = [];
    SEED.reports.forEach((r) => r.chunks.forEach((ch) => {
      const text = (ch.teks + " " + ch.bagian).toLowerCase();
      let score = 0;
      q.forEach((w) => { if (text.includes(w)) score += 1; });
      if (/kesalahan|evaluasi/.test(q.join(" ")) && ch.bagian === "Evaluasi Tim") score += 1;
      if (/saran/.test(q.join(" ")) && ch.bagian === "Saran Pengembangan") score += 1;
      if (typeHit) score = r.jenis === typeHit ? score + 2 : score - 3;
      if (score > 0) hits.push({ r, ch, score });
    }));
    hits.sort((a, b) => b.score - a.score);
    const perReport = {};
    return hits.filter((h) => (perReport[h.r.id] = (perReport[h.r.id] || 0) + 1) <= 2).slice(0, 3);
  }

  function answer(question) {
    if (/\b\d{8,14}\b|@[a-z0-9-]+\.|(\+62|08)\d{8,}/i.test(question)) {
      return { text: "Pertanyaan berisi data pribadi (NIM, email, atau nomor HP). Demi privasi, data itu tidak diproses. Coba tanyakan tanpa data pribadi.", sources: [] };
    }
    const hits = retrieve(question);
    if (!hits.length) {
      return { text: "Belum ada laporan evaluasi yang relevan dengan pertanyaan ini. Coba tanyakan tentang Business Plan, Business Case, Esai, atau KTI, misalnya kesalahan umum atau tips persiapan.", sources: [] };
    }
    const lines = hits.map((h, i) => "• " + h.ch.teks + " [S" + (i + 1) + "]");
    return { text: "Berdasarkan laporan evaluasi lomba terdahulu:\n\n" + lines.join("\n\n"), sources: hits };
  }

  const renderMsg = (m) => {
    if (m.role === "user") return `<div class="msg user">${esc(m.text)}</div>`;
    const html = esc(m.text).replace(/\[S(\d+)\]/g, '<span class="cite">S$1</span>');
    return `<div class="msg bot">${html}${m.note ? `<div class="small muted" style="margin-top:8px">${esc(m.note)}</div>` : ""}</div>`;
  };

  // Jawaban dari SPIKE RAG API; sumbernya diubah ke bentuk yang sama dengan simulasi.
  async function answerFromApi(question) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), RAG_TIMEOUT_MS);
    try {
      const res = await fetch(RAG_API_URL + "/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal: ctrl.signal
      });
      if (res.status === 429) return { text: "Terlalu banyak pertanyaan dalam waktu singkat. Coba lagi sebentar lagi.", sources: [] };
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const note = { llm: "Dijawab oleh RAG · " + (data.model || "LLM"), retrieval: "RAG tanpa LLM · kutipan langsung dari laporan" }[data.mode] || "";
      return {
        text: data.answer,
        note,
        sources: (data.sources || []).map((s) => ({ label: s.label, r: { id: s.report_id, nama: s.nama, capaian: s.capaian, jenis: s.jenis }, ch: { bagian: s.bagian } }))
      };
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- tampilan mahasiswa ----------
  const views = {};

  views.beranda = () => {
    const comps = activeComps();
    return `<div class="stack">
      <section class="hero">
        <h1>Siap ikut lomba? SPIKE mendampingi dari awal sampai apresiasi.</h1>
        <p class="lead">Temukan lomba Business Plan, Business Case, Esai, dan KTI, belajar dari evaluasi tim sebelumnya, lalu ajukan mentoring dan dukungan anggaran.</p>
        <div class="row"><button class="btn light" data-go="katalog">Lihat katalog lomba</button><button class="btn ghost" data-go="chatbot">Tanya pengalaman tim lain</button></div>
      </section>
      <section class="kpis">
        <div class="card kpi"><b>${comps.length}</b><span>Lomba aktif terkurasi</span></div>
        <div class="card kpi"><b>${SEED.reports.length}</b><span>Laporan evaluasi untuk dipelajari</span></div>
        <div class="card kpi"><b>${SEED.mentors.length}</b><span>Mentor alumni &amp; dosen</span></div>
        <div class="card kpi"><b>${SEED.achievements.length}</b><span>Prestasi tahun ini</span></div>
      </section>
      <section class="stack">
        <div class="row between"><h2>Deadline terdekat</h2><button class="btn sm" data-go="katalog">Semua lomba</button></div>
        <div class="grid">${comps.slice(0, 3).map(compCard).join("")}</div>
      </section>
      <section class="card stack">
        <h2>Alur layanan SPIKE</h2>
        <p class="muted">Informasi lomba → persiapan &amp; mentoring → pengajuan anggaran → partisipasi → pelaporan &amp; evaluasi → knowledge warehouse.</p>
        <div class="row"><a class="btn sm" href="../flowchart.html">Lihat flowchart lengkap</a><button class="btn sm" data-go="pretest">Belum tahu cabang lomba? Ikuti pre-test</button></div>
      </section>
    </div>`;
  };

  views.katalog = () => {
    const f = state.filter;
    const list = activeComps().filter((c) =>
      (!f.jenis || c.jenis === f.jenis) && (!f.skala || c.skala === f.skala) &&
      (!f.q || (c.nama + " " + c.penyelenggara).toLowerCase().includes(f.q.toLowerCase())));
    const opt = (v, cur) => `<option ${v === cur ? "selected" : ""}>${v}</option>`;
    return `<div class="stack">
      <div><h1>Katalog Lomba</h1><p class="muted">Dikumpulkan otomatis dari Instagram, lalu diperiksa staff SPIKE sebelum tampil di sini.</p></div>
      <div class="filters card tight">
        <div class="field" style="flex:2 1 240px"><label for="f-q">Cari</label><input id="f-q" type="search" data-filter="q" value="${esc(f.q)}" placeholder="Nama lomba atau penyelenggara"></div>
        <div class="field"><label for="f-jenis">Cabang</label><select id="f-jenis" data-filter="jenis"><option value="">Semua cabang</option>${["Business Plan", "Business Case", "Essay", "Karya Tulis Ilmiah"].map((v) => opt(v, f.jenis)).join("")}</select></div>
        <div class="field"><label for="f-skala">Skala</label><select id="f-skala" data-filter="skala"><option value="">Semua skala</option>${["Nasional", "Internasional"].map((v) => opt(v, f.skala)).join("")}</select></div>
      </div>
      <p class="small muted">${list.length} lomba ditemukan</p>
      <div class="grid">${list.map(compCard).join("") || `<p class="muted">Tidak ada lomba yang cocok dengan filter.</p>`}</div>
    </div>`;
  };

  views.chatbot = () => {
    const last = [...state.chat].reverse().find((m) => m.role === "bot");
    const sources = last && last.sources ? last.sources : [];
    const examples = ["Apa kesalahan umum tim Business Case?", "Tips persiapan pitching Business Plan", "Bagaimana menulis esai yang disukai juri?", "Kendala tim KTI apa saja?"];
    return `<div class="stack">
      <div class="stack" style="gap:8px"><h1>Tanya Pengalaman</h1><p class="muted">Jawaban disusun dari laporan evaluasi tim SPIKE sebelumnya, lengkap dengan sumbernya. Data pribadi peserta tidak ikut diproses.</p>
        <div>${RAG_API_URL ? tag("Terhubung ke SPIKE RAG API", "s-ok") : tag("Mode simulasi (tanpa server)", "s-warn")}</div></div>
      <div class="chat">
        <section class="card" aria-label="Percakapan">
          <div class="chat-log" id="chat-log">
            ${state.chat.length ? state.chat.map(renderMsg).join("") : `<div class="msg bot">Halo! Tanyakan apa saja tentang pengalaman lomba tim sebelumnya. Contoh pertanyaan ada di bawah.</div>`}
          </div>
          <div class="chips" style="margin-top:12px">${examples.map((e) => `<button class="chip" data-action="ask" data-q="${esc(e)}">${esc(e)}</button>`).join("")}</div>
          <form class="chat-form" data-form="chat">
            <label for="chat-in" class="small muted" style="position:absolute;left:-9999px">Pertanyaan</label>
            <input id="chat-in" type="text" maxlength="1000" placeholder="Tulis pertanyaanmu…" autocomplete="off">
            <button class="btn primary" type="submit" ${state.chatBusy ? "disabled" : ""}>${state.chatBusy ? "Mencari…" : "Kirim"}</button>
          </form>
        </section>
        <aside class="card stack" aria-label="Sumber jawaban">
          <h3>Sumber jawaban</h3>
          ${sources.length ? sources.map((h, i) => `<div class="source"><b><span class="cite">${esc(h.label || "S" + (i + 1))}</span> ${esc(h.r.id)} · ${esc(h.ch.bagian)}</b><span>${esc(h.r.nama)}</span><span class="muted">${esc(h.r.capaian)} · ${esc(h.r.jenis)}</span></div>`).join("") : `<p class="small muted">Sumber dari laporan evaluasi akan muncul di sini setelah kamu bertanya.</p>`}
        </aside>
      </div>
    </div>`;
  };

  views.pretest = () => {
    const qz = state.quiz, total = SEED.quiz.length;
    if (qz.step >= total) {
      const ranked = Object.entries(qz.scores).sort((a, b) => b[1] - a[1]);
      const top = ranked[0][0];
      const recs = activeComps().filter((c) => c.jenis === top).slice(0, 3);
      const mentors = SEED.mentors.filter((m) => m.bidang === top);
      return `<div class="stack">
        <div><h1>Hasil Pre-test</h1><p class="muted">Cabang yang paling cocok denganmu:</p></div>
        <section class="card stack"><div>${tag(top, typeClass(top))}</div><h2>${esc(top)}</h2>
          <p class="muted">Skor: ${ranked.map(([k, v]) => esc(k) + " " + v).join(" · ")}</p>
          <div class="row"><button class="btn" data-action="quiz-reset">Ulangi pre-test</button><button class="btn primary" data-action="join-match" data-jenis="${esc(top)}">Daftar team matchmaking</button></div>
        </section>
        <h2>Lomba yang direkomendasikan</h2>
        <div class="grid">${recs.map(compCard).join("") || `<p class="muted">Belum ada lomba aktif di cabang ini.</p>`}</div>
        <h2>Mentor di bidang ini</h2>
        <div class="grid">${mentors.map((m) => `<div class="card tight"><h3>${esc(m.nama)}</h3><p class="small muted">${esc(m.peran)}</p></div>`).join("")}</div>
      </div>`;
    }
    const item = SEED.quiz[qz.step];
    return `<div class="stack" style="max-width:720px">
      <div><h1>Pre-test Minat</h1><p class="muted">Empat pertanyaan singkat untuk menentukan cabang lomba yang cocok, sebagai dasar team matchmaking.</p></div>
      <div class="progress" aria-hidden="true"><i style="width:${(qz.step / total) * 100}%"></i></div>
      <section class="card stack"><p class="small muted">Pertanyaan ${qz.step + 1} dari ${total}</p><h2>${esc(item.q)}</h2>
        <div class="stack" style="gap:8px">${item.opsi.map(([label, jenis]) => `<button class="quiz-opt" data-action="quiz" data-jenis="${esc(jenis)}">${esc(label)}</button>`).join("")}</div>
      </section>
    </div>`;
  };

  views.layanan = () => {
    const comps = activeComps();
    const compSelect = `<div class="field"><label for="l-lomba">Lomba</label><select id="l-lomba" name="lomba" required>${comps.map((c) => `<option value="${c.id}" ${state.prefill === c.id ? "selected" : ""}>${esc(c.nama)}</option>`).join("")}</select></div>`;
    const teamField = `<div class="field"><label for="l-tim">Nama tim</label><input id="l-tim" name="tim" type="text" required placeholder="Contoh: Tim Garuda"></div>`;
    const forms = {
      mentoring: `<p class="muted">Ajukan pendampingan. SPIKE akan mencocokkan tim dengan mentor alumni atau dosen sesuai cabang lomba.</p>
        <div class="row" style="align-items:flex-start">${teamField}${compSelect}</div>
        <div class="field"><label for="l-cat">Yang ingin dibahas</label><textarea id="l-cat" name="catatan" required placeholder="Misalnya: review proposal, latihan pitching"></textarea></div>`,
      anggaran: `<div class="alert info"><b>Ketentuan 1.</b> Pengajuan anggaran mensyaratkan tim sudah menjalani mentoring dan menerima feedback. Persetujuan tetap mengikuti kebijakan fakultas.</div>
        <div class="row" style="align-items:flex-start">${teamField}${compSelect}</div>
        <div class="field"><label for="l-cat">Rincian kebutuhan dana</label><textarea id="l-cat" name="catatan" required placeholder="Misalnya: biaya registrasi, transport final"></textarea></div>
        <label class="check"><input type="checkbox" name="mentoring"> Tim kami sudah mentoring dan menerima feedback</label>
        ${state.budgetWarn ? `<div class="alert warn" role="alert">Selesaikan mentoring dulu sebelum mengajukan anggaran. <button type="button" class="btn sm" data-form-tab="mentoring">Ajukan mentoring</button></div>` : ""}`,
      pelaporan: `<div class="alert info"><b>Ketentuan 2.</b> Laporan wajib disertai evaluasi: catatan juri, atau evaluasi internal tim (kekuatan, kekurangan, perbaikan).</div>
        <div class="row" style="align-items:flex-start">${teamField}${compSelect}</div>
        <div class="field"><label for="l-hasil">Capaian</label><select id="l-hasil" name="capaian"><option>Juara 1</option><option>Juara 2</option><option>Juara 3</option><option>Juara Harapan</option><option>Finalis</option><option>Belum lolos</option></select></div>
        <div class="field"><label for="l-cat">Evaluasi (catatan juri atau evaluasi internal)</label><textarea id="l-cat" name="catatan" required minlength="20" placeholder="Kekuatan karya, kekurangan, dan perbaikan yang perlu dilakukan"></textarea></div>`
    };
    const labels = [["mentoring", "Minta mentoring"], ["anggaran", "Pengajuan anggaran"], ["pelaporan", "Pelaporan prestasi"]];
    return `<div class="stack" style="max-width:820px">
      <div><h1>Layanan SPIKE</h1><p class="muted">Formulir demo. Kiriman langsung muncul di tampilan Staff › Antrian Layanan.</p></div>
      <div class="seg" role="group" aria-label="Jenis layanan">${labels.map(([k, l]) => `<button type="button" data-form-tab="${k}" aria-pressed="${state.form === k}">${l}</button>`).join("")}</div>
      <form class="card stack" data-form="layanan">${forms[state.form]}<div class="row"><button class="btn primary" type="submit">Kirim</button></div></form>
    </div>`;
  };

  views.prestasi = () => `<div class="stack">
      <div><h1>Prestasi Mahasiswa</h1><p class="muted">Apresiasi untuk tim yang telah berlaga. Evaluasi mereka menjadi bahan belajar di Tanya Pengalaman.</p></div>
      <div class="grid">${SEED.achievements.map((a) => `<article class="card comp"><div class="meta">${tag(a.capaian, "s-ok")}${tag(a.jenis, typeClass(a.jenis))}</div><h3>${esc(a.tim)}</h3><p class="small muted">${esc(a.lomba)}</p></article>`).join("")}</div>
    </div>`;

  // ---------- tampilan staff ----------
  views.dashboard = () => {
    const pending = db.competitions.filter((c) => c.status === "Belum Diperiksa").length;
    const reqNew = db.requests.filter((r) => r.status === "Baru").length;
    const docsDone = db.documents.filter((d) => d.status === "Selesai").length;
    const lastRun = SEED.executions[0];
    return `<div class="stack">
      <div><h1>Dashboard Staff</h1><p class="muted">Ringkasan pekerjaan SPIKE minggu ini.</p></div>
      <section class="kpis">
        <button class="card kpi" style="text-align:left;cursor:pointer" data-go="kurasi"><b>${pending}</b><span>Lomba menunggu kurasi</span></button>
        <button class="card kpi" style="text-align:left;cursor:pointer" data-go="antrian"><b>${reqNew}</b><span>Permintaan layanan baru</span></button>
        <button class="card kpi" style="text-align:left;cursor:pointer" data-go="dokumen"><b>${docsDone}/${db.documents.length}</b><span>Dokumen RAG terindeks</span></button>
        <button class="card kpi" style="text-align:left;cursor:pointer" data-go="scraping"><b>${lastRun.baru}</b><span>Post baru di scraping terakhir</span></button>
      </section>
      <section class="card stack">
        <div class="row between"><h2>Progress inisiasi Phase 1</h2><a class="btn sm" href="../gantt.html">Buka Gantt chart</a></div>
        <p class="muted">Fase berjalan: Kampanye konten &amp; rekrutmen. Milestone berikutnya: layanan SPIKE dibuka.</p>
      </section>
      <section class="card stack">
        <div class="row between"><h2>Demo pameran</h2><button class="btn sm no" data-action="reset">Reset data demo</button></div>
        <p class="small muted">Mengembalikan kurasi, formulir, dan status dokumen ke kondisi awal. Berguna sebelum pengunjung berikutnya mencoba.</p>
      </section>
    </div>`;
  };

  views.kurasi = () => {
    const rows = [...db.competitions].sort((a, b) => (a.status === "Belum Diperiksa" ? -1 : 1) - (b.status === "Belum Diperiksa" ? -1 : 1));
    return `<div class="stack">
      <div><h1>Kurasi Lomba</h1><p class="muted">Hasil ekstraksi Gemini dari postingan Instagram. Hanya lomba berstatus Valid yang tampil di katalog mahasiswa.</p></div>
      <div class="table-wrap"><table><thead><tr><th>ID</th><th>Lomba</th><th>Cabang</th><th>Deadline</th><th>Sumber</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
      ${rows.map((c) => `<tr><td class="small">${c.id}</td><td><b>${esc(c.nama)}</b><br><span class="small muted">${esc(c.penyelenggara)}</span></td><td>${tag(c.jenis, typeClass(c.jenis))}</td><td class="small">${fmt(c.deadline)}</td><td class="small muted">${esc(c.sumber)}</td><td>${tag(c.status, statusClass(c.status))}</td>
        <td><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm ok" data-action="curate" data-id="${c.id}" data-val="Valid" aria-label="Tandai ${esc(c.nama)} valid">Valid</button><button class="btn sm no" data-action="curate" data-id="${c.id}" data-val="Tidak Valid" aria-label="Tandai ${esc(c.nama)} tidak valid">Tolak</button></div></td></tr>`).join("")}
      </tbody></table></div>
    </div>`;
  };

  views.scraping = () => {
    const ex = SEED.executions;
    return `<div class="stack">
      <div><h1>Monitoring Scraping</h1><p class="muted">Riwayat eksekusi notebook Colab dan performa kata kunci pencarian Instagram.</p></div>
      <section class="kpis">
        <div class="card kpi"><b>${ex.reduce((s, e) => s + e.baru, 0)}</b><span>Total post tersimpan</span></div>
        <div class="card kpi"><b>${db.competitions.length}</b><span>Lomba terekstraksi</span></div>
        <div class="card kpi"><b>${ex.filter((e) => e.status === "Success").length}/${ex.length}</b><span>Eksekusi sukses</span></div>
        <div class="card kpi"><b>${db.keywords.filter((k) => k.status === "Kandidat").length}</b><span>Kandidat kata kunci</span></div>
      </section>
      <h2>Riwayat eksekusi</h2>
      <div class="table-wrap"><table><thead><tr><th>ID</th><th>Notebook</th><th>Mulai</th><th>Status</th><th>Ditemukan</th><th>Baru</th><th>Diproses</th><th>Gagal</th></tr></thead><tbody>
      ${ex.map((e) => `<tr><td class="small">${e.id}</td><td class="small">${esc(e.notebook)}</td><td class="small">${esc(e.mulai)}</td><td>${tag(e.status, statusClass(e.status))}</td><td>${e.ditemukan}</td><td>${e.baru}</td><td>${e.sukses}</td><td>${e.gagal}</td></tr>`).join("")}
      </tbody></table></div>
      <h2>Kata kunci pencarian</h2>
      <div class="table-wrap"><table><thead><tr><th>Kata kunci</th><th>Kategori</th><th>Relevance rate</th><th>Status</th><th>Aksi</th></tr></thead><tbody>
      ${db.keywords.map((k, i) => `<tr><td><b>${esc(k.kata)}</b></td><td class="small">${esc(k.kategori)}</td><td>${k.relevansi == null ? `<span class="small muted">Menunggu evaluasi</span>` : `<div class="row" style="gap:8px;flex-wrap:nowrap"><div class="bar" style="width:100px"><i style="width:${k.relevansi * 100}%"></i></div><span class="small">${Math.round(k.relevansi * 100)}%</span></div>`}</td><td>${tag(k.status, statusClass(k.status))}</td><td>${k.status === "Kandidat" ? `<button class="btn sm" data-action="kw-activate" data-i="${i}">Aktifkan</button>` : ""}</td></tr>`).join("")}
      </tbody></table></div>
    </div>`;
  };

  views.antrian = () => {
    const STATUSES = ["Baru", "Diperiksa", "Disetujui", "Ditolak"];
    const list = [...db.requests].reverse();
    return `<div class="stack">
      <div><h1>Antrian Layanan</h1><p class="muted">Permintaan mentoring, pengajuan anggaran, dan pelaporan prestasi dari mahasiswa.</p></div>
      <div class="table-wrap"><table><thead><tr><th>ID</th><th>Layanan</th><th>Tim &amp; lomba</th><th>Catatan</th><th>Syarat</th><th>Status</th></tr></thead><tbody>
      ${list.map((r) => {
        const c = compById(r.lomba);
        const syarat = r.tipe === "Pengajuan Anggaran" ? (r.mentoringSelesai ? tag("Mentoring selesai", "s-ok") : tag("Belum mentoring", "s-bad")) : r.tipe === "Pelaporan Prestasi" ? tag("Evaluasi terlampir", "s-ok") : `<span class="small muted">-</span>`;
        return `<tr><td class="small">${esc(r.id)}</td><td><b>${esc(r.tipe)}</b></td><td>${esc(r.tim)}<br><span class="small muted">${esc(c ? c.nama : r.lomba)}</span></td><td class="small">${esc(r.catatan)}</td><td>${syarat}</td>
          <td><label class="small muted" for="st-${esc(r.id)}" style="position:absolute;left:-9999px">Status ${esc(r.id)}</label><select id="st-${esc(r.id)}" data-action="req-status" data-id="${esc(r.id)}" style="min-width:130px">${STATUSES.map((s) => `<option ${s === r.status ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`;
      }).join("")}
      </tbody></table></div>
    </div>`;
  };

  views.dokumen = () => `<div class="stack">
      <div class="row between"><div><h1>Dokumen RAG</h1><p class="muted">Laporan evaluasi PDF yang menjadi pengetahuan chatbot Tanya Pengalaman.</p></div>
        <label class="btn primary" for="upload">Unggah PDF evaluasi</label><input id="upload" type="file" accept="application/pdf" data-action="upload" style="position:absolute;left:-9999px"></div>
      <div class="alert info">Saat diproses: teks diekstrak per bagian (ringkasan, evaluasi tim, saran), data pribadi disamarkan, lalu dipotong dan diubah jadi embedding Gemini untuk pencarian.</div>
      <div class="table-wrap"><table><thead><tr><th>Report ID</th><th>File</th><th>Status RAG</th><th>Catatan</th><th>Aksi</th></tr></thead><tbody>
      ${db.documents.map((d, i) => `<tr><td class="small">${esc(d.id)}</td><td>${esc(d.file)}</td><td>${tag(d.status, statusClass(d.status))}</td><td class="small muted">${esc(d.catatan || "")}</td><td>${d.status !== "Selesai" ? `<button class="btn sm" data-action="process" data-i="${i}">${d.status === "Belum diproses" ? "Proses" : "Proses ulang"}</button>` : ""}</td></tr>`).join("")}
      </tbody></table></div>
    </div>`;

  views.mentor = () => `<div class="stack">
      <div><h1>Database Mentor</h1><p class="muted">Alumni dan dosen yang siap mendampingi, dengan slot tim yang masih tersedia.</p></div>
      <div class="grid">${SEED.mentors.map((m) => `<article class="card comp"><div class="meta">${tag(m.bidang, typeClass(m.bidang))}${tag(m.slot ? m.slot + " slot tersedia" : "Penuh", m.slot ? "s-ok" : "s-bad")}</div><h3>${esc(m.nama)}</h3><p class="small muted">${esc(m.peran)}</p></article>`).join("")}</div>
    </div>`;

  // ---------- render & event ----------
  function render(focusMain) {
    document.querySelectorAll("[data-role]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.role === state.role)));
    $("#tabs").innerHTML = TABS[state.role].map(([k, l]) => `<button type="button" data-go="${k}" ${k === state.view ? 'aria-current="page"' : ""}>${l}</button>`).join("");
    $("#app").innerHTML = views[state.view]();
    const log = $("#chat-log"); if (log) log.scrollTop = log.scrollHeight;
    if (focusMain) $("#app").focus({ preventScroll: true });
  }

  function go(view) { state.view = view; render(true); window.scrollTo(0, 0); }

  function nextReqId() { return "REQ-" + String(db.requests.length + 1).padStart(3, "0"); }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, [data-go]");
    if (!t) return;
    if (t.dataset.role) { state.role = t.dataset.role; state.view = TABS[state.role][0][0]; render(true); return; }
    if (t.dataset.go) { go(t.dataset.go); return; }
    if (t.dataset.formTab) { state.form = t.dataset.formTab; state.budgetWarn = false; render(); return; }
    const a = t.dataset.action;
    if (a === "ask-mentoring") { state.role = "mahasiswa"; state.form = "mentoring"; state.prefill = t.dataset.id; go("layanan"); }
    else if (a === "ask") { ask(t.dataset.q); }
    else if (a === "quiz") { const j = t.dataset.jenis; state.quiz.scores[j] = (state.quiz.scores[j] || 0) + 1; state.quiz.step++; render(); }
    else if (a === "quiz-reset") { state.quiz = { step: 0, scores: {} }; render(); }
    else if (a === "join-match") {
      db.requests.push({ id: nextReqId(), tipe: "Team Matchmaking", tim: "Peserta pre-test", lomba: "-", catatan: "Minat utama: " + t.dataset.jenis, status: "Baru", mentoringSelesai: false });
      saveDb(); toast("Terdaftar di team matchmaking. Lihat di Staff › Antrian Layanan.");
    }
    else if (a === "curate") { const c = compById(t.dataset.id); c.status = t.dataset.val; saveDb(); render(); toast(c.nama + " ditandai " + c.status + "."); }
    else if (a === "kw-activate") { db.keywords[+t.dataset.i].status = "Aktif"; saveDb(); render(); toast("Kata kunci diaktifkan untuk scraping berikutnya."); }
    else if (a === "process") {
      const d = db.documents[+t.dataset.i];
      d.status = "Belum diproses"; d.catatan = "Sedang diproses…"; render();
      setTimeout(() => {
        if (/scan/i.test(d.file)) { d.status = "Proses gagal"; d.catatan = "PDF hasil scan, perlu OCR sebelum bisa diindeks"; }
        else { d.status = "Selesai"; d.catatan = "Terindeks (embedding Gemini)"; }
        saveDb(); if (state.view === "dokumen") render();
      }, 1200);
    }
    else if (a === "reset") { db = freshDb(); db.shiftDays = shiftDays; saveDb(); state.chat = []; state.quiz = { step: 0, scores: {} }; render(); toast("Data demo dikembalikan ke kondisi awal."); }
  });

  document.addEventListener("input", (e) => {
    const k = e.target.dataset.filter;
    if (!k) return;
    state.filter[k] = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const el = document.querySelector(`[data-filter="${k}"]`);
    el.focus(); if (pos != null && el.setSelectionRange) el.setSelectionRange(pos, pos);
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.action === "req-status") {
      const r = db.requests.find((x) => x.id === t.dataset.id); r.status = t.value; saveDb(); toast(r.id + " → " + r.status);
    } else if (t.dataset.action === "upload" && t.files && t.files[0]) {
      const n = db.documents.length + 1;
      db.documents.push({ id: "RPT" + String(n + 10).padStart(4, "0"), file: t.files[0].name, status: "Belum diproses", catatan: "Diunggah dari demo (tidak dikirim ke server)" });
      saveDb(); render(); toast("PDF ditambahkan ke antrian pemrosesan.");
    }
  });

  document.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    if (f.dataset.form === "chat") { const inp = f.querySelector("input"); ask(inp.value); return; }
    if (f.dataset.form === "layanan") {
      const fd = new FormData(f);
      if (state.form === "anggaran" && !fd.get("mentoring")) { state.budgetWarn = true; render(); return; }
      const tipe = { mentoring: "Mentoring", anggaran: "Pengajuan Anggaran", pelaporan: "Pelaporan Prestasi" }[state.form];
      const catatan = state.form === "pelaporan" ? fd.get("capaian") + ". " + fd.get("catatan") : fd.get("catatan");
      db.requests.push({ id: nextReqId(), tipe, tim: fd.get("tim"), lomba: fd.get("lomba"), catatan, status: "Baru", mentoringSelesai: state.form !== "mentoring" });
      saveDb(); state.prefill = null; state.budgetWarn = false; f.reset();
      toast(tipe + " terkirim. Coba lihat sebagai Staff › Antrian Layanan.");
    }
  });

  async function ask(q) {
    q = (q || "").trim();
    if (!q || state.chatBusy) return;
    state.chat.push({ role: "user", text: q });
    let a;
    if (RAG_API_URL) {
      const pending = { role: "bot", text: "Mencari di laporan evaluasi…", sources: [] };
      state.chat.push(pending); state.chatBusy = true; render();
      try {
        a = await answerFromApi(q);
      } catch (e) {
        a = answer(q);
        a.note = "Server RAG tidak terjangkau, memakai mode simulasi.";
      }
      state.chat.pop(); state.chatBusy = false;
    } else {
      a = answer(q);
    }
    state.chat.push({ role: "bot", text: a.text, note: a.note, sources: a.sources });
    if (state.view === "chatbot") { render(); const inp = $("#chat-in"); if (inp) inp.focus(); }
  }

  render();
})();
