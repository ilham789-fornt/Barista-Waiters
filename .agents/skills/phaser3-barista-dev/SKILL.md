  ---
name: phaser3-barista-dev
description: Technical implementation guide for Vite + Phaser 3 + TypeScript in the Barista & Waiters 9:16 Solo Web Mini-Game.
---

# Skill: Phaser 3 Development Guide (Barista & Waiters)

Gunakan panduan ini setiap kali menulis atau mengubah kode Phaser 3 di proyek ini.

## 1. Konfigurasi Dasar Phaser (`9:16 Portrait Safe Zone`)
* Resolusi logis dasar: **`540 x 960`** (rasio 9:16).
* Gunakan `Phaser.Scale.FIT` dan `Phaser.Scale.CENTER_BOTH` agar game otomatis pas di layar HP maupun browser desktop tanpa distorsi.
* Aktifkan `roundPixels: true` jika perlu menjaga ketajaman teks/UI, dan hindari *physics engine* berat (seperti Matter.js). Gunakan logika *lane/tween* manual atau AABB ringan agar bundle tetap ramping (`< 5 MB`).

## 2. Arsitektur Scene & Transisi Estafet (0.6 Detik)
* **Urutan Scene:**
  * `BootScene` (preload aset + progress bar)
  * `HomeScene` → `ShiftSelectScene` → `BaristaScene` ↔ `WaiterScene` → `ResultScene`
* **Transisi Kamera 0.6s (`BARISTA ↔ WAITER`):**
  * Gunakan `this.cameras.main.fadeOut(300)` / efek *pan-wipe* cepat lalu `scene.start` / `scene.wake` + `fadeIn(300)` sehingga total durasi transisi tepat **600 ms**.
  * Pastikan **timer Shift dan timer kesabaran struk** tetap sinkron selama transisi berlangsung (simpan *state* ronde di `GameState` tunggal, bukan di dalam Scene lokal yang ter-reset saat pindah Scene).

## 3. Input Gesture (*Zero Friction*)
* **Hold & Release (Tuang Cairan):**
  * Gunakan `pointerdown` pada tombol bahan untuk mulai mengisi (`isPouring = true`), naikkan level cairan di `update(time, delta)` secara konstan per detik (`delta / 1000`), dan hentikan di `pointerup` / `pointerout`.
* **Tap (Bahan Padat & Pindah Jalur):**
  * Hitung jumlah *tap* pada wadah es/topping; di `WaiterScene`, *tap* separuh kiri/kanan layar atau *swipe* horizontal untuk pindah antar 3 jalur (`laneIndex: 0 | 1 | 2`).
* **Swipe (Aduk & Geser ke Counter):**
  * Deteksi perpindahan `pointer.x` / `pointer.y` minimal ambang batas (mis. `40 px`) agar tidak bentrok dengan *tap* biasa.

## 4. Standar Rendering 2D Perspektif 2.5D
* **Barista Gelas & Cairan:**
  * Semua *sprite* gelas pakai `setOrigin(0.5, 1)` (tengah bawah) pada kanvas `512x512 px`.
  * Gunakan `GeometryMask` atau `crop` pada sprite cairan di dalam gelas agar cairan naik rapi mengikuti bentuk gelas tanpa keluar garis.
* **Waiter Lorong 2.5D:**
  * Rintangan dan meja muncul dari *vanishing point* di atas lorong (`scale: 0.25`, `alpha: 0.5`) lalu membesar dan bergerak ke bawah (`scale: 1.15`) menuju posisi nampan sesuai progres `autoWalk`.
  * Atur `depth` (`z-index`) berdasarkan posisi `y` sehingga objek yang lebih dekat selalu berada di depan.

## 5. Audio & Web Performance
* Untuk efek *Liquid Pour* yang nadanya naik (*pitch up*), ubah `sound.setRate(1.0 + progress * 0.5)` saat cairan naik.
* Untuk *Rush Hour Beat* di 30 detik terakhir, naikkan `bgm.setRate(1.12)`.
* Jangan pernah memuat ulang aset di tengah permainan; lakukan preload terpusat di `BootScene` dan pantau ukuran folder `dist/` agar `< 5 MB`.
