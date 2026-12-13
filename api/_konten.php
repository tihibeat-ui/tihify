<?php
/* tihify — isi untuk mesin/agen: data produk publik, JSON-LD, Markdown, llms.txt.
   Dipakai oleh index.php, api/md.php, api/mcp.php. Sumber: database (fallback content/*.json). */
declare(strict_types=1);
require_once __DIR__ . '/_lib.php';

const SITUS = 'https://tihify.id';
const EMAIL_CS = 'cs@tihify.id';

function isi_semua(): array {
  static $isi = null;
  if ($isi !== null) return $isi;
  $isi = ['_diubah' => []];
  try {
    foreach (db()->query('SELECT kunci, data, diubah FROM isi') as $r) {
      $isi[$r['kunci']] = json_decode($r['data'], true) ?: [];
      $isi['_diubah'][$r['kunci']] = $r['diubah'];
    }
  } catch (Throwable $e) { error_log('tihify isi_semua: ' . $e->getMessage()); }
  foreach (KUNCI_ISI as $k) {
    if (!isset($isi[$k])) {
      $f = AKAR . "/content/$k.json";
      $isi[$k] = is_file($f) ? (json_decode((string)file_get_contents($f), true) ?: []) : [];
    }
  }
  return $isi;
}
function pengaturan(): array {
  return isi_semua()['pengaturan'] + ['nama_toko' => 'tihify', 'whatsapp' => '', 'tokopedia' => 'https://www.tokopedia.com/tihistore'];
}
function nomor_wa(): string {
  $n = preg_replace('/\D/', '', (string)(pengaturan()['whatsapp'] ?? ''));
  return $n === '' ? '' : (str_starts_with($n, '0') ? '62' . substr($n, 1) : $n);
}
function slug_teks(string $t): string {
  $a = function_exists('iconv') ? (@iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $t) ?: $t) : $t;
  return trim((string)preg_replace('/[^a-z0-9]+/', '-', strtolower($a)), '-');
}
function url_produk(string $id): string { return SITUS . '/?p=' . rawurlencode($id); }
function url_abs(string $p): string { return preg_match('~^https?://~', $p) ? $p : SITUS . '/' . ltrim($p, '/'); }

/* Produk yang tampil untuk publik, dalam bentuk ringkas & konsisten. */
function produk_publik(): array {
  static $out = null;
  if ($out !== null) return $out;
  $out = [];
  foreach ((isi_semua()['produk']['produk'] ?? []) as $p) {
    if (!is_array($p) || ($p['tampil'] ?? true) === false || empty($p['id']) || empty($p['nama'])) continue;
    $var = [];
    foreach (($p['varian'] ?? []) as $v) if (is_array($v) && isset($v['pilihan'])) $var[] = ['option' => (string)$v['pilihan'], 'price' => (int)($v['harga'] ?? 0)];
    if (!$var) continue;
    $harga = array_column($var, 'price');
    $stok = (isset($p['stok']) && $p['stok'] !== '' && is_numeric($p['stok'])) ? max(0, (int)$p['stok']) : null;
    $out[] = [
      'id' => (string)$p['id'], 'name' => (string)$p['nama'], 'artist' => (string)($p['artis'] ?? ''), 'type' => (string)($p['jenis'] ?? ''),
      'collection' => (string)($p['koleksi'] ?? ''), 'new' => !empty($p['baru']),
      'preorder' => (string)($p['preorder'] ?? ''), 'stock' => $stok,
      'availability' => $stok === 0 ? 'sold_out' : ((string)($p['preorder'] ?? '') !== '' ? 'preorder' : 'in_stock'),
      'price_min' => min($harga), 'price_max' => max($harga), 'currency' => 'IDR',
      'variants' => $var, 'description' => trim((string)($p['deskripsi'] ?? '')),
      'images' => array_map('url_abs', array_values(array_filter((array)($p['foto'] ?? [])))),
      'url' => url_produk((string)$p['id']), 'tokopedia' => (string)($p['tokopedia'] ?? ''),
    ];
  }
  return $out;
}
function produk_by_id(string $id): ?array { foreach (produk_publik() as $p) if ($p['id'] === $id) return $p; return null; }
function artis_publik(): array {
  $urut = array_column(isi_semua()['artis']['artis'] ?? [], 'nama');
  $hit = [];
  foreach (produk_publik() as $p) if ($p['collection'] === '') $hit[$p['artist']] = ($hit[$p['artist']] ?? 0) + 1;
  $nama = array_values(array_unique(array_merge(array_values(array_filter($urut, fn($n) => isset($hit[$n]))), array_keys($hit))));
  return array_map(fn($n) => ['name' => $n, 'products' => $hit[$n]], $nama);
}
function rupiah(int $n): string { return 'Rp' . number_format($n, 0, ',', '.'); }

