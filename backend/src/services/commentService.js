import { createHttpError } from '../utils/httpError.js';

export class CommentService {
  constructor(articleRepository, commentRepository) {
    this.articleRepository = articleRepository;
    this.commentRepository = commentRepository;
  }

  getArticleOrThrow(articleId) {
    const article = this.articleRepository.findById(Number(articleId));

    if (!article) {
      throw createHttpError(404, '文章不存在');
    }

    return article;
  }

  listComments(articleId) {
    this.getArticleOrThrow(articleId);
    return this.commentRepository.listByArticleId(Number(articleId));
  }

  createComment(articleId, payload, currentUser) {
    this.getArticleOrThrow(articleId);

    return this.commentRepository.create({
      articleId: Number(articleId),
      authorId: currentUser.userId,
      content: payload.content.trim(),
    });
  }

  deleteComment(commentId, currentUser) {
    const comment = this.commentRepository.findById(Number(commentId));

    if (!comment) {
      throw createHttpError(404, '评论不存在');
    }

    const canDelete =
      currentUser.role === 'admin' || comment.authorId === currentUser.userId;

    if (!canDelete) {
      throw createHttpError(403, '无权删除这条评论');
    }

    this.commentRepository.remove(Number(commentId));
  }
}
