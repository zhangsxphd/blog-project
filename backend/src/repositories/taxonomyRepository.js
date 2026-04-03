import { slugify } from '../utils/slug.js';

function toCategory(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    articleCount: Number(row.articleCount ?? 0),
  };
}

function toTag(row) {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    articleCount: Number(row.articleCount ?? 0),
  };
}

export class TaxonomyRepository {
  constructor(database) {
    this.database = database;
  }

  listCategories() {
    return this.database
      .all(
        `
          SELECT
            c.id,
            c.name,
            c.slug,
            c.description,
            COUNT(a.id) AS articleCount
          FROM categories c
          LEFT JOIN articles a ON a.category_id = c.id
          GROUP BY c.id
          ORDER BY articleCount DESC, c.name ASC
        `,
      )
      .map(toCategory);
  }

  listTags() {
    return this.database
      .all(
        `
          SELECT
            t.id,
            t.name,
            t.slug,
            COUNT(at.article_id) AS articleCount
          FROM tags t
          LEFT JOIN article_tags at ON at.tag_id = t.id
          GROUP BY t.id
          ORDER BY articleCount DESC, t.name ASC
        `,
      )
      .map(toTag);
  }

  findCategoryByNameOrSlug(identifier) {
    if (!identifier) {
      return null;
    }

    return this.database.get(
      `
        SELECT
          id,
          name,
          slug,
          description
        FROM categories
        WHERE name = $identifier OR slug = $identifier
      `,
      { $identifier: identifier },
    );
  }

  findTagByNameOrSlug(identifier) {
    if (!identifier) {
      return null;
    }

    return this.database.get(
      `
        SELECT
          id,
          name,
          slug
        FROM tags
        WHERE name = $identifier OR slug = $identifier
      `,
      { $identifier: identifier },
    );
  }

  createUniqueSlug(tableName, name, currentId) {
    const baseSlug = slugify(name) || 'item';
    let candidate = baseSlug;
    let suffix = 2;

    while (true) {
      const existing = this.database.get(
        `
          SELECT id
          FROM ${tableName}
          WHERE slug = $slug
          ${currentId ? 'AND id != $currentId' : ''}
        `,
        currentId
          ? { $slug: candidate, $currentId: currentId }
          : { $slug: candidate },
      );

      if (!existing) {
        return candidate;
      }

      candidate = `${baseSlug}-${suffix}`;
      suffix += 1;
    }
  }

  ensureCategory(name, description = '') {
    const normalizedName = name?.trim();

    if (!normalizedName) {
      return null;
    }

    const existing = this.findCategoryByNameOrSlug(normalizedName);

    if (existing) {
      return existing;
    }

    const slug = this.createUniqueSlug('categories', normalizedName);
    const createdAt = new Date().toISOString();

    this.database.run(
      `
        INSERT INTO categories (name, slug, description, created_at)
        VALUES ($name, $slug, $description, $createdAt)
      `,
      {
        $name: normalizedName,
        $slug: slug,
        $description: description,
        $createdAt: createdAt,
      },
    );

    return this.findCategoryByNameOrSlug(normalizedName);
  }

  ensureTags(tagNames = []) {
    const normalizedNames = [...new Set(tagNames.map((item) => item.trim()).filter(Boolean))];

    return normalizedNames.map((name) => {
      const existing = this.findTagByNameOrSlug(name);

      if (existing) {
        return existing;
      }

      const slug = this.createUniqueSlug('tags', name);
      const createdAt = new Date().toISOString();

      this.database.run(
        `
          INSERT INTO tags (name, slug, created_at)
          VALUES ($name, $slug, $createdAt)
        `,
        {
          $name: name,
          $slug: slug,
          $createdAt: createdAt,
        },
      );

      return this.findTagByNameOrSlug(name);
    });
  }
}
