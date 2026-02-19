<?php

class PgSessionHandler implements SessionHandlerInterface
{
    private PDO $pdo;

    public function __construct(PDO $pdo)
    {
        $this->pdo = $pdo;
    }

    public function open(string $path, string $name): bool
    {
        return true;
    }

    public function close(): bool
    {
        return true;
    }

    public function read(string $id): string|false
    {
        $stmt = $this->pdo->prepare('SELECT sess FROM sessions WHERE sid = :sid AND expire > NOW()');
        $stmt->execute([':sid' => $id]);
        $row = $stmt->fetch();
        if (!$row || !$row['sess']) {
            return '';
        }

        $decoded = json_decode($row['sess'], true);
        if (!is_array($decoded)) {
            return '';
        }

        $result = '';
        foreach ($decoded as $key => $value) {
            $result .= $key . '|' . serialize($value);
        }
        return $result;
    }

    public function write(string $id, string $data): bool
    {
        $parsed = $this->parseSessionData($data);
        $json = json_encode(!empty($parsed) ? $parsed : new \stdClass());
        $expire = date('Y-m-d H:i:s', time() + 7 * 24 * 3600);

        $stmt = $this->pdo->prepare(
            'INSERT INTO sessions (sid, sess, expire) VALUES (:sid, :sess::jsonb, :expire)
             ON CONFLICT (sid) DO UPDATE SET sess = EXCLUDED.sess, expire = EXCLUDED.expire'
        );
        $stmt->execute([
            ':sid' => $id,
            ':sess' => $json,
            ':expire' => $expire,
        ]);
        return true;
    }

    public function destroy(string $id): bool
    {
        $stmt = $this->pdo->prepare('DELETE FROM sessions WHERE sid = :sid');
        $stmt->execute([':sid' => $id]);
        return true;
    }

    public function gc(int $max_lifetime): int|false
    {
        $stmt = $this->pdo->prepare('DELETE FROM sessions WHERE expire < NOW()');
        $stmt->execute();
        return $stmt->rowCount();
    }

    private function parseSessionData(string $data): array
    {
        $result = [];
        $offset = 0;
        $length = strlen($data);

        while ($offset < $length) {
            $pipePos = strpos($data, '|', $offset);
            if ($pipePos === false) break;

            $key = substr($data, $offset, $pipePos - $offset);
            $offset = $pipePos + 1;

            $rest = substr($data, $offset);
            $value = @unserialize($rest);

            if ($value !== false || substr($rest, 0, 4) === 'b:0;') {
                $result[$key] = $value;
                $serialized = serialize($value);
                $offset += strlen($serialized);
            } else {
                break;
            }
        }

        return $result;
    }
}

function initSession(PDO $pdo): void
{
    $handler = new PgSessionHandler($pdo);
    session_set_save_handler($handler, true);
    session_name('PHPSESSID');
    ini_set('session.cookie_httponly', '1');
    ini_set('session.cookie_secure', '0');
    ini_set('session.cookie_samesite', 'Lax');
    ini_set('session.gc_maxlifetime', (string)(7 * 24 * 3600));
    session_start();
}
