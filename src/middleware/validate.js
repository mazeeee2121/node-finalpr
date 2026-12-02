module.exports = (schema, source = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false, stripUnknown: true, convert: true
  });
  if (error) {
    return res.status(400).json({
      success: false,
      message: 'Ошибка валидации',
      errors: error.details.map(d => d.message)
    });
  }
  req.validated = { ...req.validated, [source]: value };
  if (source === 'body') req.body = value;
  next();
};