<?php
session_start();
require 'config.php';

if (!isset($_SESSION['user_id'])) {
  http_response_code(403);
  echo 'Belum login.';
  exit;
}

$fish_id = $_POST['fish_id'] ?? null;
$price = (int)($_POST['price'] ?? 0);
$user_id = $_SESSION['user_id'];

$result = apps_script_request('postTrade', [
  'user_id' => $user_id,
  'type' => 'fish',
  'fish_id' => (int) $fish_id,
  'price' => $price
]);

echo $result['message'] ?? '❌ Gagal memposting trade.';

