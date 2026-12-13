# tihify

Website **tihify**: toko unofficial merch (fan-made) band & musisi favorit dari seluruh dunia.
Situs PHP + SQLite di hosting **Hostinger** (deploy otomatis dari branch `main` lewat integrasi GitHub di hPanel ke `public_html`).
Isi website diedit langsung di halamannya setelah masuk di **https://tihify.id/masuk**.

Alamat: https://tihify.id/

### Coba tema tanpa menyimpan

Tambahkan `?tema=pastel`, `?tema=mewah`, `?tema=minimalis`, atau `?tema=bold-pop` di belakang alamat website.

## Mode edit

Website diedit langsung di halamannya:

1. Buka **https://tihify.id/masuk** → masuk dengan username & password admin.
2. Halaman toko tampil seperti biasa, ditambah tombol **✎** di slide, kartu artis, dan produk, serta bar admin di bawah
   (+ Produk, + Slide, + Artis, Teks halaman, Pengaturan, Akun, Keluar).
3. **Simpan** = langsung tayang (tanpa menunggu deploy). Produk/slide yang disembunyikan tetap terlihat pudar untuk admin.

| Path | Isi |
|---|---|
| `api/isi.php` | Semua isi website (JSON) dari database |
| `api/simpan.php` | Simpan satu bagian isi (admin + token CSRF); versi lama masuk tabel `riwayat` (100 terakhir) |
| `api/unggah.php` | Unggah foto → `tihify-data/media/` (otomatis WebP, maks. 1600 px) |
| `api/foto.php` | Menampilkan foto unggahan (`/api/foto.php?f=…`) |
| `api/akun.php` | Masuk, keluar, buat akun / reset password (wajib kode setup), ganti password |
| `api/cadangan.php` | Unduh cadangan semua isi (JSON) |
| `masuk.html`, `js/masuk.js` | Halaman masuk |
| `js/admin.js`, `css/admin.css` | Mode edit (dimuat hanya untuk admin) |

- Database: `tihify-data/tihify.sqlite3` **di luar** `public_html` (sejajar). Saat pertama dibuka, isi diimpor dari `content/*.json`.
- **Database = sumber isi.** `content/*.json` hanya isi awal & cadangan bila database tidak bisa dibuka; mengubahnya di Git tidak mengubah website.
- Akun admin pertama: buka `/masuk`, isi **kode setup** dari file `tihify-data/kode-setup.txt` (lihat lewat File Manager hPanel).
  Lupa password: `/masuk#setup` dengan kode yang sama dan username yang sama.
- Foto unggahan ada di `tihify-data/media/` (di luar `public_html`, tidak tertimpa deploy, tidak masuk Git). Backup: tombol **Akun → Unduh cadangan** + backup hPanel (folder `tihify-data/`).
- Uji lokal: `TIHIFY_DATA=/tmp/tihify-data php -S 127.0.0.1:8078` lalu buka http://127.0.0.1:8078/masuk.html

## Untuk mesin & agen AI

| Alamat | Isi | File |
|---|---|---|
| `/` | Beranda + JSON-LD (Organization/OnlineStore, WebSite, ItemList produk, FAQPage); `?p=<id>` = judul, preview & JSON-LD Product. Header `Link` ke llms.txt/Markdown/sitemap/server card | `index.php` (membaca `index.html`) |
| `/` dengan `Accept: text/markdown`, `/index.md` | Versi Markdown (katalog, harga, cara pesan, FAQ) | `index.php`, `api/md.php` |
| `/llms.txt` | Ringkasan situs untuk LLM | `api/md.php?jenis=llms` |
| `/sitemap.xml` | Beranda, halaman info, produk, koleksi | `api/sitemap.php` |
| `/mcp` | MCP server (Streamable HTTP, hanya-baca): search_products, get_product, list_artists, store_info, create_whatsapp_order | `api/mcp.php` |
| `/.well-known/mcp/server-card.json` | MCP Server Card | statis |
| WebMCP | Alat di browser (`navigator.modelContext`) | `js/webmcp.js` |
| `/robots.txt` | `Content-Signal: search=yes, ai-input=yes, ai-train=no` | statis |
| `/about`, `/contact`, `/terms`, `/privacy` (= `tentang.html`, `kontak.html`, `ketentuan.html`) | Tentang, Kontak, Syarat & Ketentuan | statis (`css/halaman.css`) |
| `/harga` (`/pricing`) | Daftar harga tanpa JavaScript | `api/harga.php` |

Isi untuk mesin dibuat dari database lewat `api/_konten.php`, jadi ikut berubah saat produk diedit.

## Struktur

| Path | Isi |
|---|---|
| `index.html` | Kerangka halaman |
| `css/style.css` | 4 tema (token di bagian atas) |
| `js/tema-awal.js` | Memasang tema & font sebelum halaman tampil |
| `js/app.js` | Slider, kategori artis, katalog, detail produk, keranjang, WhatsApp, pemutar lagu |
| `content/*.json` | Isi awal / cadangan (isi aktif ada di database) |
| `img/produk/` | Foto produk lama (dari Tokopedia) |
| `tools/import-produk.py` | Impor/sinkron produk dari export Tokopedia/TikTok Shop Seller |

## Sinkron dari Tokopedia

1. Seller Center → Kelola produk → Tindakan sekaligus → Edit produk → unduh template (.zip).
2. Ekstrak, lalu `python3 tools/import-produk.py <file1.xlsx> <file2.xlsx>`.
3. Produk lama diperbarui (nama, harga, foto, deskripsi); artis/jenis/pre-order/tampil hasil edit admin tetap. Produk baru masuk paling atas dengan tanda BARU.
4. Catatan: isi aktif sekarang ada di database, jadi hasil impor ke `content/produk.json` belum otomatis masuk website. Minta asisten memasukkannya bila perlu.

## Coba di komputer

`python3 -m http.server 8000` lalu buka http://localhost:8000 (isi diambil dengan `fetch`, jadi tidak bisa dibuka langsung sebagai file).

## Versi file (cache)

`index.html` memuat CSS/JS dengan `?v=<tanggal>`. Setiap kali `css/style.css`, `js/app.js` atau `js/tema-awal.js` diubah, ganti angka `v` agar browser pengunjung langsung memakai versi baru. Isi dari database selalu terbaru tanpa perlu diganti.
