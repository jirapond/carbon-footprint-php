<?php

function jsonResponse(mixed $data, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function getJsonBody(): array
{
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function requireAuth(): array
{
    global $pdo;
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
    return $user;
}

function requireAdmin(): array
{
    $user = requireAuth();
    if ($user['role'] !== 'admin') {
        jsonResponse(['message' => 'Forbidden: admin only'], 403);
    }
    return $user;
}

function safeUser(array $user): array
{
    return [
        'id' => $user['id'],
        'username' => $user['username'],
        'firstName' => $user['first_name'],
        'lastName' => $user['last_name'],
        'email' => $user['email'],
        'role' => $user['role'],
        'createdAt' => $user['created_at'],
        'updatedAt' => $user['updated_at'],
    ];
}
