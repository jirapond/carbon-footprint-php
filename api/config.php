<?php

$databaseUrl = getenv('DATABASE_URL');
if (!$databaseUrl) {
    die(json_encode(['message' => 'DATABASE_URL not set']));
}

$parsed = parse_url($databaseUrl);
$dsn = sprintf(
    'pgsql:host=%s;port=%s;dbname=%s',
    $parsed['host'],
    $parsed['port'] ?? 5432,
    ltrim($parsed['path'], '/')
);

try {
    $pdo = new PDO($dsn, $parsed['user'], $parsed['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
} catch (PDOException $e) {
    die(json_encode(['message' => 'Database connection failed: ' . $e->getMessage()]));
}

$sessionSecret = getenv('SESSION_SECRET') ?: 'fallback-secret-key';
