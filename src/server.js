const app = require('./app');
const config = require('./config');
const prisma = require('./config/db');

const server = app.listen(config.port, () => {
  console.log(`Сервер запущен: http://localhost:${config.port}`);
});

function stopServer() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', stopServer);
process.on('SIGTERM', stopServer);
