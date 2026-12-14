# Руководство по эксплуатации ITBook

## 1. Требования
| Что | Требование |
|---|---|
| ОС | Ubuntu 22.04 или 24.04 (подходят также Windows и macOS с Docker Desktop) |
| ПО | Docker и Docker Compose v2, git, curl |
| Порты | 3000 (API сервера), 5432 (PostgreSQL) должны быть свободны |
| Ресурсы | от 1 ГБ оперативной памяти, около 1 ГБ места на диске |

## 2. Установка с нуля
```bash
git clone https://github.com/KecideProgrammer/Practice3.git
cd Practice3
bash scripts/provision.sh
```
Скрипт `provision.sh` сам установит недостающие программы (git, curl, docker),
создаст файл `.env` из `.env.example`, запустит проект и дождётся ответа сервера.
Повторный запуск безопасен (скрипт идемпотентен).

Ручной запуск без скрипта:
```bash
cp .env.example .env
docker compose up -d --build
```

## 3. Запуск, остановка, логи
| Действие | Команда |
|---|---|
| Запустить | `docker compose up -d` |
| Остановить | `docker compose down` |
| Остановить и удалить данные БД | `docker compose down -v` (осторожно, данные пропадут) |
| Перезапустить сервер | `docker compose restart server` |
| Статус контейнеров | `docker compose ps` |
| Логи сервера | `docker compose logs -f server` |
| Проверка работы | `curl http://localhost:3000/api/health` (ответ `{"status":"ok"}`) |
| Запуск всех проверок | `bash scripts/check.sh` |

## 4. Учётные записи (после первого запуска)
| Роль | Email | Пароль |
|---|---|---|
| Администратор | admin@ithub.local | admin123 |
| Пользователь | user@ithub.local | user123 |

Перед использованием в реальной работе пароли и `JWT_SECRET` в `.env` нужно сменить.

## 5. Резервное копирование и восстановление
Создать копию базы:
```bash
docker compose exec db pg_dump -U itbook itbook > backup.sql
```
Восстановить из копии:
```bash
docker compose exec -T db psql -U itbook itbook < backup.sql
```
Загруженные фото лежат в томе `uploads`, их копируют отдельно:
```bash
docker compose cp server:/app/uploads ./uploads_backup
```

## 6. Типовые неисправности
| Симптом | Причина | Что делать |
|---|---|---|
| `port is already allocated` (3000 или 5432) | Порт занят другой программой, например локальным PostgreSQL | Остановить эту программу или поменять порт в `docker-compose.yml` |
| `ECONNREFUSED` в тестах или в curl | Сервер ещё стартует (миграции и сидирование) или упал | Подождать 10-20 секунд, посмотреть `docker compose logs server` |
| Сервер падает с ошибкой подключения к БД | База ещё не готова | `docker compose restart server` через несколько секунд |
| `Cannot connect to the Docker daemon` | Docker не запущен | Запустить Docker Desktop или `sudo systemctl start docker` |
| Ответ 401 | Нет токена, токен неверный или просрочен | Войти заново (`POST /api/auth/login`) и передать `Authorization: Bearer <token>` |
| Ответ 403 | Роль не подходит или бронь чужая | Войти под нужной ролью (например, администратором) |
| Ответ 409 | Слот уже занят | Выбрать другой слот или время |
| Ответ 400 | Неверные данные (дата, слот, формат файла) | Проверить поля запроса по сообщению об ошибке |
| Ответ 404 | Комната или бронь не найдены | Проверить id |
