import path from 'node:path';

const dataDirectory = path.resolve(process.cwd(), 'data');

export const env = {
  host: process.env.HOST ?? '0.0.0.0',
  port: Number(process.env.PORT ?? 3001),
  jwtSecret: process.env.JWT_SECRET ?? 'please-change-this-secret-in-production',
  dbFile: process.env.DB_FILE ?? path.join(dataDirectory, 'blog.sqlite'),
  adminUsername: process.env.ADMIN_USERNAME ?? 'admin',
  adminPassword: process.env.ADMIN_PASSWORD ?? '123456',
  demoUsername: process.env.DEMO_USERNAME ?? 'demo',
  demoPassword: process.env.DEMO_PASSWORD ?? '123456',
};
