import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import { env } from './config/env.js';
import { database } from './lib/database.js';
import authRoutes from './routes/auth.js';
import articleRoutes from './routes/articles.js';
import commentRoutes from './routes/comments.js';
import taxonomyRoutes from './routes/taxonomy.js';
import { createHttpError } from './utils/httpError.js';

export async function createApp() {
  await database.init();

  const app = Fastify({
    logger: true,
  });

  await app.register(cors, {
    origin: true,
  });

  await app.register(jwt, {
    secret: env.jwtSecret,
  });

  app.decorate('authenticate', async function authenticate(request) {
    try {
      await request.jwtVerify();
    } catch {
      throw createHttpError(401, '未登录或登录已过期');
    }
  });

  app.get('/api/health', async () => ({
    status: 'ok',
  }));

  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(articleRoutes, { prefix: '/api/articles' });
  await app.register(commentRoutes, { prefix: '/api' });
  await app.register(taxonomyRoutes, { prefix: '/api' });

  app.setErrorHandler((error, request, reply) => {
    const statusCode = error.statusCode ?? 500;

    if (statusCode >= 500) {
      request.log.error(error);
    }

    reply.code(statusCode).send({
      message:
        statusCode >= 500
          ? '服务器开小差了，请稍后重试'
          : error.message,
    });
  });

  app.addHook('onClose', async () => {
    database.close();
  });

  return app;
}
