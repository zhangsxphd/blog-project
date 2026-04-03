import { createHttpError } from '../utils/httpError.js';
import { createPasswordHash, verifyPassword } from '../utils/password.js';

function normalizeUsername(username) {
  return username.trim().toLowerCase();
}

function toSafeUser(user) {
  return {
    id: user.id,
    username: user.username,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export class AuthService {
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  createAuthPayload(user, signToken) {
    return {
      token: signToken({
        userId: user.id,
        username: user.username,
        role: user.role,
      }),
      user: toSafeUser(user),
    };
  }

  register({ username, password }, signToken) {
    const normalizedUsername = normalizeUsername(username);
    const existingUser = this.userRepository.findByUsername(normalizedUsername);

    if (existingUser) {
      throw createHttpError(409, '用户名已存在');
    }

    const { salt, hash } = createPasswordHash(password);
    const user = this.userRepository.create({
      username: normalizedUsername,
      passwordHash: hash,
      salt,
    });

    return this.createAuthPayload(user, signToken);
  }

  login({ username, password }, signToken) {
    const normalizedUsername = normalizeUsername(username);
    const user = this.userRepository.findByUsername(normalizedUsername);

    if (!user || !verifyPassword(password, user.salt, user.passwordHash)) {
      throw createHttpError(401, '用户名或密码错误');
    }

    return this.createAuthPayload(user, signToken);
  }

  getProfile(userId) {
    const user = this.userRepository.findById(userId);

    if (!user) {
      throw createHttpError(404, '用户不存在');
    }

    return toSafeUser(user);
  }
}
