import { Button, Form, Input } from 'antd';

export default function AuthForm({ mode, loading, onSubmit }) {
  const isRegister = mode === 'register';

  function handleFinish(values) {
    onSubmit({
      username: values.username,
      password: values.password,
    });
  }

  return (
    <Form layout="vertical" autoComplete="off" onFinish={handleFinish}>
      <Form.Item
        label="用户名"
        name="username"
        rules={[
          { required: true, message: '请输入用户名' },
          { min: 3, message: '用户名至少 3 个字符' },
          {
            pattern: /^[a-zA-Z0-9_]+$/,
            message: '用户名仅支持字母、数字和下划线',
          },
        ]}
      >
        <Input placeholder="例如：codex_user" />
      </Form.Item>

      <Form.Item
        label="密码"
        name="password"
        rules={[
          { required: true, message: '请输入密码' },
          { min: 6, message: '密码至少 6 位' },
        ]}
      >
        <Input.Password placeholder="请输入密码" />
      </Form.Item>

      {isRegister ? (
        <Form.Item
          dependencies={['password']}
          label="确认密码"
          name="confirmPassword"
          rules={[
            { required: true, message: '请再次输入密码' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) {
                  return Promise.resolve();
                }

                return Promise.reject(new Error('两次输入的密码不一致'));
              },
            }),
          ]}
        >
          <Input.Password placeholder="请再次输入密码" />
        </Form.Item>
      ) : null}

      <Button block htmlType="submit" loading={loading} size="large" type="primary">
        {isRegister ? '注册并登录' : '立即登录'}
      </Button>
    </Form>
  );
}
