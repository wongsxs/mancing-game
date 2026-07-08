<?php
session_start();
header('Content-Type: application/json');
require 'config.php';

if (!isset($_SESSION['user_id'])) {
  echo json_encode(['message' => '❌ Silakan login terlebih dahulu.']);
  exit;
}

$data = json_decode(file_get_contents('php://input'), true);
if (!isset($data['tipe'], $data['level'])) {
  echo json_encode(['message' => '❌ Data tidak lengkap.']);
  exit;
}

$user_id = $_SESSION['user_id'];
$result = apps_script_request('buyItem', [
  'user_id' => $user_id,
  'tipe' => $data['tipe'],
  'level' => $data['level']
]);

echo json_encode(['message' => $result['message'] ?? '❌ Gagal membeli item.']);
