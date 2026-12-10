#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════════
# TODO(день 2): ПОДГОТОВКА ЧИСТОЙ СИСТЕМЫ (Ubuntu 22.04/24.04, ВМ)
# Требования (TASK.md, день 2):
#   - set -euo pipefail; идемпотентность - повторный запуск не ломает;
#   - установка git, docker, docker compose (проверяй "уже стоит?");
#   - systemctl enable --now docker; usermod -aG docker "$USER";
#   - cp .env.example .env (если .env нет);
#   - docker compose up -d --build;
#   - цикл ожидания + curl http://localhost:3000/api/health -> {"status":"ok"}.
# Приёмка: чистая ВМ -> bash scripts/provision.sh -> health ok;
# второй запуск - без ошибок. Состав ПО опиши в главе 1 (таблица версий).
# ═══════════════════════════════════════════════════════════════════
set -euo pipefail

# переходим в корень проекта (папка выше scripts)
cd "$(dirname "$0")/.."

# 1. Ставим программы, только если их ещё нет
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

# 2. Запускаем docker и даём пользователю доступ к нему
sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"

# 3. Создаём .env, если его ещё нет
if [ ! -f .env ]; then
  cp .env.example .env
fi

# 4. Запускаем проект (sudo, т.к. группа docker применится только после перелогина)
sudo docker compose up -d --build

# 5. Ждём, пока сервер ответит (до 60 попыток по 2 секунды)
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
echo "provision.sh не реализован - это задание дня 2 (см. TASK.md)" >&2
exit 1