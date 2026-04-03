import { Button, Layout, Space, Tag, Typography } from 'antd';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth.js';

export default function AppLayout() {
  const navigate = useNavigate();
  const { isAuthenticated, logout, user } = useAuth();

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <Layout className="app-shell">
      <header className="app-header">
        <div className="brand-block">
          <Link className="brand-link" to="/">
            Modern Blog
          </Link>
          <Typography.Text className="brand-subtitle">
            Fastify + React 的轻量博客系统
          </Typography.Text>
        </div>

        <nav className="nav-links">
          <NavLink className={({ isActive }) => (isActive ? 'active' : '')} to="/">
            首页
          </NavLink>
          {isAuthenticated ? (
            <NavLink
              className={({ isActive }) => (isActive ? 'active' : '')}
              to="/dashboard"
            >
              控制台
            </NavLink>
          ) : null}
        </nav>

        <Space wrap size={12}>
          {isAuthenticated ? (
            <>
              <Typography.Text className="welcome-text">
                {user?.username}
              </Typography.Text>
              {user?.role ? (
                <Tag className="role-pill" color={user.role === 'admin' ? 'gold' : 'blue'}>
                  {user.role === 'admin' ? '管理员' : '创作者'}
                </Tag>
              ) : null}
              <Button type="primary" onClick={() => navigate('/dashboard/new')}>
                写文章
              </Button>
              <Button onClick={handleLogout}>退出登录</Button>
            </>
          ) : (
            <>
              <Button onClick={() => navigate('/login')}>登录</Button>
              <Button type="primary" onClick={() => navigate('/register')}>
                注册
              </Button>
            </>
          )}
        </Space>
      </header>

      <main className="main-content">
        <Outlet />
      </main>
    </Layout>
  );
}
