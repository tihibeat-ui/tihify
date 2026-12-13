<?php
/* tihify — beranda. Menyajikan index.html dengan JSON-LD lengkap dari database, judul/preview per produk (?p=),
   versi Markdown bila agen meminta (Accept: text/markdown), dan header Link ke sumber untuk agen. */
declare(strict_types=1);
require __DIR__ . '/api/_konten.php';

$pid = isset($_GET['p']) ? (string)$_GET['p'] : '';
$produk = $pid !== '' ? produk_by_id($pid) : null;

header('Link: </llms.txt>; rel="describedby"; type="text/plain", </index.md>; rel="alternate"; type="text/markdown", '
  . '</sitemap.xml>; rel="sitemap"; type="application/xml", </.well-known/mcp/server-card.json>; rel="service-desc"; type="application/json"', false);
header('Vary: Accept');

/* Negosiasi: Markdown bila text/markdown diminta dan bobotnya tidak kalah dari text/html */
function accept_q(string $accept): array {
  $q = [];
  foreach (explode(',', $accept) as $bag) {
    $x = array_map('trim', explode(';', $bag)); $t = strtolower($x[0]); if ($t === '') continue; $v = 1.0;
    foreach (array_slice($x, 1) as $p) if (preg_match('/^q=([\d.]+)$/i', $p, $m)) $v = (float)$m[1];
    $q[$t] = max($q[$t] ?? 0.0, $v);
  }
  return $q;
}
$acc = (string)($_SERVER['HTTP_ACCEPT'] ?? '');
$q = accept_q($acc);
$md = $q['text/markdown'] ?? 0.0;
$qhtml = $q['text/html'] ?? $q['application/xhtml+xml'] ?? $q['text/*'] ?? $q['*/*'] ?? 0.0;
if ($md > 0 && $md >= $qhtml) {
  header('Content-Type: text/markdown; charset=utf-8');
  header('Cache-Control: no-cache');
  echo halaman_md($produk);
  exit;
}

$html = (string)file_get_contents(__DIR__ . '/index.html');
$html = preg_replace('~<script type="application/ld\+json" id="ld">.*?</script>~s', str_replace(['\\', '$'], ['\\\\', '\\$'], ld_script(ld_graph($produk))), $html, 1);
if ($produk) {
  $e = fn($t) => htmlspecialchars($t, ENT_QUOTES | ENT_HTML5, 'UTF-8');
  $judul = $produk['name'] . ' — tihify';
  $desk = $produk['artist'] . ' · ' . rupiah($produk['price_min']) . ($produk['availability'] === 'preorder' ? ' · PRE-ORDER' : '') . '. Unofficial merch, pesan via WhatsApp atau Tokopedia.';
  $ganti = [
    '~<title>.*?</title>~s' => '<title>' . $e($judul) . '</title>',
    '~<meta name="description" content="[^"]*">~' => '<meta name="description" content="' . $e($desk) . '">',
    '~<meta property="og:title" content="[^"]*">~' => '<meta property="og:title" content="' . $e($judul) . '">',
    '~<meta property="og:description" content="[^"]*">~' => '<meta property="og:description" content="' . $e($desk) . '">',
    '~<meta property="og:url" content="[^"]*">~' => '<meta property="og:url" content="' . $e($produk['url']) . '">',
    '~<link rel="canonical" href="[^"]*">~' => '<link rel="canonical" href="' . $e($produk['url']) . '">',
  ];
  if ($produk['images']) {
    $ganti['~<meta property="og:image" content="[^"]*">~'] = '<meta property="og:image" content="' . $e($produk['images'][0]) . '">';
    $ganti['~\s*<meta property="og:image:width" content="[^"]*">\s*<meta property="og:image:height" content="[^"]*">~'] = '';
  }
  foreach ($ganti as $pola => $baru) $html = preg_replace($pola, str_replace(['\\', '$'], ['\\\\', '\\$'], $baru), $html, 1);
}
/* Katalog awal dirender di server: nama & harga terbaca tanpa JavaScript (agen & crawler).
   app.js menggantinya dengan katalog interaktif bermarkup sama. */
$e2 = fn($t) => htmlspecialchars((string)$t, ENT_QUOTES | ENT_HTML5, 'UTF-8');
$bg = ['var(--a3)', 'var(--a1)', 'var(--a4)', 'var(--a2)'];
$kartu = '';
foreach (produk_publik() as $i => $p) {
  $badge = $p['availability'] === 'sold_out' ? '<span class="po-badge habis">HABIS</span>' : ($p['availability'] === 'preorder' ? '<span class="po-badge">PRE-ORDER</span>' : ($p['new'] ? '<span class="po-badge">BARU</span>' : ''));
  $img = $p['images'] ? '<img src="' . $e2(preg_replace('~^https://tihify\.id/~', '', $p['images'][0])) . '" alt="" loading="lazy" width="400" height="400">' : '';
  $kartu .= '<a class="card" href="' . $e2('?p=' . rawurlencode($p['id'])) . '"><div class="thumb" style="--bgc:' . $bg[$i % 4] . '">' . $img
    . '<span class="tag">' . $e2($p['type']) . '</span>' . $badge . '</div><h3>' . $e2($p['name']) . '</h3><span class="artist">' . $e2($p['artist']) . '</span>'
    . '<div class="row"><div class="price">' . ($p['price_max'] > $p['price_min'] ? '<small>mulai</small>' : '') . $e2(rupiah($p['price_min'])) . '</div></div></a>';
}
$html = str_replace('<div class="grid" id="grid"></div>', '<div class="grid" id="grid">' . $kartu . '</div>', $html);
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
echo $html;
