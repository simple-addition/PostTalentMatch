import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, Table, Button, Tag, Space, Typography, Popconfirm, Empty } from 'antd'
import { HistoryOutlined, EyeOutlined, DeleteOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import { getTasks, deleteTask } from '../services/api'

const { Title, Text } = Typography

const HistoryPage: React.FC = () => {
  const navigate = useNavigate()
  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const loadTasks = async () => {
    setLoading(true)
    try {
      const data = await getTasks()
      setTasks(data || [])
    } catch {} finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadTasks() }, [])

  const handleDelete = async (id: string) => {
    try {
      await deleteTask(id)
      setTasks(tasks.filter(t => t.id !== id))
    } catch {}
  }

  const columns = [
    {
      title: '任务摘要',
      dataIndex: 'summary',
      key: 'summary',
      render: (text: string) => text || '-',
      ellipsis: true,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (s: string) => {
        const colors: Record<string, string> = { completed: 'success', analyzing: 'processing', pending: 'default', failed: 'error' }
        return <Tag color={colors[s] || 'default'}>{s === 'completed' ? '已完成' : s === 'analyzing' ? '分析中' : s === 'pending' ? '待开始' : s || '未知'}</Tag>
      },
    },
    {
      title: '综合评分',
      dataIndex: 'overall_score',
      key: 'overall_score',
      width: 100,
      render: (s: number) => s ? <Tag color={s >= 80 ? 'success' : s >= 60 ? 'warning' : 'error'}>{s}分</Tag> : '-',
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 170,
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => navigate(`/analysis/${record.id}`)}>查看</Button>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div style={{ maxWidth: 1000, margin: '24px auto', padding: '0 16px' }}>
      <Card>
        <Title level={4}><HistoryOutlined /> 历史分析任务</Title>
        <Table
          dataSource={tasks}
          columns={columns}
          rowKey="id"
          loading={loading}
          locale={{ emptyText: <Empty description="暂无历史任务" /> }}
          pagination={{ pageSize: 10 }}
        />
      </Card>
    </div>
  )
}

export default HistoryPage
