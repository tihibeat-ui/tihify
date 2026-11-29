/* Dipanggil paling awal di <head>: pasang tema terakhir yang diketahui supaya tidak berkedip.
   Tema resmi diambil dari content/pengaturan.json oleh app.js. */
(function () {
  var FONTS = {
    "bold-pop": "Archivo+Black&family=Space+Grotesk:wght@500;700",
    "pastel": "Fredoka:wght@500;600;700&family=Nunito:wght@500;700",
    "mewah": "Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Manrope:wght@400;500;600;700",
    "minimalis": "Inter+Tight:wght@400;500;600;700"
  };
  window.tihifyTema = function (t) {
    if (!FONTS[t]) t = "bold-pop";
    document.documentElement.setAttribute("data-theme", t);
    var id = "font-" + t;
    if (!document.getElementById(id)) {
      var l = document.createElement("link");
      l.id = id; l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=" + FONTS[t] + "&display=swap";
      document.head.appendChild(l);
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = { "bold-pop": "#FFE14A", pastel: "#FFF6F1", mewah: "#0E0D0B", minimalis: "#FAFAFA" }[t];
    try { localStorage.setItem("tihify-tema", t); } catch (e) {}
    return t;
  };
  var awal = "bold-pop";
  try { awal = new URLSearchParams(location.search).get("tema") || localStorage.getItem("tihify-tema") || awal; } catch (e) {}
  window.tihifyTema(awal);
})();
