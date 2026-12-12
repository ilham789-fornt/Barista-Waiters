# Game Design Document (GDD) — Production Standard

---

## 1. Ringkasan Eksekutif & Batasan Produksi

### 1.1 Elevator Pitch

Mini-game web *First-Person POV* berdurasi 2–3 menit di mana pemain merasakan langsung sensasi meracik kopi di balik meja bar (**Barista**) dan mengantar pesanan melewati keramaian kafe (**Waiter**).

### 1.2 Pilar Desain (*Design Pillars*)

1. **Ramah Semua Umur (Zero Friction):** Kontrol hanya memakai *tap*, *hold*, dan *swipe*. Tidak ada *dual-joystick* atau tutorial panjang; pemain harus paham cara main dalam 5 detik pertama.
2. **Kontras Peran yang Seru:** Barista fokus pada presisi dan memori resep; Waiter fokus pada refleks jalur dan keseimbangan nampan.
3. **Ritme *One-Man Cafe* yang Dinamis:** Memberikan sensasi seru mengelola kafe seorang diri secara bergantian—dari ketenangan meracik di balik bar ke ketegangan mengantar pesanan melewati rintangan.
4. **Ringan di Jaringan Kafe:** Total ukuran *initial load* diupayakan di bawah 5 MB agar cepat terbuka di Wi-Fi kafe atau jaringan 4G standar.

---

## 2. Core Gameplay Loop

### 2.1 Macro Loop (Alur 1 Sesi)

1. Pemain memilih (**Mulai Bermain**) dan **Shift** (Pagi / Siang / Malam).
2. Ronde dimulai (durasi 120–150 detik).
3. Pesanan masuk terus-menerus dari kasir → Barista meracik → Taruh di *Counter* → Waiter mengantar ke meja pelanggan → Skor & *Combo* bertambah.
4. Ronde berakhir saat waktu habis (Menang jika skor mencapai minimal Bintang 1) atau Hati Kafe habis (Kalah).
5. Layar Hasil menampilkan Bintang (1–3), rincian performa, *badge* lucu, dan opsi **Main Lagi**.

### 2.2 Alur Estafet

| Aspek | Spesifikasi |
| :--- | :--- |
| **Mekanisme Peran** | **Estafet 1-Pesanan:** Pemain mulai sebagai Barista → setelah 1 pesanan selesai dan ditaruh di *Counter*, kamera otomatis bertransisi (animasi berbalik badan 0.6 detik) ke POV Waiter → setelah pesanan sampai di meja, kamera kembali ke Barista (0.6 detik). |
| **Timer Pesanan** | *Timer* kesabaran pelanggan berdurasi dasar 30 detik per struk dan berjalan dengan kecepatan `0.85x` sebagai kompensasi waktu transisi kamera. |
| **Antrean Struk** | Maksimal 3 struk aktif mengantre di layar. Jika seluruh slot struk penuh, pesanan baru akan ditahan sementara hingga ada pesanan yang selesai diantar. |

### 2.3 Diagram Alur Gameplay

```mermaid
flowchart LR
    Home["Home Screen"] --> Play["Mulai Bermain"]
    Play --> Shift["Pilih Shift (Pagi / Siang / Malam)"]
    Shift --> Barista["POV Barista (Waktu & Hati Aktif)"]
    Barista --> Make["Buat Pesanan Sesuai Struk"]
    Make -- "Salah Bahan (Buang)" --> Make
    Make -- "Selesai (Geser ke Counter)" --> Trans1["Transisi ke Waiter (0.6s)"]
    Trans1 --> Walk["POV Waiter (Auto-Walk 3 Jalur)"]
    Walk -- "Tabrak Pelanggan" --> Fail["Jatuh (-1 Hati & Reset Combo)"]
    Walk -- "Sampai Meja" --> Deliver["Terkirim (+Skor & Combo)"]
    Fail --> CheckEnd{"Waktu 00:00 / Hati 0?"}
    Deliver --> CheckEnd
    CheckEnd -- "Belum" --> Trans2["Transisi ke Barista (0.6s)"]
    Trans2 --> Barista
    CheckEnd -- "Ya" --> Result["Layar Hasil (Bintang 1-3 & Badge)"]
```

---

## 3. Spesifikasi Mekanik & Kontrol (Production Specs)

### 3.1 Role Barista (POV 2.5D Meja Bar)

