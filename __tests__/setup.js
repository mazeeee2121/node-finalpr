const prisma = require('../src/config/db');

beforeEach(async () => {
  await prisma.comment.deleteMany();
  await prisma.excuse.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
