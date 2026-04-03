# Blog Project

一个前后端分离的博客项目，满足以下要求：

- 后端：JavaScript、Fastify、sql.js
- 前端：JavaScript、React、React Router、Axios、Ant Design
- 功能：用户注册登录、文章增删改查
- 扩展：默认演示账号、种子文章、评论、分类、标签、管理员能力

## 项目特点

- 分层清晰：后端按照 `routes / services / repositories / lib / utils` 分层
- 易于扩展：后续可继续增加评论、分类、标签、草稿、角色权限
- 本地持久化：基于 `sql.js`，同时将数据库快照持久化到 `backend/data/blog.sqlite`
- 前后端分离：前端通过 Axios 调用 Fastify API，开发环境使用 Vite 代理

## 目录结构

```text
.
├── backend
│   ├── data
│   ├── package.json
│   └── src
│       ├── config
│       ├── lib
│       ├── repositories
│       ├── routes
│       ├── schemas
│       ├── services
│       └── utils
├── frontend
│   ├── package.json
│   ├── src
│   │   ├── api
│   │   ├── components
│   │   ├── contexts
│   │   ├── hooks
│   │   ├── pages
│   │   ├── styles
│   │   └── utils
│   └── vite.config.js
└── package.json
```

## API 概览

### 认证

- `POST /api/auth/register` 注册并返回登录态
- `POST /api/auth/login` 登录并返回登录态
- `GET /api/auth/profile` 获取当前用户信息

### 文章

- `GET /api/articles` 获取公开文章列表
- `GET /api/articles/:id` 获取文章详情
- `GET /api/articles/mine` 获取当前用户的文章列表
- `POST /api/articles` 创建文章
- `PUT /api/articles/:id` 更新文章
- `DELETE /api/articles/:id` 删除文章

### 分类与标签

- `GET /api/categories` 获取分类列表
- `GET /api/tags` 获取标签列表

### 评论

- `GET /api/articles/:articleId/comments` 获取文章评论
- `POST /api/articles/:articleId/comments` 发表评论
- `DELETE /api/comments/:id` 删除评论

## 运行方式

建议使用 Node.js 18+。

```bash
npm install
npm run dev
```

如果你希望后端开发时自动重启，可以单独运行：

```bash
npm run dev:watch --workspace backend
```

默认端口：

- 前端：`http://localhost:5173`
- 后端：`http://localhost:3001`

默认超级管理员账号：

- 用户名：`admin`
- 密码：`123456`

默认演示账号：

- 用户名：`demo`
- 密码：`123456`

## 可选环境变量

后端支持以下环境变量：

- `PORT`：服务端口，默认 `3001`
- `HOST`：监听地址，默认 `0.0.0.0`
- `JWT_SECRET`：JWT 密钥，生产环境务必修改
- `DB_FILE`：数据库文件路径，默认 `backend/data/blog.sqlite`

## 说明

当前工作区环境里没有可用的 `node` / `npm`，因此本次没有办法直接执行安装、构建和联调命令；代码结构和脚本已配齐，待本机安装 Node.js 后即可运行。
