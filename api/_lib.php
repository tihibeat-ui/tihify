<?php
/* tihify — inti API: database SQLite, sesi admin, CSRF.
   Database disimpan DI LUAR folder web: <induk public_html>/tihify-data/tihify.sqlite3
   (bisa diganti dengan variabel lingkungan TIHIFY_DATA untuk uji lokal). */
declare(strict_types=1);

const KUNCI_ISI = ['produk', 'artis', 'slides', 'halaman', 'pengaturan'];
const AKAR = __DIR__ . '/..';

function folder_data(): string {
  $d = getenv('TIHIFY_DATA') ?: dirname(realpath(AKAR) ?: AKAR) . '/tihify-data';
  if (!is_dir($d)) { @mkdir($d, 0750, true); }
  if (!is_file("$d/.htaccess")) { @file_put_contents("$d/.htaccess", "Require all denied\n"); }
  return $d;
}

function db(): PDO {
  static $pdo = null;
  if ($pdo) return $pdo;
  $pdo = new PDO('sqlite:' . folder_data() . '/tihify.sqlite3', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $pdo->exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON');
  /* Migrasi hanya menambah tabel; aman dijalankan berulang. */
  $pdo->exec("CREATE TABLE IF NOT EXISTS isi (kunci TEXT PRIMARY KEY, data TEXT NOT NULL, versi INTEGER NOT NULL DEFAULT 1, diubah TEXT NOT NULL, oleh TEXT)");
  $pdo->exec("CREATE TABLE IF NOT EXISTS riwayat (id INTEGER PRIMARY KEY AUTOINCREMENT, kunci TEXT NOT NULL, data TEXT NOT NULL, versi INTEGER NOT NULL, waktu TEXT NOT NULL, oleh TEXT)");
  $pdo->exec("CREATE TABLE IF NOT EXISTS admin (id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, hash TEXT NOT NULL, dibuat TEXT NOT NULL, login_terakhir TEXT)");
  $pdo->exec("CREATE TABLE IF NOT EXISTS gagal_login (ip TEXT NOT NULL, waktu INTEGER NOT NULL)");
  $pdo->exec("CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT)");
  isi_awal($pdo);
  migrasi_gantungan_ready($pdo);
  migrasi_banner_larc($pdo);
  return $pdo;
}

/* Isi awal dari content/*.json (sekali saja, hanya bila kunci belum ada). */
function isi_awal(PDO $pdo): void {
  $ada = $pdo->query('SELECT kunci FROM isi')->fetchAll(PDO::FETCH_COLUMN);
  foreach (KUNCI_ISI as $k) {
    if (in_array($k, $ada, true)) continue;
    $f = AKAR . "/content/$k.json";
    $j = is_file($f) ? json_decode((string)file_get_contents($f), true) : null;
    if (!is_array($j)) continue;
    $st = $pdo->prepare('INSERT OR IGNORE INTO isi (kunci, data, versi, diubah, oleh) VALUES (?, ?, 1, ?, ?)');
    $st->execute([$k, json_encode($j, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), date('c'), 'impor content/']);
  }
}

function kirim_json($data, int $kode = 200): never {
  http_response_code($kode);
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: no-store');
  header('X-Content-Type-Options: nosniff');
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function gagal(string $pesan, int $kode = 400): never { kirim_json(['ok' => false, 'pesan' => $pesan], $kode); }

function mulai_sesi(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
  $sesi = folder_data() . '/sesi';
  if (!is_dir($sesi)) @mkdir($sesi, 0700, true);
  session_save_path($sesi);
  session_name('TIHIFY_ADMIN');
  ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 30));
  session_set_cookie_params(['lifetime' => 60 * 60 * 24 * 30, 'path' => '/', 'secure' => $https, 'httponly' => true, 'samesite' => 'Lax']);
  session_start();
}
/* Hanya membuka sesi bila browser memang membawa cookie admin (pengunjung biasa tidak dibuatkan sesi). */
function admin_aktif(): ?string {
  if (empty($_COOKIE['TIHIFY_ADMIN'])) return null;
  mulai_sesi();
  return $_SESSION['admin'] ?? null;
}
function wajib_admin(): string {
  $u = admin_aktif();
  if (!$u) gagal('Sesi berakhir. Masuk lagi.', 401);
  if ($_SERVER['REQUEST_METHOD'] !== 'POST') gagal('Metode tidak didukung.', 405);
  $t = $_SERVER['HTTP_X_CSRF'] ?? '';
  if (!is_string($t) || !hash_equals($_SESSION['csrf'] ?? '', $t)) gagal('Token keamanan tidak cocok. Muat ulang halaman.', 403);
  return $u;
}
function ip(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? '?'), 0, 64); }
function baca_json_body(): array {
  $j = json_decode((string)file_get_contents('php://input'), true);
  if (!is_array($j)) gagal('Data tidak valid.');
  return $j;
}

