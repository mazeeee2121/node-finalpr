const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const prisma = require('../src/config/db');

let token;
let userId;
let categoryId;

async function register(email = 'student@test.com') {
  const response = await request(app).post('/api/auth/register').send({ email, password: 'secret123' });
  return response;
}
beforeEach(async () => {
  const user = await register();
  token = user.body.data.accessToken;
  userId = user.body.data.user.id;
  const category = await prisma.category.create({ data: { name: 'Учёба', description: 'Учебные оправдания' } });
  categoryId = category.id;
});

test('1. health возвращает ok', async () => {
  const res = await request(app).get('/health');
  expect(res.status).toBe(200);
  expect(res.body.status).toBe('ok');
});

test('2. регистрация создаёт пользователя и токены', async () => {
  const res = await register('new@test.com');
  expect(res.status).toBe(201);
  expect(res.body.data.accessToken).toBeTruthy();
  expect(res.body.data.refreshToken).toBeTruthy();
});

test('3. повторная регистрация возвращает 409', async () => {
  const res = await register();
  expect(res.status).toBe(409);
});

beforeEach(async () => {
  await prisma.refreshToken.deleteMany();
});

test('4. логин выдаёт access и refresh токены', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'student@test.com', password: 'secret123' });
  expect(res.status).toBe(200);
  expect(res.body.data.accessToken).toBeTruthy();
  expect(res.body.data.refreshToken).toBeTruthy();
});

test('5. создание отмазки требует авторизацию и создаёт запись', async () => {
  const res = await request(app).post('/api/excuses').set('Authorization', `Bearer ${token}`)
    .send({ title: 'Опоздал автобус', text: 'Автобус решил сегодня не приезжать.', categoryId });
  expect(res.status).toBe(201);
  expect(res.body.data.userId).toBe(userId);
});

test('6. список отмазок поддерживает поиск и пагинацию', async () => {
  await request(app).post('/api/excuses').set('Authorization', `Bearer ${token}`)
    .send({ title: 'Голубь', text: 'Голубь перекрыл дорогу.', categoryId });
  const res = await request(app).get('/api/excuses?page=1&limit=5&search=Голубь');
  expect(res.status).toBe(200);
  expect(res.body.pagination.total).toBe(1);
});

test('7. пользователь не может изменить чужую отмазку', async () => {
  const created = await request(app).post('/api/excuses').set('Authorization', `Bearer ${token}`)
    .send({ title: 'Моя отмазка', text: 'Очень важное объяснение.', categoryId });
  const other = await register('other@test.com');
  const res = await request(app).patch(`/api/excuses/${created.body.data.id}`)
    .set('Authorization', `Bearer ${other.body.data.accessToken}`).send({ title: 'Чужое изменение' });
  expect(res.status).toBe(403);
});

test('8. без токена нельзя получить личные отмазки', async () => {
  const res = await request(app).get('/api/excuses/mine');
  expect(res.status).toBe(401);
});

test('9. обычный пользователь не может создавать категории', async () => {
  const res = await request(app).post('/api/categories').set('Authorization', `Bearer ${token}`)
    .send({ name: 'Новая категория' });
  expect(res.status).toBe(403);
});

test('10. валидация отклоняет короткий пароль', async () => {
  const res = await request(app).post('/api/auth/register').send({ email: 'bad@test.com', password: '123' });
  expect(res.status).toBe(400);
});
