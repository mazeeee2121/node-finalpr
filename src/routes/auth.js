const app = require('express')();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const config = require('../config');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { register, login } = require('../validators/schemas');
const { createAccessToken, createRefreshToken, hashToken } = require('../utils/tokens');

const saveRefresh = (token, userId) =>
  prisma.refreshToken.create({
    data: { tokenHash: hashToken(token), userId, expiresAt: new Date(jwt.decode(token).exp * 1000) }
  });

const issueTokens = async (user) => {
  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken(user);
  await saveRefresh(refreshToken, user.id);
  return { accessToken, refreshToken };
};

const publicUser = (u) => ({ id: u.id, email: u.email, role: u.role });

app.post('/register', validate(register), async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase();
    if (await prisma.user.findUnique({ where: { email } }))
      return res.status(409).json({ success: false, message: 'Пользователь уже существует' });
    const password = await bcrypt.hash(req.body.password, 10);
    const user = await prisma.user.create({ data: { email, password } });
    const tokens = await issueTokens(user);
    res.status(201).json({ success: true, data: { user: publicUser(user), ...tokens } });
  } catch (e) { next(e); }
});

app.post('/login', validate(login), async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { email: req.body.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(req.body.password, user.password)))
      return res.status(401).json({ success: false, message: 'Неверный email или пароль' });
    const tokens = await issueTokens(user);
    res.json({ success: true, data: { user: publicUser(user), ...tokens } });
  } catch (e) { next(e); }
});

app.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (typeof refreshToken !== 'string')
      return res.status(400).json({ success: false, message: 'refreshToken обязателен' });

    let payload;
    try { payload = jwt.verify(refreshToken, config.refreshSecret); }
    catch { return res.status(401).json({ success: false, message: 'Refresh-токен недействителен' }); }

    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(refreshToken) } });
    if (!stored || stored.expiresAt < new Date())
      return res.status(401).json({ success: false, message: 'Refresh-токен отозван' });

    await prisma.refreshToken.delete({ where: { id: stored.id } });
    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user) return res.status(401).json({ success: false, message: 'Пользователь не найден' });

    const tokens = await issueTokens(user);
    res.json({ success: true, data: tokens });
  } catch (e) { next(e); }
});

app.post('/logout', async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (typeof refreshToken === 'string')
      await prisma.refreshToken.deleteMany({ where: { tokenHash: hashToken(refreshToken) } });
    res.json({ success: true, message: 'Выход выполнен' });
  } catch (e) { next(e); }
});

app.get('/me', auth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id }, select: { id: true, email: true, role: true, createdAt: true }
    });
    res.json({ success: true, data: user });
  } catch (e) { next(e); }
});

module.exports = app;