<?php
session_start();
require 'config.php';

if (!isset($_SESSION['user_id'])) {
  http_response_code(403);
  echo json_encode(['error' => 'Belum login']);
  exit;
}

$user_id = $_SESSION['user_id'];
$result = apps_script_request('getTrades', ['user_id' => $user_id]);
$all_trades = [];
if (($result['status'] ?? 'error') === 'success') {
  $all_trades = $result['data'] ?? [];
}

header('Content-Type: application/json');
echo json_encode($all_trades);
?>
