<?php
/* GET: semua isi website (produk, artis, slides, halaman, pengaturan) + status admin. */
require __DIR__ . '/_lib.php';
try {
  $rows = db()->query('SELECT kunci, data, versi FROM isi')->fetchAll();
} catch (Throwable $e) {
  error_log('tihify isi: ' . $e->getMessage());
  gagal('Database tidak bisa dibuka.', 500);
}
$out = ['ok' => true, 'versi' => []];
foreach ($rows as $r) { $out[$r['kunci']] = json_decode($r['data'], true); $out['versi'][$r['kunci']] = (int)$r['versi']; }
$u = admin_aktif();
$out['admin'] = $u ? ['username' => $u, 'csrf' => $_SESSION['csrf']] : null;
if (!$u) unset($out['versi']);
kirim_json($out);