/* ---------- JSON-LD ---------- */
function ld_organisasi(): array {
  $s = pengaturan(); $wa = nomor_wa();
  $org = [
    '@type' => ['Organization', 'OnlineStore'], '@id' => SITUS . '/#org',
    'name' => $s['nama_toko'] ?: 'tihify', 'url' => SITUS . '/',
    'logo' => SITUS . '/img/favicon.svg', 'image' => SITUS . '/img/og.jpg',
    'description' => 'Toko online merchandise unofficial (fan-made) band & musisi dari seluruh dunia. Ready stock & pre-order, pesan lewat WhatsApp atau Tokopedia.',
    'email' => EMAIL_CS,
    'address' => ['@type' => 'PostalAddress', 'addressCountry' => 'ID'],
    'areaServed' => ['@type' => 'Country', 'name' => 'Indonesia'], 'currenciesAccepted' => 'IDR', 'paymentAccepted' => 'Transfer bank, COD',
    'contactPoint' => [['@type' => 'ContactPoint', 'contactType' => 'customer service', 'email' => EMAIL_CS, 'availableLanguage' => ['id', 'en']]],
    'sameAs' => array_values(array_filter([$s['tokopedia'] ?? '', $wa ? "https://wa.me/$wa" : ''])),
  ];
  if ($wa) { $org['telephone'] = "+$wa"; $org['contactPoint'][0]['telephone'] = "+$wa"; }
  return $org;
}
function ld_produk(array $p): array {
  $avail = ['sold_out' => 'https://schema.org/OutOfStock', 'preorder' => 'https://schema.org/PreOrder', 'in_stock' => 'https://schema.org/InStock'][$p['availability']];
  return array_filter([
    '@type' => 'Product', '@id' => $p['url'] . '#product', 'name' => $p['name'], 'url' => $p['url'], 'sku' => $p['id'],
    'image' => $p['images'] ?: null, 'description' => $p['description'] !== '' ? mb_substr($p['description'], 0, 500) : null,
    'category' => $p['type'] ?: null, 'brand' => ['@type' => 'Brand', 'name' => 'tihify'],
    'offers' => ['@type' => 'AggregateOffer', 'url' => $p['url'], 'price' => $p['price_min'], 'priceCurrency' => 'IDR', 'lowPrice' => $p['price_min'], 'highPrice' => $p['price_max'],
      'offerCount' => count($p['variants']), 'availability' => $avail, 'seller' => ['@id' => SITUS . '/#org']],
  ], fn($v) => $v !== null);
}
function ld_graph(?array $produk = null): array {
  $h = isi_semua()['halaman'];
  $org = ld_organisasi();
  $org['hasOfferCatalog'] = ['@type' => 'OfferCatalog', 'name' => 'Daftar harga tihify', 'url' => SITUS . '/harga',
    'itemListElement' => array_map(fn($p) => ['@type' => 'Offer', 'url' => $p['url'], 'price' => $p['price_min'], 'priceCurrency' => 'IDR',
      'availability' => ['sold_out' => 'https://schema.org/OutOfStock', 'preorder' => 'https://schema.org/PreOrder', 'in_stock' => 'https://schema.org/InStock'][$p['availability']],
      'itemOffered' => ['@id' => $p['url'] . '#product', 'name' => $p['name']]], produk_publik())];
  $g = [$org, [
    '@type' => 'WebSite', '@id' => SITUS . '/#website', 'url' => SITUS . '/', 'name' => 'tihify',
    'description' => $h['seo']['deskripsi'] ?? '', 'inLanguage' => 'id-ID', 'publisher' => ['@id' => SITUS . '/#org'],
  ]];
  if ($produk) {
    $g[] = ld_produk($produk);
    $g[] = ['@type' => 'BreadcrumbList', 'itemListElement' => [
      ['@type' => 'ListItem', 'position' => 1, 'name' => 'tihify', 'item' => SITUS . '/'],
      ['@type' => 'ListItem', 'position' => 2, 'name' => $produk['name'], 'item' => $produk['url']]]];
  } else {
    $g[] = ['@type' => 'ItemList', '@id' => SITUS . '/#katalog', 'name' => 'Katalog merch tihify', 'numberOfItems' => count(produk_publik()),
      'itemListElement' => array_map(fn($p, $i) => ['@type' => 'ListItem', 'position' => $i + 1, 'item' => ld_produk($p)], produk_publik(), array_keys(produk_publik()))];
    $faq = $h['faq']['daftar'] ?? [];
    if ($faq) $g[] = ['@type' => 'FAQPage', '@id' => SITUS . '/#faq', 'mainEntity' => array_map(fn($f) => [
      '@type' => 'Question', 'name' => $f['tanya'] ?? '', 'acceptedAnswer' => ['@type' => 'Answer', 'text' => $f['jawab'] ?? '']], $faq)];
  }
  return ['@context' => 'https://schema.org', '@graph' => $g];
}
function ld_script(array $data): string {
  return '<script type="application/ld+json" id="ld">' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . '</script>';
}

