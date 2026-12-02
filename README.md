# Отмазка PRO

Смешной REST API-сервис, в котором студенты создают, публикуют и обсуждают оправдания для опозданий и несделанных заданий.

## Стек
Node.js 20, Express, PostgreSQL, Prisma ORM, Redis, JWT (access/refresh), Joi, Jest, Supertest, Swagger, Docker Compose.

## Возможности
- Регистрация, вход, обновление и отзыв refresh-токенов.
- Роли `USER` и `ADMIN`.
- Категории: просмотр доступен всем, создание/изменение/удаление — ADMIN.
- Отмазки: создание, просмотр, изменение и удаление.
- Проверка владельца: пользователь меняет и удаляет только свои записи; ADMIN может управлять всеми.
- Комментарии к публичным отмазкам.
- Поиск, фильтрация по категории и пагинация.
- Swagger UI: `/api/docs`.
- PostgreSQL хранит данные, Redis подключается как отдельный инфраструктурный сервис.

## Запуск через Docker
1. Скопируйте `.env.example` в `.env`.
2. В `.env` задайте длинные случайные значения `JWT_ACCESS_SECRET` и `JWT_REFRESH_SECRET`.
3. Запустите:
   ```bash
   docker compose up --build
   ```
4. API: `http://localhost:3000`
5. Swagger: `http://localhost:3000/api/docs`
6. Проверка: `http://localhost:3000/health`

Данные PostgreSQL и Redis сохраняются в Docker volumes.

## Локальный запуск
Нужны Node.js 20+, PostgreSQL и Redis. В `.env` укажите адреса доступных сервисов.
```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

## Тесты
Тесты используют базу, указанную в `DATABASE_URL`, поэтому для тестирования создайте отдельную пустую БД. Перед каждым тестом таблицы очищаются.
```bash
npm test
```
Проверяется health, регистрация, повторная регистрация, логин, создание записи, поиск/пагинация, проверка владельца, авторизация, роли и Joi-валидация.

## Эндпоинты

| Метод | Путь | Назначение |
|---|---|---|
| GET | `/health` | Проверка сервера |
| POST | `/api/auth/register` | Регистрация |
| POST | `/api/auth/login` | Вход |
| POST | `/api/auth/refresh` | Обновление пары токенов |
| POST | `/api/auth/logout` | Отзыв refresh-токена |
| GET | `/api/auth/me` | Текущий пользователь |
| GET | `/api/categories` | Список категорий |
| POST | `/api/categories` | Создать категорию (ADMIN) |
| PATCH | `/api/categories/:id` | Изменить категорию (ADMIN) |
| DELETE | `/api/categories/:id` | Удалить категорию (ADMIN) |
| GET | `/api/excuses` | Публичный список, поиск, фильтры и пагинация |
| GET | `/api/excuses/mine` | Свои отмазки |
| POST | `/api/excuses` | Создать отмазку |
| GET | `/api/excuses/:id` | Получить одну отмазку |
| PATCH | `/api/excuses/:id` | Изменить свою отмазку (ADMIN — любую) |
| DELETE | `/api/excuses/:id` | Удалить свою отмазку (ADMIN — любую) |
| POST | `/api/:excuseId/comments` | Комментарий к публичной отмазке |
| DELETE | `/api/comments/:id` | Удалить свой комментарий (ADMIN — любой) |

## Примеры запросов

Регистрация:
```json
{ "email": "student@example.com", "password": "secret123" }
```

Создание отмазки (`Authorization: Bearer <accessToken>`):
```json
{
  "title": "Меня задержал голубь",
  "text": "Он занял весь тротуар и отказался вести переговоры.",
  "categoryId": 1,
  "isPublic": true
}
```

Поиск:
```http
GET /api/excuses?page=1&limit=10&search=голубь&categoryId=1
```

## Роли
- `USER` — создаёт и редактирует собственные отмазки, комментирует публичные записи.
- `ADMIN` — может управлять всеми отмазками, категориями и комментариями.

Чтобы выдать права администратора, после регистрации выполните в Prisma Studio (`npx prisma studio`) изменение поля `role` на `ADMIN`.

## Важное перед защитой
Деплой не включён автоматически: для критерия публикации нужно отдельно развернуть приложение и PostgreSQL на Railway/Render/VPS, добавить переменные окружения и проверить публичный `/health`. Redis также должен быть доступен в окружении. Не публикуйте `.env`.
