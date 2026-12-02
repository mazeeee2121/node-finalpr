const app = require('express')();
const prisma = require('../config/db');
const auth = require('../middleware/auth');
const { allowRoles } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { category, idParams } = require('../validators/schemas');

const id = (req) => Number(req.validated.params.id);
const admin = [auth, allowRoles('ADMIN')];

app.get('/', async (req, res, next) => {
  try { res.json({ success: true, data: await prisma.category.findMany({ orderBy: { name: 'asc' } }) }); }
  catch (e) { next(e); }
});

app.post('/', ...admin, validate(category), async (req, res, next) => {
  try {
    const item = await prisma.category.create({ data: req.body });
    res.status(201).json({ success: true, data: item });
  } catch (e) { next(e); }
});

app.patch('/:id', ...admin, validate(idParams, 'params'), validate(category), async (req, res, next) => {
  try {
    const item = await prisma.category.update({ where: { id: id(req) }, data: req.body });
    res.json({ success: true, data: item });
  } catch (e) { next(e); }
});

app.delete('/:id', ...admin, validate(idParams, 'params'), async (req, res, next) => {
  try {
    await prisma.category.delete({ where: { id: id(req) } });
    res.json({ success: true, message: 'Категория удалена' });
  } catch (e) { next(e); }
});

module.exports = app;