/* Kode setup: dibuat otomatis di folder data, dibaca pemilik lewat File Manager hosting. */
function kode_setup(): string {
  $f = folder_data() . '/kode-setup.txt';
  if (!is_file($f)) {
    $k = strtoupper(substr(bin2hex(random_bytes(8)), 0, 12));
    file_put_contents($f, $k . "\n");
    @chmod($f, 0600);
  }
  return trim((string)file_get_contents($f));
}


function migrasi_gantungan_ready(PDO $pdo): void {
  if ($pdo->query("SELECT 1 FROM meta WHERE k='larc_ready_v1'")->fetchColumn()) return;
  $pdo->beginTransaction();
  try {
    if ($pdo->exec("INSERT OR IGNORE INTO meta(k,v) VALUES ('larc_ready_v1','1')")) {
      $row = $pdo->query("SELECT data, versi FROM isi WHERE kunci='produk'")->fetch(PDO::FETCH_ASSOC);
      $data = json_decode($row['data'] ?? 'null');
      foreach ($data->produk ?? [] as $item) {
        if (($item->id ?? '') !== 'larc-35th-gantungan-kunci') continue;
        if (($item->preorder ?? '') !== 'Estimasi kirim sebelum konser 27 Maret 2027. Konfirmasi jadwal lewat WhatsApp.' || !empty($item->tokopedia) || !empty($item->tiktok)) break;
        $item->preorder = '';
        $item->deskripsi = str_replace('* Sistem pre-order', '* Ready stock', $item->deskripsi);
        $item->tokopedia = 'https://tk.tokopedia.com/ZSGXS8Hhs/';
        $item->tiktok = 'https://vt.tokopedia.com/t/ZS9aPvSWrbddo-6oLfZ/';
        $now = date('c');
        $pdo->prepare("INSERT INTO riwayat(kunci,data,versi,waktu,oleh) VALUES ('produk',?,?,?,'larc_ready_v1')")
            ->execute([$row['data'], $row['versi'], $now]);
        $pdo->prepare("UPDATE isi SET data=?, versi=versi+1, diubah=?, oleh='larc_ready_v1' WHERE kunci='produk'")
            ->execute([json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR), $now]);
        break;
      }
    }
    $pdo->commit();
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Migrasi larc_ready_v1 gagal: ' . $e->getMessage());
  }
}

function migrasi_banner_larc(PDO $pdo): void {
  if ($pdo->query("SELECT 1 FROM meta WHERE k='larc_banner_v1'")->fetchColumn()) return;
  $pdo->beginTransaction();
  try {
    if ($pdo->exec("INSERT OR IGNORE INTO meta(k,v) VALUES ('larc_banner_v1','1')")) {
      $row = $pdo->query("SELECT data, versi FROM isi WHERE kunci='slides'")->fetch(PDO::FETCH_ASSOC);
      $data = json_decode($row['data'] ?? 'null');
      foreach ($data->slides ?? [] as $item) {
        if (($item->banner ?? '') !== '/img/produk/larc-35th-jakarta-2027.webp') continue;
        if (($item->label ?? '') !== 'PRE-ORDER DIBUKA' || ($item->tombol ?? '') !== 'Ikut pre-order') continue;
        $item->label = 'READY STOCK';
        $item->tombol = 'Lihat koleksi';
        $now = date('c');
        $pdo->prepare("INSERT INTO riwayat(kunci,data,versi,waktu,oleh) VALUES ('slides',?,?,?,'larc_banner_v1')")
            ->execute([$row['data'], $row['versi'], $now]);
        $pdo->prepare("UPDATE isi SET data=?, versi=versi+1, diubah=?, oleh='larc_banner_v1' WHERE kunci='slides'")
            ->execute([json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR), $now]);
        break;
      }
    }
    $pdo->commit();
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Migrasi larc_banner_v1 gagal: ' . $e->getMessage());
  }
}
