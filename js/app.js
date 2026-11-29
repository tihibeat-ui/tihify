/* ================================================================
   PENGATURAN TOKO — ubah di sini
   wa: nomor WhatsApp format 62xxxxxxxxxx (tanpa +, tanpa 0 di depan).
   ================================================================ */
const CONFIG = {
  nama: "tihify",
  wa: "6285213650145",
  tokopedia: "https://www.tokopedia.com/tihistore",
  slideDetik: 6,
};
/* ================================================================ */

(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const PRODUK = [...(window.PRODUK_MANUAL || []).map(p => ({ baru: true, ...p })), ...(window.PRODUK || [])]
    .map(p => ({ tipe: "Merch", po: "", foto: [], desc: "", tokopedia: "", ...p }));
  const SLIDES = window.SLIDES || [];
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rp = n => "Rp" + Number(n).toLocaleString("id-ID");
  const foto = f => "img/produk/" + f;
  const BG = ["var(--mint)", "var(--pink)", "var(--orange)", "var(--blue)"];
  const byId = Object.fromEntries(PRODUK.map(p => [p.id, p]));
  const minMax = p => { const h = p.varian.map(v => v[1]); return [Math.min(...h), Math.max(...h)]; };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Artis, diurutkan dari produk terbanyak */
  const ARTIS = Object.entries(PRODUK.reduce((m, p) => ((m[p.artis] = m[p.artis] || []).push(p), m), {}))
    .map(([nama, list]) => ({ nama, list, po: list.some(p => p.po) }))
    .sort((a, b) => b.list.length - a.list.length || a.nama.localeCompare(b.nama));
  const artisOf = n => ARTIS.find(a => a.nama === n);

  /* ---------- Varian: "Hitam, XL" → dimensi Warna / Ukuran ---------- */
  const SIZE = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "XXXXL", "4XL", "XXXXXL", "5XL"];
  const isSize = v => SIZE.includes(v) || /XL\s*-|Tahun|^Anak|^One size$/i.test(v);
  const isBahan = v => /^\d{2}s$/i.test(v);
  const isSablon = v => /^A\d(\+A\d)?$|^Logo$/i.test(v);
  const parts = v => String(v).split(/\s*,\s*/);
  function dims(p) {
    const rows = p.varian.map(v => parts(v[0]));
    const n = Math.max(...rows.map(r => r.length));
    const out = [];
    for (let i = 0; i < n; i++) {
      const vals = [...new Set(rows.map(r => r[i]).filter(Boolean))];
      const label = vals.every(isSize) ? "Ukuran" : vals.every(isBahan) ? "Bahan" : vals.every(isSablon) ? "Ukuran sablon" : "Pilihan";
      if (label === "Ukuran") vals.sort((a, b) => (SIZE.indexOf(a) + 99) % 99 - (SIZE.indexOf(b) + 99) % 99);
      out.push({ label: label === "Pilihan" && vals.some(v => /hitam|putih|abu|biru|merah|hijau|pink|navy|maroon|kuning|cream/i.test(v)) ? "Warna" : label, vals });
    }
    return out;
  }
  const findVar = (p, sel) => p.varian.find(v => parts(v[0]).every((x, i) => x === sel[i]));

  /* ---------- Slider ---------- */
  const slides = SLIDES.map(s => ({ ...s, a: artisOf(s.artis) })).filter(s => s.a);
  let cur = 0, timer = null, paused = false;
  $("#slides").innerHTML = slides.map((s, i) => {
    const pics = (s.produk && s.produk.length ? s.produk.map(id => byId[id]).filter(Boolean) : s.a.list)
      .filter(p => p.foto[0]).slice(0, 3);
    return `<article class="slide ${esc(s.warna || "pink")}${i === 0 ? " on" : ""}" role="group" aria-roledescription="slide" aria-label="${i + 1} dari ${slides.length}" ${i ? 'aria-hidden="true"' : ""}>
      <div class="txt">
        <span class="label">${esc(s.label || "NEW")}</span>
        <span class="artist">${esc(s.artis)}</span>
        ${i === 0 ? `<h1>${esc(s.judul)}</h1>` : `<h2>${esc(s.judul)}</h2>`}
        <p>${esc(s.sub || "")}</p>
        <button class="btn" type="button" data-artis="${esc(s.artis)}" ${i ? 'tabindex="-1"' : ""}>Lihat merch ${esc(s.artis)} <span aria-hidden="true">→</span></button>
      </div>
      <div class="pics">${pics.map(p => `<div class="ph"><img src="${foto(p.foto[0])}" alt="" width="400" height="400" ${i ? 'loading="lazy"' : ""}></div>`).join("")}
        ${/pre/i.test(s.label || "") ? `<span class="po-stamp">PO DIBUKA!</span>` : ""}</div>
    </article>`;
  }).join("");
  $("#dots").innerHTML = slides.map((s, i) => `<button type="button" role="tab" aria-label="${esc(s.artis)}: ${esc(s.judul)}" aria-selected="${i === 0}"></button>`).join("");
  document.documentElement.style.setProperty("--dur", CONFIG.slideDetik + "s");
  function go(i, user) {
    if (!slides.length) return;
    cur = (i + slides.length) % slides.length;
    $("#slides").style.transform = `translateX(-${cur * 100}%)`;
    [...$("#slides").children].forEach((el, k) => {
      el.classList.toggle("on", k === cur); el.toggleAttribute("aria-hidden", k !== cur);
      el.querySelectorAll("button").forEach(b => b.tabIndex = k === cur ? 0 : -1);
    });
    [...$("#dots").children].forEach((d, k) => d.setAttribute("aria-selected", k === cur));
    restart(user);
  }
  function restart() {
    clearTimeout(timer);
    const bar = $("#progress"); bar.classList.remove("run"); void bar.offsetWidth;
    if (reduce || slides.length < 2) return;
    bar.classList.add("run");
  }
  $("#progress").addEventListener("animationend", () => go(cur + 1));
  $("#prev").addEventListener("click", () => go(cur - 1, true));
  $("#next").addEventListener("click", () => go(cur + 1, true));
  $("#dots").addEventListener("click", e => { const b = e.target.closest("button"); if (b) go([...$("#dots").children].indexOf(b), true); });
  document.addEventListener("visibilitychange", () => $("#slider").classList.toggle("paused", document.hidden));
  // geser (swipe) di HP
  let sx = null, sy = 0;
  $("#slider").addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") { sx = e.clientX; sy = e.clientY; } });
  $("#slider").addEventListener("pointerup", e => {
    if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1), true);
  });
  $("#slider").addEventListener("keydown", e => { if (e.key === "ArrowLeft") go(cur - 1, true); if (e.key === "ArrowRight") go(cur + 1, true); });
  $("#slides").addEventListener("click", e => { const b = e.target.closest("[data-artis]"); if (b) pickArtis(b.dataset.artis, true); });
  go(0);

  /* ---------- Pita berjalan & kartu artis ---------- */
  const names = ARTIS.map(a => a.nama).filter(n => n !== "Custom");
  $("#track").innerHTML = [...names, ...names].map(a => `<span>${esc(a)}</span>`).join("");
  $("#artists").innerHTML = ARTIS.map((a, i) => {
    const p = a.list.find(x => x.foto[0]);
    return `<button type="button" class="a-card reveal" data-artis="${esc(a.nama)}">
      <span class="av" style="--bg:${BG[i % BG.length]}">${p ? `<img src="${foto(p.foto[0])}" alt="" loading="lazy" width="200" height="200">` : ""}</span>
      <b>${esc(a.nama)}</b><small>${a.list.length} produk</small>${a.po ? `<span class="po-dot">PRE-ORDER</span>` : ""}
    </button>`;
  }).join("");
  $("#artists").addEventListener("click", e => { const b = e.target.closest("[data-artis]"); if (b) pickArtis(b.dataset.artis, true); });
  $("#yr").textContent = new Date().getFullYear();

  /* ---------- Filter: artis, jenis, pre-order, pencarian ---------- */
  let artis = "Semua", tipe = "Semua", hanyaPO = false, q = "";
  const TIPE = [...new Set(PRODUK.map(p => p.tipe))];
  const adaPO = PRODUK.some(p => p.po);
  $("#chips").innerHTML = ["Semua", ...ARTIS.map(a => a.nama)].map(n =>
    `<button type="button" data-a="${esc(n)}" aria-pressed="${n === "Semua"}">${esc(n)}<small>${n === "Semua" ? PRODUK.length : artisOf(n).list.length}</small></button>`).join("");
  $("#chips2").innerHTML = (TIPE.length > 1 ? ["Semua", ...TIPE].map(t => `<button type="button" data-t="${esc(t)}" aria-pressed="${t === "Semua"}">${t === "Semua" ? "Semua jenis" : esc(t)}</button>`).join("") : "") +
    (adaPO ? `<button type="button" class="po" data-po aria-pressed="false">Pre-order saja</button>` : "");
  $("#chips2").hidden = !$("#chips2").children.length;
  function pickArtis(n, scroll) {
    artis = n;
    $("#chips").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x.dataset.a === n));
    const chip = $("#chips").querySelector(`[data-a="${CSS.escape(n)}"]`);
    if (chip) chip.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" });
    render();
    if (scroll) $("#produk").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }
  $("#chips").addEventListener("click", e => { const b = e.target.closest("button"); if (b) pickArtis(b.dataset.a); });
  $("#chips2").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    if ("po" in b.dataset) { hanyaPO = !hanyaPO; b.setAttribute("aria-pressed", hanyaPO); }
    else { tipe = b.dataset.t; $("#chips2").querySelectorAll("[data-t]").forEach(x => x.setAttribute("aria-pressed", x === b)); }
    render();
  });
  let qt;
  $("#q").addEventListener("input", e => { clearTimeout(qt); qt = setTimeout(() => { q = e.target.value.trim().toLowerCase(); render(); }, 120); });

  function card(p, i) {
    const [lo, hi] = minMax(p);
    const n = PRODUK.indexOf(p);
    return `<button type="button" class="card in" style="--i:${Math.min(i, 12)}" data-open="${esc(p.id)}" aria-label="Lihat ${esc(p.nama)}">
      <div class="thumb" style="--bg:${BG[n % BG.length]}">
        ${p.foto[0] ? `<img src="${foto(p.foto[0])}" alt="" loading="lazy" width="400" height="400">` : ""}
        <span class="tag">${esc(p.tipe)}</span>
        ${p.po ? `<span class="po-badge">PRE-ORDER</span>` : ""}
        ${p.foto.length > 1 ? `<span class="more">${p.foto.length} foto</span>` : ""}
      </div>
      <h3>${esc(p.nama)}</h3>
      <span class="artist">${esc(p.artis)}</span>
      <div class="row">
        <div class="price">${lo !== hi ? "<small>mulai</small>" : ""}${rp(lo)}</div>
        <span class="buy">${p.po ? "+ PO" : "+ Pilih"}</span>
      </div>
    </button>`;
  }
  function render() {
    const list = PRODUK.filter(p => (artis === "Semua" || p.artis === artis) && (tipe === "Semua" || p.tipe === tipe) && (!hanyaPO || p.po) &&
      (!q || (p.nama + " " + p.artis + " " + p.tipe).toLowerCase().includes(q)));
    $("#catTitle").textContent = artis === "Semua" ? "Semua Merch" : artis;
    $("#grid").innerHTML = list.length ? list.map(card).join("") :
      `<div class="empty box">Belum ada merch yang cocok. Coba artis lain, atau chat admin untuk request.</div>`;
    $("#result").textContent = `${list.length} produk` + (tipe !== "Semua" ? ` · ${tipe}` : "") + (hanyaPO ? " · pre-order" : "") + (q ? ` · "${q}"` : "");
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
    M.sel = parts(p.varian[0][0]);
    $("#mGenre").textContent = p.tipe + " · " + p.artis;
    $("#mTitle").textContent = p.nama;
    $("#mDesc").textContent = p.desc.replace(/^Kaos .*\n+/, "");
    $("#mPo").hidden = !p.po;
    $("#mPo").innerHTML = p.po ? `<b>PRE-ORDER</b>${esc(p.po)}` : "";
    $("#mToko").hidden = !p.tokopedia;
    $("#mToko").href = p.tokopedia || CONFIG.tokopedia;
    $("#mAdd").textContent = p.po ? "+ Ikut Pre-order" : "+ Masukkan Keranjang";
    $("#mThumbs").innerHTML = p.foto.length > 1 ? p.foto.map((f, i) =>
      `<button type="button" data-img="${i}" aria-pressed="${i === 0}" aria-label="Foto ${i + 1}"><img src="${foto(f)}" alt="" loading="lazy"></button>`).join("") : "";
    setImg(0);
    drawModal();
    if (location.hash !== "#p-" + id) history.replaceState(null, "", "#p-" + id);
    show($("#modal"), $("#modal .x"));
  }
  function setImg(i) {
    const p = M.p, img = $("#mImg");
    if (!p.foto[i]) { img.removeAttribute("src"); return; }
    img.src = foto(p.foto[i]); img.alt = p.nama;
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
    $("#mAdd").disabled = !v;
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
  $("#mInc").addEventListener("click", () => { M.qty = Math.min(99, M.qty + 1); drawModal(); });
  $("#mDec").addEventListener("click", () => { M.qty = Math.max(1, M.qty - 1); drawModal(); });
  $("#mAdd").addEventListener("click", () => {
    const v = findVar(M.p, M.sel); if (!v) return;
    const key = M.p.id + "|" + v[0];
    cart[key] = (cart[key] || 0) + M.qty; save(); drawCart(); bump();
    toast(`${M.p.nama} (${v[0]}) masuk keranjang`);
    closeModal();
  });
  function closeModal() { hide($("#modal")); if (location.hash.startsWith("#p-")) history.replaceState(null, "", location.pathname + location.search); }
  $("#modal").addEventListener("click", e => { if (e.target.closest("[data-close]")) closeModal(); });
  $("#grid").addEventListener("click", e => { const c = e.target.closest("[data-open]"); if (c) openProduct(c.dataset.open); });

  /* ---------- Keranjang ---------- */
  const KEY = "tihify-cart-v1";
  let cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { cart = {}; }
  for (const k in cart) { const [id, vn] = k.split("|"); if (!byId[id] || !byId[id].varian.some(v => v[0] === vn)) delete cart[k]; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) { /* abaikan */ } };
  const line = k => { const [id, vn] = k.split("|"); const p = byId[id]; return { p, vn, price: p.varian.find(v => v[0] === vn)[1], qty: cart[k] }; };
  const waLink = text => `https://wa.me/${CONFIG.wa}?text=${encodeURIComponent(text)}`;

  function drawCart() {
    const keys = Object.keys(cart);
    const lines = keys.map(line);
    const count = lines.reduce((s, l) => s + l.qty, 0);
    const total = lines.reduce((s, l) => s + l.qty * l.price, 0);
    $("#count").textContent = count;
    $("#subtotal").textContent = rp(total);
    $("#items").innerHTML = keys.length ? keys.map(k => { const l = line(k); return `
      <div class="item">
        ${l.p.foto[0] ? `<img src="${foto(l.p.foto[0])}" alt="">` : "<span></span>"}
        <div><b>${esc(l.p.nama)}${l.p.po ? `<span class="po-tag">PO</span>` : ""}</b><span class="v">${esc(l.vn)}</span>
          <div class="r"><div class="qty"><button type="button" data-dec="${esc(k)}" aria-label="Kurangi">−</button><span>${l.qty}</span><button type="button" data-inc="${esc(k)}" aria-label="Tambah">+</button></div><span class="p">${rp(l.qty * l.price)}</span></div>
        </div>
      </div>`; }).join("") : `<div class="cart-empty">Keranjang masih kosong.<br>Pilih merch di katalog.</div>`;
    const msg = `Halo ${CONFIG.nama}, saya mau pesan:\n\n` +
      lines.map((l, i) => `${i + 1}. ${l.p.po ? "[PRE-ORDER] " : ""}${l.p.artis} — ${l.p.nama} (${l.vn}) × ${l.qty} = ${rp(l.qty * l.price)}`).join("\n") +
      `\n\nSubtotal: ${rp(total)}\n\nNama:\nAlamat lengkap:\nPembayaran (Transfer/COD):`;
    const co = $("#checkout");
    co.href = keys.length ? waLink(msg) : "#produk";
    co.textContent = keys.length ? "Pesan via WhatsApp" : "Pilih produk dulu";
    co.target = keys.length ? "_blank" : "";
  }
  $("#items").addEventListener("click", e => {
    const inc = e.target.closest("[data-inc]"), dec = e.target.closest("[data-dec]");
    if (inc) cart[inc.dataset.inc]++;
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
  $("#waText").textContent = "+" + CONFIG.wa.replace(/^(\d{2})(\d{3})(\d{4})(\d+)$/, "$1 $2-$3-$4");
  $("#waCta").href = waLink(`Halo ${CONFIG.nama}, saya mau tanya / request merch.`);

  /* ---------- Header mengecil + elemen bergeser saat digulir ---------- */
  const hdr = $("#top");
  addEventListener("scroll", () => hdr.classList.toggle("mini", scrollY > 30), { passive: true });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.remove("below"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll(".reveal").forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("below"); io.observe(el); } });
  }

  /* ---------- Link langsung ke produk: /#p-<id> ---------- */
  if (location.hash.startsWith("#p-")) openProduct(location.hash.slice(3));
})();
