"""Impor produk dari export TikTok Shop / Tokopedia Seller ke website tihify.

Cara pakai (dari folder repo):
  1. Seller Center → Kelola produk → Tindakan sekaligus → Edit produk → unduh template.
  2. Ekstrak .zip-nya, lalu jalankan:
       python3 tools/import-produk.py path/ke/*.xlsx
  Hasilnya: data/produk.js diperbarui dan foto diunduh ke img/produk/ (WebP 800px).
Butuh: pip install openpyxl pillow, plus akses ke p16-oec-sg.ibyteimg.com.
"""
import collections, html, io, json, re, subprocess, sys, os
import openpyxl
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOTO_DIR = os.path.join(ROOT, "img", "produk")
MAKS_FOTO = 5
# kata kunci di nama produk → (artis, genre). Tambahkan baris baru untuk artis baru.
GENRE = [("YOASOBI", "YOASOBI", "J-Pop"), ("ONE OK ROCK", "One Ok Rock", "J-Rock"), ("THEGAZETTE", "the GazettE", "J-Rock"),
         ("MAN WITH A MISSION", "Man With A Mission", "J-Rock"), ("ASIAN KUNGFU", "Asian Kung-Fu Generation", "J-Rock"),
         ("LARC", "L'Arc~en~Ciel", "J-Rock"), ("AESPA", "aespa", "K-Pop"), ("NEW JEANS", "NewJeans", "K-Pop"),
         ("BOL4", "BOL4", "K-Pop"), ("1THEK", "1theK", "K-Pop"), ("SWISSBEATBOX", "Swissbeatbox", "Beatbox"),
         ("GRAND BEATBOX", "Grand Beatbox Battle", "Beatbox"), ("BRING ME THE HORIZON", "Bring Me The Horizon", "Rock"),
         ("CUSTOM", "Custom", "Custom")]

# kategori Seller Center → jenis merch di website
TIPE = {"T-shirt": "Kaos", "Hoodies & Sweatshirts": "Hoodie", "Hoodies": "Hoodie", "Tote Bags": "Totebag", "Hats": "Topi",
        "Caps": "Topi", "Stickers": "Sticker", "Keychains": "Gantungan kunci", "Posters": "Poster", "Jackets": "Jaket"}

def bersihkan(s):
    s = re.sub(r"<br\s*/?>|</p>\s*<p>", "\n", s or "")
    s = html.unescape(re.sub(r"<[^>]+>", "", s)).replace("\xa0", " ")
    return "\n".join(l.strip() for l in s.split("\n")).strip()

def main(files):
    P = collections.OrderedDict()
    for f in files:
        ws = openpyxl.load_workbook(f, data_only=True)["Template"]
        hdr = [c.value for c in ws[1]]
        for r in ws.iter_rows(min_row=6, values_only=True):
            d = dict(zip(hdr, r))
            if not d.get("product_id") or not str(d.get("product_status", "")).startswith("Aktif"):
                continue
            p = P.setdefault(str(d["product_id"]), dict(raw=d, varian=[]))
            p["varian"].append([str(d["variation_value"]), int(float(d["price"]))])
    os.makedirs(FOTO_DIR, exist_ok=True)
    out = []
    for pid, p in P.items():
        d = p["raw"]
        urls = [d[k] for k in ["main_image"] + [f"image_{i}" for i in range(2, 10)] if d.get(k)][:MAKS_FOTO]
        foto = []
        for n, url in enumerate(urls, 1):
            fn = f"{pid}-{n}.webp"
            path = os.path.join(FOTO_DIR, fn)
            if not os.path.exists(path):
                r = subprocess.run(["curl", "-sS", "-f", "--max-time", "30", url.split("?")[0]], capture_output=True)
                if r.returncode:
                    print("  gagal unduh foto", fn); continue
                im = Image.open(io.BytesIO(r.stdout)).convert("RGB"); im.thumbnail((800, 800))
                im.save(path, "WEBP", quality=80)
            foto.append(fn)
        up = d["product_name"].upper().replace("~", "")
        artis, genre = next(((a, g) for k, a, g in GENRE if k in up), ("Lainnya", "Lainnya"))
        out.append(dict(id=pid, nama=re.sub(r"^Kaos\s+", "", d["product_name"]).strip(), artis=artis, genre=genre,
                        tipe=TIPE.get(str(d.get("category", "")).split(" (")[0], "Merch"),
                        po=(f"Pre-order {d['pre_order_time']} hari kerja" if d.get("pre_order_time") else ""),
                        desc=bersihkan(d["product_description"]), foto=foto, varian=p["varian"], tokopedia=d["toko_product_url"]))
    js = "/* Data produk tihify — dibuat otomatis dari export TikTok Shop/Tokopedia (tools/import-produk.py). */\n"
    js += "window.PRODUK = " + json.dumps(out, ensure_ascii=False, indent=1) + ";\n"
    open(os.path.join(ROOT, "data", "produk.js"), "w", encoding="utf-8").write(js)
    print(f"{len(out)} produk ditulis ke data/produk.js")

if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    main(sys.argv[1:])
