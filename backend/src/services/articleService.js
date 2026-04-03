import { createArticleSummary } from '../utils/article.js';
import { createHttpError } from '../utils/httpError.js';

function normalizeArticlePayload(payload) {
  const title = payload.title.trim();
  const content = payload.content.trim();
  const summary = createArticleSummary(payload.summary, content);
  const categoryName = payload.categoryName?.trim() ?? '';
  const tagNames = [...new Set((payload.tagNames ?? []).map((tag) => tag.trim()).filter(Boolean))];

  return { title, summary, content, categoryName, tagNames };
}

export class ArticleService {
  constructor(articleRepository, taxonomyRepository) {
    this.articleRepository = articleRepository;
    this.taxonomyRepository = taxonomyRepository;
  }

  canManageArticle(article, currentUser) {
    return (
      currentUser?.role === 'admin' ||
      article.authorId === currentUser?.userId
    );
  }

  listArticles(query = {}, options = {}) {
    const page = Number(query.page ?? 1);
    const pageSize = Number(query.pageSize ?? 10);
    const keyword = (query.keyword ?? '').trim();
    const category = (query.category ?? '').trim();
    const tag = (query.tag ?? '').trim();

    return this.articleRepository.list({
      page,
      pageSize,
      keyword,
      category,
      tag,
      authorId: options.authorId,
    });
  }

  getArticle(id) {
    const article = this.articleRepository.findById(Number(id));

    if (!article) {
      throw createHttpError(404, '文章不存在');
    }

    return article;
  }

  createArticle(payload, authorId) {
    const normalizedPayload = normalizeArticlePayload(payload);
    const category = normalizedPayload.categoryName
      ? this.taxonomyRepository.ensureCategory(normalizedPayload.categoryName)
      : null;
    const tags = this.taxonomyRepository.ensureTags(normalizedPayload.tagNames);
    const article = this.articleRepository.create({
      title: normalizedPayload.title,
      summary: normalizedPayload.summary,
      content: normalizedPayload.content,
      authorId,
      categoryId: category?.id ?? null,
      tagIds: tags.map((item) => item.id),
    });

    return article;
  }

  updateArticle(id, payload, currentUser) {
    const article = this.getArticle(id);

    if (!this.canManageArticle(article, currentUser)) {
      throw createHttpError(403, '无权修改这篇文章');
    }

    const normalizedPayload = normalizeArticlePayload(payload);
    const category = normalizedPayload.categoryName
      ? this.taxonomyRepository.ensureCategory(normalizedPayload.categoryName)
      : null;
    const tags = this.taxonomyRepository.ensureTags(normalizedPayload.tagNames);

    return this.articleRepository.update({
      id: Number(id),
      title: normalizedPayload.title,
      summary: normalizedPayload.summary,
      content: normalizedPayload.content,
      categoryId: category?.id ?? null,
      tagIds: tags.map((item) => item.id),
    });
  }

  deleteArticle(id, currentUser) {
    const article = this.getArticle(id);

    if (!this.canManageArticle(article, currentUser)) {
      throw createHttpError(403, '无权删除这篇文章');
    }

    this.articleRepository.remove(Number(id));
  }
}
