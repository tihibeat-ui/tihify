<?php
/* POST (admin, multipart "foto"): unggah gambar → tihify-data/media/<nama>.webp (maks. sisi 1600px), tampil lewat api/foto.php. */
require __DIR__ . '/_lib.php';
wajib_admin();
$f = $_FILES['foto'] ?? null;
if (!$f || ($f['error'] ?? 1) !== UPLOAD_ERR_OK) gagal('Unggahan gagal (file terlalu besar?).');
if ($f['size'] > 15 * 1024 * 1024) gagal('Maksimal 15 MB.');
$info = @getimagesize($f['tmp_name']);
$jenis = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp', IMAGETYPE_GIF => 'gif'];
if (!$info || !isset($jenis[$info[2]])) gagal('Format harus JPG, PNG, WEBP, atau GIF.');

$folder = folder_data() . '/media';
if (!is_dir($folder)) mkdir($folder, 0755, true);
$dasar = preg_replace('/[^a-z0-9]+/', '-', strtolower(pathinfo((string)$f['name'], PATHINFO_FILENAME)));
$dasar = trim(substr((string)$dasar, 0, 40), '-') ?: 'foto';
$nama = date('ymd') . '-' . bin2hex(random_bytes(3)) . '-' . $dasar;

$img = null;
if (function_exists('imagewebp')) {
  $img = match ($info[2]) {
    IMAGETYPE_JPEG => @imagecreatefromjpeg($f['tmp_name']),
    IMAGETYPE_PNG => @imagecreatefrompng($f['tmp_name']),
    IMAGETYPE_WEBP => @imagecreatefromwebp($f['tmp_name']),
    default => null,
  };
}
if ($img) {
  if ($info[2] === IMAGETYPE_JPEG && function_exists('exif_read_data')) {
    $o = (@exif_read_data($f['tmp_name'])['Orientation'] ?? 1);
    if ($o == 3) $img = imagerotate($img, 180, 0); elseif ($o == 6) $img = imagerotate($img, -90, 0); elseif ($o == 8) $img = imagerotate($img, 90, 0);
  }
  $w = imagesx($img); $h = imagesy($img); $s = min(1, 1600 / max($w, $h));
  if ($s < 1) { $img = imagescale($img, (int)round($w * $s), (int)round($h * $s), IMG_BICUBIC); }
  imagepalettetotruecolor($img); imagealphablending($img, true); imagesavealpha($img, true);
  imagewebp($img, "$folder/$nama.webp", 84);
  $ext = 'webp';
} else {
  $ext = $jenis[$info[2]];
  move_uploaded_file($f['tmp_name'], "$folder/$nama.$ext");
}
kirim_json(['ok' => true, 'path' => "/api/foto.php?f=$nama.$ext"]);
