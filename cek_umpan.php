<?php
session_start();
require 'config.php';
header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
  echo json_encode(['jumlah' => 0]);
  exit;
}

$user_id = $_SESSION['user_id'];
$result = apps_script_request('checkUmpan', ['user_id' => $user_id]);
$total = 0;
if (($result['status'] ?? 'error') === 'success') {
  $total = (int) ($result['data']['jumlah'] ?? 0);
}

echo json_encode(['jumlah' => $total]);

