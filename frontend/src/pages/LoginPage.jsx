import { App as AntdApp, Card, Space, Typography } from 'antd';
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthForm from '../components/AuthForm.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = AntdApp.useApp();
  const { isAuthenticated, login } = useAuth();
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate replace to="/dashboard" />;
  }

  async function handleSubmit(values) {
    setLoading(true);

    try {
      await login(values);
      message.success('登录成功');
      navigate(location.state?.from ?? '/dashboard', { replace: true });
    } catch (error) {
      message.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrapper">
      <Card className="auth-card">
        <Space direction="vertical" size={20} className="auth-header">
          <Typography.Title level={2}>欢迎回来</Typography.Title>
          <Typography.Paragraph type="secondary">
            登录后即可管理文章、创建新内容。
          </Typography.Paragraph>
          <div className="credential-hint-list">
            <div className="credential-hint-card">
              <Typography.Text strong>演示账号</Typography.Text>
              <Typography.Paragraph>demo / 123456</Typography.Paragraph>
            </div>
            <div className="credential-hint-card">
              <Typography.Text strong>管理员账号</Typography.Text>
              <Typography.Paragraph>admin / 123456</Typography.Paragraph>
            </div>
          </div>
        </Space>

        <AuthForm loading={loading} mode="login" onSubmit={handleSubmit} />

        <Typography.Paragraph className="auth-switch">
          还没有账号？<Link to="/register">立即注册</Link>
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
