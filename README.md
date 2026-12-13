# tihify

Website **tihify**: toko unofficial merch (fan-made) band & musisi favorit dari seluruh dunia.
Situs statis (HTML + CSS + JS) di GitHub Pages. Isi website diedit lewat halaman **/admin**.

Alamat: https://tihify.id/ · Admin: https://tihify.id/admin/

## Halaman admin

Admin memakai [Sveltia CMS](https://github.com/sveltia/sveltia-cms). Setiap **Save** = commit ke branch `main`, lalu website ter-update dalam ±1–2 menit (kadang sampai 10 menit karena cache).

| Menu admin | Isi |
|---|---|
| Produk | Tambah/ubah/hapus produk, foto, varian & harga, pre-order, tampil/sembunyi |
| Artis (kategori) | Daftar artis = kategori produk, urutan tampil, foto kategori |
| Slide depan | Slider merch terbaru di halaman depan |
| Teks halaman | Judul tab, Pilih Artis, Cara Pesan, FAQ, ajakan chat, disclaimer |
| Pengaturan & Tema | Tema (4 pilihan), nama toko, WhatsApp, link Tokopedia, jenis merch, lagu |

### Login pertama kali (sekali saja)

1. GitHub → **Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token**.
2. Nama: `tihify-admin`. Expiration: sesuai kebutuhan (mis. 1 tahun).
3. Repository access: **Only select repositories → tihify**.
4. Permissions → Repository permissions → **Contents: Read and write**. Lainnya biarkan.
5. Generate, salin token (hanya tampil sekali).
6. Buka `/admin/` → **Sign In Using Access Token** → tempel token.

Token = kunci admin. Jangan dibagikan atau ditaruh di repo. Bila bocor, hapus di halaman token GitHub lalu buat baru.

### Coba tema tanpa menyimpan

Tambahkan `?tema=pastel`, `?tema=mewah`, `?tema=minimalis`, atau `?tema=bold-pop` di belakang alamat website.

## Mode edit (hosting Hostinger, PHP + SQLite)

Di hosting Hostinger, website bisa diedit langsung di halamannya:

1. Buka **https://tihify.id/masuk** → masuk dengan username & password admin.
2. Halaman toko tampil seperti biasa, ditambah tombol **✎** di slide, kartu artis, dan produk, serta bar admin di bawah
   (+ Produk, + Slide, + Artis, Teks halaman, Pengaturan, Akun, Keluar).
3. **Simpan** = langsung tayang (tanpa menunggu deploy). Produk/slide yang disembunyikan tetap terlihat pudar untuk admin.

| Path | Isi |
|---|---|
| `api/isi.php` | Semua isi website (JSON) dari database |
| `api/simpan.php` | Simpan satu bagian isi (admin + token CSRF); versi lama masuk tabel `riwayat` (100 terakhir) |
| `api/unggah.php` | Unggah foto → `media/` (otomatis WebP, maks. 1600 px) |
| `api/akun.php` | Masuk, keluar, buat akun / reset password (wajib kode setup), ganti password |
| `api/cadangan.php` | Unduh cadangan semua isi (JSON) |
| `masuk.html`, `js/masuk.js` | Halaman masuk |
| `js/admin.js`, `css/admin.css` | Mode edit (dimuat hanya untuk admin) |

- Database: `tihify-data/tihify.sqlite3` **di luar** `public_html` (sejajar). Saat pertama dibuka, isi diimpor dari `content/*.json`.
- `content/*.json` tetap jadi cadangan bila database tidak bisa dibuka (dan isi untuk GitHub Pages).
- Akun admin pertama: buka `/masuk`, isi **kode setup** dari file `tihify-data/kode-setup.txt` (lihat lewat File Manager hPanel).
  Lupa password: `/masuk#setup` dengan kode yang sama dan username yang sama.
- Foto unggahan ada di `media/` (tidak masuk Git). Ikutkan `media/` dan `tihify-data/` saat backup manual.
- Uji lokal: `TIHIFY_DATA=/tmp/tihify-data php -S 127.0.0.1:8078` lalu buka http://127.0.0.1:8078/masuk.html

## Struktur

| Path | Isi |
|---|---|
| `index.html` | Kerangka halaman |
| `css/style.css` | 4 tema (token di bagian atas) |
| `js/tema-awal.js` | Memasang tema & font sebelum halaman tampil |
| `js/app.js` | Slider, kategori artis, katalog, detail produk, keranjang, WhatsApp, pemutar lagu |
| `content/*.json` | Semua isi website (diedit lewat /admin) |
| `img/produk/` | Foto produk & unggahan admin |
| `admin/` | Halaman admin (Sveltia CMS) + `config.yml` |
| `tools/import-produk.py` | Impor/sinkron produk dari export Tokopedia/TikTok Shop Seller |

## Sinkron dari Tokopedia

1. Seller Center → Kelola produk → Tindakan sekaligus → Edit produk → unduh template (.zip).
2. Ekstrak, lalu `python3 tools/import-produk.py <file1.xlsx> <file2.xlsx>`.
3. Produk lama diperbarui (nama, harga, foto, deskripsi); artis/jenis/pre-order/tampil hasil edit admin tetap. Produk baru masuk paling atas dengan tanda BARU.
4. Commit & push.

## Coba di komputer

`python3 -m http.server 8000` lalu buka http://localhost:8000 (isi diambil dengan `fetch`, jadi tidak bisa dibuka langsung sebagai file).

## Versi file (cache)

`index.html` memuat CSS/JS dengan `?v=<tanggal>`. Setiap kali `css/style.css`, `js/app.js` atau `js/tema-awal.js` diubah, ganti angka `v` agar browser pengunjung langsung memakai versi baru. Isi `content/*.json` (dari admin) selalu terbaru tanpa perlu diganti.
