import { useEffect, useState } from 'react';
import { App as AntdApp, AutoComplete, Button, Card, Form, Input, Select, Space, Tag, Typography } from 'antd';
import { taxonomyApi } from '../api/taxonomy.js';

export default function ArticleEditorForm({
  heading,
  description,
  loading,
  onSubmit,
  initialValues,
}) {
  const { message } = AntdApp.useApp();
  const [form] = Form.useForm();
  const [categoryOptions, setCategoryOptions] = useState([]);
  const [tagOptions, setTagOptions] = useState([]);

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

        setCategoryOptions(
          categoryResult.items.map((item) => ({
            value: item.name,
            label: item.name,
          })),
        );
        setTagOptions(
          tagResult.items.map((item) => ({
            value: item.name,
            label: item.name,
          })),
        );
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
    form.setFieldsValue({
      title: initialValues?.title ?? '',
      summary: initialValues?.summary ?? '',
      categoryName: initialValues?.category?.name ?? '',
      tagNames: initialValues?.tags?.map((tag) => tag.name) ?? [],
      content: initialValues?.content ?? '',
    });
  }, [form, initialValues]);

  return (
    <Card className="editor-card">
      <Space direction="vertical" size={8} className="editor-heading">
        <Typography.Title level={2}>{heading}</Typography.Title>
        <Typography.Paragraph type="secondary">
          {description}
        </Typography.Paragraph>
      </Space>

      <Form form={form} layout="vertical" onFinish={onSubmit}>
        <Form.Item
          label="文章标题"
          name="title"
          rules={[
            { required: true, message: '请输入文章标题' },
            { min: 2, message: '标题至少 2 个字符' },
          ]}
        >
          <Input placeholder="输入一个清晰有力的标题" size="large" />
        </Form.Item>

        <Form.Item
          label="文章摘要"
          name="summary"
          tooltip="可选，留空时系统会自动根据正文生成摘要"
          rules={[{ max: 140, message: '摘要不能超过 140 个字符' }]}
        >
          <Input.TextArea
            placeholder="一句话总结文章内容"
            autoSize={{ minRows: 3, maxRows: 4 }}
          />
        </Form.Item>

        <div className="editor-meta-grid">
          <Form.Item
            label="文章分类"
            name="categoryName"
            tooltip="可从现有分类中选择，也可以直接输入新分类"
            rules={[{ max: 30, message: '分类名称不能超过 30 个字符' }]}
          >
            <AutoComplete
              allowClear
              options={categoryOptions}
              placeholder="例如：工程实践"
              size="large"
            />
          </Form.Item>

          <Form.Item
            label="文章标签"
            name="tagNames"
            tooltip="支持选择已有标签，也支持直接输入新标签"
            rules={[{ type: 'array', max: 8, message: '最多设置 8 个标签' }]}
          >
            <Select
              allowClear
              mode="tags"
              options={tagOptions}
              placeholder="输入或选择标签"
              size="large"
              tokenSeparators={[',', '，']}
              maxTagCount="responsive"
              tagRender={(props) => (
                <Tag closable={props.closable} onClose={props.onClose} className="soft-tag">
                  {props.label}
                </Tag>
              )}
            />
          </Form.Item>
        </div>

        <Form.Item
          label="正文"
          name="content"
          rules={[
            { required: true, message: '请输入正文' },
            { min: 10, message: '正文至少 10 个字符' },
          ]}
        >
          <Input.TextArea
            placeholder="请输入正文内容"
            autoSize={{ minRows: 12, maxRows: 20 }}
          />
        </Form.Item>

        <Button htmlType="submit" loading={loading} size="large" type="primary">
          保存文章
        </Button>
      </Form>
    </Card>
  );
}
