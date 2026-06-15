import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, Tabs, Button, Progress, Tag, Space, Spin, Upload, message, Badge, Segmented, Tooltip } from 'antd'
import {
  ReloadOutlined, DownloadOutlined, PlusOutlined,
  FileTextOutlined, BarChartOutlined, ApartmentOutlined
} from '@ant-design/icons'
import { getTask, startAnalysis, uploadResume, retryNode } from '../services/api'
import { BRANCH_CONFIG, STATUS_CONFIG, TAB_CONFIG } from '../utils/constants'
import FishboneChart from '../components/FishboneChart'
import Topology3D from '../components/Topology3D'
import NodeDetailModal from '../components/NodeDetailModal'

const { Dragger } = Upload

const AnalysisResultPage: React.FC = () => {
  const { taskId } = useParams<{ taskId: string }>()
  const navigate = useNavigate()
  const [task, setTask] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [chartMode, setChartMode] = useState<'fishbone' | 'topology'>('fishbone')
  const [activeTab, setActiveTab] = useState('position')
  const [nodeDetail, setNodeDetail] = useState<any>(null)
  const [detailVisible, setDetailVisible] = useState(false)
  const [highlightNode, setHighlightNode] = useState<string | undefined>()
  const sseRef = useRef<EventSource | null>(null)

  // Load task data
  const loadTask = useCallback(async () => {
    if (!taskId) return
    try {
      const data = await getTask(taskId)
      setTask(data)
      // Calculate progress from nodes
      if (data.analysis_nodes) {
        const total = data.analysis_nodes.length
        const completed = data.analysis_nodes.filter((n: any) => n.status === 'completed').length
        const running = data.analysis_nodes.filter((n: any) => n.status === 'running').length
        if (completed < total && running === 0 && data.status !== 'completed') {
          // Auto-start analysis if not started
          startSSE(taskId)
        }
      }
    } catch {} finally {
      setLoading(false)
    }
  }, [taskId])

  // SSE connection for real-time updates
  const startSSE = useCallback(async (tid: string) => {
    // Use fetch to POST to start endpoint, then connect SSE
    try {
      await fetch(`/api/analyze/start/${tid}`, { method: 'POST' })
    } catch {}

    // Poll for status updates (since SSE may not work with proxy in dev)
    const poll = setInterval(async () => {
      try {
        const data = await getTask(tid)
        setTask((prev: any) => {
          if (!prev) return data
          // Merge analysis_nodes status
          const mergedNodes = (data.analysis_nodes || []).map((n: any) => {
            const old = (prev.analysis_nodes || []).find((on: any) => on.node_id === n.node_id)
            return { ...old, ...n }
          })
          return { ...prev, ...data, analysis_nodes: mergedNodes }
        })

        const nodes = data.analysis_nodes || []
        const completed = nodes.filter((n: any) => n.status === 'completed').length
        const failed = nodes.filter((n: any) => n.status === 'failed').length
        const total = nodes.length

        if (completed + failed >= total) {
          clearInterval(poll)
          // Final load
          const final = await getTask(tid)
          setTask(final)
        }
      } catch {}
    }, 2000)
  }, [])

  useEffect(() => {
    loadTask()
    return () => {
      if (sseRef.current) sseRef.current.close()
    }
  }, [loadTask])

  // Handle node retry
  const handleRetry = async (nodeId: string) => {
    if (!taskId) return
    try {
      await retryNode(taskId, nodeId)
      message.success('已重新提交分析请求')
      // Restart SSE
      startSSE(taskId)
    } catch {}
  }

  // Handle file upload
  const handleUpload = async (file: File) => {
    if (!taskId) return
    try {
      await uploadResume(taskId, file)
      message.success('简历上传成功')
    } catch {}
    return false
  }

  // Handle node click from chart
  const handleNodeClick = (node: any) => {
    setHighlightNode(node.node_id)
    setNodeDetail(node)
    setDetailVisible(true)
  }

  // Handle topology node click
  const handleTopoClick = (node: any) => {
    // Map topology node to analysis node
    setHighlightNode(node.id)
  }

  // Handle export PDF
  const handleExport = () => {
    message.info('PDF报告导出功能开发中')
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <Spin size="large" tip="加载中..." />
      </div>
    )
  }

  if (!task) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <h3>任务不存在</h3>
        <Button onClick={() => navigate('/new-task')}>新建任务</Button>
      </div>
    )
  }

  const nodes = task.analysis_nodes || []
  const completed = nodes.filter((n: any) => n.status === 'completed').length
  const running = nodes.filter((n: any) => n.status === 'running').length
  const total = nodes.length
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0

  // Group nodes by category for tabs
  const getNodesByCategory = (cat: string) =>
    nodes.filter((n: any) => {
      const config = TAB_CONFIG.find(t => t.key === cat)
      return config && n.branch === config.branch
    })

  // Topology nodes (岗位架构)
  const topoNodes = [
    { id: 'target', label: '目标岗位', category: 'center' as const },
    { id: 'vp', label: '产品VP', category: 'up' as const },
    { id: 'director', label: '产品总监', category: 'up' as const },
    { id: 'peer1', label: '前端开发', category: 'peer' as const },
    { id: 'peer2', label: '后端开发', category: 'peer' as const },
    { id: 'peer3', label: 'UI/UX', category: 'peer' as const },
    { id: 'peer4', label: 'QA测试', category: 'peer' as const },
    { id: 'sub1', label: '助理PM', category: 'down' as const },
    { id: 'sub2', label: '实习生', category: 'down' as const },
    { id: 'sales', label: '销售部', category: 'cross' as const },
    { id: 'marketing', label: '市场部', category: 'cross' as const },
    { id: 'cs', label: '客户成功', category: 'cross' as const },
    { id: 'data', label: '数据部', category: 'cross' as const },
  ]

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* Top: Chart Panel */}
      <div style={{ height: '50%', minHeight: 350, display: 'flex', flexDirection: 'column', background: '#fff', borderBottom: '1px solid #e8e8e8' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 16px', borderBottom: '1px solid #f0f0f0' }}>
          <Space>
            <BarChartOutlined />
            <strong>分析过程可视化</strong>
            {running > 0 && <Badge status="processing" text={`分析中... ${completed}/${total}`} />}
            {completed === total && completed > 0 && <Badge status="success" text="全部分析完成" />}
          </Space>
          <Segmented
            value={chartMode}
            onChange={(v) => setChartMode(v as 'fishbone' | 'topology')}
            options={[
              { value: 'fishbone', label: <><FileTextOutlined /> 鱼骨图</> },
              { value: 'topology', label: <><ApartmentOutlined /> 3D拓扑</> },
            ]}
          />
        </div>
        <div style={{ flex: 1, position: 'relative', minHeight: 0 }}>
          {chartMode === 'fishbone' ? (
            <FishboneChart
              nodes={nodes}
              onNodeClick={handleNodeClick}
              highlightNode={highlightNode}
            />
          ) : (
            <Topology3D
              nodes={topoNodes}
              highlightNode={highlightNode}
              onNodeClick={handleTopoClick}
            />
          )}
        </div>
      </div>

      {/* Bottom: Results */}
      <div style={{ flex: 1, overflow: 'auto', padding: 16, background: '#f5f5f5' }}>
        {/* Summary Card */}
        <Card size="small" style={{ marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 12, color: '#999' }}>综合评分</div>
              <div style={{ fontSize: 36, fontWeight: 700, color: (task.overall_score || 0) >= 80 ? '#52c41a' : (task.overall_score || 0) >= 60 ? '#faad14' : '#ff4d4f' }}>
                {task.overall_score ?? '-'}
              </div>
              <div style={{ fontSize: 12, color: '#999' }}>/100</div>
            </div>
            <div style={{ flex: 1 }}>
              {progress < 100 && (
                <Progress percent={progress} status={progress === 100 ? 'success' : 'active'} />
              )}
              <div style={{ marginTop: 4, fontSize: 12, color: '#666' }}>
                {completed}/{total} 节点完成 | 状态:
                <Tag style={{ marginLeft: 4 }} color={STATUS_CONFIG[task.status]?.color || '#d9d9d9'}>
                  {STATUS_CONFIG[task.status]?.text || task.status}
                </Tag>
              </div>
            </div>
            <Space>
              <Button icon={<DownloadOutlined />} onClick={handleExport}>导出PDF</Button>
              <Button onClick={() => navigate('/new-task')}>新建</Button>
              <Button onClick={() => navigate('/history')}>历史</Button>
            </Space>
          </div>
        </Card>

        {/* Upload resume during analysis */}
        {task.status !== 'completed' && (
          <Card size="small" style={{ marginBottom: 12 }}>
            <Dragger
              accept=".pdf,.doc,.docx"
              maxCount={1}
              beforeUpload={(f) => { handleUpload(f); return false }}
              style={{ padding: 8 }}
            >
              <p><PlusOutlined /> 上传简历文件（补充分析）</p>
            </Dragger>
          </Card>
        )}

        {/* Tabs for analysis results */}
        <Card size="small" style={{ marginBottom: 12 }}>
          <Tabs
            activeKey={activeTab}
            onChange={setActiveTab}
            items={TAB_CONFIG.map(tab => ({
              key: tab.key,
              label: tab.label,
              children: (
                <div>
                  {getNodesByCategory(tab.key).length === 0 ? (
                    <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>暂无分析数据</div>
                  ) : (
                    getNodesByCategory(tab.key).map((node: any) => {
                      const statusCfg = STATUS_CONFIG[node.status] || STATUS_CONFIG.pending
                      return (
                        <Card
                          key={node.node_id}
                          size="small"
                          style={{ marginBottom: 8, cursor: 'pointer' }}
                          hoverable
                          onClick={() => handleNodeClick(node)}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Space>
                              <Badge status={node.status === 'completed' ? 'success' : node.status === 'running' ? 'processing' : 'default'} />
                              <strong style={{ fontSize: 13 }}>{node.node_id}. {node.title}</strong>
                              {node.score !== undefined && (
                                <Tag color={node.score >= 80 ? 'success' : node.score >= 60 ? 'warning' : 'error'}>
                                  {node.score}分
                                </Tag>
                              )}
                            </Space>
                            <Space>
                              <Tag color={statusCfg.color}>{statusCfg.text}</Tag>
                              <Tooltip title="重新AI分析">
                                <Button
                                  size="small"
                                  icon={<ReloadOutlined />}
                                  onClick={(e) => { e.stopPropagation(); handleRetry(node.node_id) }}
                                />
                              </Tooltip>
                            </Space>
                          </div>
                          {node.summary && (
                            <div style={{ fontSize: 12, color: '#666', marginTop: 4, paddingLeft: 20 }}>
                              {node.summary}
                            </div>
                          )}
                        </Card>
                      )
                    })
                  )}
                </div>
              ),
            }))}
          />
        </Card>
      </div>

      {/* Node Detail Modal */}
      <NodeDetailModal
        visible={detailVisible}
        node={nodeDetail}
        onClose={() => setDetailVisible(false)}
        onRetry={handleRetry}
      />
    </div>
  )
}

export default AnalysisResultPage
