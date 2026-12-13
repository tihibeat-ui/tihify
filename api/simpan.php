<?php
/* POST (admin): simpan satu bagian isi. Body: {kunci, isi, versi}. Versi lama disimpan di tabel riwayat. */
require __DIR__ . '/_lib.php';
$u = wajib_admin();
$b = baca_json_body();
$k = $b['kunci'] ?? '';
if (!in_array($k, KUNCI_ISI, true)) gagal('Bagian tidak dikenal.');
$isi = $b['isi'] ?? null;
if (!is_array($isi)) gagal('Isi kosong.');
$wajib = ['produk' => 'produk', 'artis' => 'artis', 'slides' => 'slides'];
if (isset($wajib[$k]) && !is_array($isi[$wajib[$k]] ?? null)) gagal('Format isi salah.');
$json = json_encode($isi, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
if (strlen($json) > 4_000_000) gagal('Isi terlalu besar.');

$pdo = db();
$pdo->beginTransaction();
$lama = $pdo->prepare('SELECT data, versi FROM isi WHERE kunci = ?');
$lama->execute([$k]);
$row = $lama->fetch();
$versi = (int)($row['versi'] ?? 0);
if (isset($b['versi']) && (int)$b['versi'] !== $versi) {
  $pdo->rollBack();
  gagal('Data ini sudah diubah di tab/perangkat lain. Muat ulang halaman dulu.', 409);
}
if ($row) {
  $pdo->prepare('INSERT INTO riwayat (kunci, data, versi, waktu, oleh) VALUES (?, ?, ?, ?, ?)')->execute([$k, $row['data'], $versi, date('c'), $u]);
  /* simpan 100 versi terakhir per bagian */
  $pdo->prepare('DELETE FROM riwayat WHERE kunci = ? AND id NOT IN (SELECT id FROM riwayat WHERE kunci = ? ORDER BY id DESC LIMIT 100)')->execute([$k, $k]);
}
$pdo->prepare('INSERT INTO isi (kunci, data, versi, diubah, oleh) VALUES (?, ?, ?, ?, ?)
  ON CONFLICT(kunci) DO UPDATE SET data = excluded.data, versi = excluded.versi, diubah = excluded.diubah, oleh = excluded.oleh')
  ->execute([$k, $json, $versi + 1, date('c'), $u]);
$pdo->commit();
kirim_json(['ok' => true, 'versi' => $versi + 1]);
