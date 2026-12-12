# Sprint Plan — Barista & Waiters (Solo Web Mini-Game)

Dokumen ini memecah seluruh fitur dan mekanik dari [GDD barista-waiter-cw.md](./GDD%20barista-waiter-cw.md) ke dalam **5 Sprint** terstruktur sesuai batasan pada [AGENTS.md](./AGENTS.md).

---

## Ringkasan Timeline Sprint

| Sprint | Fase Milestone | Fokus Utama | Target Output |
| :--- | :--- | :--- | :--- |
| **Sprint 1** | Fase 1 (Greybox) | Pondasi, `gameConfig`, State Machine, Antrean Struk | Rangka game 9:16, timer Shift, dan sistem struk berjalan |
| **Sprint 2** | Fase 1 (Greybox) | Mekanik Barista POV & 6 Resep MVP | Seluruh micro-game meracik (*pour, tap, swipe, trash*) selesai |
| **Sprint 3** | Fase 1 (Greybox) | Transisi Estafet, Waiter POV & Sistem Skor | 1 ronde Solo penuh (*greybox*) bisa dimainkan 60 FPS |
| **Sprint 4** | Fase 2 (Art & UI) | Screen Flow, `localStorage`, & Aset 2.5D WebP | Seluruh layar lengkap & visual WebP terpasang rapi |
| **Sprint 5** | Fase 2–3 (Polish & Launch) | Audio, Balancing, Audit < 5 MB, & Playtesting | Build siap rilis, 0 *blocker bug*, kontrol mudah dipahami |

---

## Sprint 1 — Pondasi Proyek, State Machine & Sistem Struk
**Tujuan:** Menyiapkan arsitektur kode yang bersih, responsif di Portrait 9:16, dan seluruh parameter terpusat di `gameConfig`.

* **Setup & Viewport:**
  * Inisialisasi proyek web ringan (HTML5 Canvas / engine pilihan) dengan kunci rasio **Portrait 9:16 Safe Zone**.
  * Konfigurasi *input listener* terpadu (*tap, hold & release, swipe*) tanpa *dual-joystick*.
* **Data-Driven `gameConfig`:**
  * Memisahkan parameter Shift (Pagi/Siang/Malam), durasi dasar (`30s` kesabaran di `0.85x`, `5s` jalan Waiter), target Bintang, rumus skor, *combo*, dan daftar 6 resep menu.
* **State Machine Linear:**
  * Implementasi alur state: `HOME` → `SHIFT_SELECT` → `BARISTA` ↔ `TRANSITION` ↔ `WAITER` → `RESULT`.
  * Logika timer Shift (`120s / 135s / 150s`) dengan penghentian seketika saat `00:00` (tanpa *overtime*).
  * Sistem **Hati Kafe** (Nonaktif di Pagi, 4 di Siang, 3 di Malam) & kondisi *Early Game Over* saat Hati = 0.
* **Sistem Kasir & Antrean Struk:**
  * *Spawner* pesanan sesuai interval Shift (`9s / 7.5s / 6s`).
  * Maksimal **3 slot struk aktif** di layar; tahan *spawn* pesanan baru jika 3 slot penuh.
  * *Timer* kesabaran per struk (`30 detik × 0.85x`); jika habis → pelanggan *walk-out* (`-1` Hati).

**Definition of Done (DoD):** State dapat berpindah mulus, timer & antrean 3 struk berjalan akurat sesuai `gameConfig`.

---

## Sprint 2 — Mekanik Inti Barista POV & Resep Menu
**Tujuan:** Menyelesaikan seluruh *gameplay* meracik minuman di balik meja bar menggunakan aset *placeholder* (*greybox*).

* **Layout Barista POV (9:16):**
  * Top Bar HUD (`12%`), Area Gelas & *Counter* (`63%`), Zona Bahan di *thumb zone* (`25%`).
  * Gelas kerja aktif dengan garis indikator takaran transparan sesuai resep.
* **3 Micro-Game Meracik:**
  * **Tuang Cairan (*Hold & Release*):** Level cairan naik konstan, evaluasi zona *Perfect* (100%), *Good* (70%), dan *Salah/Tumpah* (20%).
  * **Tambah Bahan Padat (*Tap*):** Ketuk es batu, sirup karamel, atau irisan lemon sesuai jumlah struk.
  * **Aduk / Kocok (*Swipe*):** Geser jari 3–4 kali hingga indikator *progress* penuh.
* **Kontrol Pendukung & Validasi Resep:**
  * Tombol **Buang (*Trash*)** untuk mereset gelas saat salah bahan tanpa mengurangi Hati.
  * Mekanik **Swipe Up ke Counter** setelah langkah terakhir selesai untuk memicu transisi ke Waiter.
  * Implementasi **6 Menu MVP** (`americano`, `kopi_susu`, `matcha`, `caramel`, `choco`, `lemon_tea`) + aturan *modifier* **Less Ice** (tap es 1x) dan **Extra Shot** (+10% target espresso).
  * Penalti salah racik fatal (akurasi `< 30%` → `-1` Hati).

**Definition of Done (DoD):** Pemain bisa meracik ke-6 menu dengan variasi catatan khusus, membuang gelas salah, dan mengirim gelas ke *Counter*.

---

