require('dotenv').config();

module.exports = {
  port: Number(process.env.PORT || 3000),
  accessSecret: process.env.JWT_ACCESS_SECRET,
  refreshSecret: process.env.JWT_REFRESH_SECRET,
  accessExpires: process.env.ACCESS_TOKEN_EXPIRES || '15m',
  refreshExpires: process.env.REFRESH_TOKEN_EXPIRES || '7d',
  redisUrl: process.env.REDIS_URL,
  nodeEnv: process.env.NODE_ENV || 'development'
};
