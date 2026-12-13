<?php
/* /sitemap.xml (lewat .htaccess): halaman utama + tautan langsung tiap produk (?p=) dan koleksi (?k=)
   yang tampil, dibuat dari database sehingga selalu sesuai isi terbaru. */
require __DIR__ . '/_lib.php';
$host = preg_replace('/[^a-z0-9.\-:]/i', '', (string)($_SERVER['HTTP_HOST'] ?? 'tihify.id')) ?: 'tihify.id';
$base = 'https://' . $host . '/';
$rows = [];
try {
  foreach (db()->query('SELECT kunci, data, diubah FROM isi') as $r) $rows[$r['kunci']] = $r;
} catch (Throwable $e) { error_log('tihify sitemap: ' . $e->getMessage()); }
$tgl = fn($k) => isset($rows[$k]) ? substr($rows[$k]['diubah'], 0, 10) : date('Y-m-d');
$produk = isset($rows['produk']) ? (json_decode($rows['produk']['data'], true)['produk'] ?? []) : [];
$slug = fn($t) => trim(preg_replace('/[^a-z0-9]+/', '-', strtolower(iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', (string)$t) ?: (string)$t)), '-');

$url = [[$base, max(array_map($tgl, KUNCI_ISI)), 'daily', '1.0']];
$url[] = [$base . 'harga', $tgl('produk'), 'weekly', '0.8'];
foreach (['tentang.html', 'kontak.html', 'ketentuan.html'] as $h) $url[] = [$base . $h, date('Y-m-d', (int)@filemtime(AKAR . "/$h") ?: time()), 'monthly', '0.5'];
$kol = [];
foreach ($produk as $p) {
  if (!is_array($p) || ($p['tampil'] ?? true) === false || empty($p['id']) || empty($p['nama'])) continue;
  $url[] = [$base . '?p=' . rawurlencode((string)$p['id']), $tgl('produk'), 'weekly', '0.8'];
  if (!empty($p['koleksi'])) $kol[$slug($p['koleksi'])] = true;
}
foreach (array_keys($kol) as $k) if ($k !== '') $url[] = [$base . '?k=' . rawurlencode($k), $tgl('produk'), 'weekly', '0.7'];

header('Content-Type: application/xml; charset=utf-8');
header('Cache-Control: public, max-age=3600');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach ($url as [$loc, $mod, $freq, $pri]) {
  echo '  <url><loc>' . htmlspecialchars($loc, ENT_XML1) . "</loc><lastmod>$mod</lastmod><changefreq>$freq</changefreq><priority>$pri</priority></url>\n";
}
echo "</urlset>\n";
