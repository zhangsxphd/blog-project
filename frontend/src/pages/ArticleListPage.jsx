import { App as AntdApp, Button, Empty, Input, Pagination, Select, Space, Spin, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { articleApi } from '../api/articles.js';
import { taxonomyApi } from '../api/taxonomy.js';
import ArticleCard from '../components/ArticleCard.jsx';
import { useAuth } from '../hooks/useAuth.js';

const DEFAULT_PAGE_SIZE = 6;

export default function ArticleListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { message } = AntdApp.useApp();
  const { isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [total, setTotal] = useState(0);
  const [searchValue, setSearchValue] = useState(
    searchParams.get('keyword') ?? '',
  );

  const page = Number(searchParams.get('page') ?? 1);
  const keyword = searchParams.get('keyword') ?? '';
  const category = searchParams.get('category') ?? '';
  const tag = searchParams.get('tag') ?? '';

  useEffect(() => {
    setSearchValue(keyword);
  }, [keyword]);

  useEffect(() => {
    let active = true;

    async function loadTaxonomy() {
      try {
        const [categoryResult, tagResult] = await Promise.all([
          taxonomyApi.getCategories(),
          taxonomyApi.getTags(),
        ]);

        if (!active) {
          return;
        }

        setCategories(categoryResult.items);
        setTags(tagResult.items);
      } catch (error) {
        if (active) {
          message.error(error.message);
        }
      }
    }

    loadTaxonomy();

    return () => {
      active = false;
    };
  }, [message]);

  useEffect(() => {
    let active = true;

    async function loadArticles() {
      setLoading(true);

      try {
        const result = await articleApi.getArticles({
          page,
          pageSize: DEFAULT_PAGE_SIZE,
          keyword,
          category,
          tag,
        });

        if (!active) {
          return;
        }

        setArticles(result.items);
        setTotal(result.total);
      } catch (error) {
        if (active) {
          message.error(error.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadArticles();

    return () => {
      active = false;
    };
  }, [category, keyword, message, page, tag]);

  function updateParams(nextValues) {
    const nextParams = new URLSearchParams();

    if (nextValues.keyword) {
      nextParams.set('keyword', nextValues.keyword);
    }

    if (nextValues.category) {
      nextParams.set('category', nextValues.category);
    }

    if (nextValues.tag) {
      nextParams.set('tag', nextValues.tag);
    }

    if (nextValues.page > 1) {
      nextParams.set('page', String(nextValues.page));
    }

    setSearchParams(nextParams);
  }

  function handleSearch(value) {
    const nextKeyword = value.trim();
    updateParams({
      keyword: nextKeyword,
      category,
      tag,
      page: 1,
    });
  }

  function handlePageChange(nextPage) {
    updateParams({
      keyword,
      category,
      tag,
      page: nextPage,
    });
  }

  return (
    <Space direction="vertical" size={24} className="page-section">
      <section className="hero-panel">
        <div className="hero-copy">
          <Typography.Text className="hero-kicker">
            轻量博客系统
          </Typography.Text>
          <Typography.Title className="hero-title">
            让演示账号、标签分类和评论系统一起变得顺滑又好看。
          </Typography.Title>
          <Typography.Paragraph className="hero-description">
            前端基于 React、Ant Design、Axios 和 React Router，后端采用
            Fastify 与 sql.js。现在你可以直接体验默认种子文章、分类筛选、
            标签浏览和评论互动。
          </Typography.Paragraph>

          <Space wrap size={[10, 10]} className="hero-metrics">
            <Tag className="metric-chip" bordered={false}>
              默认演示账号：`demo / 123456`
            </Tag>
            <Tag className="metric-chip" bordered={false}>
              管理员账号：`admin / 123456`
            </Tag>
            <Tag className="metric-chip" bordered={false}>
              已内置种子文章、评论、分类、标签
            </Tag>
          </Space>
        </div>

        <div className="credential-showcase">
          <div className="account-pill">
            <Typography.Text strong>演示作者</Typography.Text>
            <Typography.Title level={4}>demo</Typography.Title>
            <Typography.Text type="secondary">密码 123456</Typography.Text>
          </div>
          <div className="account-pill account-pill-admin">
            <Typography.Text strong>超级管理员</Typography.Text>
            <Typography.Title level={4}>admin</Typography.Title>
            <Typography.Text type="secondary">密码 123456</Typography.Text>
          </div>
          <Space wrap size={12}>
            {isAuthenticated ? (
              <Button size="large" type="primary" onClick={() => navigate('/dashboard')}>
                进入控制台
              </Button>
            ) : (
              <Button size="large" type="primary" onClick={() => navigate('/login')}>
                立即体验
              </Button>
            )}
            {!isAuthenticated ? (
              <Button size="large" onClick={() => navigate('/register')}>
                新建账号
              </Button>
            ) : null}
          </Space>
        </div>
      </section>

      <section className="content-panel">
        <div className="panel-header">
          <div>
            <Typography.Title level={2}>最新文章</Typography.Title>
            <Typography.Paragraph type="secondary">
              支持关键词、分类和标签联动筛选。
            </Typography.Paragraph>
          </div>
        </div>

        <div className="filter-row">
          <Input.Search
            allowClear
            enterButton="搜索"
            placeholder="搜索标题、摘要或正文"
            size="large"
            value={searchValue}
            onChange={(event) => setSearchValue(event.target.value)}
            onSearch={handleSearch}
            className="search-box"
          />

          <Select
            allowClear
            className="filter-select"
            placeholder="按分类筛选"
            size="large"
            value={category || undefined}
            options={categories.map((item) => ({
              label: `${item.name} (${item.articleCount})`,
              value: item.slug,
            }))}
            onChange={(value) =>
              updateParams({
                keyword,
                category: value ?? '',
                tag,
                page: 1,
              })
            }
          />

          <Select
            allowClear
            className="filter-select"
            placeholder="按标签筛选"
            size="large"
            value={tag || undefined}
            options={tags.map((item) => ({
              label: `#${item.name} (${item.articleCount})`,
              value: item.slug,
            }))}
            onChange={(value) =>
              updateParams({
                keyword,
                category,
                tag: value ?? '',
                page: 1,
              })
            }
          />
        </div>

        {loading ? (
          <div className="page-loading">
            <Spin size="large" />
          </div>
        ) : articles.length > 0 ? (
          <>
            <div className="article-grid">
              {articles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>

            <Pagination
              current={page}
              pageSize={DEFAULT_PAGE_SIZE}
              total={total}
              onChange={handlePageChange}
            />
          </>
        ) : (
          <Empty description="暂无相关文章，去创建第一篇吧" />
        )}
      </section>
    </Space>
  );
}
