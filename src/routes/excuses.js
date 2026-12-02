const app = require('express')();
const prisma = require('../config/db');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { excuseCreate, excuseUpdate, idParams, pagination } = require('../validators/schemas');

const canEdit = (item, user) => item.userId === user.id || user.role === 'ADMIN';

app.get('/', validate(pagination, 'query'), async (req, res, next) => {
  try {
    const { page, limit, search, categoryId, isPublic } = req.validated.query;
    const where = {
      isPublic: isPublic === undefined ? true : isPublic,
      ...(categoryId ? { categoryId: Number(categoryId) } : {}),
      ...(search ? { OR: [
        { title: { contains: search, mode: 'insensitive' } },
        { text:  { contains: search, mode: 'insensitive' } }
      ] } : {})
    };
    const [items, total] = await Promise.all([
      prisma.excuse.findMany({
        where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' },
        include: { category: true, user: { select: { id: true, email: true } }, _count: { select: { comments: true } } }
      }),
      prisma.excuse.count({ where })
    ]);
    res.json({ success: true, data: items, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (e) { next(e); }
});

app.get('/mine', auth, async (req, res, next) => {
  try {
    const items = await prisma.excuse.findMany({
      where: { userId: req.user.id }, include: { category: true }, orderBy: { createdAt: 'desc' }
    });
    res.json({ success: true, data: items });
  } catch (e) { next(e); }
});

app.post('/', auth, validate(excuseCreate), async (req, res, next) => {
  try {
    const item = await prisma.excuse.create({
      data: { ...req.body, userId: req.user.id }, include: { category: true }
    });
    res.status(201).json({ success: true, data: item });
  } catch (e) { next(e); }
});

app.get('/:id', validate(idParams, 'params'), async (req, res, next) => {
  try {
    const item = await prisma.excuse.findUnique({
      where: { id: Number(req.validated.params.id) },
      include: {
        category: true,
        comments: { include: { user: { select: { id: true, email: true } } }, orderBy: { createdAt: 'asc' } }
      }
    });
    if (!item || !item.isPublic)
      return res.status(404).json({ success: false, message: 'Отмазка не найдена' });
    res.json({ success: true, data: item });
  } catch (e) { next(e); }
});

app.patch('/:id', auth, validate(idParams, 'params'), validate(excuseUpdate), async (req, res, next) => {
  try {
    const item = await prisma.excuse.findUnique({ where: { id: Number(req.validated.params.id) } });
    if (!item) return res.status(404).json({ success: false, message: 'Отмазка не найдена' });
    if (!canEdit(item, req.user))
      return res.status(403).json({ success: false, message: 'Можно изменять только свои отмазки' });
    const updated = await prisma.excuse.update({ where: { id: item.id }, data: req.body });
    res.json({ success: true, data: updated });
  } catch (e) { next(e); }
});

app.delete('/:id', auth, validate(idParams, 'params'), async (req, res, next) => {
  try {
    const item = await prisma.excuse.findUnique({ where: { id: Number(req.validated.params.id) } });
    if (!item) return res.status(404).json({ success: false, message: 'Отмазка не найдена' });
    if (!canEdit(item, req.user))
      return res.status(403).json({ success: false, message: 'Можно удалять только свои отмазки' });
    await prisma.excuse.delete({ where: { id: item.id } });
    res.json({ success: true, message: 'Отмазка удалена' });
  } catch (e) { next(e); }
});

module.exports = app;