Kamera menghadap ke meja bar dari sudut pandang mata Barista. Tangan virtual (*sprite*) mengikuti posisi jari/kursor pemain saat menyentuh area interaksi.

* **Area Layar:**
  * **Atas:** Jendela *Counter* (tempat menaruh gelas jadi) + Struk Pesanan Aktif (maksimal 3 struk mengantre di kiri atas).
  * **Tengah:** Gelas kerja aktif dengan garis indikator takaran transparan.
  * **Bawah:** Barisan bahan (Mesin Espresso, Teko Susu, Wadah Air, Sirup/Topping, Wadah Es Batu, Sendok/Shaker).
* **Tiga Jenis *Micro-Game* Meracik (Target waktu 3–5 detik per gelas):**
  1. **Tuang Cairan (*Hold & Release*):** Tahan tombol/bahan untuk menuang ke dalam gelas. Khusus bahan **Espresso**, mesin espresso sudah siap pakai—pemain cukup menahan tombol Mesin Espresso hingga cairan kopi langsung mengucur ke gelas. Cairan naik dengan kecepatan konstan dan pemain harus melepas tepat di dalam **Zona Hijau (Target)**.
     * *Tepat di tengah zona:* **Perfect** (100% poin bahan).
     * *Di pinggir zona:* **Good** (70% poin bahan).
     * *Kurang atau melewati garis:* **Tumpah/Salah** (animasi cipratan di meja, 20% poin bahan).
  2. **Tambah Bahan Padat (*Tap*):** Ketuk wadah es batu atau *topping* sesuai jumlah di struk (contoh: *Normal Ice* = 2x tap, *Less Ice* = 1x tap).
  3. **Aduk / Kocok (*Swipe*):** Geser jari kiri-kanan (atau atas-bawah) sebanyak 3–4 kali hingga indikator *progress* penuh.
* **Penyelesaian:** Setelah langkah terakhir selesai, gelas digeser (*swipe up*) ke meja *Counter* untuk langsung memicu transisi ke POV Waiter.
* **Tombol Buang (*Trash*):** Jika pemain salah memasukkan bahan, tersedia tombol tempat sampah untuk mengulang gelas (tanpa mengurangi Hati, hanya membuang waktu).

### 3.2 Sistem Meja *Counter* (*Pass*)

* **Alur Estafet Langsung:** Meja *Counter* berfungsi sebagai titik serah-terima 1 pesanan aktif. Begitu gelas yang baru diracik diletakkan di *Counter*, kamera otomatis berbalik (0.6 detik) ke POV Waiter dengan gelas tersebut siap di atas nampan.

### 3.3 Role Waiter (POV Ruang Kafe — Lane-Based)

Kamera menghadap ke depan dari sudut pandang mata Waiter dengan **Nampan** berisi 1 gelas pesanan terlihat di bagian bawah layar.

* **Fase Mengantar (Auto-Walk 3 Jalur):**
  * Begitu transisi selesai, Waiter berjalan maju otomatis menuju meja tujuan (nomor meja menyala dengan ikon panah di atasnya) dengan durasi jalan dasar sekitar 5 detik (pada kecepatan `1.0x`).
  * Setelah pesanan sampai di meja pelanggan, kamera langsung bertransisi kembali ke POV Barista (tanpa perlu berjalan balik).
  * **Kontrol Navigasi:** *Swipe* kiri atau kanan (atau *tap* sisi kiri/kanan layar) untuk berpindah antar **3 jalur (Kiri, Tengah, Kanan)**.
  * **Mekanik Keseimbangan Nampan:** Di atas nampan terdapat bar keseimbangan (*Balance Meter*) dengan jarum di tengah. Keseimbangan bekerja berbasis momentum: berpindah jalur terlalu cepat (*zig-zag*) atau menyenggol rintangan akan menggeser jarum ke kiri/kanan, dan jarum perlahan kembali stabil saat Waiter berjalan lurus tanpa guncangan.
* **Daftar Rintangan (*Obstacles*):**

| Rintangan | Perilaku di Jalur | Dampak Jika Tertabrak |
| :--- | :--- | :--- |
| **Kursi / Meja Kosong** | Diam di 1 jalur. | Nampan terguncang keras (kualitas turun ke *Sedikit Tumpah*). |
| **Lantai Basah** | Diam di 1 jalur, tanda kuning. | Jalur licin (nampan bergoyang ekstrem selama 1.5 detik). |
| **Pelanggan Berjalan** | Menyeberang perlahan dari kiri ke kanan (ada peringatan panah 1 detik sebelumnya). | Tabrakan fatal → **Minuman Jatuh/Gagal** (kurangi 1 Hati Kafe, pesanan harus dibuat ulang). |

