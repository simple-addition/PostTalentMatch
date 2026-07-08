import React, { useState, useEffect } from 'react'
import { Card, Input, Button, Switch, List, Typography, Space, message, Divider, Popconfirm } from 'antd'
import { PlusOutlined, DeleteOutlined, LinkOutlined } from '@ant-design/icons'
import { getDefaultUrls, saveDefaultUrls } from '../services/api'

const { Title, Text } = Typography

interface UrlItem {
  url: string
  type: string
  enabled: boolean
}

const URL_TYPES = ['linkedin', 'company', 'job', 'industry', 'other']
const URL_TYPE_LABELS: Record<string, string> = {
  linkedin: '领英', company: '企业官网', job: '招聘平台', industry: '行业资讯', other: '其他'
}

const SettingsPage: React.FC = () => {
  const [urls, setUrls] = useState<UrlItem[]>([{ url: 'https://www.linkedin.com', type: 'linkedin', enabled: true }])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    getDefaultUrls().then(data => {
      if (data && data.length > 0) setUrls(data)
    }).catch(() => {})
  }, [])

  const updateUrl = (index: number, field: keyof UrlItem, value: any) => {
    const newUrls = [...urls]
    newUrls[index] = { ...newUrls[index], [field]: value }
    setUrls(newUrls)
  }

  const addUrl = () => {
    setUrls([...urls, { url: '', type: 'other', enabled: true }])
  }

  const removeUrl = (index: number) => {
    setUrls(urls.filter((_, i) => i !== index))
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      await saveDefaultUrls(urls.filter(u => u.url.trim()))
      message.success('默认采集网址配置已保存')
    } catch {} finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 800, margin: '24px auto', padding: '0 16px' }}>
      <Card>
        <Title level={4}><LinkOutlined /> 默认信息采集来源网址库设置</Title>
        <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>
          配置默认的采集网站列表，每次新建分析任务时将自动锁定这些来源进行数据爬取。
          领英为基础默认站点。如需临时追加额外网址，可在新建任务页面添加（不存入全局默认库）。
        </Text>

        <List
          dataSource={urls}
          renderItem={(item, index) => (
            <List.Item style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Switch
                checked={item.enabled}
                onChange={(v) => updateUrl(index, 'enabled', v)}
                style={{ marginRight: 8 }}
              />
              <Input
                value={item.url}
                onChange={(e) => updateUrl(index, 'url', e.target.value)}
                placeholder="输入采集网站网址"
                style={{ width: 320 }}
                addonBefore={
                  <select
                    value={item.type}
                    onChange={(e) => updateUrl(index, 'type', e.target.value)}
                    style={{ border: 'none', outline: 'none', background: 'transparent', cursor: 'pointer' }}
                  >
                    {URL_TYPES.map(t => <option key={t} value={t}>{URL_TYPE_LABELS[t]}</option>)}
                  </select>
                }
              />
              <Button
                type="text"
                danger
                icon={<DeleteOutlined />}
                onClick={() => removeUrl(index)}
              />
            </List.Item>
          )}
        />

        <Space style={{ marginTop: 16 }}>
          <Button icon={<PlusOutlined />} onClick={addUrl}>添加网址</Button>
          <Button type="primary" onClick={handleSave} loading={loading}>保存配置</Button>
          <Popconfirm title="确定清空全部网址？" onConfirm={() => setUrls([])}>
            <Button danger>清空全部</Button>
          </Popconfirm>
        </Space>
      </Card>
    </div>
  )
}

export default SettingsPage
