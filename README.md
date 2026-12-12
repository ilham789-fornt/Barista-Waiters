# Barista & Waiters — Solo Coffee Rush

Mini-game web kasual **First-Person POV** berorientasi potret (**9:16**, resolusi logis `540x960`) yang dibangun menggunakan **Vite + Phaser 3 + TypeScript**. Pemain mengelola kafe seorang diri dengan alur estafet **Barista ke Waiter**: meracik minuman sesuai struk di meja bar, lalu mengantarkannya melewati lorong kafe ke meja pelanggan.

---

## Fitur Utama

### 1. Alur Estafet Solo (POV Barista ke POV Waiter)
1. **POV Barista:** Baca struk pesanan aktif (maksimal 3 struk mengantre), racik minuman menggunakan tiga jenis interaksi ringan (*Hold & Release* untuk menuang cairan, *Tap* untuk es batu/topping, dan *Swipe* untuk mengaduk), lalu geser gelas ke atas (*swipe up*) ke meja *Counter*.
2. **Transisi Otomatis (0.6 detik):** Kamera berbalik dari area bar menuju lorong kafe.
3. **POV Waiter:** Karakter berjalan otomatis (*auto-walk*) menuju meja tujuan di lorong 3 jalur (Kiri, Tengah, Kanan). Pemain berpindah jalur dengan *tap* sisi kiri/kanan layar, *swipe* kiri/kanan, atau tombol panah/`A`/`D` sambil menjaga jarum keseimbangan nampan (*Balance Meter*) dan menghindari rintangan (**Kursi**, **Lantai Basah**, serta **Pelanggan Berjalan**).
4. **Selesai Antar:** Begitu pesanan sampai di meja tujuan (dan waktu masih tersisa serta Hati Kafe > 0), kamera otomatis kembali ke POV Barista.

### 2. Mode Bertahap per Shift
Tingkat kesulitan dan bantuan visual menyesuaikan Shift yang dipilih:

| Shift | Durasi | Hati Kafe | Menu | Panduan Bahan & Fokus | Target Bintang (1 / 2 / 3) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Shift Pagi** (`SANTAI`) | 120 detik | Nonaktif | 3 Menu Dasar | **Penanda hijau aktif** pada tombol bahan yang harus dipilih; bahan salah ditahan agar ramah pemula | 800 / 1400 / 2000 |
| **Shift Siang** (`NORMAL`) | 135 detik | 4 Hati | 5 Menu + Catatan Khusus | **Tanpa penanda hijau**; semua bahan dapat masuk ke gelas untuk melatih fokus | 1200 / 2100 / 3000 |
| **Shift Malam** (`RUSH HOUR`) | 150 detik | 3 Hati | 6 Menu Lengkap + Catatan Khusus | **Tanpa penanda hijau**; semua bahan dapat masuk ke gelas dengan tempo cepat & rintangan padat | 1600 / 2800 / 4000 |

* **Catatan Khusus (*Modifiers*)** pada Shift Siang & Malam: **Less Ice** (es batu `1x`) dan **Extra Shot** (target tuang espresso `+10%`).
* **Tombol Buang (*Trash*):** Jika salah memasukkan bahan pada Shift Siang/Malam, pemain dapat menekan tombol **Buang** untuk mengulang gelas dari awal (tanpa mengurangi Hati, hanya memakan waktu) atau tetap mengirimnya dengan risiko penalti akurasi (`< 30%` mengurangi 1 Hati).

### 3. Sistem Skor, Combo, Bintang & Penyimpanan Lokal
* **Formula Skor:** `(Skor Barista + Skor Waiter + Bonus Kecepatan) x Multiplier Combo`
  * **Barista:** *Perfect* (`+100`), *Good* (`+70`), *Kurang Pas* (`+20`).
  * **Waiter:** *Utuh* (`+100`), *Sedikit Tumpah* (`+60`), *Jatuh* (`0` dan `-1 Hati`).
  * **Bonus Kecepatan:** `+30` jika sisa kesabaran pelanggan `> 50%`.
  * **Combo:** `x1.0` (1–2 beruntun), `x1.5` (3–4 beruntun), `x2.0` (5+ beruntun).
* **Layar Hasil:** Menampilkan perolehan Bintang (1–3), rincian akurasi, serta *badge* performa (*Barista Perfeksionis*, *Pelayan Kilat*, *Penguasa Combo*, *Raja Tumpah*, *Karyawan Teladan*, atau *Butuh Istirahat*).
* **Rekor Lokal & Audio:** Skor dan Bintang terbaik tiap Shift disimpan ke `localStorage`, dilengkapi efek suara & tombol *Mute/Unmute* persisten.

