<?php
/* /harga (/pricing): daftar harga semua produk yang tampil, HTML biasa tanpa JavaScript. */
require __DIR__ . '/_konten.php';
$e = fn($t) => htmlspecialchars((string)$t, ENT_QUOTES | ENT_HTML5, 'UTF-8');
$cari = mb_strtolower(trim((string)($_GET['q'] ?? '')));
$per = [];
foreach (produk_publik() as $p) {
  if ($cari !== '') { $teks = mb_strtolower("{$p['name']} {$p['artist']} {$p['type']} {$p['collection']}"); $cocok = true;
    foreach (preg_split('/\s+/', $cari) as $w) if ($w !== '' && !str_contains($teks, $w)) $cocok = false;
    if (!$cocok) continue; }
  $per[$p['collection'] ?: $p['artist']][] = $p;
}
$status = ['sold_out' => 'Habis', 'preorder' => 'Pre-order', 'in_stock' => 'Ready stock'];
$ld = ['@context' => 'https://schema.org', '@graph' => [
  ['@type' => 'WebPage', '@id' => SITUS . '/harga', 'url' => SITUS . '/harga', 'name' => 'Daftar harga tihify', 'inLanguage' => 'id-ID', 'about' => ['@id' => SITUS . '/#org']],
  ['@type' => 'ItemList', 'name' => 'Daftar harga merch tihify', 'numberOfItems' => count(produk_publik()),
    'itemListElement' => array_map(fn($p, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'item' => ld_produk($p)], produk_publik(), array_keys(produk_publik()))]]];
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
header('Link: </index.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain"');
?><!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Daftar Harga · tihify</title>
<meta name="description" content="Daftar harga semua merch unofficial tihify dalam Rupiah: kaos, gantungan kunci, dan lainnya, ready stock & pre-order.">
<link rel="canonical" href="https://tihify.id/harga">
<link rel="icon" href="/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/css/halaman.css">
<?= ld_script($ld) ?>
</head>
<body>
<header class="wrap"><div class="nav"><a class="logo" href="/">tihify</a>
<nav aria-label="Halaman"><a href="/">Toko</a><a href="/harga" aria-current="page">Harga</a><a href="/tentang.html">Tentang</a><a href="/kontak.html">Kontak</a><a href="/ketentuan.html">Ketentuan</a></nav></div></header>
<main class="wrap">
<h1>Daftar Harga</h1>
<p>Semua harga dalam Rupiah (IDR), belum termasuk ongkir. Harga bisa berbeda per ukuran/warna; detail tiap varian ada di halaman produk. Pesan lewat keranjang di <a href="/">tihify.id</a> (dikirim ke WhatsApp admin) atau di <a href="<?= $e(pengaturan()['tokopedia']) ?>">Tokopedia</a>.</p>
<form class="cari" action="/harga" method="get" role="search"><label for="q">Cari</label><input id="q" name="q" type="search" value="<?= $e($cari) ?>" placeholder="Artis atau desain"><button type="submit">Cari</button></form>
<?php if ($cari !== ''): ?><p><b><?= array_sum(array_map('count', $per)) ?> produk</b> untuk “<?= $e($cari) ?>” · <a href="/harga">tampilkan semua</a></p><?php endif; ?>
<?php foreach ($per as $grup => $list): ?>
<h2><?= $e($grup) ?></h2>
<table class="harga">
<thead><tr><th>Produk</th><th>Harga</th><th>Status</th></tr></thead>
<tbody>
<?php foreach ($list as $p): ?>
<tr><td><a href="<?= $e($p['url']) ?>"><?= $e($p['name']) ?></a><small><?= $e($p['type']) ?> · <?= count($p['variants']) ?> varian</small></td>
<td class="rp"><?= $e(rupiah($p['price_min'])) ?><?= $p['price_max'] > $p['price_min'] ? '<small>s.d. ' . $e(rupiah($p['price_max'])) . '</small>' : '' ?></td>
<td><?= $e($status[$p['availability']]) ?></td></tr>
<?php endforeach; ?>
</tbody>
</table>
<?php endforeach; ?>
<p class="upd">Diperbarui otomatis dari katalog. Ada pertanyaan? <a href="/kontak.html">Hubungi kami</a>.</p>
</main>
<footer class="wrap">© tihify · <a href="mailto:<?= EMAIL_CS ?>"><?= EMAIL_CS ?></a> · <a href="/ketentuan.html">Syarat &amp; Ketentuan</a></footer>
</body>
</html>
