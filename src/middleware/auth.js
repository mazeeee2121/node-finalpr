const jwt = require('jsonwebtoken');
const config = require('../config');

const fail = (res, status, message) => res.status(status).json({ success: false, message });

module.exports = (req, res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer /, '');
  if (!token) return fail(res, 401, 'Требуется авторизация');
  try {
    req.user = jwt.verify(token, config.accessSecret);
    next();
  } catch {
    fail(res, 401, 'Недействительный или просроченный токен');
  }
};