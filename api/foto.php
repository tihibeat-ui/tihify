<?php
/* GET ?f=<nama>.webp — foto unggahan admin. File disimpan di tihify-data/media (di luar public_html)
   supaya tidak ikut terhapus/tertimpa saat deploy dari GitHub. */
require __DIR__ . '/_lib.php';
$f = (string)($_GET['f'] ?? '');
if (!preg_match('/^[a-z0-9-]{1,80}\.(webp|jpg|png|gif)$/', $f)) { http_response_code(404); exit; }
$path = folder_data() . "/media/$f";
if (!is_file($path)) { http_response_code(404); exit; }
$tipe = ['webp' => 'image/webp', 'jpg' => 'image/jpeg', 'png' => 'image/png', 'gif' => 'image/gif'][pathinfo($f, PATHINFO_EXTENSION)];
$etag = '"' . filemtime($path) . '-' . filesize($path) . '"';
header('Content-Type: ' . $tipe);
header('Cache-Control: public, max-age=31536000, immutable');
header('ETag: ' . $etag);
header('X-Content-Type-Options: nosniff');
if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) { http_response_code(304); exit; }
header('Content-Length: ' . filesize($path));
readfile($path);
