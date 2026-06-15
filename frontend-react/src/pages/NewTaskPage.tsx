import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Input, Button, Upload, Typography, List, Tag, Space, message, Divider, Alert } from 'antd'
import { PlusOutlined, DeleteOutlined, InboxOutlined, LinkOutlined, RobotOutlined } from '@ant-design/icons'
import { createTask, getDefaultUrls } from '../services/api'

const { Title, Text } = Typography
const { TextArea } = Input
const { Dragger } = Upload

const NewTaskPage: React.FC = () => {
  const navigate = useNavigate()
  const [jdText, setJdText] = useState('')
  const [tempUrls, setTempUrls] = useState<string[]>([])
  const [defaultUrls, setDefaultUrls] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [resumeFile, setResumeFile] = useState<File | null>(null)

  useEffect(() => {
    getDefaultUrls().then(data => {
      if (data) setDefaultUrls(data)
    }).catch(() => {})
  }, [])

  const addTempUrl = () => setTempUrls([...tempUrls, ''])
  const updateTempUrl = (i: number, v: string) => {
    const u = [...tempUrls]; u[i] = v; setTempUrls(u)
  }
  const removeTempUrl = (i: number) => setTempUrls(tempUrls.filter((_, idx) => idx !== i))

  const handleStart = async () => {
    if (!jdText.trim()) {
      message.warning('请粘贴招聘简章文本')
      return
    }
    setLoading(true)
    try {
      const result = await createTask(jdText, tempUrls.filter(u => u.trim()))
      message.success('分析任务已创建')
      navigate(`/analysis/${result.task_id}`)
    } catch {} finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ maxWidth: 900, margin: '24px auto', padding: '0 16px' }}>
      <Card>
        <Title level={4}><RobotOutlined /> 新建招聘简章深度分析任务</Title>
        <Text type="secondary" style={{ display: 'block', marginBottom: 20 }}>
          粘贴招聘简章文本，系统将自动抓取默认配置网站的公开信息，完成18项全维度深度分析
        </Text>

        <div style={{ marginBottom: 20 }}>
          <Text strong>📋 招聘简章 / 目标岗位信息</Text>
          <TextArea
            rows={6}
            value={jdText}
            onChange={e => setJdText(e.target.value)}
            placeholder="请粘贴招聘简章文本..."
            style={{ marginTop: 8 }}
          />
        </div>

        <Divider />

        <div style={{ marginBottom: 20 }}>
          <Text strong>🔗 默认采集网站（来自设置页配置）</Text>
          <div style={{ marginTop: 8 }}>
            {defaultUrls.filter(u => u.enabled).map((u, i) => (
              <Tag key={i} icon={<LinkOutlined />} color="blue">{u.url}</Tag>
            ))}
            {defaultUrls.filter(u => u.enabled).length === 0 && (
              <Text type="secondary">暂无默认采集网站，请先到"采集源设置"页面配置</Text>
            )}
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <Text strong>📎 临时补充网址（仅本次任务使用，不保存到全局库）</Text>
          {tempUrls.map((url, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <Input
                value={url}
                onChange={e => updateTempUrl(i, e.target.value)}
                placeholder="输入临时采集网址"
                style={{ flex: 1 }}
              />
              <Button icon={<DeleteOutlined />} onClick={() => removeTempUrl(i)} danger />
            </div>
          ))}
          <Button icon={<PlusOutlined />} onClick={addTempUrl} size="small" style={{ marginTop: 8 }}>
            添加临时网址
          </Button>
        </div>

        <Divider />

        <div style={{ marginBottom: 20 }}>
          <Text strong>📄 上传简历文件（可选，PDF/Word）</Text>
          <Dragger
            accept=".pdf,.doc,.docx"
            maxCount={1}
            beforeUpload={(file) => { setResumeFile(file); return false }}
            onRemove={() => setResumeFile(null)}
            style={{ marginTop: 8 }}
          >
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p>点击或拖拽上传简历文件</p>
            <p style={{ color: '#999', fontSize: 12 }}>支持 .pdf .doc .docx 格式</p>
          </Dragger>
        </div>

        <Button
          type="primary"
          size="large"
          block
          icon={<RobotOutlined />}
          onClick={handleStart}
          loading={loading}
          style={{ height: 48, fontSize: 16 }}
        >
          一键启动全网信息抓取与18项深度分析
        </Button>
      </Card>
    </div>
  )
}

export default NewTaskPage
