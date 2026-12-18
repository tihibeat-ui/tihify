/* tihify — semua isi diambil dari folder content/ (diedit lewat /admin). */
(async () => {
  "use strict";
  document.documentElement.classList.add("js");
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rp = n => "Rp" + Number(n || 0).toLocaleString("id-ID");
  const src = p => String(p || "").replace(/^\/+/, "");
  const BG = ["var(--a3)", "var(--a1)", "var(--a4)", "var(--a2)"];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Ambil isi: database (api/isi.php) dulu, cadangan content/*.json ---------- */
  const ambil = f => fetch("content/" + f, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(f + " " + r.status); return r.json(); });
  let D, ADMIN = null;
  try {
    const r = await fetch("api/isi.php", { cache: "no-store", credentials: "same-origin" });
    const j = r.ok && /json/.test(r.headers.get("content-type") || "") ? await r.json() : null;
    if (!j || !j.ok || !j.produk) throw new Error("api");
    ADMIN = j.admin || null;
    D = { produk: j.produk.produk || [], artis: j.artis?.artis || [], slides: j.slides?.slides || [], halaman: j.halaman || {}, pengaturan: j.pengaturan || {}, versi: j.versi || {}, raw: j };
  } catch (_) {
    try {
      const [produk, artis, slides, halaman, pengaturan] = await Promise.all(
        ["produk.json", "artis.json", "slides.json", "halaman.json", "pengaturan.json"].map(ambil));
      D = { produk: produk.produk || [], artis: artis.artis || [], slides: slides.slides || [], halaman, pengaturan };
    } catch (e) {
      console.error(e);
      $("#grid").innerHTML = `<div class="empty box">Katalog gagal dimuat. Muat ulang halaman, atau chat admin.</div>`;
      return;
    }
  }
  const S = { nama_toko: "tihify", whatsapp: "", tokopedia: "https://www.tokopedia.com/tihistore", tema: "bold-pop", slide_detik: 6, lagu: {}, ...D.pengaturan };
  const H = D.halaman || {};

  /* ---------- Tema (bisa dicoba tanpa menyimpan: ?tema=pastel) ---------- */
  const temaUji = new URLSearchParams(location.search).get("tema");
  window.tihifyTema(temaUji || S.tema);

  /* ---------- Normalisasi produk ---------- */
  const PRODUK = D.produk.filter(p => p && (ADMIN || p.tampil !== false) && p.id && p.nama && (p.varian || []).length)
    .map(p => ({ jenis: "Lainnya", preorder: "", deskripsi: "", tokopedia: "", harga_coret: 0, artis: "Lainnya", ...p,
      stok: p.stok === "" || p.stok == null || isNaN(p.stok) ? null : Math.max(0, Math.floor(Number(p.stok))),
      foto: (p.foto || []).map(src).filter(Boolean),
      varian: p.varian.filter(v => v && v.pilihan != null).map(v => [String(v.pilihan), Number(v.harga) || 0]) }));
  const byId = Object.fromEntries(PRODUK.map(p => [p.id, p]));
  /* Koleksi: produk dengan kolom "koleksi" yang sama; poster & keterangan diambil dari slide yang memakai koleksi itu */
  const KOLEKSI = {};
  const slug = t => String(t).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  PRODUK.forEach(p => { if (p.koleksi) (KOLEKSI[p.koleksi] ||= { nama: p.koleksi, list: [] }).list.push(p); });
  D.slides.forEach(s => { const k = KOLEKSI[s.koleksi]; if (k && !k.poster) Object.assign(k, { poster: src(s.banner || (s.foto || [])[0] || ""), sub: s.sub || "" }); });
  const minMax = p => { const h = p.varian.map(v => v[1]); return [Math.min(...h), Math.max(...h)]; };

  /* Artis: urutan mengikuti content/artis.json; artis tanpa produk tampil disembunyikan.
     Produk koleksi khusus tidak dihitung di artis: hanya tampil di koleksinya & "Semua". */
  const REGULER = PRODUK.filter(p => !p.koleksi);
  const urut = D.artis.map(a => a.nama);
  const namaArtis = [...new Set([...urut, ...PRODUK.map(p => p.artis)])].filter(n => REGULER.some(p => p.artis === n));
  const ARTIS = namaArtis.map(nama => {
    const meta = D.artis.find(a => a.nama === nama) || {};
    const list = REGULER.filter(p => p.artis === nama);
    return { nama, list, foto: src(meta.foto) || (list.find(p => p.foto[0] && !p.koleksi) || list.find(p => p.foto[0]) || {}).foto?.[0] || "", po: list.some(p => p.preorder) };
  });
  const artisOf = n => ARTIS.find(a => a.nama === n);

  /* ---------- Teks halaman ---------- */
  const get = (o, path) => path.split(".").reduce((x, k) => (x == null ? x : x[k]), o);
  document.querySelectorAll("[data-teks]").forEach(el => { const v = get(H, el.dataset.teks); if (v) el.textContent = v; });
  document.querySelectorAll("[data-teks-toko]").forEach(el => el.textContent = S.nama_toko);
  if (H.seo?.judul) document.title = H.seo.judul;
  if (H.seo?.deskripsi) $('meta[name="description"]').content = H.seo.deskripsi;
  document.querySelectorAll(".toko-link").forEach(a => a.href = S.tokopedia);
  const langkah = H.cara?.langkah || [];
  $("#steps").innerHTML = langkah.map((l, i) => `<li class="step box reveal"><b>${i + 1}</b><h3>${esc(l.judul)}</h3><p>${esc(l.teks)}</p></li>`).join("");
  if (H.faq?.daftar?.length) $("#faqList").innerHTML = H.faq.daftar.map(f =>
    `<details class="box"><summary>${esc(f.tanya)}<i aria-hidden="true">+</i></summary><div class="ans"><div><p>${esc(f.jawab)}</p></div></div></details>`).join("");
  const katalogJudul = H.katalog?.judul || "Semua Merch";

  /* ---------- Varian: "Hitam, XL" → dimensi Warna / Ukuran ---------- */
  const SIZE = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "XXXXL", "4XL", "XXXXXL", "5XL"];
  const isSize = v => SIZE.includes(v) || /XL\s*-|Tahun|^Anak|^One size$|^All size$/i.test(v);
  const isBahan = v => /^\d{2}s$/i.test(v);
  const isSablon = v => /^A\d(\+A\d)?$|^Logo$/i.test(v);
  const parts = v => String(v).split(/\s*,\s*/);
  function dims(p) {
    const rows = p.varian.map(v => parts(v[0]));
    const n = Math.max(...rows.map(r => r.length));
    const out = [];
    for (let i = 0; i < n; i++) {
      const vals = [...new Set(rows.map(r => r[i]).filter(Boolean))];
      let label = vals.every(isSize) ? "Ukuran" : vals.every(isBahan) ? "Bahan" : vals.every(isSablon) ? "Ukuran sablon" : "Pilihan";
      if (label === "Pilihan" && vals.some(v => /hitam|putih|abu|biru|merah|hijau|pink|navy|maroon|kuning|cream|ungu|coklat/i.test(v))) label = "Warna";
      if (label === "Ukuran") vals.sort((a, b) => (SIZE.indexOf(a) + 99) % 99 - (SIZE.indexOf(b) + 99) % 99);
      out.push({ label, vals });
    }
    return out;
  }
  const findVar = (p, sel) => p.varian.find(v => parts(v[0]).every((x, i) => x === sel[i]));

  /* ---------- Slider ---------- */
  const slides = D.slides.map((s, si) => ({ ...s, si })).filter(s => s && (ADMIN || s.tampil !== false) && s.judul).map(s => ({ ...s, a: artisOf(s.artis) }));
  let cur = 0;
  $("#slides").innerHTML = slides.map((s, i) => {
    if (s.banner) return `<article data-si="${s.si}" class="slide banner${s.teks_di_poster ? "" : " ada-teks"}${s.tampil === false ? " hid" : ""}${i === 0 ? " on" : ""}" style="--bn:url('${esc(new URL(src(s.banner), location.href).href)}');--fokus:${/^[\d.]+% [\d.]+%$/.test(s.fokus || "") ? s.fokus : "50% 50%"}" role="group" aria-roledescription="slide" aria-label="${i + 1} dari ${slides.length}" ${i ? 'aria-hidden="true"' : ""}>
      <img class="bn" src="${esc(src(s.banner))}" alt="${esc([s.artis, s.judul, s.sub].filter(Boolean).join(" — "))}" width="1600" height="900" ${i ? 'loading="lazy"' : ""}>
      ${KOLEKSI[s.koleksi] ? `<button type="button" class="bn-prod" data-koleksi="${esc(s.koleksi)}" aria-label="Lihat koleksi ${esc(s.koleksi)}" ${i ? 'tabindex="-1"' : ""}>${KOLEKSI[s.koleksi].list.filter(p => p.foto[0]).slice(0, 2).map(p => `<span class="ph"><img src="${esc(p.foto[0])}" alt="" width="300" height="300" ${i ? 'loading="lazy"' : ""}></span>`).join("")}</button>` : ""}
      ${s.label ? `<span class="bn-tag">${esc(s.label)}</span>` : ""}
      <div class="bn-txt" aria-hidden="true"><span class="artist">${esc(s.artis || "")}</span><b>${esc(s.judul)}</b>${s.sub ? `<p>${esc(s.sub)}</p>` : ""}</div>
      ${KOLEKSI[s.koleksi] ? `<button class="btn bn-btn" type="button" data-koleksi="${esc(s.koleksi)}" ${i ? 'tabindex="-1"' : ""}>${esc(s.tombol || `Lihat koleksi`)} <span aria-hidden="true">→</span></button>`
        : s.a ? `<button class="btn bn-btn" type="button" data-artis="${esc(s.artis)}" ${i ? 'tabindex="-1"' : ""}>${esc(s.tombol || `Lihat merch ${s.artis}`)} <span aria-hidden="true">→</span></button>` : ""}</article>`;
    const fotoSlide = (s.foto || []).map(src).filter(Boolean);
    const pics = (fotoSlide.length ? fotoSlide : (s.a ? s.a.list.filter(p => !p.koleksi || p.koleksi === s.koleksi).map(p => p.foto[0]).filter(Boolean) : [])).slice(0, 3);
    const warna = /^aksen[1-4]$/.test(s.warna) ? s.warna : "aksen1";
    const tombol = s.tombol || (s.artis ? `Lihat merch ${s.artis}` : "Lihat katalog");
    return `<article data-si="${s.si}" class="slide ${warna}${s.tampil === false ? " hid" : ""}${i === 0 ? " on" : ""}" role="group" aria-roledescription="slide" aria-label="${i + 1} dari ${slides.length}" ${i ? 'aria-hidden="true"' : ""}>
      <div class="txt">
        <span class="label">${esc(s.label || "NEW")}</span>
        <span class="artist">${esc(s.artis || "")}</span>
        <h2>${esc(s.judul)}</h2>
        <p>${esc(s.sub || "")}</p>
        <button class="btn" type="button" ${KOLEKSI[s.koleksi] ? `data-koleksi="${esc(s.koleksi)}"` : `data-artis="${esc(s.a ? s.artis : "Semua")}"`} ${i ? 'tabindex="-1"' : ""}>${esc(tombol)} <span aria-hidden="true">→</span></button>
      </div>
      <div class="pics">${pics.map(f => `<div class="ph"><img src="${esc(f)}" alt="" width="400" height="400" ${i ? 'loading="lazy"' : ""}></div>`).join("")}
        ${/pre/i.test(s.label || "") ? `<span class="po-stamp">PO DIBUKA!</span>` : ""}</div>
    </article>`;
  }).join("");
  $("#slider").hidden = !slides.length;
  $("#dots").innerHTML = slides.map((s, i) => `<button type="button" role="tab" aria-label="${esc(s.artis)}: ${esc(s.judul)}" aria-selected="${i === 0}"></button>`).join("");
  document.documentElement.style.setProperty("--dur", Math.max(3, Number(S.slide_detik) || 6) + "s");
  function go(i) {
    if (!slides.length) return;
    cur = (i + slides.length) % slides.length;
    $("#slides").style.transform = `translateX(-${cur * 100}%)`;
    [...$("#slides").children].forEach((el, k) => {
      el.classList.toggle("on", k === cur); el.toggleAttribute("aria-hidden", k !== cur);
      el.querySelectorAll("button").forEach(b => b.tabIndex = k === cur ? 0 : -1);
    });
    [...$("#dots").children].forEach((d, k) => d.setAttribute("aria-selected", k === cur));
    $("#slider").classList.toggle("on-banner", !!slides[cur].banner);
    const bar = $("#progress"); bar.classList.remove("run"); void bar.offsetWidth;
    if (!reduce && slides.length > 1) bar.classList.add("run");
  }
  $("#progress").addEventListener("animationend", () => go(cur + 1));
  $("#prev").addEventListener("click", () => go(cur - 1));
  $("#next").addEventListener("click", () => go(cur + 1));
  $("#dots").addEventListener("click", e => { const b = e.target.closest("button"); if (b) go([...$("#dots").children].indexOf(b)); });
  document.addEventListener("visibilitychange", () => $("#slider").classList.toggle("paused", document.hidden));
  let sx = null, sy = 0;
  $("#slider").addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") { sx = e.clientX; sy = e.clientY; } });
  $("#slider").addEventListener("pointerup", e => {
    if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1));
  });
  $("#slider").addEventListener("keydown", e => { if (e.key === "ArrowLeft") go(cur - 1); if (e.key === "ArrowRight") go(cur + 1); });
  $("#slides").addEventListener("click", e => {
    const k = e.target.closest("[data-koleksi]"); if (k) return pickKoleksi(k.dataset.koleksi, true);
    const b = e.target.closest("[data-artis]"); if (b) pickArtis(b.dataset.artis, true);
  });
  go(0);

  /* ---------- Pita berjalan & kartu artis ---------- */
  const names = ARTIS.map(a => a.nama).filter(n => !/^(Custom|Lainnya)$/.test(n));
  $("#track").innerHTML = [...names, ...names].map(a => `<span>${esc(a)}</span>`).join("");
  $("#artists").innerHTML = ARTIS.map((a, i) => `<button type="button" class="a-card reveal" data-artis="${esc(a.nama)}">
      <span class="av" style="--bgc:${BG[i % BG.length]}">${a.foto ? `<img src="${esc(a.foto)}" alt="" loading="lazy" width="200" height="200">` : ""}</span>
      <b>${esc(a.nama)}</b><small>${a.list.length} produk</small>${a.po ? `<span class="po-dot">PRE-ORDER</span>` : ""}
    </button>`).join("");
  $("#artists").addEventListener("click", e => { const b = e.target.closest("[data-artis]"); if (b) pickArtis(b.dataset.artis, true); });
  $("#yr").textContent = new Date().getFullYear();

  /* ---------- Filter: artis, jenis, pre-order, pencarian ---------- */
  let artis = "Semua", jenis = "Semua", hanyaPO = false, q = "", koleksi = "";
  const JENIS = [...new Set(PRODUK.map(p => p.jenis))];
  const adaPO = PRODUK.some(p => p.preorder);
  $("#chips").innerHTML = ["Semua", ...ARTIS.map(a => a.nama)].map(n =>
    `<button type="button" data-a="${esc(n)}" aria-pressed="${n === "Semua"}">${esc(n)}<small>${n === "Semua" ? PRODUK.length : artisOf(n).list.length}</small></button>`).join("");
  $("#chips2").innerHTML = Object.keys(KOLEKSI).map(k => `<button type="button" class="kol" data-kol="${esc(k)}" aria-pressed="false">★ ${esc(k)}</button>`).join("") + (JENIS.length > 1 ? ["Semua", ...JENIS].map(t => `<button type="button" data-t="${esc(t)}" aria-pressed="${t === "Semua"}">${t === "Semua" ? "Semua jenis" : esc(t)}</button>`).join("") : "") +
    (adaPO ? `<button type="button" class="po" data-po aria-pressed="false">Pre-order saja</button>` : "");
  $("#chips2").hidden = !$("#chips2").children.length;
  function pickKoleksi(k, scroll) {
    koleksi = KOLEKSI[k] ? k : ""; artis = "Semua";
    const h = koleksi ? "#k-" + slug(koleksi) : "";
    if (location.hash !== h && (koleksi || location.hash.startsWith("#k-"))) history.replaceState(null, "", location.pathname + location.search + h);
    $("#chips").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.dataset.a === "Semua"));
    render();
    if (scroll) $("#produk").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }
  $("#kolHead").addEventListener("click", e => { if (e.target.closest("[data-tutup]")) pickKoleksi(""); });
  function pickArtis(n, scroll) {
    artis = artisOf(n) ? n : "Semua"; koleksi = "";
    $("#chips").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.dataset.a === artis));
    const chip = $("#chips").querySelector(`[data-a="${CSS.escape(artis)}"]`);
    if (chip) chip.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" });
    render();
    if (scroll) $("#produk").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }
  $("#chips").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pickArtis(b.dataset.a); });
  $("#chips2").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if ("kol" in b.dataset) return pickKoleksi(koleksi === b.dataset.kol ? "" : b.dataset.kol);
    if ("po" in b.dataset) { hanyaPO = !hanyaPO; b.setAttribute("aria-pressed", hanyaPO); }
    else { jenis = b.dataset.t; $("#chips2").querySelectorAll("[data-t]").forEach(x => x.setAttribute("aria-pressed", x === b)); }
    render();
  });
  let qt;
  $("#q").addEventListener("input", e => { clearTimeout(qt); qt = setTimeout(() => { q = e.target.value.trim().toLowerCase(); render(); }, 120); });
  $("#cariForm")?.addEventListener("submit", e => {
    e.preventDefault(); clearTimeout(qt); q = $("#q").value.trim().toLowerCase(); render();
    $("#produk").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    if (e.agentInvoked && typeof e.respondWith === "function") e.respondWith(Promise.resolve($("#result").textContent));
  });

  function card(p, i) {
    const [lo, hi] = minMax(p);
    const n = PRODUK.indexOf(p);
    const coret = Number(p.harga_coret) > lo ? `<s>${rp(p.harga_coret)}</s>` : (lo !== hi ? "<small>mulai</small>" : "");
    return `<button type="button" class="card in${p.tampil === false ? " hid" : ""}" style="--i:${Math.min(i, 12)}" data-open="${esc(p.id)}" aria-label="Lihat ${esc(p.nama)}">
      <div class="thumb" style="--bgc:${BG[n % BG.length]}">
        ${p.foto[0] ? `<img src="${esc(p.foto[0])}" alt="" loading="lazy" width="400" height="400">` : ""}
        <span class="tag">${esc(p.jenis)}</span>
        ${p.stok === 0 ? `<span class="po-badge habis">HABIS</span>` : p.preorder ? `<span class="po-badge">PRE-ORDER</span>` : p.baru ? `<span class="po-badge">BARU</span>` : ""}
        ${p.foto.length > 1 ? `<span class="more">${p.foto.length} foto</span>` : ""}
      </div>
      <h3>${esc(p.nama)}</h3>
      <span class="artist">${esc(p.artis)}</span>
      <div class="row">
        <div class="price">${coret}${rp(lo)}</div>
        <span class="buy">${p.stok === 0 ? "Habis" : p.preorder ? "+ PO" : "+ Pilih"}</span>
      </div>
    </button>`;
  }
  function render() {
    const list = PRODUK.filter(p => (!koleksi || p.koleksi === koleksi) && (artis === "Semua" || (p.artis === artis && !p.koleksi)) && (jenis === "Semua" || p.jenis === jenis) && (!hanyaPO || p.preorder) &&
      (!q || (p.nama + " " + p.artis + " " + p.jenis).toLowerCase().includes(q)));
    $("#catTitle").textContent = koleksi ? KOLEKSI[koleksi].list[0].artis : (artis === "Semua" ? katalogJudul : artis);
    $("#chips2").querySelectorAll("[data-kol]").forEach(x => x.setAttribute("aria-pressed", x.dataset.kol === koleksi));
    const K = KOLEKSI[koleksi], kh = $("#kolHead");
    kh.hidden = !K;
    if (K) {
      kh.style.setProperty("--bn", K.poster ? `url("${new URL(K.poster, location.href).href}")` : "none");
      kh.innerHTML = `<div class="kh-in"><span class="kh-lbl">Koleksi khusus</span><b>${esc(K.nama)}</b>${K.sub ? `<p>${esc(K.sub)}</p>` : ""}<small>${K.list.length} produk</small></div>
        <div class="kh-act"><button type="button" class="kh-x" data-share aria-expanded="false">↗ Bagikan</button><button type="button" class="kh-x" data-tutup>× Lihat semua merch</button></div>
        <div class="share-box" id="kolShare" hidden></div>`;
    }
    $("#grid").innerHTML = list.length ? list.map(card).join("") :
      `<div class="empty box">Belum ada merch yang cocok. Coba artis lain, atau chat admin untuk request.</div>`;
    $("#result").textContent = `${list.length} produk` + (jenis !== "Semua" ? ` · ${jenis}` : "") + (hanyaPO ? " · pre-order" : "") + (q ? ` · "${q}"` : "");
  }
  render();

  /* ---------- Buka/tutup panel dengan animasi ---------- */
  let lastFocus = null;
  function show(el, focusEl) {
    lastFocus = document.activeElement;
    el.hidden = false; document.body.classList.add("lock"); $("#slider").classList.add("paused");
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("open")));
    if (focusEl) setTimeout(() => focusEl.focus({ preventScroll: true }), 50);
  }
  function hide(el) {
    if (el.hidden) return;
    el.classList.remove("open");
    setTimeout(() => {
      el.hidden = true;
      if ($("#modal").hidden && $("#drawerWrap").hidden) { document.body.classList.remove("lock"); $("#slider").classList.remove("paused"); }
    }, 420);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------- Detail produk ---------- */
  const M = { p: null, sel: [], qty: 1, dims: [] };
  function openProduct(id) {
    const p = byId[id]; if (!p) return;
    M.p = p; M.qty = 1; M.dims = dims(p);
    $("#mShareBox").hidden = true; $("#mShare").setAttribute("aria-expanded", "false");
    M.sel = parts(p.varian[0][0]);
    $("#mGenre").textContent = p.jenis + " · " + p.artis;
    $("#mTitle").textContent = p.nama;
    $("#mDesc").textContent = p.deskripsi.replace(/^Kaos .*\n+/, "");
    $("#mPo").hidden = !p.preorder;
    $("#mPo").innerHTML = p.preorder ? `<b>PRE-ORDER</b>${esc(p.preorder)}` : "";
    $("#mTikTok")?.remove();
    if (p.tiktok?.startsWith("https://vt.tokopedia.com/")) {
      const link = $("#mToko").cloneNode(false);
      link.id = "mTikTok";
      link.hidden = false;
      link.href = p.tiktok;
      link.textContent = "Beli di TikTok Shop";
      $("#mToko").after(link);
    }
    $("#mToko").hidden = !p.tokopedia;
    $("#mToko").href = p.tokopedia || S.tokopedia;
    $("#mAdd").textContent = p.preorder ? "+ Ikut Pre-order" : "+ Masukkan Keranjang";
    $("#mThumbs").innerHTML = p.foto.length > 1 ? p.foto.map((f, i) =>
      `<button type="button" data-img="${i}" aria-pressed="${i === 0}" aria-label="Foto ${i + 1}"><img src="${esc(f)}" alt="" loading="lazy"></button>`).join("") : "";
    setImg(0);
    drawModal();
    if (location.hash !== "#p-" + id) history.replaceState(null, "", location.pathname + location.search + "#p-" + id);
    show($("#modal"), $("#modal .x"));
  }
  function setImg(i) {
    const p = M.p, img = $("#mImg");
    if (!p.foto[i]) { img.removeAttribute("src"); return; }
    img.src = p.foto[i]; img.alt = p.nama;
    img.style.animation = "none"; void img.offsetWidth; img.style.animation = "";
    $("#mThumbs").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.img === i));
  }
  function drawModal() {
    const p = M.p;
    $("#mOpts").innerHTML = M.dims.map((d, di) => `<div class="opt"><span class="lbl">${d.label}</span><div class="vals">` +
      d.vals.map(v => {
        const ok = p.varian.some(x => parts(x[0]).every((y, k) => k === di ? y === v : (k > di ? true : y === M.sel[k])));
        return `<button type="button" data-dim="${di}" data-val="${esc(v)}" aria-pressed="${M.sel[di] === v}" ${ok ? "" : "disabled"}>${esc(v)}</button>`;
      }).join("") + `</div></div>`).join("");
    const v = findVar(p, M.sel);
    $("#mPrice").textContent = v ? rp(v[1] * M.qty) : "Pilih varian";
    $("#mQty").textContent = M.qty;
    const sisa = sisaStok(p);
    $("#mStok").hidden = p.stok == null;
    $("#mStok").textContent = p.stok === 0 ? "Stok habis" : `Stok tersedia: ${p.stok}` + (sisa < p.stok ? ` (${p.stok - sisa} sudah di keranjang)` : "");
    $("#mStok").classList.toggle("habis", p.stok != null && sisa <= 0);
    $("#mAdd").disabled = !v || sisa <= 0;
    if (sisa <= 0) $("#mAdd").textContent = p.stok === 0 ? "Stok habis" : "Stok sudah di keranjang semua";
    else $("#mAdd").textContent = p.preorder ? "+ Ikut Pre-order" : "+ Masukkan Keranjang";
  }
  $("#mOpts").addEventListener("click", e => {
    const b = e.target.closest("button[data-dim]"); if (!b || b.disabled) return;
    const di = +b.dataset.dim; M.sel[di] = b.dataset.val;
    if (!findVar(M.p, M.sel)) {
      const alt = M.p.varian.map(x => parts(x[0])).find(r => r.slice(0, di + 1).every((y, k) => y === M.sel[k]));
      if (alt) M.sel = alt;
    }
    drawModal();
  });
  $("#mThumbs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) setImg(+b.dataset.img); });
  function sisaStok(p) {
    if (p.stok == null) return Infinity;
    return p.stok - Object.keys(cart).filter(k => k.split("|")[0] === p.id).reduce((n, k) => n + cart[k], 0);
  }
  $("#mInc").addEventListener("click", () => { M.qty = Math.max(1, Math.min(99, sisaStok(M.p), M.qty + 1)); drawModal(); });
  $("#mDec").addEventListener("click", () => { M.qty = Math.max(1, M.qty - 1); drawModal(); });
  $("#mAdd").addEventListener("click", () => {
    const v = findVar(M.p, M.sel); if (!v) return;
    const qty = Math.min(M.qty, sisaStok(M.p)); if (qty <= 0) return;
    const key = M.p.id + "|" + v[0];
    cart[key] = (cart[key] || 0) + qty; save(); drawCart(); bump();
    toast(`${M.p.nama} (${v[0]}) masuk keranjang`);
    closeModal();
  });
  function closeModal() { hide($("#modal")); M.p = null; if (location.hash.startsWith("#p-")) history.replaceState(null, "", location.pathname + location.search + (koleksi ? "#k-" + slug(koleksi) : "")); }
  $("#modal").addEventListener("click", e => { if (e.target.closest("[data-close]")) closeModal(); });
  $("#grid").addEventListener("click", e => { const c = e.target.closest("[data-open]"); if (c) openProduct(c.dataset.open); });

  /* ---------- Bagikan link ---------- */
  /* Link bagikan memakai ?p= / ?k= (bukan #) agar WhatsApp & medsos membuat pratinjau baru per link */
  const linkKe = hash => location.origin + location.pathname + "?" + (hash.startsWith("#p-") ? "p=" + hash.slice(3) : "k=" + hash.slice(3));
  async function bagikan(judul, url, box, btn) {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: judul, text: judul, url }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    const buka = box.hidden;
    box.hidden = !buka; btn.setAttribute("aria-expanded", buka);
    if (!buka) return;
    const t = encodeURIComponent(judul), u = encodeURIComponent(url);
    box.innerHTML = `<span class="lbl">Bagikan ke</span>
      <a href="https://wa.me/?text=${encodeURIComponent(judul + "\n" + url)}" target="_blank" rel="noopener">WhatsApp</a>
      <a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a>
      <a href="https://twitter.com/intent/tweet?text=${t}&url=${u}" target="_blank" rel="noopener">X</a>
      <a href="https://t.me/share/url?url=${u}&text=${t}" target="_blank" rel="noopener">Telegram</a>
      <button type="button" data-salin>Salin link</button>`;
    box.querySelector("[data-salin]").onclick = async () => {
      try { await navigator.clipboard.writeText(url); } catch (e) {
        const ta = document.createElement("textarea"); ta.value = url; ta.className = "sr"; document.body.appendChild(ta);
        ta.select(); document.execCommand("copy"); ta.remove();
      }
      toast("Link disalin");
    };
  }
  $("#mShare").addEventListener("click", () => bagikan(`${M.p.nama} — tihify`, linkKe("#p-" + M.p.id), $("#mShareBox"), $("#mShare")));
  $("#kolHead").addEventListener("click", e => {
    const b = e.target.closest("[data-share]"); if (!b || !koleksi) return;
    bagikan(`${koleksi} — tihify`, linkKe("#k-" + slug(koleksi)), $("#kolShare"), b);
  });
  const kolDariHash = () => Object.keys(KOLEKSI).find(k => location.hash === "#k-" + slug(k));

  /* ---------- Keranjang ---------- */
  const KEY = "tihify-cart-v1";
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { cart = {}; }
  for (const k in cart) { const [id, vn] = k.split("|"); if (!byId[id] || !byId[id].varian.some(v => v[0] === vn)) delete cart[k]; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* abaikan */ } };
  const line = k => { const [id, vn] = k.split("|"); const p = byId[id]; return { p, vn, price: p.varian.find(v => v[0] === vn)[1], qty: cart[k] }; };
  const waLink = text => S.whatsapp ? `https://wa.me/${String(S.whatsapp).replace(/\D/g, "").replace(/^0/, "62")}?text=${encodeURIComponent(text)}` : S.tokopedia;

  function drawCart() {
    const keys = Object.keys(cart);
    const lines = keys.map(line);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
    $("#count").textContent = count;
    $("#subtotal").textContent = rp(total);
    $("#items").innerHTML = keys.length ? keys.map(k => { const l = line(k); return `
      <div class="item">
        ${l.p.foto[0] ? `<img src="${esc(l.p.foto[0])}" alt="">` : "<span></span>"}
        <div><b>${esc(l.p.nama)}${l.p.preorder ? `<span class="po-tag">PO</span>` : ""}</b><span class="v">${esc(l.vn)}</span>
          <div class="r"><div class="qty"><button type="button" data-dec="${esc(k)}" aria-label="Kurangi">−</button><span>${l.qty}</span><button type="button" data-inc="${esc(k)}" aria-label="Tambah">+</button></div><span class="p">${rp(l.qty * l.price)}</span></div>
        </div>
      </div>`; }).join("") : `<div class="cart-empty">Keranjang masih kosong.<br>Pilih merch di katalog.</div>`;
    const msg = `Halo ${S.nama_toko}, saya mau pesan:\n\n` +
      lines.map((l, i) => `${i + 1}. ${l.p.preorder ? "[PRE-ORDER] " : ""}${l.p.artis} — ${l.p.nama} (${l.vn}) × ${l.qty} = ${rp(l.qty * l.price)}`).join("\n") +
      `\n\nSubtotal: ${rp(total)}\n\nNama:\nAlamat lengkap:\nPembayaran (Transfer/COD):`;
    const co = $("#checkout");
    co.href = keys.length ? waLink(msg) : "#produk";
    co.textContent = keys.length ? (S.whatsapp ? "Pesan via WhatsApp" : "Lanjut di Tokopedia") : "Pilih produk dulu";
    co.target = keys.length ? "_blank" : "";
  }
  $("#items").addEventListener("click", e => {
    const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]");
    if (inc) { if (sisaStok(byId[inc.dataset.inc.split("|")[0]]) > 0) cart[inc.dataset.inc]++; else toast("Stok tidak mencukupi"); }
    if (dec && --cart[dec.dataset.dec] <= 0) delete cart[dec.dataset.dec];
    if (inc || dec) { save(); drawCart(); }
  });
  function bump() { const c = $("#count"); c.classList.remove("pop"); void c.offsetWidth; c.classList.add("pop"); }
  $("#cartBtn").addEventListener("click", () => { $("#toast").classList.remove("show"); show($("#drawerWrap"), $("#drawerWrap .x")); });
  $("#drawerWrap").addEventListener("click", e => { if (e.target.closest("[data-cart-close]")) hide($("#drawerWrap")); });
  $("#checkout").addEventListener("click", () => { if (!Object.keys(cart).length) hide($("#drawerWrap")); });
  drawCart();

  document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;
    if (!$("#modal").hidden) closeModal(); else hide($("#drawerWrap"));
  });

  let tt;
  function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => el.classList.remove("show"), 2400); }

  /* ---------- Kontak ---------- */
  const wa = String(S.whatsapp || "").replace(/\D/g, "").replace(/^0/, "62");
  $("#waText").textContent = wa ? "+" + wa.replace(/^(\d{2})(\d{3})(\d{4})(\d+)$/, "$1 $2-$3-$4") : "-";
  if (wa) $("#waText").href = "https://wa.me/" + wa;
  $("#waCta").href = waLink(`Halo ${S.nama_toko}, saya mau tanya / request merch.`);

  /* ---------- Pemutar lagu: YouTube / YouTube Music / Spotify ---------- */
  const lagu = S.lagu || {};
  function embed(url) {
    try {
      const u = new URL(url);
      const h = u.hostname.replace(/^www\.|^m\./, "");
      let id = "";
      if (h === "youtu.be") id = u.pathname.slice(1);
      else if (/youtube\.com$/.test(h)) id = u.searchParams.get("v") || (u.pathname.match(/\/(embed|shorts|live)\/([\w-]{6,})/) || [])[2] || "";
      if (/^[\w-]{6,}$/.test(id)) return { kind: "yt", src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1` };
      const sp = u.pathname.match(/\/(track|album|playlist)\/([A-Za-z0-9]+)/);
      if (h === "open.spotify.com" && sp) return { kind: "sp", src: `https://open.spotify.com/embed/${sp[1]}/${sp[2]}?autoplay=1` };
    } catch (e) { /* URL tidak valid */ }
    return null;
  }
  const e = lagu.tampil !== false && lagu.url ? embed(lagu.url) : null;
  if (e) {
    const judul = [lagu.judul, lagu.artis].filter(Boolean).join(" — ") || "lagu";
    $("#music").hidden = false;
    $("#mLabel").textContent = "Putar: " + judul;
    let open = false;
    $("#mBtn").addEventListener("click", () => {
      open = !open;
      const panel = $("#mPanel");
      if (open) {
        panel.innerHTML = `<iframe class="${e.kind}" src="${esc(e.src)}" title="${esc(judul)}" allow="autoplay; encrypted-media; picture-in-picture" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
        panel.hidden = false;
        $("#mLabel").textContent = "Tutup pemutar";
      } else {
        panel.hidden = true; panel.innerHTML = "";
        $("#mLabel").textContent = "Putar: " + judul;
      }
      $("#music").classList.toggle("playing", open);
      $("#mBtn").setAttribute("aria-expanded", open);
    });
  }

  /* ---------- Header mengecil + elemen bergeser saat digulir ---------- */
  const hdr = $("#top");
  addEventListener("scroll", () => hdr.classList.toggle("mini", scrollY > 30), { passive: true });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.remove("below"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll(".reveal").forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("below"); io.observe(el); } });
  }

  /* ---------- Link langsung ke produk: /#p-<id> ---------- */
  {
    const qs = new URLSearchParams(location.search), pp = qs.get("p"), kk = qs.get("k");
    if (pp || kk) {
      qs.delete("p"); qs.delete("k");
      history.replaceState(null, "", location.pathname + (qs.toString() ? "?" + qs : "") + (pp ? "#p-" + pp : "#k-" + kk));
    }
  }
  if (location.hash.startsWith("#p-")) openProduct(location.hash.slice(3));
  if (kolDariHash()) pickKoleksi(kolDariHash(), true);
  addEventListener("hashchange", () => { const k = kolDariHash(); if (k && k !== koleksi) pickKoleksi(k, true); });
  addEventListener("hashchange", () => { if (location.hash.startsWith("#p-") && byId[location.hash.slice(3)] && M.p?.id !== location.hash.slice(3)) openProduct(location.hash.slice(3)); });

  /* ---------- Mode edit (hanya bila admin sudah masuk) ---------- */
  if (ADMIN) {
    window.TIHIFY = { D, ADMIN, slides, ARTIS, PRODUK, KOLEKSI, src, esc, rp };
    const v = (document.querySelector('script[src*="js/app.js"]')?.src.match(/v=(\d+)/) || [])[1] || Date.now();
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "css/admin.css?v=" + v; document.head.append(l);
    const sc = document.createElement("script"); sc.src = "js/admin.js?v=" + v; document.body.append(sc);
  }
})();
