<?php
session_start();
require 'config.php';

header('Content-Type: application/json');

if (!isset($_SESSION['user_id'])) {
  http_response_code(403);
  echo json_encode(['status' => 'error', 'message' => '❌ Belum login.']);
  exit;
}

$input = json_decode(file_get_contents('php://input'), true);
$jenis = $input['jenis'] ?? null;
$ukuran = $input['ukuran'] ?? null;
$player_id = $_SESSION['user_id'];

if (!$jenis || !$ukuran) {
  echo json_encode(['status' => 'error', 'message' => '❌ Data tidak lengkap.']);
  exit;
}

$result = apps_script_request('saveFish', [
  'user_id' => $player_id,
  'jenis' => $jenis,
  'ukuran' => $ukuran
]);

if (($result['status'] ?? 'error') === 'success') {
  echo json_encode(['status' => 'success', 'message' => $result['message'] ?? '✅ Berhasil.']);
} else {
  echo json_encode(['status' => 'error', 'message' => $result['message'] ?? '❌ Gagal menyimpan ikan.']);
}
?>
