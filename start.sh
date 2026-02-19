#!/bin/bash

export PHP_PORT=8080

echo "[start] Starting PHP backend on port $PHP_PORT..."
php -S 127.0.0.1:$PHP_PORT -t /home/runner/workspace/api /home/runner/workspace/api/index.php &
PHP_PID=$!

sleep 1

if ! kill -0 $PHP_PID 2>/dev/null; then
  echo "[start] PHP failed to start!"
  exit 1
fi

echo "[start] PHP backend running (PID: $PHP_PID)"
echo "[start] Starting Express + Vite frontend..."

NODE_ENV=development npx tsx server/index.ts &
NODE_PID=$!

cleanup() {
  echo "[start] Shutting down..."
  kill $PHP_PID 2>/dev/null
  kill $NODE_PID 2>/dev/null
  exit 0
}

trap cleanup SIGINT SIGTERM EXIT

wait $NODE_PID
