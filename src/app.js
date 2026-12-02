const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swagger = require('./config/swagger');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false }));

app.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', service: 'otmazka-pro' });
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swagger));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/excuses', require('./routes/excuses'));
app.use('/api', require('./routes/comments'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;