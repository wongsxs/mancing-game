<?php
session_start();
require 'config.php';

if (!isset($_SESSION['user_id'])) {
  http_response_code(401);
  echo '❌ Belum login';
  exit;
}

$user_id = $_SESSION['user_id'];
$trade_id = $_POST['trade_id'] ?? null;

if (!$trade_id) {
  http_response_code(400);
  echo '❌ ID trade tidak valid.';
  exit;
}

$result = apps_script_request('buyTrade', [
  'user_id' => $user_id,
  'trade_id' => (int) $trade_id,
  'trade_type' => 'fish'
]);

echo $result['message'] ?? '❌ Gagal membeli trade.';

