const app = require('express')();
const prisma = require('../config/db');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { excuseCreate, excuseUpdate, idParams, pagination } = require('../validators/schemas');

app.get('/', validate(pagination, 'query'), async (req, res, next) => {
  try {
    const { page, limit, search, categoryId, isPublic } = req.validated.query;
    const where = {
      isPublic: isPublic === undefined ? true : isPublic,
      ...(categoryId ? { categoryId } : {}),
      ...(search ? { OR: [{ title: { contains: search, mode: 'insensitive' } }, { text: { contains: search, mode: 'insensitive' } }] } : {})
    };
    const [data, total] = await Promise.all([
      prisma.excuse.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' }, include: { category: true } }),
      prisma.excuse.count({ where })
    ]);
    res.json({ success: true, data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

app.get('/mine', auth, async (req, res, next) => {
  try {
    const data = await prisma.excuse.findMany({ where: { userId: req.user.id }, include: { category: true } });
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

app.post('/', auth, validate(excuseCreate), async (req, res, next) => {
  try {
    const data = await prisma.excuse.create({ data: { ...req.body, userId: req.user.id }, include: { category: true } });
    res.status(201).json({ success: true, data });
  } catch (e) { next(e); }
});

app.get('/:id', validate(idParams, 'params'), async (req, res, next) => {
  try {
    const data = await prisma.excuse.findUnique({ where: { id: req.validated.params.id }, include: { category: true, comments: { include: { user: { select: { id: true, email: true } } } } } });
    if (!data || !data.isPublic) return res.status(404).json({ success: false, message: 'Отмазка не найдена' });
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

app.patch('/:id', auth, validate(idParams, 'params'), validate(excuseUpdate), async (req, res, next) => {
  try {
    const item = await prisma.excuse.findUnique({ where: { id: req.validated.params.id } });
    if (!item) return res.status(404).json({ success: false, message: 'Отмазка не найдена' });
    if (item.userId !== req.user.id && req.user.role !== 'ADMIN') return res.status(403).json({ success: false, message: 'Недостаточно прав' });
    res.json({ success: true, data: await prisma.excuse.update({ where: { id: item.id }, data: req.body }) });
  } catch (e) { next(e); }
});

app.delete('/:id', auth, validate(idParams, 'params'), async (req, res, next) => {
  try {
    const item = await prisma.excuse.findUnique({ where: { id: req.validated.params.id } });
    if (!item) return res.status(404).json({ success: false, message: 'Отмазка не найдена' });
    if (item.userId !== req.user.id && req.user.role !== 'ADMIN') return res.status(403).json({ success: false, message: 'Недостаточно прав' });
    await prisma.excuse.delete({ where: { id: item.id } });
    res.json({ success: true, message: 'Отмазка удалена' });
  } catch (e) { next(e); }
});

module.exports = app;