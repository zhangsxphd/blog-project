import { App as AntdApp, Avatar, Button, Card, Empty, Form, Input, Popconfirm, Skeleton, Space, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { articleApi } from '../api/articles.js';
import { commentApi } from '../api/comments.js';
import { useAuth } from '../hooks/useAuth.js';
import { formatDate } from '../utils/format.js';

export default function ArticleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const { user } = useAuth();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [article, setArticle] = useState(null);
  const [comments, setComments] = useState([]);

  useEffect(() => {
    let active = true;

    async function loadArticle() {
      setLoading(true);

      try {
        const [articleResult, commentResult] = await Promise.all([
          articleApi.getArticle(id),
          commentApi.getComments(id),
        ]);

        if (active) {
          setArticle(articleResult.article);
          setComments(commentResult.items);
        }
      } catch (error) {
        if (active) {
          message.error(error.message);
          navigate('/');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadArticle();

    return () => {
      active = false;
    };
  }, [id, message, navigate]);

  const canManageArticle =
    user?.role === 'admin' || user?.id === article?.authorId;

  async function handleCreateComment(values) {
    setSubmitting(true);

    try {
      const result = await commentApi.createComment(id, values);
      setComments((current) => [...current, result.comment]);
      setArticle((current) =>
        current
          ? {
              ...current,
              commentCount: current.commentCount + 1,
            }
          : current,
      );
      form.resetFields();
      message.success('评论已发布');
    } catch (error) {
      message.error(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteComment(commentId) {
    try {
      await commentApi.deleteComment(commentId);
      setComments((current) => current.filter((item) => item.id !== commentId));
      setArticle((current) =>
        current
          ? {
              ...current,
              commentCount: Math.max(0, current.commentCount - 1),
            }
          : current,
      );
      message.success('评论已删除');
    } catch (error) {
      message.error(error.message);
    }
  }

  if (loading) {
    return (
      <Card className="detail-card">
        <Skeleton active paragraph={{ rows: 10 }} />
      </Card>
    );
  }

  if (!article) {
    return null;
  }

  return (
    <Card className="detail-card">
      <Space direction="vertical" size={20} className="detail-header">
        <Button type="link" onClick={() => navigate(-1)}>
          返回上一页
        </Button>

        <Space size={[8, 8]} wrap>
          <Tag color="blue">{article.authorName}</Tag>
          {article.category ? (
            <Tag color="cyan">{article.category.name}</Tag>
          ) : null}
          <Typography.Text type="secondary">
            发布时间 {formatDate(article.createdAt)}
          </Typography.Text>
          <Typography.Text type="secondary">
            最后更新 {formatDate(article.updatedAt)}
          </Typography.Text>
          <Typography.Text type="secondary">
            {article.commentCount} 条评论
          </Typography.Text>
        </Space>

        <Typography.Title>{article.title}</Typography.Title>
        <Typography.Paragraph className="article-lead">
          {article.summary}
        </Typography.Paragraph>

        {article.tags?.length > 0 ? (
          <Space wrap size={[8, 8]} className="detail-tag-row">
            {article.tags.map((tag) => (
              <Tag key={tag.id ?? tag.name} bordered={false} className="soft-tag">
                #{tag.name}
              </Tag>
            ))}
          </Space>
        ) : null}

        {canManageArticle ? (
          <Button type="primary" onClick={() => navigate(`/dashboard/${article.id}/edit`)}>
            编辑这篇文章
          </Button>
        ) : null}
      </Space>

      <div className="article-content">{article.content}</div>

      <div className="comment-section">
        <div className="comment-header">
          <div>
            <Typography.Title level={3}>评论区</Typography.Title>
            <Typography.Paragraph type="secondary">
              欢迎围绕这篇文章继续交流、补充和提问。
            </Typography.Paragraph>
          </div>
        </div>

        {user ? (
          <Card className="comment-composer">
            <Form form={form} layout="vertical" onFinish={handleCreateComment}>
              <Form.Item
                label="写下你的评论"
                name="content"
                rules={[
                  { required: true, message: '请输入评论内容' },
                  { min: 2, message: '评论至少 2 个字符' },
                ]}
              >
                <Input.TextArea
                  autoSize={{ minRows: 3, maxRows: 5 }}
                  placeholder="分享你的想法、建议或问题"
                />
              </Form.Item>

              <Button htmlType="submit" loading={submitting} type="primary">
                发布评论
              </Button>
            </Form>
          </Card>
        ) : (
          <Card className="comment-composer comment-guest-card">
            <Typography.Paragraph>
              登录后即可参与评论互动。
            </Typography.Paragraph>
            <Button type="primary" onClick={() => navigate('/login')}>
              去登录
            </Button>
          </Card>
        )}

        {comments.length > 0 ? (
          <div className="comment-list">
            {comments.map((comment) => {
              const canDelete =
                user?.role === 'admin' || user?.id === comment.authorId;

              return (
                <Card key={comment.id} className="comment-card">
                  <div className="comment-card-top">
                    <Space align="start" size={12}>
                      <Avatar className="comment-avatar">
                        {comment.authorName.slice(0, 1).toUpperCase()}
                      </Avatar>

                      <Space direction="vertical" size={4}>
                        <Space wrap size={[8, 8]}>
                          <Typography.Text strong>{comment.authorName}</Typography.Text>
                          <Tag color={comment.authorRole === 'admin' ? 'gold' : 'blue'}>
                            {comment.authorRole === 'admin' ? '管理员' : '读者'}
                          </Tag>
                          <Typography.Text type="secondary">
                            {formatDate(comment.createdAt)}
                          </Typography.Text>
                        </Space>
                        <Typography.Paragraph className="comment-content">
                          {comment.content}
                        </Typography.Paragraph>
                      </Space>
                    </Space>

                    {canDelete ? (
                      <Popconfirm
                        title="确认删除这条评论吗？"
                        okText="删除"
                        cancelText="取消"
                        onConfirm={() => handleDeleteComment(comment.id)}
                      >
                        <Button danger type="link">
                          删除
                        </Button>
                      </Popconfirm>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Empty description="还没有评论，来留下第一条吧" />
        )}
      </div>
    </Card>
  );
}