---

## 4. Sistem Shift, Progresi & Kondisi Menang/Kalah

Setiap Shift terbuka sejak awal agar pemain bisa langsung memilih tingkat kesulitan sesuai kemampuannya. Setiap Shift memiliki target penilaian **Bintang 1, Bintang 2, dan Bintang 3** masing-masing.

### 4.1 Matriks Balancing Shift

| Parameter | Shift Pagi (Santai) | Shift Siang (Normal) | Shift Malam (Rush Hour) |
| :--- | :--- | :--- | :--- |
| **Target Pemain** | Orang Tua, Anak, Pemula | Semua Kalangan | Pemain Berpengalaman / Kejar Skor |
| **Durasi Sesi** | 120 detik | 135 detik | 150 detik |
| **Sistem Hati (Nyawa)** | Nonaktif (Tidak bisa kalah di tengah jalan) | 4 Hati | 3 Hati |
| **Interval Pesanan Masuk** | Tiap 9 detik | Tiap 7.5 detik | Tiap 6 detik |
| **Variasi Menu** | 3 Menu Dasar (Tanpa catatan khusus) | 5 Menu (+ Catatan *Less Ice / Extra Shot*) | 6 Menu (+ Catatan Khusus Lengkap) |
| **Kecepatan Jalan Waiter** | 1.0x (Rintangan jarang) | 1.25x (Rintangan sedang) | 1.5x (Rintangan padat + Pelanggan lewat) |
| **Target Skor (Bintang 1 / 2 / 3)** | 800 / 1400 / 2000 | 1200 / 2100 / 3000 | 1600 / 2800 / 4000 |

*Catatan Khusus Pesanan (Shift Siang & Malam):*
* **Less Ice:** Kurangi jumlah *tap* es batu menjadi 1x (dari normal 2x).
* **Extra Shot:** Target takaran tuang espresso bertambah +10% pada garis indikator gelas.

### 4.2 Kondisi Menang (*Win Condition*)

* **Menang / Shift Selesai:** Waktu Shift mencapai `00:00` **dan** total skor pemain mencapai minimal batas **Bintang 1**.
  * **Bintang 1:** Lulus target minimal.
  * **Bintang 2:** Performa solid, minim tumpah.
  * **Bintang 3:** Hampir seluruh pesanan *Perfect* dan *combo* terjaga.

### 4.3 Kondisi Kalah (*Lose Condition*)

1. **Gagal Target:** Waktu habis (`00:00`), namun total skor berada di bawah batas Bintang 1.
2. **Hati Kafe Habis (*Early Game Over* — Shift Siang & Malam):** Hati mencapai 0 sebelum waktu habis. Hati berkurang 1 jika:
   * Pelanggan *walk-out* karena *timer* kesabaran habis.
   * Waiter menabrak pelanggan dan menjatuhkan pesanan secara fatal.
   * Barista mengirim pesanan dengan bahan yang salah total (skor akurasi di bawah 30%).

### 4.4 Penanganan *Edge Cases* (Aturan Produksi)

* **Timer Habis Saat Pesanan di Tangan:** Jika waktu mencapai `00:00` saat Waiter masih berjalan di lorong atau Barista masih menuang, sesi langsung berhenti (*overtime* tidak berlaku) dan skor dihitung dari pesanan yang sudah terkirim.
* **Salah Meja (Waiter):** Karena sistem *Auto-Walk* mengarah ke meja tujuan yang dipilih saat mengambil gelas, Waiter tidak mungkin salah mengantar ke meja lain (untuk mempermudah pemain).

---

## 5. Sistem Skor & Daftar Menu MVP

### 5.1 Formula Perhitungan Skor per Pesanan

$$
\text{Skor Pesanan} = (\text{Skor Barista} + \text{Skor Waiter} + \text{Bonus Kecepatan}) \times \text{Multiplier Combo}
$$

