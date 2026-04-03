function buildInClause(values, prefix) {
  const params = {};
  const placeholders = values.map((value, index) => {
    const key = `$${prefix}${index}`;
    params[key] = value;
    return key;
  });

  return {
    clause: placeholders.join(', '),
    params,
  };
}

function toArticle(row) {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    content: row.content,
    authorId: row.authorId,
    authorName: row.authorName,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    commentCount: Number(row.commentCount ?? 0),
    category: row.categoryId
      ? {
          id: row.categoryId,
          name: row.categoryName,
          slug: row.categorySlug,
        }
      : null,
    tags: [],
  };
}

export class ArticleRepository {
  constructor(database) {
    this.database = database;
  }

  buildFilterClause({ keyword = '', authorId, category = '', tag = '' } = {}) {
    const where = [];
    const params = {};

    if (keyword) {
      where.push(`
        (
          LOWER(a.title) LIKE $keyword
          OR LOWER(a.summary) LIKE $keyword
          OR LOWER(a.content) LIKE $keyword
        )
      `);
      params.$keyword = `%${keyword.toLowerCase()}%`;
    }

    if (authorId) {
      where.push('a.author_id = $authorId');
      params.$authorId = authorId;
    }

    if (category) {
      where.push('(c.slug = $category OR c.name = $category)');
      params.$category = category;
    }

    if (tag) {
      where.push(`
        EXISTS (
          SELECT 1
          FROM article_tags at_filter
          INNER JOIN tags t_filter ON t_filter.id = at_filter.tag_id
          WHERE at_filter.article_id = a.id
            AND (t_filter.slug = $tag OR t_filter.name = $tag)
        )
      `);
      params.$tag = tag;
    }

    return {
      whereClause: where.length > 0 ? `WHERE ${where.join(' AND ')}` : '',
      params,
    };
  }

  getTagsByArticleIds(articleIds) {
    if (articleIds.length === 0) {
      return new Map();
    }

    const { clause, params } = buildInClause(articleIds, 'articleId');
    const rows = this.database.all(
      `
        SELECT
          at.article_id AS articleId,
          t.id,
          t.name,
          t.slug
        FROM article_tags at
        INNER JOIN tags t ON t.id = at.tag_id
        WHERE at.article_id IN (${clause})
        ORDER BY t.name ASC
      `,
      params,
    );

    return rows.reduce((map, row) => {
      const existing = map.get(row.articleId) ?? [];
      existing.push({
        id: row.id,
        name: row.name,
        slug: row.slug,
      });
      map.set(row.articleId, existing);
      return map;
    }, new Map());
  }

  attachTags(articles) {
    const articleIds = articles.map((article) => article.id);
    const tagMap = this.getTagsByArticleIds(articleIds);

    return articles.map((article) => ({
      ...article,
      tags: tagMap.get(article.id) ?? [],
    }));
  }

  list({ page = 1, pageSize = 10, keyword = '', authorId, category = '', tag = '' } = {}) {
    const offset = (page - 1) * pageSize;
    const { whereClause, params } = this.buildFilterClause({
      keyword,
      authorId,
      category,
      tag,
    });

    const totalRow = this.database.get(
      `
        SELECT COUNT(*) AS total
        FROM articles a
        LEFT JOIN categories c ON c.id = a.category_id
        ${whereClause}
      `,
      params,
    );

    const items = this.database
      .all(
      `
        SELECT
          a.id,
          a.title,
          a.summary,
          a.content,
          a.author_id AS authorId,
          a.created_at AS createdAt,
          a.updated_at AS updatedAt,
          u.username AS authorName,
          c.id AS categoryId,
          c.name AS categoryName,
          c.slug AS categorySlug,
          (
            SELECT COUNT(*)
            FROM comments comment_count
            WHERE comment_count.article_id = a.id
          ) AS commentCount
        FROM articles a
        INNER JOIN users u ON u.id = a.author_id
        LEFT JOIN categories c ON c.id = a.category_id
        ${whereClause}
        ORDER BY a.updated_at DESC
        LIMIT $limit OFFSET $offset
      `,
      {
        ...params,
        $limit: pageSize,
        $offset: offset,
      },
    )
      .map(toArticle);

    return {
      items: this.attachTags(items),
      total: totalRow?.total ?? 0,
      page,
      pageSize,
    };
  }

  findById(id) {
    const row = this.database.get(
      `
        SELECT
          a.id,
          a.title,
          a.summary,
          a.content,
          a.author_id AS authorId,
          a.created_at AS createdAt,
          a.updated_at AS updatedAt,
          u.username AS authorName,
          c.id AS categoryId,
          c.name AS categoryName,
          c.slug AS categorySlug,
          (
            SELECT COUNT(*)
            FROM comments comment_count
            WHERE comment_count.article_id = a.id
          ) AS commentCount
        FROM articles a
        INNER JOIN users u ON u.id = a.author_id
        LEFT JOIN categories c ON c.id = a.category_id
        WHERE a.id = $id
      `,
      { $id: id },
    );

    if (!row) {
      return null;
    }

    return this.attachTags([toArticle(row)])[0];
  }

  syncArticleTags(transaction, articleId, tagIds) {
    transaction.run(
      `
        DELETE FROM article_tags
        WHERE article_id = $articleId
      `,
      { $articleId: articleId },
    );

    for (const tagId of tagIds) {
      transaction.run(
        `
          INSERT INTO article_tags (article_id, tag_id)
          VALUES ($articleId, $tagId)
        `,
        {
          $articleId: articleId,
          $tagId: tagId,
        },
      );
    }
  }

  create({ title, summary, content, authorId, categoryId = null, tagIds = [] }) {
    const now = new Date().toISOString();

    const articleId = this.database.transaction((transaction) => {
      transaction.run(
        `
          INSERT INTO articles (
            title,
            summary,
            content,
            author_id,
            category_id,
            created_at,
            updated_at
          )
          VALUES (
            $title,
            $summary,
            $content,
            $authorId,
            $categoryId,
            $createdAt,
            $updatedAt
          )
        `,
        {
          $title: title,
          $summary: summary,
          $content: content,
          $authorId: authorId,
          $categoryId: categoryId,
          $createdAt: now,
          $updatedAt: now,
        },
      );

      const row = transaction.get('SELECT last_insert_rowid() AS id');
      this.syncArticleTags(transaction, row.id, tagIds);
      return row.id;
    });

    return this.findById(articleId);
  }

  update({ id, title, summary, content, categoryId = null, tagIds = [] }) {
    const updatedAt = new Date().toISOString();

    this.database.transaction((transaction) => {
      transaction.run(
        `
          UPDATE articles
          SET title = $title,
              summary = $summary,
              content = $content,
              category_id = $categoryId,
              updated_at = $updatedAt
          WHERE id = $id
        `,
        {
          $id: id,
          $title: title,
          $summary: summary,
          $content: content,
          $categoryId: categoryId,
          $updatedAt: updatedAt,
        },
      );
      this.syncArticleTags(transaction, id, tagIds);
    });

    return this.findById(id);
  }

  remove(id) {
    this.database.transaction((transaction) => {
      transaction.run('DELETE FROM articles WHERE id = $id', { $id: id });
    });
  }
}
