module.exports = {
  openapi: '3.0.0',
  info: { title: 'Отмазка PRO API', version: '1.0.0', description: 'API для создания и обсуждения оправданий' },
  servers: [{ url: 'http://localhost:3000' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      User: { type: 'object', properties: { id: { type: 'integer' }, email: { type: 'string', format: 'email' }, role: { type: 'string', enum: ['USER', 'ADMIN'] } } },
      Category: { type: 'object', properties: { id: { type: 'integer' }, name: { type: 'string' }, description: { type: 'string' } } },
      Excuse: { type: 'object', required: ['title', 'text', 'categoryId'], properties: { id: { type: 'integer' }, title: { type: 'string' }, text: { type: 'string' }, categoryId: { type: 'integer' }, isPublic: { type: 'boolean' } } },
      Comment: { type: 'object', properties: { id: { type: 'integer' }, text: { type: 'string' }, excuseId: { type: 'integer' }, userId: { type: 'integer' } } },
      AuthTokens: { type: 'object', properties: { accessToken: { type: 'string' }, refreshToken: { type: 'string' } } },
      Error: { type: 'object', properties: { success: { type: 'boolean', example: false }, message: { type: 'string' } } }
    }
  },
  paths: {
    '/health': { get: { summary: 'Проверка работы API', responses: { 200: { description: 'API работает' } } } },
    '/api/auth/register': { post: { summary: 'Регистрация', requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['email','password'], properties: { email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 6 } } } } } }, responses: { 201: { description: 'Пользователь создан' }, 400: { description: 'Ошибка валидации' }, 409: { description: 'Email занят' } } } },
    '/api/auth/login': { post: { summary: 'Вход', responses: { 200: { description: 'Токены выданы' }, 401: { description: 'Неверные данные' } } } },
    '/api/auth/refresh': { post: { summary: 'Обновление пары токенов', responses: { 200: { description: 'Токены обновлены' }, 401: { description: 'Refresh-токен недействителен' } } } },
    '/api/auth/logout': { post: { summary: 'Выход и отзыв refresh-токена', responses: { 200: { description: 'Выход выполнен' } } } },
    '/api/auth/me': { get: { summary: 'Текущий пользователь', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Данные пользователя' }, 401: { description: 'Нет авторизации' } } } },
    '/api/categories': {
      get: { summary: 'Список категорий', responses: { 200: { description: 'Список категорий' } } },
      post: { summary: 'Создать категорию (ADMIN)', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Категория создана' }, 403: { description: 'Нет прав' } } }
    },
    '/api/categories/{id}': {
      patch: { summary: 'Изменить категорию (ADMIN)', security: [{ bearerAuth: [] }], parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Категория изменена' } } },
      delete: { summary: 'Удалить категорию (ADMIN)', security: [{ bearerAuth: [] }], parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Категория удалена' } } }
    },
    '/api/excuses': {
      get: { summary: 'Публичный список, поиск, фильтры и пагинация', parameters: [{ in: 'query', name: 'page', schema: { type: 'integer', default: 1 } }, { in: 'query', name: 'limit', schema: { type: 'integer', default: 10, maximum: 50 } }, { in: 'query', name: 'search', schema: { type: 'string' } }, { in: 'query', name: 'categoryId', schema: { type: 'integer' } }], responses: { 200: { description: 'Список отмазок' } } },
      post: { summary: 'Создать отмазку', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Отмазка создана' }, 400: { description: 'Ошибка валидации' } } }
    },
    '/api/excuses/mine': { get: { summary: 'Мои отмазки', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Список пользователя' } } } },
    '/api/excuses/{id}': {
      get: { summary: 'Получить отмазку', parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Отмазка найдена' }, 404: { description: 'Не найдена' } } },
      patch: { summary: 'Изменить свою отмазку (ADMIN может любую)', security: [{ bearerAuth: [] }], parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Отмазка изменена' }, 403: { description: 'Не владелец' } } },
      delete: { summary: 'Удалить свою отмазку (ADMIN может любую)', security: [{ bearerAuth: [] }], parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Отмазка удалена' }, 403: { description: 'Не владелец' } } }
    },
    '/api/{excuseId}/comments': { post: { summary: 'Добавить комментарий к публичной отмазке', security: [{ bearerAuth: [] }], parameters: [{ in: 'path', name: 'excuseId', required: true, schema: { type: 'integer' } }], responses: { 201: { description: 'Комментарий создан' } } } },
    '/api/comments/{id}': { delete: { summary: 'Удалить свой комментарий (ADMIN может любой)', security: [{ bearerAuth: [] }], parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'integer' } }], responses: { 200: { description: 'Комментарий удалён' }, 403: { description: 'Нет прав' } } } }
  }
};
