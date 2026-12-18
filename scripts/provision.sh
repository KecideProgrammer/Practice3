#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v git > /dev/null; then
  sudo apt-get update
  sudo apt-get install -y git
fi

if ! command -v curl > /dev/null; then
  sudo apt-get update
  sudo apt-get install -y curl
fi

if ! command -v docker > /dev/null; then
  sudo apt-get update
  sudo apt-get install -y docker.io
fi

if ! docker compose version > /dev/null 2>&1; then
  sudo apt-get update
  sudo apt-get install -y docker-compose-v2
fi

sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"

if [ ! -f .env ]; then
  cp .env.example .env
fi

sudo docker compose up -d --build

for i in $(seq 1 60); do
  if curl -s http://localhost:3000/api/health | grep -q ok; then
    echo "Готово: сервер работает"
    curl -s http://localhost:3000/api/health
    echo
    exit 0
  fi
  echo "Ждём сервер... ($i)"
  sleep 2
done

echo "Сервер не запустился" >&2
exit 1
