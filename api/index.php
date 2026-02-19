<?php

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/session.php';
require_once __DIR__ . '/helpers.php';
require_once __DIR__ . '/seed.php';

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin) {
    header('Access-Control-Allow-Origin: ' . $origin);
} else {
    header('Access-Control-Allow-Origin: http://localhost:5000');
}
header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

initSession($pdo);

$seedFlagFile = sys_get_temp_dir() . '/php_cfp_seeded';
if (!file_exists($seedFlagFile)) {
    seedDatabase($pdo);
    touch($seedFlagFile);
}

$requestUri = $_SERVER['REQUEST_URI'];
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($requestUri, PHP_URL_PATH);

$emissionFactors = [
    'airplane' => 0.255,
    'car' => 0.171,
    'train' => 0.041,
    'bus' => 0.089,
    'motorcycle' => 0.103,
    'other' => 0.150,
    'hotel_night' => 21.0,
    'meal' => 2.5,
    'electricity_kwh' => 0.527,
    'ac_hour' => 0.9,
    'paper_kg' => 1.84,
    'printing_page' => 0.005,
    'water_liter' => 0.0003,
    'banner_sqm' => 3.5,
];

// --- AUTH ROUTES ---

if ($path === '/api/auth/login' && $method === 'POST') {
    $body = getJsonBody();
    $username = $body['username'] ?? '';
    $password = $body['password'] ?? '';

    if (!$username || !$password) {
        jsonResponse(['message' => 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน'], 400);
    }

    $stmt = $pdo->prepare('SELECT * FROM users WHERE username = :username');
    $stmt->execute([':username' => $username]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password'])) {
        jsonResponse(['message' => 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง'], 401);
    }

    $_SESSION['userId'] = $user['id'];
    jsonResponse(safeUser($user));
}

if ($path === '/api/auth/logout' && $method === 'POST') {
    session_destroy();
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }
    jsonResponse(['message' => 'ออกจากระบบสำเร็จ']);
}

if ($path === '/api/auth/user' && $method === 'GET') {
    $userId = $_SESSION['userId'] ?? null;
    if (!$userId) {
        jsonResponse(['message' => 'Unauthorized'], 401);
    }
    $stmt = $pdo->prepare('SELECT * FROM users WHERE id = :id');
    $stmt->execute([':id' => $userId]);
    $user = $stmt->fetch();
    if (!$user) {
        jsonResponse(['message' => 'Unauthorized'], 401);
    }
    jsonResponse(safeUser($user));
}

// --- CONFERENCE ROUTES ---

if ($path === '/api/conference' && $method === 'GET') {
    try {
        $stmt = $pdo->query('SELECT * FROM conferences LIMIT 1');
        $conf = $stmt->fetch();
        jsonResponse($conf ? formatConference($conf) : null);
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to get conference'], 500);
    }
}

if ($path === '/api/conference' && $method === 'PUT') {
    requireAdmin();
    $body = getJsonBody();
    try {
        $stmt = $pdo->query('SELECT * FROM conferences LIMIT 1');
        $existing = $stmt->fetch();

        if ($existing) {
            $stmt = $pdo->prepare(
                'UPDATE conferences SET name = :name, location = :location, hotel_name = :hotel_name,
                 start_date = :start_date, end_date = :end_date, total_participants = :total_participants
                 WHERE id = :id RETURNING *'
            );
            $stmt->execute([
                ':name' => $body['name'],
                ':location' => $body['location'],
                ':hotel_name' => $body['hotelName'],
                ':start_date' => $body['startDate'],
                ':end_date' => $body['endDate'],
                ':total_participants' => (int)($body['totalParticipants'] ?? 0),
                ':id' => $existing['id'],
            ]);
        } else {
            $stmt = $pdo->prepare(
                'INSERT INTO conferences (id, name, location, hotel_name, start_date, end_date, total_participants)
                 VALUES (gen_random_uuid(), :name, :location, :hotel_name, :start_date, :end_date, :total_participants)
                 RETURNING *'
            );
            $stmt->execute([
                ':name' => $body['name'],
                ':location' => $body['location'],
                ':hotel_name' => $body['hotelName'],
                ':start_date' => $body['startDate'],
                ':end_date' => $body['endDate'],
                ':total_participants' => (int)($body['totalParticipants'] ?? 0),
            ]);
        }
        $conf = $stmt->fetch();
        jsonResponse(formatConference($conf));
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to save conference'], 500);
    }
}

// --- PARTICIPANT ROUTES ---

if ($path === '/api/participants' && $method === 'GET') {
    try {
        $stmt = $pdo->query('SELECT * FROM participants');
        $list = $stmt->fetchAll();
        jsonResponse(array_map('formatParticipant', $list));
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to get participants'], 500);
    }
}

if ($path === '/api/participants' && $method === 'POST') {
    $body = getJsonBody();
    try {
        $stmt = $pdo->query('SELECT * FROM conferences LIMIT 1');
        $conf = $stmt->fetch();
        if (!$conf) {
            jsonResponse(['message' => 'No conference configured'], 400);
        }

        $stmt = $pdo->prepare(
            'INSERT INTO participants (id, conference_id, name, organization, travel_mode, travel_distance_km, hotel_nights, meals_count, user_id)
             VALUES (gen_random_uuid(), :conf_id, :name, :org, :travel_mode, :distance, :hotel_nights, :meals_count, :user_id)
             RETURNING *'
        );
        $stmt->execute([
            ':conf_id' => $conf['id'],
            ':name' => $body['name'],
            ':org' => $body['organization'] ?? null,
            ':travel_mode' => $body['travelMode'],
            ':distance' => (float)$body['travelDistanceKm'],
            ':hotel_nights' => (int)($body['hotelNights'] ?? 0),
            ':meals_count' => (int)($body['mealsCount'] ?? 0),
            ':user_id' => $body['userId'] ?? null,
        ]);
        $participant = $stmt->fetch();
        jsonResponse(formatParticipant($participant), 201);
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to create participant: ' . $e->getMessage()], 500);
    }
}

if (preg_match('#^/api/participants/([^/]+)$#', $path, $m) && $method === 'DELETE') {
    requireAdmin();
    try {
        $stmt = $pdo->prepare('DELETE FROM participants WHERE id = :id');
        $stmt->execute([':id' => $m[1]]);
        http_response_code(204);
        exit;
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to delete participant'], 500);
    }
}

// --- CARBON ENTRY ROUTES ---

if ($path === '/api/carbon-entries' && $method === 'GET') {
    try {
        $stmt = $pdo->query('SELECT * FROM carbon_entries');
        $list = $stmt->fetchAll();
        jsonResponse(array_map('formatCarbonEntry', $list));
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to get carbon entries'], 500);
    }
}

if ($path === '/api/carbon-entries' && $method === 'POST') {
    requireAdmin();
    $body = getJsonBody();
    try {
        $stmt = $pdo->query('SELECT * FROM conferences LIMIT 1');
        $conf = $stmt->fetch();
        $confId = $conf ? $conf['id'] : ($body['conferenceId'] ?? '');

        $stmt = $pdo->prepare(
            'INSERT INTO carbon_entries (id, conference_id, category, description, quantity, unit, emission_factor, total_carbon_kg)
             VALUES (gen_random_uuid(), :conf_id, :category, :description, :quantity, :unit, :emission_factor, :total_carbon_kg)
             RETURNING *'
        );
        $stmt->execute([
            ':conf_id' => $confId,
            ':category' => $body['category'],
            ':description' => $body['description'],
            ':quantity' => (float)$body['quantity'],
            ':unit' => $body['unit'],
            ':emission_factor' => (float)$body['emissionFactor'],
            ':total_carbon_kg' => (float)$body['totalCarbonKg'],
        ]);
        $entry = $stmt->fetch();
        jsonResponse(formatCarbonEntry($entry), 201);
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to create carbon entry'], 500);
    }
}

if (preg_match('#^/api/carbon-entries/([^/]+)$#', $path, $m) && $method === 'DELETE') {
    requireAdmin();
    try {
        $stmt = $pdo->prepare('DELETE FROM carbon_entries WHERE id = :id');
        $stmt->execute([':id' => $m[1]]);
        http_response_code(204);
        exit;
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to delete carbon entry'], 500);
    }
}

// --- SUMMARY ROUTE ---

if ($path === '/api/summary' && $method === 'GET') {
    try {
        $stmt = $pdo->query('SELECT * FROM participants');
        $allParticipants = $stmt->fetchAll();

        $stmt = $pdo->query('SELECT * FROM carbon_entries');
        $allEntries = $stmt->fetchAll();

        $travelCarbonTotal = 0;
        $accommodationCarbonTotal = 0;
        $foodCarbonTotal = 0;
        $travelModeMap = [];

        foreach ($allParticipants as $p) {
            $factor = $emissionFactors[$p['travel_mode']] ?? 0.15;
            $travelCo2 = $p['travel_distance_km'] * $factor;
            $hotelCo2 = $p['hotel_nights'] * $emissionFactors['hotel_night'];
            $mealCo2 = $p['meals_count'] * $emissionFactors['meal'];

            $travelCarbonTotal += $travelCo2;
            $accommodationCarbonTotal += $hotelCo2;
            $foodCarbonTotal += $mealCo2;

            $mode = $p['travel_mode'];
            if (!isset($travelModeMap[$mode])) {
                $travelModeMap[$mode] = ['count' => 0, 'totalKg' => 0];
            }
            $travelModeMap[$mode]['count']++;
            $travelModeMap[$mode]['totalKg'] += $travelCo2;
        }

        $categoryMap = [];
        if ($travelCarbonTotal > 0) $categoryMap['transportation'] = $travelCarbonTotal;
        if ($accommodationCarbonTotal > 0) $categoryMap['accommodation'] = $accommodationCarbonTotal;
        if ($foodCarbonTotal > 0) $categoryMap['food'] = $foodCarbonTotal;

        foreach ($allEntries as $entry) {
            $cat = $entry['category'];
            $categoryMap[$cat] = ($categoryMap[$cat] ?? 0) + $entry['total_carbon_kg'];
        }

        $totalCarbonKg = array_sum($categoryMap);
        $participantCount = count($allParticipants) ?: 1;

        $byCategory = [];
        foreach ($categoryMap as $category => $totalKg) {
            $byCategory[] = [
                'category' => $category,
                'totalKg' => round($totalKg * 100) / 100,
            ];
        }

        $byTravelMode = [];
        foreach ($travelModeMap as $mode => $data) {
            $byTravelMode[] = [
                'mode' => $mode,
                'count' => $data['count'],
                'totalKg' => round($data['totalKg'] * 100) / 100,
            ];
        }

        jsonResponse([
            'totalCarbonKg' => round($totalCarbonKg * 100) / 100,
            'perCapitaCarbonKg' => round(($totalCarbonKg / $participantCount) * 100) / 100,
            'byCategory' => $byCategory,
            'byTravelMode' => $byTravelMode,
        ]);
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to get summary'], 500);
    }
}

// --- USER MANAGEMENT ROUTES ---

if ($path === '/api/users' && $method === 'GET') {
    requireAdmin();
    try {
        $stmt = $pdo->query('SELECT * FROM users');
        $allUsers = $stmt->fetchAll();
        jsonResponse(array_map('safeUser', $allUsers));
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to get users'], 500);
    }
}

if (preg_match('#^/api/users/([^/]+)/role$#', $path, $m) && $method === 'PATCH') {
    requireAdmin();
    $body = getJsonBody();
    $role = $body['role'] ?? '';
    if ($role !== 'admin' && $role !== 'participant') {
        jsonResponse(['message' => 'Invalid role'], 400);
    }
    try {
        $stmt = $pdo->prepare('UPDATE users SET role = :role, updated_at = NOW() WHERE id = :id RETURNING *');
        $stmt->execute([':role' => $role, ':id' => $m[1]]);
        $user = $stmt->fetch();
        if (!$user) {
            jsonResponse(['message' => 'User not found'], 404);
        }
        jsonResponse(safeUser($user));
    } catch (Exception $e) {
        jsonResponse(['message' => 'Failed to update role'], 500);
    }
}

// --- STATIC FILE SERVING (production) ---

if (strpos($path, '/api/') === 0) {
    jsonResponse(['message' => 'Not found'], 404);
}

$distDir = __DIR__ . '/../dist/public';
if (is_dir($distDir)) {
    $filePath = $distDir . $path;
    if (is_file($filePath)) {
        $ext = pathinfo($filePath, PATHINFO_EXTENSION);
        $mimeTypes = [
            'html' => 'text/html',
            'css' => 'text/css',
            'js' => 'application/javascript',
            'json' => 'application/json',
            'png' => 'image/png',
            'jpg' => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'gif' => 'image/gif',
            'svg' => 'image/svg+xml',
            'ico' => 'image/x-icon',
            'woff' => 'font/woff',
            'woff2' => 'font/woff2',
            'ttf' => 'font/ttf',
        ];
        header('Content-Type: ' . ($mimeTypes[$ext] ?? 'application/octet-stream'));
        readfile($filePath);
        exit;
    }
    $indexPath = $distDir . '/index.html';
    if (is_file($indexPath)) {
        header('Content-Type: text/html');
        readfile($indexPath);
        exit;
    }
}

jsonResponse(['message' => 'Not found'], 404);

// --- FORMAT HELPERS ---

function formatConference(array $row): array
{
    return [
        'id' => $row['id'],
        'name' => $row['name'],
        'location' => $row['location'],
        'hotelName' => $row['hotel_name'],
        'startDate' => $row['start_date'],
        'endDate' => $row['end_date'],
        'totalParticipants' => (int)$row['total_participants'],
    ];
}

function formatParticipant(array $row): array
{
    return [
        'id' => $row['id'],
        'conferenceId' => $row['conference_id'],
        'userId' => $row['user_id'],
        'name' => $row['name'],
        'organization' => $row['organization'],
        'travelMode' => $row['travel_mode'],
        'travelDistanceKm' => (float)$row['travel_distance_km'],
        'hotelNights' => (int)$row['hotel_nights'],
        'mealsCount' => (int)$row['meals_count'],
    ];
}

function formatCarbonEntry(array $row): array
{
    return [
        'id' => $row['id'],
        'conferenceId' => $row['conference_id'],
        'category' => $row['category'],
        'description' => $row['description'],
        'quantity' => (float)$row['quantity'],
        'unit' => $row['unit'],
        'emissionFactor' => (float)$row['emission_factor'],
        'totalCarbonKg' => (float)$row['total_carbon_kg'],
    ];
}
