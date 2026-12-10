# Архитектура ITBook

## 1. Схема модулей
Запрос проходит через слои сверху вниз:

```
Клиент -> routes -> service -> repo -> PostgreSQL
                      |
                   shared (config, db, errors, validate, middleware)
```

| Слой | За что отвечает |
|---|---|
| routes | принимает HTTP-запрос, подключает middleware (requireAuth, requireRole), вызывает service |
| service | бизнес-логика и проверки, ошибки через `throw new AppError(...)` |
| repo | только SQL-запросы к базе (параметризованные, `$1, $2`) |
| shared | общие части: config, подключение к БД, ошибки, валидация, middleware |

Модули: `auth` (регистрация, вход), `rooms` (комнаты и фото), `bookings` (брони).
`errorHandler` подключён в app.js последним, чтобы ловить ошибки всех модулей.

## 2. ER-диаграмма

```
users                      rooms                      bookings
-----                      -----                      --------
id (PK)                    id (PK)                    id (PK)
email (UNIQUE)             name (UNIQUE)              user_id (FK -> users.id)
password_hash              capacity                   room_id (FK -> rooms.id)
name                       floor                      booking_date
role (user/admin)          description                slot (8..19)
created_at                 photo_path                 status (active/cancelled)
                           is_active                  purpose
                           created_at                 created_at
```

Связи: один пользователь - много броней (users 1:N bookings),
одна комната - много броней (rooms 1:N bookings).

Уникальный индекс `uq_active_slot` по (room_id, booking_date, slot) с условием
`WHERE status = 'active'`: два активных бронирования одного слота невозможны.
Отменённые брони индекс не учитывает, поэтому слот снова освобождается.

## 3. Контракт API бронирований

| Метод и адрес | Кто | Ответ |
|---|---|---|
| GET /api/rooms/:id/slots?date=YYYY-MM-DD | любой авторизованный | 200 список из 12 слотов; 400 неверная дата; 404 комната не найдена |
| POST /api/bookings | любой авторизованный | 201 бронь создана; 400 ошибка данных; 404 комната не найдена; 409 слот занят |
| GET /api/bookings/my?status= | любой авторизованный | 200 мои брони |
| POST /api/bookings/:id/cancel | владелец или admin | 200 отменена; 400 уже отменена; 403 чужая бронь; 404 не найдена |
| GET /api/bookings?date=&roomId= | admin | 200 все брони; 403 не админ |

Общие коды: 401 - нет или неверный токен, 403 - недостаточно прав.

## 4. Алгоритм createBooking (псевдокод)

```
1. проверить roomId (целое), date (формат YYYY-MM-DD), slot (целое 8..19), purpose (до 200 символов)  -> иначе 400
2. проверить, что дата в окне от сегодня до сегодня + 14 дней                                           -> иначе 400
3. если дата сегодняшняя, слот должен быть позже текущего часа                                          -> иначе 400
4. найти комнату, она должна существовать и быть активной                                               -> иначе 404
5. проверить, не занят ли слот (existsActive)                                                           -> если занят, 409
6. записать бронь (insert) в try/catch
7. если база вернула ошибку с кодом 23505 (нарушен уникальный индекс)                                   -> 409
8. вернуть созданную бронь, статус 201
```

## 5. Функции bookings/repo.js

| Функция | Что делает |
|---|---|
| findActiveByRoomDate(roomId, date) | активные брони комнаты на дату |
| existsActive(roomId, date, slot) | есть ли активная бронь на слот |
| insert({ userId, roomId, date, slot, purpose }) | создаёт бронь |
| findByUser(userId, status) | брони пользователя, можно с фильтром по статусу |
| findById(id) | одна бронь по id |
| setStatus(id, status) | меняет статус брони (отмена) |
| findAllWithNames({ date, roomId }) | все брони с именами пользователей и комнат (для админа) |
