function toComment(row) {
  return {
    id: row.id,
    articleId: row.articleId,
    content: row.content,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    authorId: row.authorId,
    authorName: row.authorName,
    authorRole: row.authorRole,
  };
}

export class CommentRepository {
  constructor(database) {
    this.database = database;
  }

  listByArticleId(articleId) {
    return this.database
      .all(
        `
          SELECT
            c.id,
            c.article_id AS articleId,
            c.content,
            c.created_at AS createdAt,
            c.updated_at AS updatedAt,
            u.id AS authorId,
            u.username AS authorName,
            u.role AS authorRole
          FROM comments c
          INNER JOIN users u ON u.id = c.author_id
          WHERE c.article_id = $articleId
          ORDER BY c.created_at ASC
        `,
        { $articleId: articleId },
      )
      .map(toComment);
  }

  findById(id) {
    const row = this.database.get(
      `
        SELECT
          c.id,
          c.article_id AS articleId,
          c.content,
          c.created_at AS createdAt,
          c.updated_at AS updatedAt,
          u.id AS authorId,
          u.username AS authorName,
          u.role AS authorRole
        FROM comments c
        INNER JOIN users u ON u.id = c.author_id
        WHERE c.id = $id
      `,
      { $id: id },
    );

    return row ? toComment(row) : null;
  }

  create({ articleId, authorId, content }) {
    const now = new Date().toISOString();
    const commentId = this.database.transaction((transaction) => {
      transaction.run(
        `
          INSERT INTO comments (article_id, author_id, content, created_at, updated_at)
          VALUES ($articleId, $authorId, $content, $createdAt, $updatedAt)
        `,
        {
          $articleId: articleId,
          $authorId: authorId,
          $content: content,
          $createdAt: now,
          $updatedAt: now,
        },
      );

      const row = transaction.get('SELECT last_insert_rowid() AS id');
      return row.id;
    });

    return this.findById(commentId);
  }

  remove(id) {
    this.database.transaction((transaction) => {
      transaction.run(
        `
          DELETE FROM comments
          WHERE id = $id
        `,
        { $id: id },
      );
    });
  }
}
