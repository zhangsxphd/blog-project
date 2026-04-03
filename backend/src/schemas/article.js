const articleBodySchema = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'content'],
  properties: {
    title: {
      type: 'string',
      minLength: 2,
      maxLength: 100,
    },
    summary: {
      type: 'string',
      maxLength: 140,
      default: '',
    },
    categoryName: {
      type: 'string',
      maxLength: 30,
      default: '',
    },
    tagNames: {
      type: 'array',
      default: [],
      maxItems: 8,
      items: {
        type: 'string',
        minLength: 1,
        maxLength: 20,
      },
    },
    content: {
      type: 'string',
      minLength: 10,
      maxLength: 20000,
    },
  },
};

export const listArticlesSchema = {
  querystring: {
    type: 'object',
    additionalProperties: false,
    properties: {
      page: {
        type: 'integer',
        minimum: 1,
        default: 1,
      },
      pageSize: {
        type: 'integer',
        minimum: 1,
        maximum: 20,
        default: 6,
      },
      keyword: {
        type: 'string',
        maxLength: 50,
        default: '',
      },
      category: {
        type: 'string',
        maxLength: 30,
        default: '',
      },
      tag: {
        type: 'string',
        maxLength: 20,
        default: '',
      },
    },
  },
};

export const articleIdSchema = {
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

export const createArticleSchema = {
  body: articleBodySchema,
};

export const updateArticleSchema = {
  ...articleIdSchema,
  body: articleBodySchema,
};
