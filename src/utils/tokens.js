const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const config = require('../config');

function createAccessToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, config.accessSecret, { expiresIn: config.accessExpires });
}
function createRefreshToken(user) {
  return jwt.sign({ id: user.id, type: 'refresh' }, config.refreshSecret, { expiresIn: config.refreshExpires });
}
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
module.exports = { createAccessToken, createRefreshToken, hashToken };
