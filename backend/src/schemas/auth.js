const usernameSchema = {
  type: 'string',
  minLength: 3,
  maxLength: 20,
  pattern: '^[a-zA-Z0-9_]+$',
};

const passwordSchema = {
  type: 'string',
  minLength: 6,
  maxLength: 64,
};

export const registerSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['username', 'password'],
    properties: {
      username: usernameSchema,
      password: passwordSchema,
    },
  },
};

export const loginSchema = {
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['username', 'password'],
    properties: {
      username: usernameSchema,
      password: passwordSchema,
    },
  },
};
