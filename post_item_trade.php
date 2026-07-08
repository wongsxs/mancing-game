<?php
session_start();
require 'config.php';

if (!isset($_SESSION['user_id'])) {
  http_response_code(403);
  echo 'Belum login.';
  exit;
}

$data = json_decode(file_get_contents('php://input'), true);
$user_id = $_SESSION['user_id'];
$result = apps_script_request('postTrade', [
  'user_id' => $user_id,
  'type' => 'item',
  'tipe' => $data['tipe'] ?? '',
  'level' => $data['level'] ?? '',
  'jumlah' => (int) ($data['jumlah'] ?? 0),
  'price' => (int) ($data['price'] ?? 0)
]);

echo $result['message'] ?? '❌ Gagal memposting trade.';

