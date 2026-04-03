import { UserRepository } from '../repositories/userRepository.js';
import { AuthService } from '../services/authService.js';
import { database } from '../lib/database.js';
import { loginSchema, registerSchema } from '../schemas/auth.js';

const userRepository = new UserRepository(database);
const authService = new AuthService(userRepository);

export default async function authRoutes(app) {
  app.post(
    '/register',
    { schema: registerSchema },
    async (request, reply) => {
      const result = authService.register(request.body, (payload) =>
        app.jwt.sign(payload, { expiresIn: '7d' }),
      );

      reply.code(201).send(result);
    },
  );

  app.post('/login', { schema: loginSchema }, async (request) => {
    return authService.login(request.body, (payload) =>
      app.jwt.sign(payload, { expiresIn: '7d' }),
    );
  });

  app.get(
    '/profile',
    {
      preHandler: [app.authenticate],
    },
    async (request) => {
      return {
        user: authService.getProfile(request.user.userId),
      };
    },
  );
}