---

## Daftar Menu Resep

| ID Menu | Nama Menu | Langkah Racikan | Shift |
| :--- | :--- | :--- | :--- |
| `americano` | Iced Americano | Espresso 30% -> Air 80% -> Es Batu 2x | Pagi, Siang, Malam |
| `kopi_susu` | Es Kopi Susu | Gula Aren 20% -> Susu 70% -> Espresso 90% -> Es Batu 2x | Pagi, Siang, Malam |
| `matcha` | Matcha Latte | Susu 70% -> Matcha 90% -> Aduk Gelas | Pagi, Siang, Malam |
| `caramel` | Caramel Macchiato | Susu 70% -> Espresso 90% -> Sirup Karamel 1x -> Es Batu 2x | Siang, Malam |
| `choco` | Signature Chocolate | Cokelat 40% -> Susu 85% -> Kocok Gelas | Siang, Malam |
| `lemon_tea` | Iced Lemon Tea | Teh 75% -> Irisan Lemon 1x -> Es Batu 2x -> Aduk Gelas | Malam |

---

## Tech Stack & Struktur Proyek

* **Engine:** Phaser 3 (`^3.87.0`)
* **Bahasa:** TypeScript (`^5.7.2`)
* **Bundler:** Vite (`^6.0.3`)
* **Skala Layar:** `Phaser.Scale.FIT` + `Phaser.Scale.CENTER_BOTH` (`540x960`)

```text
Barista&Waiters/
├── public/assets/              # Aset visual WebP (latar, props barista, nampan waiter)
├── src/
│   ├── config/
│   │   └── gameConfig.ts       # Pusat angka balancing, palet warna, resep menu, dan konfigurasi Shift
│   ├── objects/
│   │   ├── BalanceMeterView.ts # Indikator keseimbangan nampan Waiter
│   │   ├── CupView.ts          # Visual gelas, lapisan cairan, es batu, topping, dan target tuang
│   │   ├── TicketQueueView.ts  # Tampilan antrean struk pesanan (maksimal 3 slot)
│   │   └── TopHud.ts           # HUD atas (timer shift, skor, combo, hati, pause, mute)
│   ├── scenes/
│   │   ├── BootScene.ts        # Pemuatan aset dan inisialisasi tekstur
│   │   ├── HomeScene.ts        # Menu utama dan modal panduan Cara Main
│   │   ├── ShiftSelectScene.ts # Pemilihan Shift Pagi / Siang / Malam beserta rekor Bintang
│   │   ├── BaristaScene.ts     # Gameplay meracik minuman di meja bar
│   │   ├── WaiterScene.ts      # Gameplay mengantar pesanan di lorong 3 jalur
│   │   └── ResultScene.ts      # Layar akhir, perolehan Bintang, dan badge performa
│   ├── state/
│   │   └── GameState.ts        # Manajemen sesi permainan, timer kesabaran, skor, combo, dan Hati
│   ├── utils/
│   │   ├── proceduralTextures.ts # Generator tekstur pendukung untuk aset tambahan
│   │   ├── sound.ts            # Pengelola audio dan SFX Web Audio
│   │   ├── storage.ts          # Penyimpanan rekor Bintang & skor terbaik via localStorage
│   │   └── uiHelpers.ts        # Komponen tombol taktil, vektor ikon, dan umpan balik teks
│   └── main.ts                 # Titik masuk konfigurasi Phaser.Game
├── AGENTS.md                   # Aturan arsitektur, ruang lingkup, dan standar produksi
├── GDD barista-waiter-cw.md    # Game Design Document (GDD) utama
└── UI_UX_DESIGN.md             # Panduan palet warna, tipografi, dan tata letak UI/UX
```

---

## Cara Menjalankan di Lokal

### Prasyarat
* **Node.js** (disarankan v18+) dan **npm**

### Langkah Instalasi & Menjalankan
```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan (Vite)
npm run dev

# 3. Cek TypeScript & build produksi ke folder dist/
npm run build

# 4. Pratinjau hasil build produksi
npm run preview
```

---

## Dokumen Referensi
* [GDD barista-waiter-cw.md](./GDD%20barista-waiter-cw.md) — Spesifikasi mekanik, formula skor, dan balancing Shift
* [UI_UX_DESIGN.md](./UI_UX_DESIGN.md) — Sistem visual, palet warna, dan tata letak 9:16
* [AGENTS.md](./AGENTS.md) — Standar teknis dan batasan ruang lingkup proyek