* **Skor Barista:** *Perfect* (+100), *Good* (+70), *Kurang Pas* (+20).
* **Skor Waiter:** Utuh (+100), Sedikit Tumpah (+60), Jatuh (0).
* **Bonus Kecepatan:** +30 poin jika pesanan sampai saat *timer* pelanggan masih di atas 50%.
* **Multiplier Combo:** Pesanan berhasil beruntun (tanpa jatuh/salah total):
  * 1–2 beruntun: `x1.0`
  * 3–4 beruntun: `x1.5`
  * 5+ beruntun: `x2.0` (maksimal)

### 5.2 Daftar Menu Starter (Target Produksi MVP)

| ID Menu | Nama Menu | Langkah Racikan (Barista) | Shift Muncul |
| :--- | :--- | :--- | :--- |
| `americano` | Iced Americano | Tuang Espresso (30%) → Tuang Air (80%) → Tap Es Batu (2x) | Pagi, Siang, Malam |
| `kopi_susu` | Es Kopi Susu | Tuang Gula Aren (20%) → Tuang Susu (70%) → Tuang Espresso (90%) → Tap Es (2x) | Pagi, Siang, Malam |
| `matcha` | Matcha Latte | Tuang Susu (70%) → Tuang Matcha (90%) → Swipe Aduk | Pagi, Siang, Malam |
| `caramel` | Caramel Macchiato | Tuang Susu (70%) → Tuang Espresso (90%) → Tap Sirup Karamel (1x) → Tap Es (2x) | Siang, Malam |
| `choco` | Signature Chocolate | Tuang Cokelat (40%) → Tuang Susu (85%) → Swipe Kocok | Siang, Malam |
| `lemon_tea` | Iced Lemon Tea | Tuang Teh (75%) → Tap Irisan Lemon (1x) → Tap Es (2x) → Swipe Aduk | Malam |

---

## 6. Alur Layar (Screen Flow) & Spesifikasi UI/UX

### 6.1 Peta Layar (*Screen Map*)

1. **Splash & Loading Screen:** Logo CW + *progress bar* pemuatan aset.
2. **Home Screen:** Tombol besar **Mulai Main**, tombol ikon **Cara Main** (infografis 2 slide), dan tombol **Suara (Mute/Unmute)**.
3. **Shift Selection Screen:** 3 kartu Shift (Pagi, Siang, Malam) menampilkan deskripsi singkat, indikator kesulitan, dan rekor Bintang lokal.
4. **Gameplay HUD (Portrait 9:16 Safe Zone):**
   * **Top Bar (12% atas layar):** Timer Shift (tengah), Skor & *Combo* (kanan), Hati Kafe & tombol *Pause* (kiri), serta indikator mini sisa kesabaran struk antrean saat berada di POV Waiter.
   * **Middle Play Area (63% tengah layar):** Area POV Barista (gelas & *counter*) atau POV Waiter (lorong kafe & rintangan).
   * **Bottom Control Zone (25% bawah layar):** Deretan tombol bahan (Barista) atau Nampan + Indikator Keseimbangan (Waiter) — ditempatkan di zona nyaman ibu jari (*thumb zone*).
5. **Result Screen:** Animasi Bintang (1–3), Skor Akhir, Rincian Kontribusi (*Akurasi Barista* vs *Pengantaran Waiter*), *Badge* lucu berdasarkan performa (misal: *Barista Perfeksionis*, *Pelayan Kilat*, *Raja Tumpah*), tombol **Main Lagi**, dan tombol **Menu Utama**.

---

## 7. Arahan Seni (*Art Direction*) & Daftar Aset Produksi

### 7.1 Gaya Visual

* **Style:** *Cozy Modern Cafe* — **2D Sprite dengan Perspektif 2.5D** (*pseudo-3D* melalui teknik *layering* di meja bar dan *scaling* perspektif di lorong Waiter, dengan ilustrasi *vector* bersih dan *shading* lembut agar tetap ringan di web).
* **Kontras & Keterbacaan:** Garis batas tuang cairan, ikon nomor meja, dan rintangan harus memiliki warna kontras tinggi agar mudah dilihat oleh orang tua maupun anak-anak di layar HP yang terang.
* **Standar Teknis Aset Web:** Format **WebP** (transparan untuk *sprite*), ukuran maksimal 150 KB per latar belakang dan di bawah 40 KB per *sprite*. Semua *sprite* gelas wajib memakai ukuran kanvas identik (misal `512x512 px`) dengan titik *anchor* di tengah bawah agar mudah diganti secara dinamis.

