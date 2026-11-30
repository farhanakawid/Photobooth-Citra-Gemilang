# Virtual Photobooth — Majlis Anugerah Citra Gemilang Kokurikulum 2026
SK Pendidikan Khas Kota Kinabalu

Aplikasi photobooth dalam pelayar. Tetamu hanya buka pautan, tanpa log masuk.
Boleh dipasang seperti aplikasi dan dibuka tanpa internet selepas lawatan pertama.
Setiap gambar dihantar terus ke folder Google Drive anda.

---

## Isi kandungan folder

| Fail / folder | Kegunaan |
|---|---|
| `index.html`, `style.css`, `app.js` | Aplikasi (jangan ubah) |
| `config.js` | **Tetapan: tampal pautan Google Drive di sini** |
| `sw.js`, `manifest.webmanifest`, `icons/` | Supaya boleh dipasang & guna tanpa internet |
| `assets/` | 4 gambar bingkai (Ungu/Biru × Potret/Landskap) |
| `apps-script/Code.gs` | Kod untuk Google Drive (ditampal di Google Apps Script) |

---

## Langkah 1 — Sambung ke Google Drive (sekali sahaja, ±10 minit)

**A. Dapatkan ID folder Drive**
1. Buka folder Google Drive tempat gambar akan disimpan.
2. Lihat pautan di bar alamat, contohnya:
   `https://drive.google.com/drive/folders/1AbCdEfGhIjK`
3. ID folder ialah bahagian **selepas `/folders/`**, iaitu `1AbCdEfGhIjK`. Salin.

**B. Buat skrip**
1. Pergi ke **script.google.com** (log masuk dengan akaun Google yang memiliki folder tadi).
2. Tekan **New project** (Projek baharu).
3. Padam semua kod yang ada. Buka fail `apps-script/Code.gs`, salin semuanya, tampal di situ.
4. Cari baris `const FOLDER_ID = 'TAMPAL_ID_FOLDER_DI_SINI';`
   Gantikan `TAMPAL_ID_FOLDER_DI_SINI` dengan ID folder anda (kekalkan tanda petik `' '`).
5. Tekan ikon **Save** (cakera).

**C. Terbitkan skrip**
1. Tekan butang biru **Deploy** → **New deployment**.
2. Tekan ikon gear ⚙ di sebelah "Select type" → pilih **Web app**.
3. Tetapkan:
   - **Execute as:** `Me` (saya)
   - **Who has access:** `Anyone` (sesiapa)
4. Tekan **Deploy**.
5. Google akan minta kebenaran: tekan **Authorize access** → pilih akaun anda →
   jika keluar amaran "Google hasn't verified this app", tekan **Advanced** →
   **Go to … (unsafe)** → **Allow**. (Ini normal kerana skrip ini anda sendiri yang buat.)
6. Salin **Web app URL** yang berakhir dengan **`/exec`**.

**D. Uji pautan**
- Tampal pautan `/exec` di pelayar. Jika keluar `{"ok":true,"message":"Penerima photobooth aktif"}`, skrip berfungsi.

**E. Masukkan pautan ke dalam aplikasi**
1. Buka fail `config.js` (guna Notepad).
2. Tampal pautan di antara tanda petik pada baris `UPLOAD_URL: "",`
   Contoh: `UPLOAD_URL: "https://script.google.com/macros/s/AKfycb.../exec",`
3. Simpan fail.

> Jika anda ubah kod skrip kemudian: **Deploy → Manage deployments → ✏ Edit → Version: New version → Deploy**. Pautan `/exec` kekal sama.

---

## Langkah 2 — Letak di GitHub Pages (guna repository yang sama)

Repository: `github.com/unitkokurikulumskpkkk/photoboothcitragemilang2026`

