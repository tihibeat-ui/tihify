<?php
/* GET (admin): unduh semua isi sebagai satu file JSON (cadangan manual). */
require __DIR__ . '/_lib.php';
if (!admin_aktif()) gagal('Masuk dulu.', 401);
$out = [];
foreach (db()->query('SELECT kunci, data FROM isi') as $r) $out[$r['kunci']] = json_decode($r['data'], true);
header('Content-Disposition: attachment; filename="tihify-cadangan-' . date('Ymd-His') . '.json"');
kirim_json($out);
