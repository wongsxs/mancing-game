<?php
$APPS_SCRIPT_URL = getenv('APPS_SCRIPT_URL') ?: ($_ENV['APPS_SCRIPT_URL'] ?? 'https://script.google.com/macros/s/AKfycbyFw2k-iZvIhcc2yPadM34oiof7DFGtpQE97MFEQIv-th0PgcHgSn2nqBeP6SlrfDobKw/exec');
require_once __DIR__ . '/apps_script_client.php';
?>
