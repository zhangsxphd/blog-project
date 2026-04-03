import { database } from '../lib/database.js';
import { ArticleRepository } from '../repositories/articleRepository.js';
import { CommentRepository } from '../repositories/commentRepository.js';
import { CommentService } from '../services/commentService.js';
import {
  articleCommentsSchema,
  commentIdSchema,
  createCommentSchema,
} from '../schemas/comment.js';

const articleRepository = new ArticleRepository(database);
const commentRepository = new CommentRepository(database);
const commentService = new CommentService(articleRepository, commentRepository);

export default async function commentRoutes(app) {
  app.get(
    '/articles/:articleId/comments',
    { schema: articleCommentsSchema },
    async (request) => ({
      items: commentService.listComments(request.params.articleId),
    }),
  );

  app.post(
    '/articles/:articleId/comments',
    {
      preHandler: [app.authenticate],
      schema: createCommentSchema,
    },
    async (request, reply) => {
      const comment = commentService.createComment(
        request.params.articleId,
        request.body,
        request.user,
      );

      reply.code(201).send({ comment });
    },
  );

  app.delete(
    '/comments/:id',
    {
      preHandler: [app.authenticate],
      schema: commentIdSchema,
    },
    async (request) => {
      commentService.deleteComment(request.params.id, request.user);

      return {
        success: true,
      };
    },
  );
}
