const fail = (res, status, message) => res.status(status).json({ success: false, message });

const allowRoles = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : fail(res, 403, 'Недостаточно прав');

module.exports = { allowRoles };