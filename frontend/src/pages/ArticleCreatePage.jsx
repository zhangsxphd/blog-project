import { App as AntdApp } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { articleApi } from '../api/articles.js';
import ArticleEditorForm from '../components/ArticleEditorForm.jsx';

export default function ArticleCreatePage() {
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(values) {
    setLoading(true);

    try {
      const result = await articleApi.createArticle(values);
      message.success('文章创建成功');
      navigate(`/articles/${result.article.id}`);
    } catch (error) {
      message.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ArticleEditorForm
      heading="写一篇新文章"
      description="输入标题、摘要和正文内容，提交后即可发布。"
      loading={loading}
      onSubmit={handleSubmit}
    />
  );
}
