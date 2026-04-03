import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import initSqlJs from 'sql.js';
import { env } from '../config/env.js';
import { createPasswordHash } from '../utils/password.js';
import { slugify } from '../utils/slug.js';

const require = createRequire(import.meta.url);
const sqlJsWasmPath = require.resolve('sql.js/dist/sql-wasm.wasm');
const sqlJsDistPath = path.dirname(sqlJsWasmPath);
const DEMO_SEED_KEY = 'seed:demo-content:v1';

function bindParams(statement, params) {
  if (params && Object.keys(params).length > 0) {
    statement.bind(params);
  }
}

class DatabaseManager {
  constructor() {
    this.SQL = null;
    this.db = null;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) {
      return this;
    }

    this.SQL = await initSqlJs({
      locateFile: (file) => path.join(sqlJsDistPath, file),
    });

    fs.mkdirSync(path.dirname(env.dbFile), { recursive: true });

    if (fs.existsSync(env.dbFile)) {
      const data = fs.readFileSync(env.dbFile);
      this.db = new this.SQL.Database(data);
    } else {
      this.db = new this.SQL.Database();
    }

    this.db.run('PRAGMA foreign_keys = ON;');
    this.migrate();
    this.persist();
    this.initialized = true;

    return this;
  }

  migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        description TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        slug TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        summary TEXT NOT NULL DEFAULT '',
        content TEXT NOT NULL,
        author_id INTEGER NOT NULL,
        category_id INTEGER,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS article_tags (
        article_id INTEGER NOT NULL,
        tag_id INTEGER NOT NULL,
        PRIMARY KEY (article_id, tag_id),
        FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        article_id INTEGER NOT NULL,
        author_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (article_id) REFERENCES articles(id) ON DELETE CASCADE,
        FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS app_meta (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_articles_author_id ON articles(author_id);
      CREATE INDEX IF NOT EXISTS idx_articles_updated_at ON articles(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_article_tags_tag_id ON article_tags(tag_id);
      CREATE INDEX IF NOT EXISTS idx_comments_article_id ON comments(article_id);
    `);

    if (!this.hasColumn('users', 'role')) {
      this.db.run("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'");
    }

    if (!this.hasColumn('articles', 'category_id')) {
      this.db.run('ALTER TABLE articles ADD COLUMN category_id INTEGER');
    }

    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_articles_category_id ON articles(category_id);
    `);

    this.seedSystemData();
  }

  hasColumn(tableName, columnName) {
    const columns = this.all(`PRAGMA table_info(${tableName})`);

    return columns.some((column) => column.name === columnName);
  }

  getMeta(key) {
    return this.get(
      `
        SELECT value
        FROM app_meta
        WHERE key = $key
      `,
      { $key: key },
    )?.value;
  }

  setMeta(key, value) {
    this.run(
      `
        INSERT INTO app_meta (key, value)
        VALUES ($key, $value)
        ON CONFLICT(key) DO UPDATE SET value = excluded.value
      `,
      {
        $key: key,
        $value: value,
      },
    );
  }

  createUniqueSlug(tableName, name) {
    const baseSlug = slugify(name) || 'item';
    let candidate = baseSlug;
    let suffix = 2;

    while (this.get(`SELECT id FROM ${tableName} WHERE slug = $slug`, { $slug: candidate })) {
      candidate = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    return candidate;
  }

  ensureUser({ username, password, role = 'user' }) {
    const existingUser = this.get(
      `
        SELECT id, role
        FROM users
        WHERE username = $username
      `,
      { $username: username },
    );

    if (existingUser) {
      if (existingUser.role !== role) {
        this.run(
          `
            UPDATE users
            SET role = $role
            WHERE id = $id
          `,
          {
            $id: existingUser.id,
            $role: role,
          },
        );
      }

      return existingUser.id;
    }

    const { salt, hash } = createPasswordHash(password);
    const createdAt = new Date().toISOString();

    this.run(
      `
        INSERT INTO users (username, password_hash, salt, role, created_at)
        VALUES ($username, $passwordHash, $salt, $role, $createdAt)
      `,
      {
        $username: username,
        $passwordHash: hash,
        $salt: salt,
        $role: role,
        $createdAt: createdAt,
      },
    );

    return this.get('SELECT last_insert_rowid() AS id').id;
  }

  ensureCategory({ name, description = '' }) {
    const existing = this.get(
      `
        SELECT id
        FROM categories
        WHERE name = $name
      `,
      { $name: name },
    );

    if (existing) {
      return existing.id;
    }

    const createdAt = new Date().toISOString();
    const slug = this.createUniqueSlug('categories', name);

    this.run(
      `
        INSERT INTO categories (name, slug, description, created_at)
        VALUES ($name, $slug, $description, $createdAt)
      `,
      {
        $name: name,
        $slug: slug,
        $description: description,
        $createdAt: createdAt,
      },
    );

    return this.get('SELECT last_insert_rowid() AS id').id;
  }

  ensureTag(name) {
    const existing = this.get(
      `
        SELECT id
        FROM tags
        WHERE name = $name
      `,
      { $name: name },
    );

    if (existing) {
      return existing.id;
    }

    const createdAt = new Date().toISOString();
    const slug = this.createUniqueSlug('tags', name);

    this.run(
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

    return this.get('SELECT last_insert_rowid() AS id').id;
  }

  insertArticleTags(articleId, tagIds) {
    for (const tagId of tagIds) {
      this.run(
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

  createSeedArticle({ authorId, categoryId, title, summary, content, tagIds, comments }) {
    const now = new Date().toISOString();

    this.run(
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

    const articleId = this.get('SELECT last_insert_rowid() AS id').id;
    this.insertArticleTags(articleId, tagIds);

    for (const comment of comments) {
      this.run(
        `
          INSERT INTO comments (article_id, author_id, content, created_at, updated_at)
          VALUES ($articleId, $authorId, $content, $createdAt, $updatedAt)
        `,
        {
          $articleId: articleId,
          $authorId: comment.authorId,
          $content: comment.content,
          $createdAt: now,
          $updatedAt: now,
        },
      );
    }
  }

  seedSystemData() {
    const adminUserId = this.ensureUser({
      username: env.adminUsername,
      password: env.adminPassword,
      role: 'admin',
    });
    const demoUserId = this.ensureUser({
      username: env.demoUsername,
      password: env.demoPassword,
      role: 'user',
    });

    const categories = [
      {
        name: '工程实践',
        description: '记录后端、前端与工程化落地的技术经验。',
      },
      {
        name: '产品设计',
        description: '关注界面细节、交互体验与内容编排。',
      },
      {
        name: '开发日志',
        description: '适合沉淀迭代过程、踩坑记录和项目总结。',
      },
    ];

    const tags = ['fastify', 'react', 'sql.js', 'antd', '交互动效', '性能优化'];

    const categoryMap = Object.fromEntries(
      categories.map((item) => [item.name, this.ensureCategory(item)]),
    );
    const tagMap = Object.fromEntries(tags.map((tag) => [tag, this.ensureTag(tag)]));

    if (this.getMeta(DEMO_SEED_KEY)) {
      return;
    }

    const seedArticles = [
      {
        authorId: demoUserId,
        categoryId: categoryMap['工程实践'],
        title: '从零搭建一个可维护的博客系统',
        summary: '如何用清晰分层、轻量技术栈和可持续扩展的方式快速搭一个博客项目。',
        content:
          '这个演示项目把后端拆成 routes、services、repositories 三层，前端则把页面、组件、API 调用和状态分开管理。这样做的好处是，功能增多时不会快速失控，也更方便未来补评论、分类、标签、权限和部署能力。\n\n在实际迭代里，我们优先保证数据结构稳定，再把页面和交互一点点叠上去。你现在看到的文章、评论、分类和标签，就是围绕这个思路扩展出来的。',
        tagIds: [tagMap.fastify, tagMap.react, tagMap['性能优化']],
        comments: [
          {
            authorId: adminUserId,
            content: '这篇适合作为项目初始化模板，结构很清晰。',
          },
          {
            authorId: demoUserId,
            content: '后面我准备继续加上评论审核和富文本支持。',
          },
        ],
      },
      {
        authorId: demoUserId,
        categoryId: categoryMap['产品设计'],
        title: '给后台页面加一点克制但高级的动效',
        summary: '不是堆砌动画，而是用节奏、层次和反馈让界面更舒服。',
        content:
          '动效最重要的价值，不是让页面“更花”，而是帮用户理解信息层级和操作结果。比如卡片悬停、区块渐入、按钮的轻微抬升、评论出现时的过渡，都是在告诉用户“这里可点击”“刚刚发生了什么”。\n\n一个好的博客后台，动画应该轻量、自然、不过度打断任务流，这也是本次升级里重点处理的方向。',
        tagIds: [tagMap.antd, tagMap['交互动效'], tagMap.react],
        comments: [
          {
            authorId: adminUserId,
            content: '交互动效控制好节奏之后，整体质感会提升很多。',
          },
        ],
      },
      {
        authorId: demoUserId,
        categoryId: categoryMap['开发日志'],
        title: '把评论、分类、标签一次接进博客项目',
        summary: '围绕文章内容组织结构化信息，是博客系统从“能用”到“好用”的关键。',
        content:
          '分类适合表达文章的大方向，标签适合表达更细的主题切片，评论则让内容有了交流和沉淀的空间。三者结合后，博客的可读性、可搜索性和互动性都会明显提升。\n\n在实现层面上，分类通常是一对多，标签适合多对多，评论则和用户、文章都是多对一关系。把这些关系设计清楚，后续扩展就会轻松很多。',
        tagIds: [tagMap['sql.js'], tagMap.fastify, tagMap.antd],
        comments: [
          {
            authorId: demoUserId,
            content: '欢迎直接基于这些演示数据继续修改自己的内容。',
          },
        ],
      },
    ];

    for (const article of seedArticles) {
      this.createSeedArticle(article);
    }

    this.setMeta(DEMO_SEED_KEY, new Date().toISOString());
  }

  run(sql, params = {}) {
    this.db.run(sql, params);
  }

  get(sql, params = {}) {
    const statement = this.db.prepare(sql);
    bindParams(statement, params);

    if (!statement.step()) {
      statement.free();
      return null;
    }

    const row = statement.getAsObject();
    statement.free();
    return row;
  }

  all(sql, params = {}) {
    const statement = this.db.prepare(sql);
    bindParams(statement, params);

    const rows = [];

    while (statement.step()) {
      rows.push(statement.getAsObject());
    }

    statement.free();
    return rows;
  }

  transaction(handler) {
    this.db.run('BEGIN');

    try {
      const result = handler({
        run: (sql, params) => this.run(sql, params),
        get: (sql, params) => this.get(sql, params),
        all: (sql, params) => this.all(sql, params),
      });

      this.db.run('COMMIT');
      this.persist();
      return result;
    } catch (error) {
      try {
        this.db.run('ROLLBACK');
      } catch {
        // Ignore rollback failures to keep the original error intact.
      }

      throw error;
    }
  }

  persist() {
    fs.mkdirSync(path.dirname(env.dbFile), { recursive: true });
    const data = this.db.export();
    fs.writeFileSync(env.dbFile, Buffer.from(data));
  }

  close() {
    if (!this.db) {
      return;
    }

    this.persist();
    this.db.close();
    this.db = null;
    this.initialized = false;
  }
}

export const database = new DatabaseManager();
