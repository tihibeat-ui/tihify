<?php
/* POST: {aksi: masuk|keluar|setup|ganti, ...} — login admin dengan username & password. */
require __DIR__ . '/_lib.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') gagal('Metode tidak didukung.', 405);
$b = baca_json_body();
$aksi = $b['aksi'] ?? '';
$pdo = db();
$jumlahAdmin = (int)$pdo->query('SELECT COUNT(*) FROM admin')->fetchColumn();

function batas_login(PDO $pdo): void {
  $pdo->prepare('DELETE FROM gagal_login WHERE waktu < ?')->execute([time() - 900]);
  $st = $pdo->prepare('SELECT COUNT(*) FROM gagal_login WHERE ip = ?'); $st->execute([ip()]);
  if ((int)$st->fetchColumn() >= 8) gagal('Terlalu banyak percobaan. Tunggu 15 menit.', 429);
}
function catat_gagal(PDO $pdo): void { $pdo->prepare('INSERT INTO gagal_login (ip, waktu) VALUES (?, ?)')->execute([ip(), time()]); usleep(400000); }
function masuk_sebagai(string $u): never {
  mulai_sesi(); session_regenerate_id(true);
  $_SESSION['admin'] = $u; $_SESSION['csrf'] = bin2hex(random_bytes(24));
  db()->prepare('UPDATE admin SET login_terakhir = ? WHERE username = ?')->execute([date('c'), $u]);
  kirim_json(['ok' => true]);
}
$valid_user = fn($u) => is_string($u) && preg_match('/^[a-z0-9._-]{3,32}$/', $u);

switch ($aksi) {
  case 'status':
    if ($jumlahAdmin === 0) kode_setup(); /* siapkan file kode setup untuk pemilik */
    kirim_json(['ok' => true, 'perlu_setup' => $jumlahAdmin === 0, 'admin' => admin_aktif()]);
  case 'masuk':
    batas_login($pdo);
    $u = strtolower(trim((string)($b['username'] ?? '')));
    $st = $pdo->prepare('SELECT hash FROM admin WHERE username = ?'); $st->execute([$u]);
    $h = $st->fetchColumn();
    if (!$h || !password_verify((string)($b['password'] ?? ''), $h)) { catat_gagal($pdo); gagal('Username atau password salah.', 401); }
    if (password_needs_rehash($h, PASSWORD_DEFAULT)) $pdo->prepare('UPDATE admin SET hash = ? WHERE username = ?')->execute([password_hash((string)$b['password'], PASSWORD_DEFAULT), $u]);
    masuk_sebagai($u);
  case 'keluar':
    if (!empty($_COOKIE['TIHIFY_ADMIN'])) { mulai_sesi(); $_SESSION = []; session_destroy(); setcookie('TIHIFY_ADMIN', '', ['expires' => time() - 3600, 'path' => '/']); }
    kirim_json(['ok' => true]);
  case 'setup':
    /* Membuat akun admin baru ATAU reset password; wajib kode setup dari folder data. */
    batas_login($pdo);
    if (!hash_equals(kode_setup(), strtoupper(trim((string)($b['kode'] ?? ''))))) { catat_gagal($pdo); gagal('Kode setup salah.', 403); }
    $u = strtolower(trim((string)($b['username'] ?? '')));
    $p = (string)($b['password'] ?? '');
    if (!$valid_user($u)) gagal('Username 3–32 karakter: huruf kecil, angka, titik, minus.');
    if (strlen($p) < 8) gagal('Password minimal 8 karakter.');
    $pdo->prepare('INSERT INTO admin (username, hash, dibuat) VALUES (?, ?, ?) ON CONFLICT(username) DO UPDATE SET hash = excluded.hash')
      ->execute([$u, password_hash($p, PASSWORD_DEFAULT), date('c')]);
    masuk_sebagai($u);
  case 'ganti':
    $u = wajib_admin();
    $p = (string)($b['password'] ?? '');
    if (strlen($p) < 8) gagal('Password minimal 8 karakter.');
    $pdo->prepare('UPDATE admin SET hash = ? WHERE username = ?')->execute([password_hash($p, PASSWORD_DEFAULT), $u]);
    kirim_json(['ok' => true]);
  default:
    gagal('Aksi tidak dikenal.');
}
