# tihify

Website **tihify**: toko merch unofficial (fan-made) band & musisi J-Rock, J-Pop, K-Pop, dan global. Situs statis: HTML + CSS + JS, tanpa server dan tanpa build. Bisa di-hosting gratis di GitHub Pages atau Cloudflare Pages.

## Struktur

| Path | Isi |
|---|---|
| `index.html` | Halaman utama |
| `css/style.css` | Tema Bold Pop (warna & huruf di bagian `:root`) |
| `js/app.js` | Slider, kategori artis, katalog, detail produk, keranjang, pesan WhatsApp. **Pengaturan toko (nomor WA) di bagian atas file.** |
| `data/produk.js` | Data produk dari Tokopedia (dibuat otomatis, jangan diedit manual) |
| `data/produk-manual.js` | Produk tambahan di luar Tokopedia: merch pre-order, hoodie, totebag, dll. |
| `data/slides.js` | Slide halaman depan (merch terbaru / pre-order) |
| `img/produk/` | Foto produk (WebP 800px) |
| `tools/import-produk.py` | Impor ulang produk dari export Tokopedia/TikTok Shop Seller |
| `design/` | Mockup tema yang dipilih |

## Memperbarui produk

1. Tokopedia Seller → Kelola produk → Tindakan sekaligus → Edit produk → unduh template (.zip).
2. Ekstrak, lalu jalankan `python3 tools/import-produk.py <file1.xlsx> <file2.xlsx>`.
3. Commit & push. Artis baru yang belum dikenal masuk genre "Lainnya"; tambahkan di daftar `GENRE` di skrip.

## Menambah merch pre-order

1. Unggah foto ke `img/produk/`.
2. Tambahkan produk di `data/produk-manual.js` (ada contoh di file itu), isi `po` dengan keterangan pre-order.
3. Tambahkan/ubah slide di `data/slides.js` supaya tampil di halaman depan.

## Coba di komputer

Buka `index.html` langsung di browser, atau `python3 -m http.server 8000` lalu buka http://localhost:8000.
