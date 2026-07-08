<?php

function apps_script_request($action, array $payload = [], $method = 'POST')
{
    global $APPS_SCRIPT_URL;

    if (empty($APPS_SCRIPT_URL)) {
        return [
            'status' => 'error',
            'message' => 'URL Apps Script belum dikonfigurasi.'
        ];
    }

    if (
        session_status() === PHP_SESSION_ACTIVE &&
        isset($_SESSION['user_id']) &&
        !isset($payload['user_id'])
    ) {
        $payload['user_id'] = $_SESSION['user_id'];
    }

    $requestBody = array_merge([
        'action' => $action
    ], $payload);

    if (function_exists('curl_init')) {

        $ch = curl_init($APPS_SCRIPT_URL);

        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($requestBody));

        curl_setopt($ch, CURLOPT_HTTPHEADER, [
            'Content-Type: application/json'
        ]);

        // DEBUG
        curl_setopt($ch, CURLOPT_HEADER, true);
        curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true);
        curl_setopt($ch, CURLOPT_MAXREDIRS, 5);

        curl_setopt($ch, CURLOPT_TIMEOUT, 20);

        $response = curl_exec($ch);

        if ($response === false) {

            $err = curl_error($ch);

            curl_close($ch);

            return [
                'status' => 'error',
                'message' => $err
            ];
        }

        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $headerSize = curl_getinfo($ch, CURLINFO_HEADER_SIZE);

        $headers = substr($response, 0, $headerSize);
        $body = substr($response, $headerSize);

        curl_close($ch);

    } else {

        $context = stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' =>
                    "Content-Type: application/json\r\n",
                'content' => json_encode($requestBody),
                'ignore_errors' => true,
                'timeout' => 20
            ]
        ]);

        $body = file_get_contents(
            $APPS_SCRIPT_URL,
            false,
            $context
        );

        $headers = '';
        $httpCode = 0;
    }

    $decoded = json_decode($body, true);

    if (!is_array($decoded)) {

        echo "<h2>DEBUG APPS SCRIPT</h2>";

        echo "<b>HTTP CODE :</b> ";
        echo $httpCode;

        echo "<br><br>";

        echo "<b>HEADERS</b>";

        echo "<pre>";
        echo htmlspecialchars($headers);
        echo "</pre>";

        echo "<b>BODY</b>";

        echo "<pre>";
        echo htmlspecialchars($body);
        echo "</pre>";

        exit;
    }

    return $decoded;
}