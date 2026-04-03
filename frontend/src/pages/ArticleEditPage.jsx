import { App as AntdApp, Card, Skeleton } from 'antd';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { articleApi } from '../api/articles.js';
import ArticleEditorForm from '../components/ArticleEditorForm.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function ArticleEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [article, setArticle] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadArticle() {
      setLoading(true);

      try {
        const result = await articleApi.getArticle(id);

        if (result.article.authorId !== user?.id && user?.role !== 'admin') {
          throw new Error('你只能编辑自己的文章');
        }

        if (active) {
          setArticle(result.article);
        }
      } catch (error) {
        if (active) {
          message.error(error.message);
          navigate('/dashboard');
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
  }, [id, message, navigate, user?.id, user?.role]);

  async function handleSubmit(values) {
    setSaving(true);

    try {
      const result = await articleApi.updateArticle(id, values);
      message.success('文章更新成功');
      navigate(`/articles/${result.article.id}`);
    } catch (error) {
      message.error(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Card className="editor-card">
        <Skeleton active paragraph={{ rows: 10 }} />
      </Card>
    );
  }

  return (
    <ArticleEditorForm
      heading="编辑文章"
      description="修改标题、摘要或正文后重新保存。"
      initialValues={article}
      loading={saving}
      onSubmit={handleSubmit}
    />
  );
}
