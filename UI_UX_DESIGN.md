# UI/UX Design Specification — Barista & Waiters

Dokumen ini menjadi acuan visual untuk tahap **Playable Prototype (Demo PKL)** maupun **Produksi Aset 2.5D WebP**.

---

## 1. Palet Warna (*Warm Espresso & Cream*)

| Peran Warna | Nama | Kode HEX | Penggunaan |
| :--- | :--- | :--- | :--- |
| **Background Utama** | *Warm Cream* | `#FAF3E8` | Latar kartu UI, struk pesanan, layar Home/Result |
| **Permukaan / Kayu Bar** | *Roasted Oak* | `#6F4E37` | Meja bar, bingkai *Counter*, header panel |
| **Teks Utama** | *Dark Espresso* | `#2C1A11` | Judul, nama menu, angka timer & skor |
| **Aksen Primer (CTA)** | *Caramel Amber* | `#D97724` | Tombol **Mulai Main**, tombol aksi utama |
| **Aksen Sukses / Zona Target** | *Matcha Green* | `#3E8E41` | **Zona Hijau** takaran tuang, *Perfect!*, *Balance* aman |
| **Peringatan / Hati** | *Berry Red* | `#D64545` | Ikon Hati, peringatan rintangan, *timer* kritis (<25%) |
| **Netral / Disabled** | *Oat Milk* | `#E6D7C3` | Slot kosong, tombol nonaktif, garis pemisah |

---

## 2. Tipografi (Skala Kanvas `540x960`)
* **Gaya Font:** *Rounded Sans-Serif* yang ramah & jelas di layar HP (mis. **Fredoka / Nunito / Poppins**; untuk *prototype* dapat menggunakan Google Fonts `Nunito` / `Fredoka` atau *system sans-serif* tebal).
* **Hirarki Ukuran:**
  * **Judul Layar / Skor Besar:** `36–44 px` Bold
  * **Angka Timer & HUD Utama:** `24–28 px` Bold (*tabular numbers* agar angka tidak goyang saat berhitung mundur)
  * **Nama Menu di Struk & Label Tombol:** `18–20 px` SemiBold/Bold
  * **Catatan Khusus (*Less Ice / Extra Shot*):** `16 px` Bold dengan *pill badge* kontras

---

## 3. Tata Letak Layar Gameplay (Portrait `540x960`)

```text
+------------------------------------------+
| [Hati x3] [Pause]  [02:00]  [Skor/Combo] |  <- Top Bar (12% / ~115px)
| [Mini Timer Struk] (muncul saat Waiter)  |
+------------------------------------------+
| [Struk 1] [Struk 2] [Struk 3]            |
|                                          |
|      AREA BERMAIN UTAMA (POV 2.5D)       |  <- Play Area (63% / ~605px)
|   Barista: Gelas + Indikator Takaran     |
|   Waiter : Lorong 3 Jalur + Rintangan    |
|                                          |
+------------------------------------------+
|  [Bahan 1] [Bahan 2] [Bahan 3] [Buang]   |  <- Thumb Zone (25% / ~240px)
|  (Waiter: Nampan + Balance Meter)        |
+------------------------------------------+
```

*(Catatan: Seluruh ikon di HUD, struk, dan tombol wajib memakai sprite WebP atau bentuk vektor Phaser dengan warna dari palet di atas—**tanpa emoji Unicode**).*

### Detail Komponen Kunci
1. **Struk Pesanan (Kiri Atas Play Area):**
   * Bentuk kartu kertas krem (`#FAF3E8`) dengan *bar* kesabaran di bagian bawah kartu (Hijau → Kuning → Merah).
   * Menampilkan: Ikon kecil minuman + daftar langkah ringkas (ikon/angka) + *badge* catatan khusus jika ada.
2. **Gelas Kerja Barista (Tengah):**
   * Garis batas **Zona Hijau** ditampilkan jelas di sisi kanan/dalam gelas untuk langkah aktif saat ini.
   * Saat *Hold & Release* dilepas, muncul *floating text* singkat (`Perfect! +100`, `Good +70`, `Tumpah! +20`).
3. **Nampan & Balance Meter (Waiter):**
   * Nampan berada di bagian bawah tengah; jarum *Balance Meter* berada tepat di atas nampan sehingga mata pemain tidak perlu melirik ke atas layar.

---

## 4. Alur Layar & Onboarding (2 Slide)
1. **Home Screen:** Logo game di tengah atas, 1 tombol CTA besar **Mulai Main** (`#D97724`), tombol ikon **Cara Main (?)**, dan tombol **Suara**.
2. **Cara Main (2 Slide Infografis Singkat):**
   * **Slide 1 (Barista):** *Tahan untuk Tuang di Zona Hijau, Ketuk Es/Topping, Geser untuk Aduk & Kirim.*
   * **Slide 2 (Waiter):** *Geser Kiri/Kanan hindari rintangan dan jaga keseimbangan nampan!*
3. **Shift Selection:** 3 kartu vertikal sederhana (*Pagi*, *Siang*, *Malam*) dengan rekor Bintang (ikon Bintang aktif/mati).
4. **Result Screen:** Bintang 1–3, Total Skor, rincian *Barista vs Waiter*, *Badge* lucu, tombol **Main Lagi**, dan **Menu Utama**.
