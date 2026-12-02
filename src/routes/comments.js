const app = require('express')();
const prisma = require('../config/db');
const auth = require('../middleware/auth');
const validate = require('../middleware/validate');
const { comment, idParams, excuseIdParams } = require('../validators/schemas');

app.post('/:excuseId/comments', auth, validate(excuseIdParams, 'params'), validate(comment), async (req, res, next) => {
  try {
    const excuse = await prisma.excuse.findUnique({
      where: { id: Number(req.validated.params.excuseId) }
    });
    if (!excuse || !excuse.isPublic)
      return res.status(404).json({ success: false, message: 'Публичная отмазка не найдена' });

    const item = await prisma.comment.create({
      data: { text: req.body.text, excuseId: excuse.id, userId: req.user.id },
      include: { user: { select: { id: true, email: true } } }
    });
    res.status(201).json({ success: true, data: item });
  } catch (e) { next(e); }
});

app.delete('/comments/:id', auth, validate(idParams, 'params'), async (req, res, next) => {
  try {
    const item = await prisma.comment.findUnique({ where: { id: Number(req.validated.params.id) } });
    if (!item) return res.status(404).json({ success: false, message: 'Комментарий не найден' });
    if (item.userId !== req.user.id && req.user.role !== 'ADMIN')
      return res.status(403).json({ success: false, message: 'Недостаточно прав' });
    await prisma.comment.delete({ where: { id: item.id } });
    res.json({ success: true, message: 'Комментарий удалён' });
  } catch (e) { next(e); }
});

module.exports = app;