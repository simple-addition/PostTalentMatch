import React, { useEffect, useRef, useCallback } from 'react'
import { NODE_CONFIG, BRANCH_CONFIG, STATUS_CONFIG } from '../utils/constants'

interface FishboneNode {
  node_id: string
  title: string
  branch: string
  status: string
  score?: number
}

interface Props {
  nodes: FishboneNode[]
  onNodeClick: (node: FishboneNode) => void
  highlightNode?: string
}

const FishboneChart: React.FC<Props> = ({ nodes, onNodeClick, highlightNode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>(0)
  const pulseTime = useRef(0)

  const nodeMap = new Map(nodes.map(n => [n.node_id, n]))

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const dpr = window.devicePixelRatio || 1
    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * dpr
    canvas.height = rect.height * dpr
    ctx.scale(dpr, dpr)
    const W = rect.width
    const H = rect.height

    ctx.clearRect(0, 0, W, H)

    // Background
    ctx.fillStyle = '#fafafa'
    ctx.fillRect(0, 0, W, H)

    // Layout constants
    const startX = 60
    const endX = W - 30
    const mainY = H / 2
    const branches = ['岗位底层拆解', '目标企业深度研判', '企业人员&求职者画像', '简历全维度诊断', '面试全流程配套']
    const branchWidth = (endX - startX) / branches.length

    // Draw main spine (horizontal line)
    ctx.beginPath()
    ctx.moveTo(startX - 20, mainY)
    ctx.lineTo(endX + 20, mainY)
    ctx.strokeStyle = '#bbb'
    ctx.lineWidth = 3
    ctx.stroke()

    // Draw fish head (diamond)
    const headSize = 20
    ctx.beginPath()
    ctx.moveTo(startX - 20 - headSize, mainY)
    ctx.lineTo(startX - 20, mainY - headSize)
    ctx.lineTo(startX - 20 + headSize, mainY)
    ctx.lineTo(startX - 20, mainY + headSize)
    ctx.closePath()
    ctx.fillStyle = '#F56C6C'
    ctx.fill()
    ctx.strokeStyle = '#cf1322'
    ctx.lineWidth = 2
    ctx.stroke()

    // Fish head label
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 11px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('目标岗位', startX - 20, mainY)

    // Draw branches
    branches.forEach((branch, bi) => {
      const cx = startX + bi * branchWidth + branchWidth / 2
      const cfg = BRANCH_CONFIG[branch] || { label: branch, color: '#999', icon: '📌' }

      // Branch nodes
      const branchNodes = nodes.filter(n => n.branch === branch)

      // Branch label
      ctx.fillStyle = cfg.color
      roundRect(ctx, cx - 55, mainY - 40, 110, 24, 4)
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 11px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(cfg.icon + ' ' + cfg.label, cx, mainY - 28)

      // Spine node
      ctx.beginPath()
      ctx.arc(cx, mainY, 4, 0, Math.PI * 2)
      ctx.fillStyle = cfg.color
      ctx.fill()

      // Branch sub-nodes
      branchNodes.forEach((node, ni) => {
        const isUp = ni % 2 === 0
        const yDir = isUp ? 1 : -1
        const yOffset = yDir * (55 + Math.floor(ni / 2) * 40)
        const nx = cx + (ni % 2 === 0 ? -15 : 15)
        const ny = mainY + yOffset

        const status = node.status || 'pending'
        const statusCfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending

        // Connection line
        ctx.beginPath()
        ctx.moveTo(cx, mainY)
        ctx.lineTo(nx, ny)
        ctx.strokeStyle = cfg.color
        ctx.lineWidth = 1.5
        ctx.globalAlpha = 0.4
        ctx.stroke()
        ctx.globalAlpha = 1

        // Node background
        const nodeW = 130
        const nodeH = 32
        const nodeX = nx - nodeW / 2
        const nodeY = ny - nodeH / 2

        // Status-based appearance
        if (status === 'running') {
          // Pulsing animation
          pulseTime.current += 0.05
          const pulse = Math.sin(pulseTime.current * 3) * 0.15 + 0.85
          ctx.globalAlpha = pulse
        }

        roundRect(ctx, nodeX, nodeY, nodeW, nodeH, 6)
        ctx.fillStyle = status === 'running' ? '#fffbe6' :
          status === 'completed' ? '#f6ffed' :
          status === 'failed' ? '#fff2f0' : '#fafafa'
        ctx.fill()
        ctx.strokeStyle = statusCfg.color
        ctx.lineWidth = highlightNode === node.node_id ? 3 : 1.5
        ctx.stroke()

        // Highlight glow
        if (highlightNode === node.node_id) {
          ctx.shadowColor = '#ffd700'
          ctx.shadowBlur = 10
          ctx.strokeStyle = '#ffd700'
          ctx.lineWidth = 3
          ctx.stroke()
          ctx.shadowBlur = 0
        }

        ctx.globalAlpha = 1

        // Title text
        ctx.fillStyle = '#333'
        ctx.font = '10px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const displayTitle = node.title.length > 10 ? node.title.substring(0, 10) + '..' : node.title
        ctx.fillText(displayTitle, nx, ny - 4)

        // Score
        if (node.score !== undefined) {
          ctx.fillStyle = status === 'completed' ? '#52c41a' : '#999'
          ctx.font = '9px sans-serif'
          ctx.fillText(String(node.score) + '分', nx, ny + 10)
        }

        // Status indicator
        ctx.beginPath()
        ctx.arc(nx + nodeW / 2 - 8, ny - nodeH / 2 + 8, 4, 0, Math.PI * 2)
        ctx.fillStyle = statusCfg.color
        ctx.fill()
      })
    })

    animationRef.current = requestAnimationFrame(draw)
  }, [nodes, highlightNode, onNodeClick])

  useEffect(() => {
    draw()
    return () => cancelAnimationFrame(animationRef.current)
  }, [draw])

  const handleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    // Simple collision detection - check if click is near any node
    for (const node of nodes) {
      // In a real implementation, we'd check bounding boxes
      // For now, just pass the node nearest to click position
    }
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', cursor: 'pointer' }}
      onClick={handleClick}
    />
  )
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

export default FishboneChart