/* ---------- Markdown & llms.txt ---------- */
function md_esc(string $t): string { return str_replace(['|', "\n"], ['\\|', ' '], $t); }
function halaman_md(?array $produk = null): string {
  $s = pengaturan(); $h = isi_semua()['halaman']; $wa = nomor_wa();
  if ($produk) {
    $o = "# {$produk['name']}\n\n";
    $o .= "- Artis: {$produk['artist']}\n- Jenis: {$produk['type']}\n- Harga: " . rupiah($produk['price_min']) . ($produk['price_max'] > $produk['price_min'] ? ' – ' . rupiah($produk['price_max']) : '') . "\n";
    $o .= '- Ketersediaan: ' . ['sold_out' => 'Habis', 'preorder' => 'Pre-order — ' . $produk['preorder'], 'in_stock' => 'Ready stock'][$produk['availability']] . "\n";
    if ($produk['stock'] !== null) $o .= "- Stok: {$produk['stock']}\n";
    $o .= "- Link: {$produk['url']}\n" . ($produk['tokopedia'] ? "- Tokopedia: {$produk['tokopedia']}\n" : '');
    $o .= "\n## Varian\n\n| Pilihan | Harga |\n|---|---|\n";
    foreach ($produk['variants'] as $v) $o .= '| ' . md_esc($v['option']) . ' | ' . rupiah($v['price']) . " |\n";
    if ($produk['description'] !== '') $o .= "\n## Deskripsi\n\n{$produk['description']}\n";
    if ($produk['images']) $o .= "\n## Foto\n\n" . implode("\n", array_map(fn($u) => "- $u", $produk['images'])) . "\n";
    return $o . "\n---\nPesan: tambahkan ke keranjang di {$produk['url']} lalu kirim lewat WhatsApp" . ($wa ? " (+$wa)" : '') . ", atau email " . EMAIL_CS . ".\n";
  }
  $o = "# tihify — Unofficial Merch\n\n> " . ($h['seo']['deskripsi'] ?? '') . "\n\n";
  $o .= ($h['disclaimer'] ?? '') . "\n\n";
  $o .= "## Kontak\n\n- Email: " . EMAIL_CS . "\n" . ($wa ? "- WhatsApp: +$wa (https://wa.me/$wa)\n" : '') . "- Tokopedia: {$s['tokopedia']}\n";
  $o .= "- Tentang: " . SITUS . "/tentang.html\n- Kontak: " . SITUS . "/kontak.html\n- Syarat & ketentuan: " . SITUS . "/ketentuan.html\n\n";
  $o .= "## Artis\n\n" . implode("\n", array_map(fn($a) => "- {$a['name']} ({$a['products']} produk)", artis_publik())) . "\n\n";
  $o .= "## Katalog\n\n| Produk | Artis | Jenis | Harga | Status |\n|---|---|---|---|---|\n";
  foreach (produk_publik() as $p) {
    $harga = rupiah($p['price_min']) . ($p['price_max'] > $p['price_min'] ? ' – ' . rupiah($p['price_max']) : '');
    $st = ['sold_out' => 'Habis', 'preorder' => 'Pre-order', 'in_stock' => 'Ready'][$p['availability']];
    $o .= '| [' . md_esc($p['name']) . "]({$p['url']}) | " . md_esc($p['artist']) . ' | ' . md_esc($p['type']) . " | $harga | $st |\n";
  }
  if ($l = $h['cara']['langkah'] ?? []) {
    $o .= "\n## " . ($h['cara']['judul'] ?? 'Cara Pesan') . "\n\n";
    foreach ($l as $i => $x) $o .= ($i + 1) . ". **" . ($x['judul'] ?? '') . "** — " . ($x['teks'] ?? '') . "\n";
  }
  if ($f = $h['faq']['daftar'] ?? []) {
    $o .= "\n## " . ($h['faq']['judul'] ?? 'FAQ') . "\n\n";
    foreach ($f as $x) $o .= "### " . ($x['tanya'] ?? '') . "\n\n" . ($x['jawab'] ?? '') . "\n\n";
  }
  return rtrim($o) . "\n";
}
function llms_txt(): string {
  $wa = nomor_wa(); $n = count(produk_publik());
  $o = "# tihify\n\n> Toko online merchandise unofficial (fan-made) band & musisi dari seluruh dunia — $n produk (kaos, gantungan kunci, dll.), ready stock & pre-order. Harga dalam Rupiah (IDR); pemesanan lewat WhatsApp atau Tokopedia; pengiriman di Indonesia.\n\n";
  $o .= "tihify tidak berafiliasi dengan artis, label, maupun agensi mana pun. Bahasa situs: Indonesia.\n\n";
  $o .= "## Halaman\n\n- [Beranda (Markdown)](" . SITUS . "/index.md): katalog lengkap, harga, cara pesan, FAQ\n";
  $o .= "- [Tentang tihify](" . SITUS . "/tentang.html)\n- [Kontak](" . SITUS . "/kontak.html)\n- [Syarat & ketentuan](" . SITUS . "/ketentuan.html)\n";
  $o .= "- [Sitemap](" . SITUS . "/sitemap.xml)\n\n";
  $o .= "## Untuk agen\n\n- MCP server (Streamable HTTP, hanya-baca): " . SITUS . "/mcp — tools: search_products, get_product, list_artists, store_info, create_whatsapp_order\n";
  $o .= "- MCP Server Card: " . SITUS . "/.well-known/mcp/server-card.json\n";
  $o .= "- Detail produk dalam Markdown: " . SITUS . "/?p=<id> dengan header `Accept: text/markdown`\n";
  $o .= "## Kontak\n\n- Email: " . EMAIL_CS . "\n" . ($wa ? "- WhatsApp: +$wa\n" : '') . "- Tokopedia: " . (pengaturan()['tokopedia']) . "\n\n";
  $o .= "## Artis\n\n" . implode("\n", array_map(fn($a) => "- {$a['name']}", artis_publik())) . "\n";
  return $o;
}
function pesan_wa(array $items): array {
  $baris = []; $total = 0;
  foreach ($items as $i => $it) {
    $p = produk_by_id((string)($it['id'] ?? ''));
    if (!$p) throw new InvalidArgumentException('Produk tidak ditemukan: ' . ($it['id'] ?? ''));
    $opt = (string)($it['variant'] ?? ($p['variants'][0]['option'] ?? ''));
    $v = null; foreach ($p['variants'] as $x) if ($x['option'] === $opt) $v = $x;
    if (!$v) throw new InvalidArgumentException("Varian '$opt' tidak ada untuk {$p['id']}. Pilihan: " . implode(', ', array_column($p['variants'], 'option')));
    if ($p['availability'] === 'sold_out') throw new InvalidArgumentException("{$p['name']} sedang habis.");
    $q = max(1, min(99, (int)($it['qty'] ?? 1)));
    $total += $q * $v['price'];
    $baris[] = ($i + 1) . '. ' . ($p['availability'] === 'preorder' ? '[PRE-ORDER] ' : '') . "{$p['artist']} — {$p['name']} ($opt) × $q = " . rupiah($q * $v['price']);
  }
  $s = pengaturan();
  $teks = "Halo {$s['nama_toko']}, saya mau pesan:\n\n" . implode("\n", $baris) . "\n\nSubtotal: " . rupiah($total) . "\n\nNama:\nAlamat lengkap:\nPembayaran (Transfer/COD):";
  $wa = nomor_wa();
  return ['subtotal' => $total, 'currency' => 'IDR', 'message' => $teks,
    'whatsapp_url' => $wa ? "https://wa.me/$wa?text=" . rawurlencode($teks) : null,
    'note' => 'Link ini hanya menyiapkan pesan; pembeli sendiri yang mengirimnya. Ongkir & total akhir dikonfirmasi admin lewat WhatsApp.'];
}
