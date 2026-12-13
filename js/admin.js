/* tihify — mode edit. Dimuat oleh app.js hanya bila admin sudah masuk (api/isi.php → admin).
   Semua perubahan disimpan ke database lewat api/simpan.php, lalu halaman dimuat ulang. */
(() => {
  "use strict";
  const T = window.TIHIFY; if (!T) return;
  const { D, ADMIN, esc } = T;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clone = o => JSON.parse(JSON.stringify(o ?? null));
  const slug = t => String(t).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const get = (o, p) => p.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
  const set = (o, p, v) => { const ks = p.split("."); let x = o; ks.slice(0, -1).forEach(k => { if (typeof x[k] !== "object" || x[k] === null) x[k] = {}; x = x[k]; }); x[ks.at(-1)] = v; };
  const thumb = p => (/^(https?:)?\/\//.test(p) ? p : String(p || "").replace(/^\/+/, ""));

  /* ---------- Pilihan untuk isian ---------- */
  const namaArtis = () => [...new Set([...D.artis.map(a => a.nama), ...D.produk.map(p => p.artis)].filter(Boolean))];
  const namaJenis = () => [...new Set([...(D.pengaturan.jenis || []).map(j => j.nama), ...D.produk.map(p => p.jenis)].filter(Boolean))];
  const namaKoleksi = () => [...new Set(D.produk.map(p => p.koleksi).filter(Boolean))];

  /* ---------- Skema form ---------- */
  const F = {
    produk: () => [
      { k: "foto", t: "imgs", l: "Foto", h: "Foto pertama = foto utama. Disarankan persegi (1:1)." },
      { k: "nama", t: "str", l: "Nama produk", req: 1 },
      { k: "artis", t: "dl", l: "Artis", opt: namaArtis(), req: 1, h: "Pilih dari daftar, atau ketik nama artis baru." },
      { k: "jenis", t: "dl", l: "Jenis merch", opt: namaJenis(), half: 1 },
      { k: "koleksi", t: "dl", l: "Koleksi khusus", opt: namaKoleksi(), half: 1, h: "Opsional. Produk koleksi tidak tampil di kartu artis, hanya di koleksinya & Semua." },
      { k: "varian", t: "list", l: "Varian & harga", req: 1, sub: [{ k: "pilihan", t: "str", l: "Pilihan (mis. Hitam, XL)" }, { k: "harga", t: "num", l: "Harga (Rp)" }], add: "+ Tambah varian",
        h: "Format pilihan: 'XL' atau 'Hitam, XL'. Satu pilihan saja? Tulis 'Satu model'." },
      { k: "harga_coret", t: "num", l: "Harga coret (Rp)", half: 1, h: "Opsional." },
      { k: "stok", t: "num", l: "Stok", half: 1, kosong: 1, h: "Kosong = tidak ditampilkan. 0 = HABIS." },
      { k: "preorder", t: "text", l: "Keterangan pre-order", h: "Isi bila produk PRE-ORDER. Kosongkan bila ready stock." },
      { k: "deskripsi", t: "text", l: "Deskripsi", rows: 4 },
      { k: "tokopedia", t: "str", l: "Link Tokopedia", h: "Opsional. Tombol 'Beli di Tokopedia' muncul bila diisi." },
      { k: "tampil", t: "bool", l: "Tampilkan di website", def: true },
      { k: "baru", t: "bool", l: "Tandai BARU" },
    ],
    slides: () => [
      { k: "tampil", t: "bool", l: "Tampilkan", def: true },
      { k: "banner", t: "img", l: "Poster / banner", h: "Opsional, ukuran 16:9. Bila diisi, slide tampil sebagai poster penuh." },
      { k: "label", t: "str", l: "Label stiker", half: 1, h: "Mis. PRE-ORDER, NEW DROP." },
      { k: "artis", t: "dl", l: "Artis", opt: namaArtis(), half: 1 },
      { k: "judul", t: "str", l: "Judul besar", req: 1 },
      { k: "sub", t: "text", l: "Keterangan" },
      { k: "koleksi", t: "dl", l: "Koleksi (opsional)", opt: namaKoleksi(), half: 1, h: "Tombol slide membuka koleksi ini." },
      { k: "tombol", t: "str", l: "Teks tombol", half: 1, h: "Kosong = 'Lihat merch <artis>'." },
      { k: "teks_di_poster", t: "bool", l: "Poster sudah berisi tulisan (judul tidak ditimpa di layar lebar)" },
      { k: "fokus", t: "str", l: "Titik fokus poster", half: 1, h: "Format 'X% Y%', mis. '50% 30%'." },
      { k: "warna", t: "sel", l: "Warna latar (tanpa poster)", half: 1, opt: [["aksen1", "Aksen 1 (pink)"], ["aksen2", "Aksen 2 (biru)"], ["aksen3", "Aksen 3 (mint)"], ["aksen4", "Aksen 4 (oranye)"]] },
      { k: "foto", t: "imgs", l: "Foto slide (maks. 3, tanpa poster)", max: 3, h: "Kosong = otomatis memakai foto produk artis." },
    ],
    artis: () => [
      { k: "nama", t: "str", l: "Nama artis", req: 1, h: "Mengganti nama ikut mengganti artis di semua produknya." },
      { k: "foto", t: "img", l: "Logo / foto kartu", h: "Kosong = memakai foto produk pertama." },
      { k: "keterangan", t: "str", l: "Keterangan" },
    ],
    halaman: () => [
      { sec: "Judul tab & Google" },
      { k: "seo.judul", t: "str", l: "Judul (tab browser)" },
      { k: "seo.deskripsi", t: "text", l: "Deskripsi (Google & share link)" },
      { sec: "Bagian Pilih Artis" },
      { k: "artis.judul", t: "str", l: "Judul", half: 1 },
      { k: "artis.sub", t: "str", l: "Keterangan", half: 1 },
      { k: "katalog.judul", t: "str", l: "Judul katalog" },
      { sec: "Cara Pesan" },
      { k: "cara.judul", t: "str", l: "Judul" },
      { k: "cara.langkah", t: "list", l: "Langkah", sub: [{ k: "judul", t: "str", l: "Judul" }, { k: "teks", t: "text", l: "Teks" }], add: "+ Tambah langkah" },
      { k: "cara.catatan", t: "str", l: "Catatan di bawah" },
      { sec: "FAQ" },
      { k: "faq.judul", t: "str", l: "Judul" },
      { k: "faq.daftar", t: "list", l: "Pertanyaan", sub: [{ k: "tanya", t: "str", l: "Pertanyaan" }, { k: "jawab", t: "text", l: "Jawaban" }], add: "+ Tambah pertanyaan" },
      { sec: "Kotak ajakan chat & footer" },
      { k: "cta.judul", t: "str", l: "Judul ajakan", half: 1 },
      { k: "cta.tombol", t: "str", l: "Teks tombol", half: 1 },
      { k: "disclaimer", t: "text", l: "Keterangan unofficial (footer)" },
    ],
    pengaturan: () => [
      { k: "tema", t: "sel", l: "Tema website", opt: [["bold-pop", "Bold Pop (kuning, garis tebal)"], ["pastel", "Pastel Ceria"], ["mewah", "Mewah Gelap"], ["minimalis", "Minimalis Bersih"]] },
      { k: "nama_toko", t: "str", l: "Nama toko", half: 1 },
      { k: "whatsapp", t: "str", l: "Nomor WhatsApp", half: 1, h: "Format 62xxxxxxxxxx." },
      { k: "tokopedia", t: "str", l: "Link toko Tokopedia" },
      { k: "slide_detik", t: "num", l: "Durasi tiap slide (detik)", half: 1 },
      { k: "jenis", t: "list", l: "Jenis merch", sub: [{ k: "nama", t: "str", l: "Nama jenis" }], add: "+ Tambah jenis" },
      { sec: "Pemutar lagu" },
      { k: "lagu.tampil", t: "bool", l: "Tampilkan pemutar lagu" },
      { k: "lagu.judul", t: "str", l: "Judul lagu", half: 1 },
      { k: "lagu.artis", t: "str", l: "Artis", half: 1 },
      { k: "lagu.url", t: "str", l: "Link lagu (YouTube / Spotify)" },
    ],
  };

  /* ---------- Pembuat isian ---------- */
  let dlN = 0;
  const imgItem = p => `<span class="a-img" data-src="${esc(p)}"><img src="${esc(thumb(p))}" alt=""><button type="button" class="a-mv" data-mv="-1" aria-label="Geser kiri">‹</button><button type="button" class="a-mv r" data-mv="1" aria-label="Geser kanan">›</button><button type="button" class="a-x" aria-label="Hapus foto">✕</button></span>`;
  function input(f, v) {
    const id = "af" + (++dlN);
    if (f.t === "text") return `<textarea id="${id}" rows="${f.rows || 2}" data-t="text">${esc(v ?? "")}</textarea>`;
    if (f.t === "num") return `<input id="${id}" type="number" inputmode="numeric" min="0" step="1" data-t="num" value="${v === null || v === undefined || v === "" ? "" : esc(v)}">`;
    if (f.t === "sel") return `<select id="${id}" data-t="sel">${f.opt.map(([a, b]) => `<option value="${esc(a)}"${a === v ? " selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
    if (f.t === "dl") return `<input id="${id}" data-t="str" list="${id}l" value="${esc(v ?? "")}" autocomplete="off"><datalist id="${id}l">${f.opt.map(o => `<option value="${esc(o)}">`).join("")}</datalist>`;
    return `<input id="${id}" data-t="str" value="${esc(v ?? "")}">`;
  }
  function row(sub, o = {}) {
    return `<div class="a-row">${sub.map(s => `<label class="a-f${s.t === "num" ? " sm" : ""}"><span>${esc(s.l)}</span>${input(s, o[s.k]).replace("data-t=", `data-f="${s.k}" data-t=`)}</label>`).join("")}
      <span class="a-rbtn"><button type="button" class="a-up" aria-label="Naikkan">↑</button><button type="button" class="a-del" aria-label="Hapus">✕</button></span></div>`;
  }
  function field(f, obj) {
    if (f.sec) return `<h4 class="a-sec">${esc(f.sec)}</h4>`;
    const v = get(obj, f.k);
    const hint = f.h ? `<small>${esc(f.h)}</small>` : "";
    const cls = `a-f${f.half ? " half" : ""}`;
    if (f.t === "bool") return `<label class="a-f a-bool"><input type="checkbox" data-k="${f.k}" data-t="bool"${(v ?? f.def) ? " checked" : ""}> <span>${esc(f.l)}</span></label>`;
    if (f.t === "img" || f.t === "imgs") {
      const list = f.t === "img" ? (v ? [v] : []) : (v || []);
      return `<div class="${cls}"><span>${esc(f.l)}</span><div class="a-imgs" data-k="${f.k}" data-t="${f.t}" data-max="${f.t === "img" ? 1 : (f.max || 20)}">${list.map(imgItem).join("")}<button type="button" class="a-add-img" aria-label="Tambah foto">+<input type="file" accept="image/*" ${f.t === "imgs" ? "multiple" : ""} hidden></button></div>${hint}</div>`;
    }
    if (f.t === "list") return `<div class="a-f"><span>${esc(f.l)}</span><div class="a-list" data-k="${f.k}" data-t="list" data-sub='${esc(JSON.stringify(f.sub))}'>${(v || []).map(o => row(f.sub, o)).join("")}</div><button type="button" class="a-add">${esc(f.add || "+ Tambah")}</button>${hint}</div>`;
    return `<label class="${cls}"><span>${esc(f.l)}${f.req ? " *" : ""}</span>${input(f, v).replace("data-t=", `data-k="${f.k}" data-t=`)}${hint}</label>`;
  }
  const nilai = el => {
    const t = el.dataset.t;
    if (t === "bool") return el.checked;
    if (t === "num") return el.value.trim() === "" ? null : Math.max(0, Math.floor(Number(el.value)));
    return el.value.trim();
  };
  function baca(form, obj, fields) {
    fields.filter(f => f.k).forEach(f => {
      const el = form.querySelector(`[data-k="${CSS.escape(f.k)}"]`); if (!el) return;
      let v;
      if (f.t === "img") v = el.querySelector(".a-img")?.dataset.src || "";
      else if (f.t === "imgs") v = $$(".a-img", el).map(x => x.dataset.src);
      else if (f.t === "list") v = $$(".a-row", el).map(r => Object.fromEntries($$("[data-f]", r).map(i => [i.dataset.f, nilai(i)])))
        .filter(o => Object.values(o).some(x => x !== "" && x !== null));
      else v = nilai(el);
      if (f.t === "num" && v === null && !f.kosong) v = 0;
      if (f.k === "stok" && v === null) { delete obj.stok; return; }
      set(obj, f.k, v);
    });
    return obj;
  }

  /* ---------- Panel ---------- */
  const panel = document.createElement("aside");
  panel.className = "a-drw"; panel.hidden = true; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-modal", "true");
  const scrim = document.createElement("div"); scrim.className = "a-scrim"; scrim.hidden = true;
  document.body.append(scrim, panel);
  let aktif = null; // { judul, fields, obj, simpan(obj), hapus?() }
  function buka(cfg) {
    aktif = cfg; dlN = 0;
    panel.innerHTML = `<header><h3>${esc(cfg.judul)}</h3><button type="button" class="a-close" aria-label="Tutup">✕</button></header>
      <form class="a-body" novalidate>${cfg.atas || ""}${cfg.fields.map(f => field(f, cfg.obj)).join("")}</form>
      <p class="a-msg" role="status"></p>
      <footer>${cfg.hapus ? `<button type="button" class="a-hapus">Hapus</button>` : ""}<button type="button" class="a-batal">Batal</button><button type="button" class="a-simpan">Simpan</button></footer>`;
    panel.hidden = scrim.hidden = false; document.documentElement.classList.add("a-lock");
    panel.querySelector("input:not([type=file]),textarea,select")?.focus({ preventScroll: true });
  }
  function tutup() { panel.hidden = scrim.hidden = true; panel.innerHTML = ""; aktif = null; document.documentElement.classList.remove("a-lock"); }
  const pesan = (t, err) => { const m = $(".a-msg", panel); if (m) { m.textContent = t; m.classList.toggle("err", !!err); } };

  /* ---------- Server ---------- */
  async function api(url, body, isForm) {
    const r = await fetch(url, { method: "POST", credentials: "same-origin", headers: { "X-CSRF": ADMIN.csrf, ...(isForm ? {} : { "Content-Type": "application/json" }) }, body: isForm ? body : JSON.stringify(body) });
    const j = await r.json().catch(() => ({ ok: false, pesan: "Server error (" + r.status + ")" }));
    if (!j.ok) throw new Error(j.pesan || "Gagal");
    return j;
  }
  const versi = { ...(D.versi || {}) };
  async function simpanIsi(kunci, isi) {
    const j = await api("api/simpan.php", { kunci, isi, versi: versi[kunci] });
    versi[kunci] = j.versi;
  }
  const muatUlang = () => { sessionStorage.setItem("a-scroll", String(scrollY)); location.reload(); };
  try { const y = sessionStorage.getItem("a-scroll"); if (y) { sessionStorage.removeItem("a-scroll"); requestAnimationFrame(() => scrollTo(0, +y)); } } catch (_) {}

  /* ---------- Aksi panel ---------- */
  panel.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.matches(".a-close,.a-batal")) return tutup();
    if (b.matches(".a-add")) { const l = b.previousElementSibling; l.insertAdjacentHTML("beforeend", row(JSON.parse(l.dataset.sub))); l.lastElementChild.querySelector("input,textarea")?.focus(); return; }
    if (b.matches(".a-del")) return b.closest(".a-row").remove();
    if (b.matches(".a-up")) { const r = b.closest(".a-row"); if (r.previousElementSibling) r.parentNode.insertBefore(r, r.previousElementSibling); return; }
    if (b.matches(".a-x")) return b.closest(".a-img").remove();
    if (b.matches(".a-mv")) { const it = b.closest(".a-img"), to = b.dataset.mv === "1" ? it.nextElementSibling : it.previousElementSibling;
      if (to?.classList.contains("a-img")) b.dataset.mv === "1" ? to.after(it) : to.before(it); return; }
    if (b.matches(".a-add-img")) { if (e.target === b) b.querySelector("input").click(); return; }
    if (b.matches(".a-simpan,.a-hapus")) {
      const btns = $$("footer button", panel); btns.forEach(x => x.disabled = true);
      try {
        if (b.matches(".a-hapus")) { if (!confirm("Hapus permanen? (Versi lama tetap tersimpan di riwayat database.)")) throw null; pesan("Menghapus…"); await aktif.hapus(); }
        else { const obj = baca($(".a-body", panel), clone(aktif.obj) || {}, aktif.fields); const salah = aktif.cek?.(obj); if (salah) throw new Error(salah); pesan("Menyimpan…"); await aktif.simpan(obj); }
        pesan("Tersimpan ✓"); muatUlang();
      } catch (err) { btns.forEach(x => x.disabled = false); if (err) pesan(err.message, true); else pesan(""); }
    }
  });
  panel.addEventListener("change", async e => {
    const inp = e.target; if (!inp.matches('.a-add-img input[type=file]')) return;
    const box = inp.closest(".a-imgs"), max = +box.dataset.max, files = [...inp.files]; inp.value = "";
    for (const f of files) {
      pesan("Mengunggah " + f.name + "…");
      try {
        const fd = new FormData(); fd.append("foto", f);
        const j = await api("api/unggah.php", fd, true);
        if (max === 1) $$(".a-img", box).forEach(x => x.remove());
        if ($$(".a-img", box).length >= max) { pesan("Maksimal " + max + " foto.", true); break; }
        box.querySelector(".a-add-img").insertAdjacentHTML("beforebegin", imgItem(j.path));
        pesan("Foto terunggah. Jangan lupa Simpan.");
      } catch (err) { pesan(err.message, true); break; }
    }
  });
  scrim.addEventListener("click", tutup);
  addEventListener("keydown", e => { if (e.key === "Escape" && aktif) tutup(); });

  /* ---------- Editor tiap bagian ---------- */
  const posisi = (n, i) => `<label class="a-f half"><span>Urutan (1–${n})</span><input type="number" min="1" max="${n}" step="1" data-pos value="${i + 1}"></label>`;
  const ambilPos = (n) => { const v = Math.floor(Number($("[data-pos]", panel)?.value)); return Math.min(n, Math.max(1, v || 1)) - 1; };
  const taruh = (arr, item, from, to) => { if (from >= 0) arr.splice(from, 1); arr.splice(to, 0, item); };

  function editProduk(id) {
    const list = clone(D.produk), i = list.findIndex(p => p.id === id), baru = i < 0;
    const obj = baru ? { id: "", nama: "", artis: "", jenis: "Kaos", tampil: true, baru: true, preorder: "", harga_coret: 0, foto: [], varian: [{ pilihan: "", harga: 0 }], deskripsi: "", tokopedia: "", sumber: "manual" } : list[i];
    buka({
      judul: baru ? "Produk baru" : "Edit produk", obj, fields: F.produk(),
      atas: posisi(list.length + (baru ? 1 : 0), baru ? 0 : i),
      cek: o => !o.nama ? "Nama produk wajib diisi." : !o.artis ? "Artis wajib diisi." : !o.varian.length ? "Minimal satu varian." :
        o.varian.some(v => !v.pilihan) ? "Setiap varian perlu nama pilihan." : "",
      simpan: async o => {
        o.varian = o.varian.map(v => ({ pilihan: v.pilihan, harga: v.harga || 0 }));
        if (!o.koleksi) delete o.koleksi;
        if (baru) { let s = slug(o.nama).slice(0, 60) || "produk", n = s, k = 2; while (list.some(p => p.id === n)) n = s + "-" + k++; o.id = n; }
        taruh(list, o, i, ambilPos(list.length + (baru ? 1 : 0)));
        await simpanIsi("produk", { ...D.raw.produk, produk: list });
        if (!D.artis.some(a => a.nama === o.artis)) await simpanIsi("artis", { ...D.raw.artis, artis: [...clone(D.artis), { nama: o.artis, foto: "", keterangan: "" }] });
        if (o.jenis && !(D.pengaturan.jenis || []).some(j => j.nama === o.jenis)) await simpanIsi("pengaturan", { ...clone(D.pengaturan), jenis: [...(D.pengaturan.jenis || []), { nama: o.jenis }] });
        if (location.hash === "#p-" + id) history.replaceState(null, "", location.pathname + location.search);
      },
      hapus: baru ? null : async () => { list.splice(i, 1); await simpanIsi("produk", { ...D.raw.produk, produk: list }); history.replaceState(null, "", location.pathname + location.search); },
    });
  }
  function editSlide(si) {
    const list = clone(D.slides), baru = si == null || !list[si], i = baru ? -1 : si;
    const obj = baru ? { tampil: true, label: "NEW DROP", artis: "", judul: "", sub: "", tombol: "", warna: "aksen1", foto: [] } : list[i];
    buka({
      judul: baru ? "Slide baru" : "Edit slide", obj, fields: F.slides(),
      atas: posisi(list.length + (baru ? 1 : 0), baru ? 0 : i),
      cek: o => !o.judul ? "Judul wajib diisi." : o.fokus && !/^[\d.]+% [\d.]+%$/.test(o.fokus) ? "Format titik fokus: '50% 30%'." : "",
      simpan: async o => { ["banner", "koleksi", "fokus"].forEach(k => { if (!o[k]) delete o[k]; }); if (!o.teks_di_poster) delete o.teks_di_poster;
        taruh(list, o, i, ambilPos(list.length + (baru ? 1 : 0))); await simpanIsi("slides", { ...D.raw.slides, slides: list }); },
      hapus: baru ? null : async () => { list.splice(i, 1); await simpanIsi("slides", { ...D.raw.slides, slides: list }); },
    });
  }
  function editArtis(nama) {
    const list = clone(D.artis); let i = list.findIndex(a => a.nama === nama);
    const baru = nama == null;
    if (!baru && i < 0) { list.push({ nama, foto: "", keterangan: "" }); i = list.length - 1; }
    const obj = baru ? { nama: "", foto: "", keterangan: "" } : list[i];
    const jumlah = baru ? 0 : D.produk.filter(p => p.artis === nama).length;
    buka({
      judul: baru ? "Artis baru" : "Edit artis", obj, fields: F.artis(),
      atas: posisi(list.length + (baru ? 1 : 0), baru ? 0 : i),
      cek: o => !o.nama ? "Nama wajib diisi." : list.some((a, k) => k !== i && a.nama === o.nama) ? "Nama artis sudah ada." : "",
      simpan: async o => {
        taruh(list, o, baru ? -1 : i, ambilPos(list.length + (baru ? 1 : 0)));
        await simpanIsi("artis", { ...D.raw.artis, artis: list });
        if (!baru && o.nama !== nama) {
          const pr = clone(D.produk).map(p => (p.artis === nama ? { ...p, artis: o.nama } : p));
          await simpanIsi("produk", { ...D.raw.produk, produk: pr });
          const sl = clone(D.slides).map(s => (s.artis === nama ? { ...s, artis: o.nama } : s));
          await simpanIsi("slides", { ...D.raw.slides, slides: sl });
        }
      },
      hapus: baru ? null : async () => {
        if (jumlah) throw new Error(`Masih ada ${jumlah} produk dengan artis ini. Pindahkan/hapus produknya dulu.`);
        list.splice(i, 1); await simpanIsi("artis", { ...D.raw.artis, artis: list });
      },
    });
  }
  function editHalaman() {
    buka({ judul: "Teks halaman", obj: clone(D.halaman), fields: F.halaman(), simpan: o => simpanIsi("halaman", o) });
  }
  function editPengaturan() {
    buka({ judul: "Pengaturan toko", obj: clone(D.pengaturan), fields: F.pengaturan(), simpan: o => simpanIsi("pengaturan", o) });
  }
  function editAkun() {
    buka({
      judul: "Akun admin", obj: {}, atas: `<p class="a-note">Masuk sebagai <b>${esc(ADMIN.username)}</b>.</p>
        <label class="a-f"><span>Password baru (min. 8 karakter)</span><input type="password" data-pw1 autocomplete="new-password"></label>
        <label class="a-f"><span>Ulangi password baru</span><input type="password" data-pw2 autocomplete="new-password"></label>
        <p class="a-note"><a href="api/cadangan.php">⬇ Unduh cadangan semua isi (JSON)</a></p>`, fields: [],
      simpan: async () => {
        const a = $("[data-pw1]", panel).value, b = $("[data-pw2]", panel).value;
        if (a.length < 8) throw new Error("Password minimal 8 karakter."); if (a !== b) throw new Error("Password tidak sama.");
        await api("api/akun.php", { aksi: "ganti", password: a });
      },
    });
  }

  /* ---------- Bar admin ---------- */
  const bar = document.createElement("div");
  bar.className = "a-bar";
  bar.innerHTML = `<span class="a-who"><i></i>Mode edit · ${esc(ADMIN.username)}</span>
    <div class="a-acts"><button type="button" data-a="produk">+ Produk</button><button type="button" data-a="slide">+ Slide</button><button type="button" data-a="artis">+ Artis</button>
    <button type="button" class="g" data-a="teks">Teks halaman</button><button type="button" class="g" data-a="atur">Pengaturan</button><button type="button" class="g" data-a="akun">Akun</button><button type="button" class="g" data-a="keluar">Keluar</button></div>`;
  document.body.append(bar); document.documentElement.classList.add("a-on");
  bar.addEventListener("click", async e => {
    const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return;
    if (a === "produk") editProduk(null); if (a === "slide") editSlide(null); if (a === "artis") editArtis(null);
    if (a === "teks") editHalaman(); if (a === "atur") editPengaturan(); if (a === "akun") editAkun();
    if (a === "keluar") { await fetch("api/akun.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: '{"aksi":"keluar"}' }); location.reload(); }
  });

  /* ---------- Tombol ✎ di elemen halaman ---------- */
  const pen = (jenis, val, teks) => `<span class="a-pen" role="button" tabindex="0" data-edit="${jenis}" data-val="${esc(val)}">${teks || "✎ Edit"}</span>`;
  function hias() {
    $$("#slides .slide[data-si]").forEach(s => { if (!s.querySelector(".a-pen")) s.insertAdjacentHTML("beforeend", pen("slide", s.dataset.si, s.classList.contains("hid") ? "✎ Edit (disembunyikan)" : "✎ Edit slide")); });
    $$("#artists .a-card").forEach(c => { if (!c.querySelector(".a-pen")) c.insertAdjacentHTML("beforeend", pen("artis", c.dataset.artis, "✎")); });
    if (!$("#artists .a-new")) $("#artists")?.insertAdjacentHTML("beforeend", `<span class="a-card a-new" role="button" tabindex="0" data-edit="artis-baru">+<b>Tambah artis</b></span>`);
    $$("#grid .card[data-open]").forEach(c => { if (!c.querySelector(".a-pen")) c.insertAdjacentHTML("beforeend", pen("produk", c.dataset.open, c.classList.contains("hid") ? "Disembunyikan · ✎" : "✎ Edit")); });
    const g = $("#grid"); if (g && !$(".a-newcard", g) && g.querySelector(".card")) g.insertAdjacentHTML("afterbegin", `<span class="card a-newcard" role="button" tabindex="0" data-edit="produk-baru"><b>+</b>Tambah produk</span>`);
  }
  hias();
  new MutationObserver(hias).observe($("#grid"), { childList: true });
  const klik = e => {
    const el = e.target.closest("[data-edit]"); if (!el) return;
    if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    const v = el.dataset.val;
    ({ slide: () => editSlide(+v), artis: () => editArtis(v), "artis-baru": () => editArtis(null), produk: () => editProduk(v), "produk-baru": () => editProduk(null) })[el.dataset.edit]?.();
  };
  document.addEventListener("click", klik, true);
  document.addEventListener("keydown", klik, true);
  /* tahan pergeseran slider saat mengklik tombol edit */
  document.addEventListener("pointerdown", e => { if (e.target.closest("[data-edit]")) e.stopPropagation(); }, true);
})();
