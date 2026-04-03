import { App as AntdApp, Button, Empty, Input, Popconfirm, Space, Table, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { articleApi } from '../api/articles.js';
import { useAuth } from '../hooks/useAuth.js';
import { formatDate } from '../utils/format.js';

const DEFAULT_PAGE_SIZE = 8;

export default function DashboardPage() {
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [articles, setArticles] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [searchValue, setSearchValue] = useState('');

  async function loadArticles(nextPage = page, nextKeyword = keyword) {
    setLoading(true);

    try {
      const result = await articleApi.getMyArticles({
        page: nextPage,
        pageSize: DEFAULT_PAGE_SIZE,
        keyword: nextKeyword,
      });

      setArticles(result.items);
      setTotal(result.total);
      setPage(result.page);
    } catch (error) {
      message.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadArticles(1, '');
  }, []);

  async function handleDelete(id) {
    try {
      await articleApi.deleteArticle(id);
      message.success('文章已删除');

      const nextPage =
        articles.length === 1 && page > 1 ? page - 1 : page;

      loadArticles(nextPage, keyword);
    } catch (error) {
      message.error(error.message);
    }
  }

  function handleSearch(value) {
    const nextKeyword = value.trim();
    setKeyword(nextKeyword);
    setPage(1);
    loadArticles(1, nextKeyword);
  }

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      render: (_, record) => (
        <Space direction="vertical" size={4}>
          <Typography.Text strong>{record.title}</Typography.Text>
          <Typography.Text type="secondary">
            {record.summary}
          </Typography.Text>
          <Space wrap size={[8, 8]}>
            {record.category ? <Tag color="cyan">{record.category.name}</Tag> : null}
            {record.tags?.map((tag) => (
              <Tag key={tag.id ?? tag.name} bordered={false} className="soft-tag">
                #{tag.name}
              </Tag>
            ))}
          </Space>
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 120,
      render: () => <Tag color="green">已发布</Tag>,
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 180,
      render: (value) => formatDate(value),
    },
    {
      title: '评论数',
      dataIndex: 'commentCount',
      width: 120,
      render: (value) => `${value} 条`,
    },
    {
      title: '操作',
      dataIndex: 'actions',
      width: 200,
      render: (_, record) => (
        <Space size={4} wrap>
          <Button type="link" onClick={() => navigate(`/articles/${record.id}`)}>
            查看
          </Button>
          <Button type="link" onClick={() => navigate(`/dashboard/${record.id}/edit`)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除这篇文章吗？"
            description="删除后将无法恢复。"
            okText="删除"
            cancelText="取消"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button danger type="link">
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Space direction="vertical" size={24} className="page-section">
      <section className="content-panel">
        <div className="panel-header">
          <div>
            <Typography.Title level={2}>文章控制台</Typography.Title>
            <Typography.Paragraph type="secondary">
              {user?.role === 'admin'
                ? '当前为管理员视角，可查看和管理全部文章。'
                : '管理自己的文章，支持搜索、编辑和删除。'}
            </Typography.Paragraph>
          </div>

          <Space wrap size={12}>
            <Input.Search
              allowClear
              enterButton="搜索"
              placeholder="搜索我的文章"
              size="large"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              onSearch={handleSearch}
              className="search-box"
            />
            <Button size="large" type="primary" onClick={() => navigate('/dashboard/new')}>
              新建文章
            </Button>
          </Space>
        </div>

        <Table
          rowKey="id"
          columns={columns}
          dataSource={articles}
          loading={loading}
          locale={{
            emptyText: <Empty description="你还没有发布文章" />,
          }}
          pagination={{
            current: page,
            pageSize: DEFAULT_PAGE_SIZE,
            total,
            onChange: (nextPage) => loadArticles(nextPage, keyword),
          }}
        />
      </section>
    </Space>
  );
}
