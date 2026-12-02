const app = require('express')();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');
const config = require('../config');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { register } = require('../validators/schemas');
const { createAccessToken, createRefreshToken, hashToken } = require('../utils/tokens');

const issue = async (user) => {
  const accessToken = createAccessToken(user);
  const refreshToken = createRefreshToken(user);
  await prisma.refreshToken.create({
    data: { tokenHash: hashToken(refreshToken), userId: user.id, expiresAt: new Date(jwt.decode(refreshToken).exp * 1000) }
  });
  return { accessToken, refreshToken };
};

app.post('/register', validate(register), async (req, res, next) => {
  try {
    const email = req.body.email.toLowerCase();
    if (await prisma.user.findUnique({ where: { email } }))
      return res.status(409).json({ success: false, message: 'Пользователь уже существует' });
    const password = await bcrypt.hash(req.body.password, 10);
    const user = await prisma.user.create({ data: { email, password } });
    res.status(201).json({ success: true, data: { user: { id: user.id, email, role: user.role }, ...(await issue(user)) } });
  } catch (e) { next(e); }
});

app.post('/login', validate(register), async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { email: req.body.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(req.body.password, user.password)))
      return res.status(401).json({ success: false, message: 'Неверный email или пароль' });
    res.json({ success: true, data: { user: { id: user.id, email: user.email, role: user.role }, ...(await issue(user)) } });
  } catch (e) { next(e); }
});

app.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (typeof refreshToken !== 'string') return res.status(400).json({ success: false, message: 'refreshToken обязателен' });
    let payload;
    try { payload = jwt.verify(refreshToken, config.refreshSecret); }
    catch { return res.status(401).json({ success: false, message: 'Refresh-токен недействителен' }); }

    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(refreshToken) } });
    if (!stored || stored.expiresAt < new Date()) return res.status(401).json({ success: false, message: 'Refresh-токен отозван' });
    await prisma.refreshToken.delete({ where: { id: stored.id } });

    const user = await prisma.user.findUnique({ where: { id: payload.id } });
    if (!user) return res.status(401).json({ success: false, message: 'Пользователь не найден' });
    res.json({ success: true, data: await issue(user) });
  } catch (e) { next(e); }
});

app.post('/logout', async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (typeof refreshToken === 'string') await prisma.refreshToken.deleteMany({ where: { tokenHash: hashToken(refreshToken) } });
    res.json({ success: true, message: 'Выход выполнен' });
  } catch (e) { next(e); }
});

app.get('/me', auth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { id: true, email: true, role: true } });
    res.json({ success: true, data: user });
  } catch (e) { next(e); }
});

module.exports = app;