## Sprint 3 — Transisi Estafet, Waiter POV & Sistem Skor
**Tujuan:** Menghubungkan Barista ke Waiter sehingga 1 ronde Solo penuh dapat dimainkan dari awal hingga selesai.

* **Transisi Estafet (Opsi B):**
  * Animasi transisi kamera berbalik badan **0.6 detik** dari `BARISTA` → `WAITER` (membawa 1 gelas) dan sebaliknya setelah sampai di meja.
* **Mekanik Waiter POV (3 Jalur):**
  * **Auto-Walk** otomatis menuju meja tujuan (durasi dasar `~5 detik` pada `1.0x`, dipercepat di Siang `1.25x` dan Malam `1.5x`).
  * **Navigasi 3 Jalur (Kiri, Tengah, Kanan):** *Swipe* kiri/kanan atau *tap* sisi kiri/kanan layar.
  * **Balance Meter Berbasis Momentum:** Jarum bergeser saat manuver *zig-zag* mendadak atau kena rintangan, lalu pulih perlahan saat berjalan lurus.
* **3 Rintangan (*Obstacles*):**
  * **Kursi / Meja Kosong:** Diam di 1 jalur → guncangan keras (status turun ke *Sedikit Tumpah*).
  * **Lantai Basah:** Diam di 1 jalur → nampan bergoyang ekstrem selama `1.5 detik`.
  * **Pelanggan Berjalan:** Peringatan ikon panah `1 detik` sebelum menyeberang → tabrakan fatal (**Jatuh**, `-1` Hati, reset *combo*).
* **Sistem Skor, Combo & HUD:**
  * Implementasi rumus: `(Skor Barista + Skor Waiter + Bonus Kecepatan) × Multiplier Combo` (`1.0x` / `1.5x` / `2.0x`).
  * Indikator mini sisa kesabaran struk pada Top Bar saat berada di POV Waiter + tombol **Pause**.

**Definition of Done (DoD):** 1 ronde penuh (Shift Pagi, Siang, Malam) dapat diselesaikan sampai menang/kalah dengan stabil di `60 FPS`.

---

## Sprint 4 — Screen Flow, Penyimpanan Lokal & Integrasi Aset 2.5D
**Tujuan:** Melengkapi seluruh layar antarmuka dan mengganti aset *greybox* dengan grafis *Cozy Modern Cafe 2.5D* berformat WebP.

* **Layar UI/UX Lengkap:**
  * **Splash & Loading Screen:** Logo CW + *progress bar* pemuatan aset.
  * **Home Screen:** Tombol **Mulai Main**, pop-up **Cara Main** (infografis 2 slide), dan tombol **Mute/Unmute**.
  * **Shift Selection:** 3 kartu Shift beserta deskripsi, indikator kesulitan, dan rekor Bintang lokal.
  * **Result Screen:** Animasi Bintang (1–3), rincian akurasi Barista vs Waiter, sistem **Badge Lucu** (mis. *Barista Perfeksionis*, *Pelayan Kilat*, *Raja Tumpah*), tombol **Main Lagi**, dan **Menu Utama**.
* **Penyimpanan Lokal:**
  * Simpan dan muat rekor Bintang tertinggi per Shift menggunakan `localStorage`.
* **Integrasi Aset WebP:**
  * 3 Background (`<= 150 KB` per aset).
  * 17 Barista Props (semua sprite gelas identik `512x512 px` *anchor* tengah bawah, `<= 40 KB` per sprite).
  * 13 Waiter Props, 12 Avatar Pelanggan (3 ekspresi), dan 12 UI/VFX (percikan tumpah, uap/kilau *Perfect*).

**Definition of Done (DoD):** Seluruh layar dan aset visual tampil rapi di berbagai rasio layar HP tanpa distorsi.

---

## Sprint 5 — Audio, Balancing, Optimasi & Playtesting
**Tujuan:** Memoles nuansa kafe lewat audio, memastikan ukuran ringan `< 5 MB`, dan memvalidasi pengalaman pemain baru.

* **Integrasi Audio (MP3/OGG):**
  * 2 BGM (*Cafe Chill Loop* untuk Home/Pagi; *Rush Hour Beat* dengan tempo meningkat di 30 detik terakhir untuk Siang/Malam).
  * 6 SFX (`< 50 KB` per file): *Liquid Pour* (pitch naik), *Ice Clink & Stir*, *Ding! Bell*, *Swipe Whoosh*, *Glass Wobble/Crash*, dan *Perfect Chime & Star Pop*.
  * Pastikan tombol *Mute/Unmute* sinkron di semua layar.
* **Optimasi & Audit Performa:**
  * Verifikasi total *initial load* **< 5 MB** dan *framerate* **60 FPS** di browser Android & iOS.
* **Playtesting & Tuning `gameConfig`:**
  * Uji coba langsung ke perwakilan target audiens (pemula/orang tua dan mahasiswa).
  * Validasi kontrol dipahami dalam 5 detik pertama tanpa penjelasan lisan.
  * Kalibrasi akhir target Bintang (`Pagi: 800/1400/2000`, `Siang: 1200/2100/3000`, `Malam: 1600/2800/4000`) dan perbaikan hingga **0 *blocker bug***.

**Definition of Done (DoD):** Game siap rilis publik dengan *initial load* `< 5 MB`, 0 *blocker bug*, dan target Bintang terkalibrasi.
