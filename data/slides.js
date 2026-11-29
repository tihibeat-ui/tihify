/* ================================================================
   SLIDE HALAMAN DEPAN — urutan di sini = urutan tampil.
   label   : teks stiker kecil, mis. "PRE-ORDER", "NEW DROP", "RESTOCK"
   artis   : nama artis persis seperti di data produk (dipakai untuk foto & tombol)
   judul   : judul besar slide
   sub     : 1 kalimat keterangan
   produk  : (opsional) ID produk yang fotonya ditampilkan; kosong = foto terbaru artis
   warna   : pink | blue | mint | orange
   ================================================================ */
window.SLIDES = [
  { label: "J-ROCK LEGEND", artis: "L'Arc~en~Ciel", judul: "Over The L'Arc~en~Ciel", sub: "Desain dari film dokumenter 2015. Merch konser Jakarta 2027 segera hadir, pantau terus!", produk: [], warna: "pink" },
  // Saat merch PO siap: tambahkan produknya di data/produk-manual.js, lalu pakai slide seperti ini:
  // { label: "PRE-ORDER", artis: "L'Arc~en~Ciel", judul: "Live Jakarta 2027", sub: "Kuota PO terbatas. PO ditutup ...", produk: ["id-produk-po"], warna: "pink" },
  { label: "NEW DROP", artis: "YOASOBI", judul: "Cover Art Series", sub: "Gunjou, Haruka, Halzion, The Book, dan desain cover art lainnya.", produk: [], warna: "blue" },
  { label: "TOUR MERCH", artis: "One Ok Rock", judul: "Luxury Disease Tour", sub: "Desain Asia Tour 2023 dan cover art Luxury Disease.", produk: [], warna: "orange" },
  { label: "K-POP", artis: "aespa", judul: "My World & Spicy", sub: "Merch aespa dengan pilihan warna dan ukuran lengkap.", produk: [], warna: "mint" },
];
