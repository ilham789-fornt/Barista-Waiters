---
description: Project rules, tech stack (Vite + Phaser 3 + TypeScript), and scope guardrails for Barista & Waiters Solo Web Mini-Game.
---

# AGENTS.md — Barista & Waiters (Solo Web Mini-Game)

## 1. Sumber Kebenaran (*Source of Truth*)
* **Desain & Mekanik:** [GDD barista-waiter-cw.md](./GDD%20barista-waiter-cw.md)
* **Desain UI/UX & Palet:** [UI_UX_DESIGN.md](./UI_UX_DESIGN.md)
* **Aturan Visual Anti-Slop:** [.agents/rules/ui-anti-slop.md](./.agents/rules/ui-anti-slop.md)
* **Skill Teknis Phaser 3:** [.agents/skills/phaser3-barista-dev/SKILL.md](./.agents/skills/phaser3-barista-dev/SKILL.md)

Jangan mengubah aturan *gameplay* inti di luar GDD tanpa persetujuan pengguna.

---

## 2. Tech Stack & Struktur Proyek
* **Engine & Bundler:** **Vite + Phaser 3 + TypeScript**
* **Target Platform:** Web / Mobile Browser, **Portrait 9:16 Safe Zone** (resolusi logis `540x960` atau `720x1280`, `Phaser.Scale.FIT` + `CENTER_BOTH`, target **60 FPS** stabil).
* **Struktur Direktori Standar:**
  ```text
  src/
    config/gameConfig.ts     # Pusat seluruh angka balancing & resep menu
    state/GameState.ts       # State sesi (skor, hati, combo, antrean struk)
    scenes/                  # HomeScene, ShiftSelectScene, BaristaScene, WaiterScene, ResultScene
    objects/                 # Komponen modular (Cup, TicketQueue, BalanceMeter, Obstacle)
    utils/storage.ts         # Simpan/muat rekor Bintang via localStorage
  public/assets/             # Aset WebP & audio MP3/OGG
  ```

---

## 3. Ruang Lingkup Produk (*Strict Scope*)
* **Mode Permainan:** **Solo Only** (Single-player estafet).
* **Alur Estafet Wajib (Opsi B):**
  1. **POV Barista:** Meracik 1 pesanan sesuai struk → geser gelas (*swipe up*) ke *Counter*.
  2. **Transisi Otomatis (0.6 detik):** Kamera berbalik badan ke POV Waiter.
  3. **POV Waiter:** *Auto-walk* 3 jalur membawa 1 gelas di nampan menuju meja tujuan.
  4. **Selesai Antar / Gagal:** Jika waktu belum `00:00` dan Hati > 0, kamera otomatis bertransisi kembali (0.6 detik) ke POV Barista.

### Batasan Anti-Scope Creep (DILARANG Ditambahkan)
* **Tidak ada fitur Mabar / Multiplayer / Lobby / Tukar Shift.**
* **Tidak ada antrean 3 slot gelas di *Counter*, *Decay Timer* 15 detik, atau membawa 2 gelas sekaligus di nampan.**
* **Tidak ada fase jalan balik ke bar** (setelah sampai meja, langsung transisi 0.6 detik ke Barista).
* **Tidak ada mekanik salah antar meja** (*auto-walk* selalu mengarah ke meja tujuan pesanan).

---

## 4. Aturan Teknis & Edge Case
* **Kontrol *Zero Friction*:** Hanya gunakan *tap*, *hold & release*, dan *swipe*. Dilarang memakai *dual-joystick* atau *input* Waiter yang bentrok antara pindah jalur dan keseimbangan nampan (keseimbangan berbasis momentum).
* **Data-Driven Balancing (`gameConfig.ts`):** Pisahkan seluruh angka *balancing* (durasi Shift, jumlah Hati, interval *spawn*, kecepatan Waiter, target Bintang, formula skor, *combo*, palet warna, dan daftar resep menu) ke dalam `src/config/gameConfig.ts`.
* **Bebas Emoji (*No Emoji Policy*):** Dilarang menggunakan emoji Unicode di seluruh kode, teks UI, maupun *placeholder*. Seluruh elemen visual wajib menggunakan aset **WebP** atau **vektor Phaser** berbasis palet warna dari `gameConfig.ts`.
* **Edge Cases Wajib:**
  * Hentikan sesi seketika saat timer `00:00` (tanpa *overtime*).
  * Tahan *spawn* pesanan baru sementara jika 3 slot struk antrean di layar penuh.
  * *Timer* kesabaran pelanggan berjalan `0.85x` dari durasi dasar `30 detik`.

---

## 5. Anggaran Performa & Standar Aset
* **Total Initial Load:** Maksimal **< 5 MB**.
* **Aset Visual (2D Sprite Perspektif 2.5D — Format WebP):**
  * Background maksimal **150 KB** per aset.
  * Sprite maksimal **40 KB** per aset.
  * Seluruh *sprite* gelas wajib memakai ukuran kanvas identik (`512x512 px`) dengan titik *anchor* di **tengah bawah** (`origin(0.5, 1)`).
* **Audio (MP3/OGG):** SFX terkompresi di bawah **50 KB** per file dengan tombol *Mute/Unmute* persisten.

---

## 6. Strategi Pengerjaan (Prototype-First untuk Demo PKL)
1. **Tahap 1 — Playable Prototype (Demo PKL):** Fokus 3 menu awal (`americano`, `kopi_susu`, `matcha`), Shift Pagi & Siang, alur penuh `Home → Barista ↔ Waiter → Result`, memakai *clean vector graphics* atau aset WebP tahap awal.
2. **Tahap 2 — Full MVP Art & Audio:** Lengkapi 6 menu, Shift Malam, seluruh aset 2D perspektif 2.5D WebP, dan audio BGM/SFX dengan ukuran build `< 5 MB`.
3. **Tahap 3 — Playtesting & Launch:** Uji ke pengguna baru tanpa penjelasan lisan dan pastikan 0 *blocker bug*.
