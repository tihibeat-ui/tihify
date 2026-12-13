/* tihify — WebMCP: alat untuk agen di dalam browser (navigator.modelContext).
   Hanya-baca + membuka produk/menyiapkan pesan; tidak ada yang dikirim tanpa pembeli. Aman bila API tidak ada. */
(() => {
  "use strict";
  /* navigator.modelContext bisa disuntikkan agen/ekstensi setelah halaman dimuat: daftar saat tersedia. */

  let dataP = null;
  const data = () => dataP ||= fetch("api/isi.php", { cache: "no-store", credentials: "same-origin" })
    .then(r => (r.ok ? r.json() : Promise.reject(r.status)))
    .catch(() => Promise.all(["produk", "artis", "pengaturan", "halaman"].map(k => fetch(`content/${k}.json`).then(r => r.json())))
      .then(([produk, artis, pengaturan, halaman]) => ({ produk, artis, pengaturan, halaman })))
    .then(d => {
      const produk = (d.produk?.produk || []).filter(p => p && p.tampil !== false && p.id && (p.varian || []).length).map(p => {
        const h = p.varian.map(v => Number(v.harga) || 0);
        const stok = p.stok === "" || p.stok == null || isNaN(p.stok) ? null : Math.max(0, Math.floor(p.stok));
        return { id: p.id, name: p.nama, artist: p.artis || "", type: p.jenis || "", collection: p.koleksi || "",
          availability: stok === 0 ? "sold_out" : p.preorder ? "preorder" : "in_stock", preorder: p.preorder || "", stock: stok,
          price_min: Math.min(...h), price_max: Math.max(...h), currency: "IDR",
          variants: p.varian.map(v => ({ option: String(v.pilihan), price: Number(v.harga) || 0 })),
          description: p.deskripsi || "", images: (p.foto || []).map(f => new URL(String(f).replace(/^\/+/, ""), location.href).href),
          url: new URL("./?p=" + encodeURIComponent(p.id), location.href).href };
      });
      return { produk, pengaturan: d.pengaturan || {}, halaman: d.halaman || {} };
    });
  const ok = o => ({ content: [{ type: "text", text: JSON.stringify(o) }] });
  const gagal = t => ({ content: [{ type: "text", text: t }], isError: true });
  const ringkas = ({ variants, description, images, ...p }) => ({ ...p, image: images[0] || null });
  const rp = n => "Rp" + Number(n).toLocaleString("id-ID");

  const tools = [
    {
      name: "search_products",
      description: "Cari merch unofficial di katalog tihify (harga IDR) berdasarkan kata kunci, artis, jenis, atau status pre-order.",
      inputSchema: { type: "object", properties: {
        query: { type: "string", description: "Kata kunci nama produk/artis/jenis" },
        artist: { type: "string", description: "Nama artis persis, mis. YOASOBI" },
        type: { type: "string", description: "Jenis merch, mis. Kaos" },
        preorder_only: { type: "boolean" }, limit: { type: "integer", minimum: 1, maximum: 100 } } },
      annotations: { readOnlyHint: true },
      async execute(a = {}) {
        const { produk } = await data(); const q = String(a.query || "").toLowerCase().split(/\s+/).filter(Boolean);
        const hasil = produk.filter(p => (!a.artist || p.artist.toLowerCase() === String(a.artist).toLowerCase()) &&
          (!a.type || p.type.toLowerCase() === String(a.type).toLowerCase()) && (!a.preorder_only || p.availability === "preorder") &&
          q.every(w => `${p.name} ${p.artist} ${p.type} ${p.collection}`.toLowerCase().includes(w)));
        return ok({ total: hasil.length, products: hasil.slice(0, Math.min(100, a.limit || 20)).map(ringkas) });
      },
    },
    {
      name: "get_product",
      description: "Detail satu produk tihify: semua varian (warna/ukuran) dan harga, deskripsi, foto, status stok/pre-order.",
      inputSchema: { type: "object", properties: { id: { type: "string", description: "ID produk dari search_products" } }, required: ["id"] },
      annotations: { readOnlyHint: true },
      async execute({ id } = {}) { const p = (await data()).produk.find(x => x.id === id); return p ? ok(p) : gagal("Produk tidak ditemukan."); },
    },
    {
      name: "list_artists",
      description: "Daftar artis/band yang punya merch di tihify beserta jumlah produknya.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      async execute() {
        const n = {}; (await data()).produk.filter(p => !p.collection).forEach(p => (n[p.artist] = (n[p.artist] || 0) + 1));
        return ok({ artists: Object.entries(n).map(([name, products]) => ({ name, products })) });
      },
    },
    {
      name: "open_product",
      description: "Buka halaman detail produk di tab ini supaya pengguna bisa memilih varian dan menambah ke keranjang.",
      inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
      async execute({ id } = {}) {
        const p = (await data()).produk.find(x => x.id === id); if (!p) return gagal("Produk tidak ditemukan.");
        location.hash = "#p-" + id; return ok({ opened: p.url, name: p.name });
      },
    },
    {
      name: "create_whatsapp_order",
      description: "Susun teks pesanan + subtotal dan link wa.me ke admin tihify. Pembeli sendiri yang mengirim; tidak memproses pembayaran.",
      inputSchema: { type: "object", properties: { items: { type: "array", items: { type: "object", properties: {
        id: { type: "string" }, variant: { type: "string" }, qty: { type: "integer", minimum: 1, maximum: 99 } }, required: ["id", "variant"] } } }, required: ["items"] },
      annotations: { readOnlyHint: true },
      async execute({ items } = {}) {
        const { produk, pengaturan: S } = await data(); let total = 0; const baris = [];
        for (const [i, it] of (items || []).entries()) {
          const p = produk.find(x => x.id === it.id); if (!p) return gagal("Produk tidak ditemukan: " + it.id);
          const v = p.variants.find(x => x.option === it.variant); if (!v) return gagal(`Varian '${it.variant}' tidak ada. Pilihan: ${p.variants.map(x => x.option).join(", ")}`);
          if (p.availability === "sold_out") return gagal(p.name + " sedang habis.");
          const q = Math.max(1, Math.min(99, it.qty || 1)); total += q * v.price;
          baris.push(`${i + 1}. ${p.availability === "preorder" ? "[PRE-ORDER] " : ""}${p.artist} — ${p.name} (${v.option}) × ${q} = ${rp(q * v.price)}`);
        }
        if (!baris.length) return gagal("items kosong.");
        const teks = `Halo ${S.nama_toko || "tihify"}, saya mau pesan:\n\n${baris.join("\n")}\n\nSubtotal: ${rp(total)}\n\nNama:\nAlamat lengkap:\nPembayaran (Transfer/COD):`;
        const wa = String(S.whatsapp || "").replace(/\D/g, "").replace(/^0/, "62");
        return ok({ subtotal: total, currency: "IDR", message: teks, whatsapp_url: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(teks)}` : null });
      },
    },
  ];

  let sudah = false;
  function daftar() {
    const mc = navigator.modelContext;
    if (sudah || !mc || (typeof mc.registerTool !== "function" && typeof mc.provideContext !== "function")) return sudah;
    sudah = true;
    try {
      if (typeof mc.registerTool === "function") tools.forEach(t => { try { mc.registerTool(t); } catch (e) { console.warn("WebMCP", t.name, e); } });
      else mc.provideContext({ tools });
    } catch (e) { console.warn("WebMCP", e); }
    return true;
  }
  if (!daftar()) {
    document.addEventListener("DOMContentLoaded", daftar, { once: true });
    addEventListener("load", daftar, { once: true });
    let n = 0; const t = setInterval(() => { if (daftar() || ++n > 40) clearInterval(t); }, 250);
  }
})();