### 7.2 Checklist Aset Produksi (MVP)

| Kategori | Daftar Aset yang Dibutuhkan | Jumlah Estimasi |
| :--- | :--- | :--- |
| **Background** | Latar Meja Bar POV (dengan jendela *counter*), Latar Ruang Kafe POV (dengan perspektif 3 jalur *looping*), Latar Home. | 3 aset |
| **Barista Props** | Gelas transparan (kosong + *mask* cairan), Mesin Espresso (idle & menyeduh + kucuran/uap), *Sprite* warna cairan (Espresso, Air, Susu, Matcha, Cokelat, Teh, Gula Aren), Es batu, Sirup Karamel, Irisan Lemon, Sendok/Shaker, Tangan POV (diam, menuang, mengaduk). | 19 aset |
| **Waiter Props** | Nampan POV (miring kiri, lurus, miring kanan), Gelas jadi versi mini (6 menu), Rintangan (Kursi, Tanda Lantai Basah, 2 variasi Pelanggan lewat), Meja Pelanggan. | 13 aset |
| **Karakter & Ekspresi** | 3–4 Avatar Pelanggan masing-masing dengan 2 ekspresi (*Senang*, *Menunggu dan Kesal*). | 12 aset |
| **UI & VFX** | Struk pesanan, Ikon Bintang (aktif/mati), Ikon Hati, *Balance Meter*, Efek percikan tumpah, Efek uap/kilau *Perfect*. | 12 aset |

---

## 8. Arahan Audio (*Audio Direction*)

Seluruh audio dalam format **MP3/OGG** terkompresi (di bawah 50 KB untuk SFX) dengan fitur *Mute* yang mudah diakses.

| Tipe | Nama Audio | Pemicu (*Trigger*) | Nuansa |
| :--- | :--- | :--- | :--- |
| **BGM** | *Cafe Chill Loop* | Home & Shift Pagi | Lo-fi akustik hangat, tempo santai. |
| **BGM** | *Rush Hour Beat* | Shift Siang & Shift Malam | Jazz/funk ceria, tempo meningkat saat sisa 30 detik. |
| **SFX Barista** | *Liquid Pour* (Loop) | Saat menahan tombol tuang | Suara aliran air/kopi yang naik nadanya (*pitch up*) mengikuti level gelas. |
| **SFX Barista** | *Ice Clink* & *Stir* | Saat *tap* es batu / *swipe* aduk | Dentingan es di gelas kaca yang renyah. |
| **SFX Barista** | *Ding! Bell* | Gelas ditaruh di meja *Counter* | Bel layanan kafe klasik (penanda untuk Waiter). |
| **SFX Waiter** | *Swipe Whoosh* | Waiter berpindah jalur | Suara geseran halus. |
| **SFX Waiter** | *Glass Wobble* / *Crash* | Nampan miring / Minuman jatuh | Bunyi gelas bergetar / pecah komedis (*cartoonish*). |
| **SFX UI** | *Perfect Chime* & *Star Pop* | Pesanan sempurna / Bintang muncul | Nada positif dan memuaskan. |

---

## 9. Milestone Produksi (MVP ke Rilis)

| Fase | Fokus Pekerjaan | Kriteria Selesai (*Definition of Done*) |
| :--- | :--- | :--- |
| **Fase 1: Greybox & Core Solo** | Bangun mekanik Barista (*pour, tap, swipe*), Waiter (*3-lane POV + balance*), transisi estafet Solo, dan sistem skor/Shift memakai aset kotak (*placeholder*). | 1 ronde Solo dari awal sampai layar hasil bisa dimainkan lancar di browser HP (60 FPS stabil). |
| **Fase 2: Art, Audio & Polish** | Integrasi seluruh aset 2.5D WebP, animasi tangan/tumpah, BGM & SFX, serta penyesuaian *balancing* target Bintang tiap Shift. | Total *initial load* di bawah 5 MB; tampilan rapi di berbagai rasio layar HP (Android & iOS). |
| **Fase 3: Playtesting & Launch** | Uji coba langsung (*playtest*) ke perwakilan target audiens (mahasiswa & orang tua) untuk validasi kejelasan kontrol, perbaikan *bug*, dan rilis. | Pengguna baru memahami kontrol tanpa perlu dijelaskan secara lisan; 0 *blocker bug*. |