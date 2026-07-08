<?php
session_start();
require 'config.php';

if (!isset($_SESSION['user_id'])) {
  http_response_code(403);
  echo json_encode(['error' => 'Belum login']);
  exit;
}

$user_id = $_SESSION['user_id'];
$result = apps_script_request('getInventory', ['user_id' => $user_id]);
$items = [];
if (($result['status'] ?? 'error') === 'success') {
  foreach ($result['data'] ?? [] as $row) {
    $key = ($row['tipe'] ?? '') . '-' . ($row['level'] ?? '');
    $items[$key] = $row;
  }
}

echo json_encode($items);
?>
