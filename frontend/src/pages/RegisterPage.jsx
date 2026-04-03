import { App as AntdApp, Card, Space, Typography } from 'antd';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthForm from '../components/AuthForm.jsx';
import { useAuth } from '../hooks/useAuth.js';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const { isAuthenticated, register } = useAuth();
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) {
    return <Navigate replace to="/dashboard" />;
  }

  async function handleSubmit(values) {
    setLoading(true);

    try {
      await register(values);
      message.success('注册成功，已自动登录');
      navigate('/dashboard', { replace: true });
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
          <Typography.Title level={2}>创建账号</Typography.Title>
          <Typography.Paragraph type="secondary">
            完成注册后即可直接进入后台开始写作。
          </Typography.Paragraph>
        </Space>

        <AuthForm loading={loading} mode="register" onSubmit={handleSubmit} />

        <Typography.Paragraph className="auth-switch">
          已有账号？<Link to="/login">立即登录</Link>
        </Typography.Paragraph>
      </Card>
    </div>
  );
}
