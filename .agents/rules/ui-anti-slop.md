---
description: Anti-AI-Slop UI/UX rules for Barista & Waiters to ensure clean, tactile, high-contrast, cozy modern cafe interface.
---

# UI Anti-Slop Rules — Barista & Waiters

Aturan ini wajib dipatuhi saat mendesain UI/UX maupun membuat komponen antarmuka di Phaser 3 / HTML.

## 1. Dilarang Menggunakan Pola "AI UI Slop"
* **NO Generic Purple/Neon Gradients:** Dilarang memakai warna ungu-biru neon, *cyberpunk glow*, atau gradasi pelangi generik. Gunakan palet hangat *Cozy Modern Cafe* (lihat `UI_UX_DESIGN.md`).
* **NO Excessive Glassmorphism / Blur:** Hindari panel transparan buram bertumpuk yang membuat teks struk atau takaran gelas sulit dibaca di layar HP terang.
* **NO Tiny Unreadable Text:** Tidak boleh ada teks informasi penting (nama menu di struk, timer, skor, catatan *Less Ice / Extra Shot*) di bawah `16px` pada kanvas logis `540x960`.
* **NO Flat Dead Buttons:** Tombol interaktif dilarang statis. Wajib ada *hover/press feedback* (skala `0.94` saat ditekan, bayangan bawah/tepi taktil, atau perubahan warna tegas).
* **NO Cluttered HUD:** Jangan menumpuk badge, angka dekoratif, atau instruksi panjang di layar gameplay. Pemain harus paham dalam 5 detik pertama lewat ikon + warna kontras.
* **NO Emoji Anywhere:** Dilarang menggunakan emoji Unicode (`☕`, `❤️`, `⭐`, `⚠️`, dll.) di dalam kode, teks UI, maupun sebagai pengganti aset. Seluruh ikon (hati, bintang, minuman, peringatan, *badge*) wajib menggunakan **sprite WebP** atau **bentuk vektor Phaser** yang terhubung dengan palet warna di `gameConfig`.

## 2. Standar Keterbacaan & Ergonomi Mobile (9:16)
* **Touch Target Minimum:** Semua tombol interaktif di *Thumb Zone* (`25%` bawah layar) wajib berukuran minimal **`64x64 px`** (pada skala `540x960`) dengan jarak antar tombol minimal **`12 px`** agar tidak salah pencet.
* **Kontras Tinggi untuk Zona Target:**
  * Garis batas tuang cairan dan **Zona Hijau (Target)** di gelas harus punya kontras jelas terhadap warna cairan (misal: garis putih/krem tebal dengan pinggiran gelap).
  * Peringatan rintangan Waiter (tanda Lantai Basah & panah Pelanggan lewat) harus langsung terbaca dalam `< 0.3 detik`.
* **Konsistensi Bahasa:** Gunakan **Bahasa Indonesia** yang santai dan konsisten untuk navigasi/instruksi (*Mulai Main*, *Pilih Shift*, *Buang*, *Main Lagi*), dengan istilah singkat yang familiar untuk feedback skor (*Perfect!*, *Good!*, *Tumpah!*).