1. Extract (nyahzip) fail ZIP yang diberi. Anda akan dapat satu folder.
2. Buka repository di GitHub → tekan **Add file → Upload files**.
3. Buka folder tadi, pilih **semua fail dan folder di dalamnya**
   (`index.html`, `app.js`, `style.css`, `config.js`, `sw.js`, `manifest.webmanifest`,
   folder `assets`, `icons`, `apps-script`, dan `README.md`), kemudian **seret ke halaman GitHub**.
   Guna Chrome atau Edge supaya folder ikut sekali.
4. Tekan **Commit changes**. Fail lama dengan nama sama akan diganti secara automatik.
5. Semak nama fail utama mestilah tepat **`index.html`** (bukan `index (1).html`).
6. Tunggu 1–2 minit, kemudian buka:
   `https://unitkokurikulumskpkkk.github.io/photoboothcitragemilang2026/`
   Jika masih nampak versi lama, tekan **Ctrl + F5** (komputer) atau tutup dan buka semula pelayar (telefon).

Pautan dan poster QR yang sedia ada **tidak perlu ditukar**.

---

## Langkah 3 — Pasang di telefon / komputer

- **Android (Chrome):** buka pautan → tekan **Install app** di skrin utama
  (atau menu ⋮ → **Install app / Add to Home screen**).
- **iPhone / iPad (Safari):** buka pautan dalam **Safari** → tekan butang **Kongsi**
  (petak dengan anak panah ke atas) → **Add to Home Screen**.
- **Windows (Chrome / Edge):** tekan **Install app**, atau ikon pasang di hujung bar alamat.

Selepas dibuka sekali dengan internet, aplikasi boleh dibuka tanpa internet.

---

## Cara guna (untuk tetamu)

1. Pilih warna (**Ungu** / **Biru**) — pilihan ini diingat.
2. Pilih bingkai (**Potret** / **Landskap**).
3. Benarkan akses kamera. Guna **Zum** untuk laras (ke kiri = nampak seluruh gambar,
   ruang kosong diisi gambar kabur). **Tukar** = kamera depan/belakang. **Galeri** = guna gambar sedia ada.
4. Tekan butang bulat → kiraan 3-2-1 → gambar siap.
5. **Muat Turun** (Android/Windows) atau **Simpan ke Foto** → **Save Image** (iPhone).
6. Gambar juga dihantar ke Google Drive secara automatik. Status di bawah gambar:
   - 🟡 *Menyimpan ke Google Drive…*
   - 🟢 *Disimpan ke Google Drive*
   - 🟠 *Menunggu internet* — gambar disimpan dalam telefon dan dihantar sendiri bila internet kembali
     (aplikasi perlu dibuka semula sekali-sekala).

Nama fail: `CitraGemilang2026_<warna>_<potret|landskap>_<tarikh>_<masa>.jpg`
contoh `CitraGemilang2026_ungu_potret_20261205_101530.jpg`

---

## Masalah biasa

| Masalah | Penyelesaian |
|---|---|
| Kamera tidak keluar | Benarkan kamera dalam tetapan pelayar. Buka pautan dalam **Chrome/Safari**, bukan di dalam WhatsApp/Facebook (tekan ⋮ → *Buka dalam pelayar*). |
| Status "Google Drive belum disambung" | `UPLOAD_URL` dalam `config.js` masih kosong — lihat Langkah 1E. |
| Status "Menunggu…" tidak hilang walaupun ada internet | Semak pautan `/exec` betul, dan deployment ditetapkan **Who has access: Anyone**. |
| Laman "Page not found" | Pastikan fail bernama tepat `index.html` dan GitHub Pages aktif (Settings → Pages → branch **main**, folder **/(root)**). |
| Kemas kini tidak muncul | Buka `sw.js`, tukar `photobooth-cg-v1` kepada `photobooth-cg-v2` (nombor seterusnya), muat naik semula. |

**Privasi:** sesiapa yang tahu pautan `/exec` boleh menghantar fail JPEG ke folder itu, jadi jangan kongsi pautan
`/exec` secara terbuka dan jangan jadikan folder Drive itu awam. Skrip hanya menerima fail JPEG.
