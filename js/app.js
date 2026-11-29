/* ================================================================
   PENGATURAN TOKO — ubah di sini
   wa: nomor WhatsApp format 62xxxxxxxxxx (tanpa +, tanpa 0 di depan).
       Selama kosong, tombol WhatsApp diarahkan ke Tokopedia.
   ================================================================ */
const CONFIG = {
  nama: "tihify",
  wa: "",
  tokopedia: "https://www.tokopedia.com/tihistore",
};
/* ================================================================ */

(() => {
  "use strict";
  document.documentElement.classList.add("js");
  const PRODUK = window.PRODUK || [];
  const $ = (s, el = document) => el.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rp = n => "Rp" + Number(n).toLocaleString("id-ID");
  const foto = f => "img/produk/" + f;
  const BG = ["var(--mint)", "var(--pink)", "var(--orange)", "var(--blue)"];
  const byId = Object.fromEntries(PRODUK.map(p => [p.id, p]));
  const minMax = p => { const h = p.varian.map(v => v[1]); return [Math.min(...h), Math.max(...h)]; };

  /* ---------- Varian: "Hitam, XL" → dimensi Warna / Ukuran ---------- */
  const SIZE = ["XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "XXXXL", "4XL", "XXXXXL", "5XL"];
  const isSize = v => SIZE.includes(v) || /XL\s*-|Tahun|^Anak/i.test(v);
  const isBahan = v => /^\d{2}s$/i.test(v);
  const isSablon = v => /^A\d(\+A\d)?$|^Logo$/i.test(v);
  function dims(p) {
    const rows = p.varian.map(v => String(v[0]).split(/\s*,\s*/));
    const n = Math.max(...rows.map(r => r.length));
    const out = [];
    for (let i = 0; i < n; i++) {
      const vals = [...new Set(rows.map(r => r[i]).filter(Boolean))];
      const label = vals.every(isSize) ? "Ukuran" : vals.every(isBahan) ? "Bahan" : vals.every(isSablon) ? "Ukuran sablon" : "Warna";
      if (label === "Ukuran") vals.sort((a, b) => (SIZE.indexOf(a) + 99) % 99 - (SIZE.indexOf(b) + 99) % 99);
      out.push({ label, vals });
    }
    return out;
  }
  const findVar = (p, sel) => p.varian.find(v => String(v[0]).split(/\s*,\s*/).every((x, i) => x === sel[i]));

  /* ---------- Hero, pita, statistik ---------- */
  const heroPicks = PRODUK.filter(p => p.foto.length).slice(0, 3);
  $("#heroArt").insertAdjacentHTML("beforeend", heroPicks.map((p, i) =>
    `<div class="ph p${i + 1}"><img src="${foto(p.foto[0])}" alt="" width="400" height="400"></div>`).join(""));
  const artis = [...new Set(PRODUK.map(p => p.artis))].filter(a => a !== "Custom");
  $("#track").innerHTML = [...artis, ...artis].map(a => `<span>${esc(a)}</span>`).join("");
  $("#statDesain").textContent = PRODUK.length;
  $("#yr").textContent = new Date().getFullYear();

  /* ---------- Filter & pencarian ---------- */
  const ORDER = ["J-Rock", "J-Pop", "K-Pop", "Beatbox", "Rock", "Custom"];
  const genres = [...new Set(PRODUK.map(p => p.genre))].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  let genre = "Semua", q = "";
  $("#chips").innerHTML = ["Semua", ...genres].map(g =>
    `<button type="button" data-g="${esc(g)}" aria-pressed="${g === "Semua"}">${esc(g)}<small>${g === "Semua" ? PRODUK.length : PRODUK.filter(p => p.genre === g).length}</small></button>`).join("");
  $("#chips").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    genre = b.dataset.g;
    $("#chips").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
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
        <span class="tag">${esc(p.genre)}</span>
        ${p.foto.length > 1 ? `<span class="more">${p.foto.length} foto</span>` : ""}
      </div>
      <h3>${esc(p.nama)}</h3>
      <span class="artist">${esc(p.artis)}</span>
      <div class="row">
        <div class="price">${lo !== hi ? "<small>mulai</small>" : ""}${rp(lo)}</div>
        <span class="buy">+ Pilih</span>
      </div>
    </button>`;
  }
  function render() {
    const list = PRODUK.filter(p => (genre === "Semua" || p.genre === genre) &&
      (!q || (p.nama + " " + p.artis + " " + p.genre).toLowerCase().includes(q)));
    $("#grid").innerHTML = list.length ? list.map(card).join("") :
      `<div class="empty box">Tidak ada desain untuk "${esc(q)}". Coba nama artis lain, atau chat admin untuk pesan custom.</div>`;
    $("#result").textContent = `${list.length} desain` + (genre !== "Semua" ? ` · ${genre}` : "") + (q ? ` · "${q}"` : "");
  }
  render();

  /* ---------- Buka/tutup panel dengan animasi ---------- */
  let lastFocus = null;
  function show(el, focusEl) {
    lastFocus = document.activeElement;
    el.hidden = false; document.body.classList.add("lock");
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("open")));
    if (focusEl) setTimeout(() => focusEl.focus({ preventScroll: true }), 50);
  }
  function hide(el) {
    if (el.hidden) return;
    el.classList.remove("open");
    setTimeout(() => { el.hidden = true; if ($("#modal").hidden && $("#drawerWrap").hidden) document.body.classList.remove("lock"); }, 420);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }

  /* ---------- Detail produk ---------- */
  const M = { p: null, sel: [], qty: 1, dims: [] };
  function openProduct(id) {
    const p = byId[id]; if (!p) return;
    M.p = p; M.qty = 1; M.dims = dims(p);
    M.sel = String(p.varian[0][0]).split(/\s*,\s*/);
    $("#mGenre").textContent = p.genre + " · " + p.artis;
    $("#mTitle").textContent = p.nama;
    $("#mDesc").textContent = p.desc.replace(/^Kaos .*\n+/, "");
    $("#mToko").href = p.tokopedia || CONFIG.tokopedia;
    const imgs = p.foto.length ? p.foto : [];
    $("#mThumbs").innerHTML = imgs.length > 1 ? imgs.map((f, i) =>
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
        const test = M.sel.slice(); test[di] = v;
        const ok = p.varian.some(x => String(x[0]).split(/\s*,\s*/).every((y, k) => k === di ? y === v : (k > di ? true : y === test[k])));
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
    if (!findVar(M.p, M.sel)) { // pilih kombinasi terdekat yang tersedia
      const alt = M.p.varian.map(x => String(x[0]).split(/\s*,\s*/)).find(r => r.slice(0, di + 1).every((y, k) => y === M.sel[k]));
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
  const waLink = text => CONFIG.wa ? `https://wa.me/${CONFIG.wa}?text=${encodeURIComponent(text)}` : CONFIG.tokopedia;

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
        <div><b>${esc(l.p.nama)}</b><span class="v">${esc(l.vn)}</span>
          <div class="r"><div class="qty"><button type="button" data-dec="${esc(k)}" aria-label="Kurangi">−</button><span>${l.qty}</span><button type="button" data-inc="${esc(k)}" aria-label="Tambah">+</button></div><span class="p">${rp(l.qty * l.price)}</span></div>
        </div>
      </div>`; }).join("") : `<div class="cart-empty">Keranjang masih kosong.<br>Pilih desain di katalog.</div>`;
    const msg = `Halo ${CONFIG.nama}, saya mau pesan:\n\n` +
      lines.map((l, i) => `${i + 1}. ${l.p.nama} (${l.vn}) × ${l.qty} = ${rp(l.qty * l.price)}`).join("\n") +
      `\n\nSubtotal: ${rp(total)}\n\nNama:\nAlamat lengkap:\nPembayaran (Transfer/COD):`;
    const co = $("#checkout");
    co.href = keys.length ? waLink(msg) : "#produk";
    co.textContent = !keys.length ? "Pilih produk dulu" : CONFIG.wa ? "Pesan via WhatsApp" : "Lanjut belanja di Tokopedia";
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
  const waPretty = CONFIG.wa ? "+" + CONFIG.wa.replace(/^(\d{2})(\d{3})(\d{4})(\d+)$/, "$1 $2-$3-$4") : "segera hadir";
  $("#waText").textContent = waPretty;
  $("#waCta").href = waLink(`Halo ${CONFIG.nama}, saya mau tanya produk.`);
  if (!CONFIG.wa) $("#waCta").firstChild.textContent = "Chat di Tokopedia ";

  /* ---------- Header mengecil + elemen bergeser saat digulir ---------- */
  const top = $("#top");
  addEventListener("scroll", () => top.classList.toggle("mini", scrollY > 30), { passive: true });
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.remove("below"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll(".reveal").forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("below"); io.observe(el); } });
  }

  /* ---------- Link langsung ke produk: tihify.id/#p-<id> ---------- */
  if (location.hash.startsWith("#p-")) openProduct(location.hash.slice(3));
})();
