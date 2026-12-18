# ITBook — бронирование аудиторий

Веб-приложение на **React + Zustand + Node.js (Express) + PostgreSQL + Docker**. Пользователь входит, выбирает свободный час аудитории и бронирует его, а администратор управляет аудиториями и всеми бронями.

В каталоге 15 аудиторий **401–415**: 8 ПК-аудиторий, чил-зона и 6 аудиторий с партами.

## Быстрый старт

```bash
cp .env.example .env
docker compose up -d --build
cd client
npm install
npm run dev
```

- Сайт: http://localhost:5173
- API: http://localhost:3000/api
- Проверка сервера: http://localhost:3000/api/health

Демо-учётки:

- администратор: `admin@ithub.local` / `admin123`
- пользователь: `user@ithub.local` / `user123`

## Разработка

```bash
docker compose exec server npm run migrate
docker compose exec server npm run seed
docker compose exec server npm run test:stage1
bash scripts/check.sh
docker compose exec server npm run clean:test
```

`check.sh` после тестов сам удаляет тестовые комнаты, пользователей и брони. Команду `clean:test` можно запускать и отдельно после ручного запуска тестов.

Клиент:

```bash
cd client
npm run build
npm run lint
```

## Структура

```
server/src/modules/auth/       регистрация, вход, JWT, роли
server/src/modules/rooms/      аудитории, фото, поиск и фильтры
server/src/modules/bookings/   бронирование и отмена
server/src/shared/             конфиг, БД, ошибки, middleware
server/migrations/             SQL-миграции
server/seed/                   демо-данные и фото аудиторий
server/tests/                  тесты этапов stage1–stage4
client/src/pages/              страницы интерфейса
client/src/components/         шапка, меню, защита маршрутов
client/src/store/              авторизация (Zustand)
scripts/                       provision.sh, check.sh
docs/                          ТЗ, архитектура, тестирование, эксплуатация
```

## API

| Метод | Адрес | Описание |
|---|---|---|
| POST | `/api/auth/register` | регистрация |
| POST | `/api/auth/login` | вход, выдаёт JWT |
| GET | `/api/auth/me` | мой профиль |
| GET | `/api/rooms` | список аудиторий (`q`, `capacity`, `floor`) |
| GET | `/api/rooms/:id` | одна аудитория |
| POST | `/api/rooms` | создать аудиторию (только admin) |
| PATCH | `/api/rooms/:id` | изменить аудиторию (только admin) |
| DELETE | `/api/rooms/:id` | скрыть аудиторию (только admin) |
| POST | `/api/rooms/:id/photo` | загрузить фото (только admin) |
| GET | `/api/rooms/:id/slots?date=YYYY-MM-DD` | сетка слотов на дату |
| POST | `/api/bookings` | создать бронь |
| GET | `/api/bookings/my?status=` | мои брони |
| POST | `/api/bookings/:id/cancel` | отменить бронь |
| GET | `/api/bookings?date=&roomId=` | все брони (только admin) |
| GET | `/api/health` | проверка сервера |
