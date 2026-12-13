<?php
/* tihify — MCP server (Streamable HTTP, tanpa sesi, hanya-baca) di /mcp.
   JSON-RPC 2.0: initialize, ping, tools/list, tools/call. Semua data publik; tidak ada aksi yang mengubah apa pun. */
declare(strict_types=1);
require __DIR__ . '/_konten.php';

const MCP_VERSI = ['2025-06-18', '2025-03-26', '2024-11-05'];
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id');
header('X-Content-Type-Options: nosniff');
$m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($m === 'OPTIONS') { http_response_code(204); exit; }
if ($m !== 'POST') {
  http_response_code(405); header('Allow: POST, OPTIONS'); header('Content-Type: application/json');
  echo json_encode(['error' => 'Gunakan POST JSON-RPC (MCP Streamable HTTP). Lihat /.well-known/mcp/server-card.json']); exit;
}

function balas($body, int $kode = 200): never {
  http_response_code($kode); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store');
  echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
function err($id, int $code, string $msg): array { return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $msg]]; }

$TOOLS = [
  ['name' => 'search_products', 'title' => 'Cari produk',
    'description' => 'Cari merch unofficial di katalog tihify berdasarkan kata kunci, artis, jenis, atau status pre-order. Harga dalam IDR.',
    'inputSchema' => ['type' => 'object', 'properties' => [
      'query' => ['type' => 'string', 'description' => 'Kata kunci (nama produk/artis/jenis), opsional'],
      'artist' => ['type' => 'string', 'description' => 'Nama artis persis, mis. "YOASOBI" (lihat list_artists)'],
      'type' => ['type' => 'string', 'description' => 'Jenis merch, mis. "Kaos" atau "Gantungan kunci"'],
      'preorder_only' => ['type' => 'boolean'], 'in_stock_only' => ['type' => 'boolean'],
      'limit' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 100, 'default' => 20]], 'additionalProperties' => false],
    'annotations' => ['readOnlyHint' => true, 'openWorldHint' => false]],
  ['name' => 'get_product', 'title' => 'Detail produk',
    'description' => 'Detail lengkap satu produk: semua varian (ukuran/warna) dan harga, deskripsi, foto, status pre-order/stok, link.',
    'inputSchema' => ['type' => 'object', 'properties' => ['id' => ['type' => 'string', 'description' => 'ID produk dari search_products']], 'required' => ['id'], 'additionalProperties' => false],
    'annotations' => ['readOnlyHint' => true, 'openWorldHint' => false]],
  ['name' => 'list_artists', 'title' => 'Daftar artis',
    'description' => 'Daftar artis/band yang punya merch di tihify beserta jumlah produknya.',
    'inputSchema' => ['type' => 'object', 'properties' => new stdClass(), 'additionalProperties' => false],
    'annotations' => ['readOnlyHint' => true, 'openWorldHint' => false]],
  ['name' => 'store_info', 'title' => 'Info toko',
    'description' => 'Info toko tihify: kontak (email, WhatsApp), Tokopedia, cara pesan, FAQ (pre-order, pembayaran, bahan), dan disclaimer unofficial.',
    'inputSchema' => ['type' => 'object', 'properties' => new stdClass(), 'additionalProperties' => false],
    'annotations' => ['readOnlyHint' => true, 'openWorldHint' => false]],
  ['name' => 'create_whatsapp_order', 'title' => 'Siapkan pesan pesanan WhatsApp',
    'description' => 'Menyusun teks pesanan + subtotal dan link wa.me untuk dikirim PEMBELI sendiri ke admin tihify. Tidak membuat pesanan, tidak memproses pembayaran.',
    'inputSchema' => ['type' => 'object', 'properties' => ['items' => ['type' => 'array', 'minItems' => 1, 'maxItems' => 30, 'items' => ['type' => 'object', 'properties' => [
      'id' => ['type' => 'string'], 'variant' => ['type' => 'string', 'description' => 'Pilihan varian persis seperti di get_product, mis. "Hitam, XL"'],
      'qty' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 99, 'default' => 1]], 'required' => ['id', 'variant']]]], 'required' => ['items'], 'additionalProperties' => false],
    'annotations' => ['readOnlyHint' => true, 'openWorldHint' => false]],
];

