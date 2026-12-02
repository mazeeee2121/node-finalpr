const fail = (res, status, message) => res.status(status).json({ success: false, message });

module.exports = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : fail(res, 403, 'Недостаточно прав');