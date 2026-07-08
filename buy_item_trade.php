<?php
session_start();
header('Content-Type: application/json');
require 'config.php';

if (!isset($_SESSION['user_id'])) {
  echo json_encode(['message' => '❌ Silakan login terlebih dahulu.']);
  exit;
}

$user_id = $_SESSION['user_id'];
$trade_id = $_POST['trade_id'] ?? null;

if (!$trade_id) {
  echo json_encode(['message' => '❌ Data tidak lengkap.']);
  exit;
}

$result = apps_script_request('buyTrade', [
  'user_id' => $user_id,
  'trade_id' => (int) $trade_id,
  'trade_type' => 'item'
]);

echo json_encode(['message' => $result['message'] ?? '❌ Gagal membeli trade.']);
?>
