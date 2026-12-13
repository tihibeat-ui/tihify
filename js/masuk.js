/* tihify — halaman masuk admin */
(async () => {
  const $ = s => document.querySelector(s);
  const kirim = async body => {
    const r = await fetch("api/akun.php", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ ok: false, pesan: "Server tidak menjawab (" + r.status + ")." }));
    if (!j.ok) throw new Error(j.pesan || "Gagal");
    return j;
  };
  let st = { perlu_setup: false };
  try { st = await kirim({ aksi: "status" }); } catch (e) { $("#fMasuk .pesan").textContent = e.message; }
  if (st.admin) return location.replace("./");
  const tampil = () => {
    const setup = st.perlu_setup || location.hash === "#setup";
    $("#fMasuk").hidden = setup; $("#fSetup").hidden = !setup;
    $("#keMasuk").hidden = st.perlu_setup;
    $("#setupJudul").textContent = st.perlu_setup ? "Buat akun admin" : "Buat akun / reset password";
    (setup ? $("#fSetup") : $("#fMasuk")).querySelector("input").focus();
  };
  addEventListener("hashchange", tampil);
  $("#keMasuk").addEventListener("click", e => { e.preventDefault(); history.replaceState(null, "", location.pathname); tampil(); });
  tampil();
  const pasang = (form, aksi) => form.addEventListener("submit", async e => {
    e.preventDefault();
    const b = form.querySelector("button"), p = form.querySelector(".pesan");
    b.disabled = true; p.textContent = "";
    try { await kirim({ aksi, ...Object.fromEntries(new FormData(form)) }); location.replace("./"); }
    catch (err) { p.textContent = err.message; b.disabled = false; }
  });
  pasang($("#fMasuk"), "masuk");
  pasang($("#fSetup"), "setup");
})();
