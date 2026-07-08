<?php
session_start();
require 'config.php';

if (!isset($_SESSION['user_id'])) {
  die('❌ Belum login');
}

$user_id = $_SESSION['user_id'];
$trade_id = $_POST['trade_id'] ?? null;

if (!$trade_id) {
  die('❌ ID trade tidak valid.');
}

$result = apps_script_request('buyTrade', [
  'user_id' => $user_id,
  'trade_id' => (int) $trade_id,
  'trade_type' => 'item'
]);

echo $result['message'] ?? '❌ Gagal membeli trade.';

