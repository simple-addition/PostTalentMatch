import React from 'react'
import { Modal, Button, Tag, Space, message, Typography } from 'antd'
import { CopyOutlined, ReloadOutlined } from '@ant-design/icons'
import { BRANCH_CONFIG } from '../utils/constants'

const { Text } = Typography

interface NodeData {
  node_id: string
  title: string
  branch: string
  summary?: string
  detail?: string
  score?: number
  status?: string
}

interface Props {
  visible: boolean
  node: NodeData | null
  onClose: () => void
  onRetry: (nodeId: string) => void
}

const NodeDetailModal: React.FC<Props> = ({ visible, node, onClose, onRetry }) => {
  if (!node) return null

  const branchCfg = BRANCH_CONFIG[node.branch] || { color: '#999', icon: '📌' }

  const handleCopy = () => {
    const text = `【${node.title}】\n${node.summary || ''}\n\n${node.detail ? node.detail.replace(/<[^>]*>/g, '') : ''}`
    navigator.clipboard.writeText(text).then(() => message.success('已复制'))
  }

  return (
    <Modal
      title={
        <Space>
          <span>{node.title}</span>
          <Tag color={branchCfg.color}>{branchCfg.icon} {node.branch}</Tag>
          {node.score !== undefined && (
            <Tag color={node.score >= 80 ? 'success' : node.score >= 60 ? 'warning' : 'error'}>
              {node.score}分
            </Tag>
          )}
        </Space>
      }
      open={visible}
      onCancel={onClose}
      width={700}
      footer={
        <Space>
          <Button icon={<CopyOutlined />} onClick={handleCopy}>复制文本</Button>
          <Button icon={<ReloadOutlined />} onClick={() => { onRetry(node.node_id); onClose() }}>
            重新AI分析
          </Button>
          <Button type="primary" onClick={onClose}>关闭</Button>
        </Space>
      }
    >
      {node.summary && (
        <div style={{ background: '#f5f7fa', padding: 12, borderRadius: 6, marginBottom: 16, color: '#555', fontSize: 13 }}>
          {node.summary}
        </div>
      )}
      {node.detail ? (
        <div
          className="analysis-detail"
          dangerouslySetInnerHTML={{ __html: node.detail }}
          style={{ lineHeight: 1.8, fontSize: 14, maxHeight: 500, overflowY: 'auto' }}
        />
      ) : (
        <Text type="secondary">暂无分析结果</Text>
      )}
    </Modal>
  )
}

export default NodeDetailModal
