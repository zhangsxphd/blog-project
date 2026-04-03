export const articleCommentsSchema = {
  params: {
    type: 'object',
    additionalProperties: false,
    required: ['articleId'],
    properties: {
      articleId: {
        type: 'integer',
        minimum: 1,
      },
    },
  },
};

export const createCommentSchema = {
  ...articleCommentsSchema,
  body: {
    type: 'object',
    additionalProperties: false,
    required: ['content'],
    properties: {
      content: {
        type: 'string',
        minLength: 2,
        maxLength: 1000,
      },
    },
  },
};

export const commentIdSchema = {
  params: {
    type: 'object',
    additionalProperties: false,
    required: ['id'],
    properties: {
      id: {
        type: 'integer',
        minimum: 1,
      },
    },
  },
};
