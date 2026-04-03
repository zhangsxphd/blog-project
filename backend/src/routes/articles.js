import { database } from '../lib/database.js';
import { ArticleRepository } from '../repositories/articleRepository.js';
import { TaxonomyRepository } from '../repositories/taxonomyRepository.js';
import { ArticleService } from '../services/articleService.js';
import {
  articleIdSchema,
  createArticleSchema,
  listArticlesSchema,
  updateArticleSchema,
} from '../schemas/article.js';

const articleRepository = new ArticleRepository(database);
const taxonomyRepository = new TaxonomyRepository(database);
const articleService = new ArticleService(articleRepository, taxonomyRepository);

export default async function articleRoutes(app) {
  app.get('/', { schema: listArticlesSchema }, async (request) => {
    return articleService.listArticles(request.query);
  });

  app.get(
    '/mine',
    {
      preHandler: [app.authenticate],
      schema: listArticlesSchema,
    },
    async (request) => {
      return articleService.listArticles(request.query, {
        authorId:
          request.user.role === 'admin' ? undefined : request.user.userId,
      });
    },
  );

  app.get('/:id', { schema: articleIdSchema }, async (request) => {
    return {
      article: articleService.getArticle(request.params.id),
    };
  });

  app.post(
    '/',
    {
      preHandler: [app.authenticate],
      schema: createArticleSchema,
    },
    async (request, reply) => {
      const article = articleService.createArticle(
        request.body,
        request.user.userId,
      );

      reply.code(201).send({ article });
    },
  );

  app.put(
    '/:id',
    {
      preHandler: [app.authenticate],
      schema: updateArticleSchema,
    },
    async (request) => {
      return {
        article: articleService.updateArticle(
          request.params.id,
          request.body,
          request.user,
        ),
      };
    },
  );

  app.delete(
    '/:id',
    {
      preHandler: [app.authenticate],
      schema: articleIdSchema,
    },
    async (request) => {
      articleService.deleteArticle(request.params.id, request.user);

      return {
        success: true,
      };
    },
  );
}
