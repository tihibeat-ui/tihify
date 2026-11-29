# tihify

Website toko kaos musik **tihify** (J-Rock, J-Pop, K-Pop, beatbox). Situs statis: HTML + CSS + JS, tanpa server dan tanpa build. Bisa di-hosting gratis di GitHub Pages atau Cloudflare Pages.

## Struktur

| Path | Isi |
|---|---|
| `index.html` | Halaman utama |
| `css/style.css` | Tema Bold Pop (warna & huruf di bagian `:root`) |
| `js/app.js` | Katalog, filter, detail produk, keranjang, pesan WhatsApp. **Pengaturan toko (nomor WA) di bagian atas file.** |
| `data/produk.js` | Data produk (dibuat otomatis, jangan diedit manual) |
| `img/produk/` | Foto produk (WebP 800px) |
| `tools/import-produk.py` | Impor ulang produk dari export Tokopedia/TikTok Shop Seller |
| `design/` | Mockup tema yang dipilih |

## Memperbarui produk

1. Tokopedia Seller → Kelola produk → Tindakan sekaligus → Edit produk → unduh template (.zip).
2. Ekstrak, lalu jalankan `python3 tools/import-produk.py <file1.xlsx> <file2.xlsx>`.
3. Commit & push. Artis baru yang belum dikenal masuk genre "Lainnya"; tambahkan di daftar `GENRE` di skrip.

## Coba di komputer

Buka `index.html` langsung di browser, atau `python3 -m http.server 8000` lalu buka http://localhost:8000.
