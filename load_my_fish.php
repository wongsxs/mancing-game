<?php
session_start();
require 'config.php';

if (!isset($_SESSION['user_id'])) {
  http_response_code(403);
  echo json_encode(['error' => 'Belum login']);
  exit;
}

$user_id = $_SESSION['user_id'];
$result = apps_script_request('getFish', ['user_id' => $user_id]);
$ikan = [];
if (($result['status'] ?? 'error') === 'success') {
  $ikan = $result['data'] ?? [];
}

echo json_encode($ikan);
?>