function ringkas(array $p): array {
  return array_intersect_key($p, array_flip(['id', 'name', 'artist', 'type', 'collection', 'availability', 'preorder', 'stock', 'price_min', 'price_max', 'currency', 'url'])) + ['image' => $p['images'][0] ?? null];
}
function jalankan(string $nama, array $a): array {
  switch ($nama) {
    case 'search_products':
      $q = mb_strtolower(trim((string)($a['query'] ?? ''))); $lim = max(1, min(100, (int)($a['limit'] ?? 20)));
      $hasil = array_values(array_filter(produk_publik(), function ($p) use ($a, $q) {
        if (!empty($a['artist']) && mb_strtolower($p['artist']) !== mb_strtolower((string)$a['artist'])) return false;
        if (!empty($a['type']) && mb_strtolower($p['type']) !== mb_strtolower((string)$a['type'])) return false;
        if (!empty($a['preorder_only']) && $p['availability'] !== 'preorder') return false;
        if (!empty($a['in_stock_only']) && $p['availability'] !== 'in_stock') return false;
        if ($q !== '') { $teks = mb_strtolower("{$p['name']} {$p['artist']} {$p['type']} {$p['collection']}");
          foreach (preg_split('/\s+/', $q) as $w) if ($w !== '' && !str_contains($teks, $w)) return false; }
        return true;
      }));
      return ['total' => count($hasil), 'products' => array_map('ringkas', array_slice($hasil, 0, $lim))];
    case 'get_product':
      $p = produk_by_id((string)($a['id'] ?? ''));
      if (!$p) throw new InvalidArgumentException('Produk tidak ditemukan. Pakai search_products untuk mencari ID.');
      return $p;
    case 'list_artists':
      return ['artists' => artis_publik()];
    case 'store_info':
      $s = pengaturan(); $h = isi_semua()['halaman']; $wa = nomor_wa();
      return ['name' => $s['nama_toko'], 'website' => SITUS . '/', 'email' => EMAIL_CS, 'whatsapp' => $wa ? "+$wa" : null,
        'tokopedia' => $s['tokopedia'], 'currency' => 'IDR', 'ships_to' => 'Indonesia',
        'how_to_order' => array_map(fn($x) => ($x['judul'] ?? '') . ': ' . ($x['teks'] ?? ''), $h['cara']['langkah'] ?? []),
        'faq' => array_map(fn($x) => ['q' => $x['tanya'] ?? '', 'a' => $x['jawab'] ?? ''], $h['faq']['daftar'] ?? []),
        'disclaimer' => $h['disclaimer'] ?? '',
        'pages' => ['about' => SITUS . '/tentang.html', 'contact' => SITUS . '/kontak.html', 'terms' => SITUS . '/ketentuan.html']];
    case 'create_whatsapp_order':
      if (!is_array($a['items'] ?? null) || !$a['items']) throw new InvalidArgumentException('items wajib diisi.');
      return pesan_wa(array_slice($a['items'], 0, 30));
  }
  throw new DomainException('Tool tidak dikenal: ' . $nama);
}

$req = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($req) || array_is_list($req)) balas(err(null, -32600, 'Kirim satu objek JSON-RPC 2.0.'), 400);
$id = $req['id'] ?? null; $metode = (string)($req['method'] ?? '');
if (!array_key_exists('id', $req)) { http_response_code(202); exit; } /* notifikasi, mis. notifications/initialized */
switch ($metode) {
  case 'initialize':
    $v = (string)($req['params']['protocolVersion'] ?? '');
    balas(['jsonrpc' => '2.0', 'id' => $id, 'result' => [
      'protocolVersion' => in_array($v, MCP_VERSI, true) ? $v : MCP_VERSI[0],
      'capabilities' => ['tools' => ['listChanged' => false]],
      'serverInfo' => ['name' => 'tihify', 'title' => 'tihify — Unofficial Merch', 'version' => '1.0.0'],
      'instructions' => 'Katalog merch unofficial tihify (harga IDR). Cari dengan search_products, lihat varian dengan get_product, lalu create_whatsapp_order untuk menyiapkan pesan yang dikirim pembeli sendiri.']]);
  case 'ping':
    balas(['jsonrpc' => '2.0', 'id' => $id, 'result' => new stdClass()]);
  case 'tools/list':
    balas(['jsonrpc' => '2.0', 'id' => $id, 'result' => ['tools' => $TOOLS]]);
  case 'tools/call':
    $nama = (string)($req['params']['name'] ?? ''); $arg = $req['params']['arguments'] ?? [];
    if (!in_array($nama, array_column($TOOLS, 'name'), true)) balas(err($id, -32602, 'Tool tidak dikenal: ' . $nama));
    try {
      $hasil = jalankan($nama, is_array($arg) ? $arg : []);
      balas(['jsonrpc' => '2.0', 'id' => $id, 'result' => ['content' => [['type' => 'text', 'text' => json_encode($hasil, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)]], 'structuredContent' => $hasil, 'isError' => false]]);
    } catch (InvalidArgumentException | DomainException $e) {
      balas(['jsonrpc' => '2.0', 'id' => $id, 'result' => ['content' => [['type' => 'text', 'text' => $e->getMessage()]], 'isError' => true]]);
    }
  default:
    balas(err($id, -32601, 'Metode tidak didukung: ' . $metode));
}
