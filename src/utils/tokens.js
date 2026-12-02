const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const config = require('../config');

const createAccessToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, config.accessSecret, { expiresIn: config.accessExpires });

const createRefreshToken = (user) =>
  jwt.sign({ id: user.id, jti: crypto.randomUUID() }, config.refreshSecret, { expiresIn: config.refreshExpires });

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

module.exports = { createAccessToken, createRefreshToken, hashToken };