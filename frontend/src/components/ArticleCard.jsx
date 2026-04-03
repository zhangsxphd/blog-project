import { Card, Space, Tag, Typography } from 'antd';
import { Link } from 'react-router-dom';
import { formatDate } from '../utils/format.js';

export default function ArticleCard({ article }) {
  return (
    <Card className="article-card" hoverable>
      <Space className="article-card-meta" size={[8, 8]} wrap>
        <Tag color="blue">{article.authorName}</Tag>
        {article.category ? (
          <Tag color="cyan">{article.category.name}</Tag>
        ) : null}
        <Typography.Text type="secondary">
          更新于 {formatDate(article.updatedAt)}
        </Typography.Text>
        <Typography.Text type="secondary">
          {article.commentCount} 条评论
        </Typography.Text>
      </Space>

      <Typography.Title level={3} className="article-card-title">
        <Link to={`/articles/${article.id}`}>{article.title}</Link>
      </Typography.Title>

      <Typography.Paragraph className="article-card-summary">
        {article.summary}
      </Typography.Paragraph>

      {article.tags?.length > 0 ? (
        <Space className="article-tag-row" size={[8, 8]} wrap>
          {article.tags.map((tag) => (
            <Tag key={tag.id ?? tag.name} bordered={false} className="soft-tag">
              #{tag.name}
            </Tag>
          ))}
        </Space>
      ) : null}

      <Link className="read-more-link" to={`/articles/${article.id}`}>
        阅读全文
      </Link>
    </Card>
  );
}
