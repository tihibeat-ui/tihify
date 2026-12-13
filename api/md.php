<?php
/* /index.md (Markdown beranda atau ?p=<id>) dan /llms.txt */
require __DIR__ . '/_konten.php';
header('Cache-Control: public, max-age=600');
header('X-Content-Type-Options: nosniff');
if (($_GET['jenis'] ?? '') === 'llms') { header('Content-Type: text/plain; charset=utf-8'); echo llms_txt(); exit; }
header('Content-Type: text/markdown; charset=utf-8');
$p = isset($_GET['p']) ? produk_by_id((string)$_GET['p']) : null;
echo halaman_md($p);
