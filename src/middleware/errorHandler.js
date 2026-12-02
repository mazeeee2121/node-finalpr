const fail = (res, status, message) => res.status(status).json({ success: false, message });

const errorHandler = (err, req, res, next) => {
  console.error(err);
  const status = err.status || 500;
  fail(res, status, status === 500 ? 'Внутренняя ошибка сервера' : err.message);
};

const notFound = (req, res) => fail(res, 404, 'Маршрут не найден');

module.exports = { errorHandler, notFound };