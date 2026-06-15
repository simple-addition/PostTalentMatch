import React, { useEffect, useRef } from 'react'

interface TopoNode {
  id: string
  label: string
  category: 'center' | 'up' | 'peer' | 'down' | 'cross'
  status?: string
}

interface Props {
  nodes: TopoNode[]
  highlightNode?: string
  onNodeClick?: (node: TopoNode) => void
}

const CATEGORY_CFG: Record<string, { color: string; radius: number }> = {
  center: { color: '#F56C6C', radius: 18 },
  up: { color: '#E6A23C', radius: 14 },
  peer: { color: '#409EFF', radius: 12 },
  down: { color: '#67C23A', radius: 12 },
  cross: { color: '#9B59B6', radius: 12 },
}

const Topology3D: React.FC<Props> = ({ nodes, highlightNode, onNodeClick }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animRef = useRef(0)
  const rotation = useRef(0)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const resize = () => {
      const rect = canvas.parentElement!.getBoundingClientRect()
      canvas.width = rect.width * window.devicePixelRatio
      canvas.height = rect.height * window.devicePixelRatio
      canvas.style.width = rect.width + 'px'
      canvas.style.height = rect.height + 'px'
    }
    resize()
    window.addEventListener('resize', resize)

    // Layout positions
    const center = { x: 0, y: 0, z: 0 }
    const positions: Record<string, { x: number; y: number; z: number }> = {
      center: center,
    }

    // Up: superiors (upper layer)
    const upNodes = nodes.filter(n => n.category === 'up')
    upNodes.forEach((n, i) => {
      positions[n.id] = { x: -30 + i * 60, y: -80, z: 10 }
    })

    // Peer: same layer (circle)
    const peerNodes = nodes.filter(n => n.category === 'peer')
    peerNodes.forEach((n, i) => {
      const angle = (i / peerNodes.length) * Math.PI * 2
      positions[n.id] = { x: Math.cos(angle) * 90, y: 10, z: Math.sin(angle) * 90 }
    })

    // Down: subordinates (lower layer)
    const downNodes = nodes.filter(n => n.category === 'down')
    downNodes.forEach((n, i) => {
      positions[n.id] = { x: -40 + i * 80, y: 80, z: 5 }
    })

    // Cross: side connections
    const crossNodes = nodes.filter(n => n.category === 'cross')
    crossNodes.forEach((n, i) => {
      positions[n.id] = { x: -100 + i * 50, y: -20, z: 100 }
    })

    let clickTarget: TopoNode | null = null

    const draw = () => {
      rotation.current += 0.003
      const rot = rotation.current
      const dpr = window.devicePixelRatio || 1
      const W = canvas!.width / dpr
      const H = canvas!.height / dpr

      ctx!.clearRect(0, 0, W, H)
      ctx!.fillStyle = '#f8f9fa'
      ctx!.fillRect(0, 0, W, H)

      const cx = W / 2
      const cy = H / 2

      // Project 3D to 2D with rotation
      const project = (p: { x: number; y: number; z: number }) => {
        const cosR = Math.cos(rot)
        const sinR = Math.sin(rot)
        const x2 = p.x * cosR - p.z * sinR
        const z2 = p.x * sinR + p.z * cosR
        const scale = 400 / (400 + z2)
        return { sx: cx + x2 * scale, sy: cy + p.y * scale, scale }
      }

      // Draw connections first
      ctx!.strokeStyle = 'rgba(150,150,150,0.2)'
      ctx!.lineWidth = 1
      const centerProj = project(center)
      for (const node of nodes) {
        if (node.id === 'center') continue
        const pos = positions[node.id]
        if (!pos) continue
        const p = project(pos)
        ctx!.beginPath()
        ctx!.moveTo(centerProj.sx, centerProj.sy)
        ctx!.lineTo(p.sx, p.sy)
        ctx!.stroke()
      }

      // Draw nodes
      const sortedNodes = [...nodes].sort((a, b) => {
        const pa = positions[a.id]
        const pb = positions[b.id]
        if (!pa || !pb) return 0
        return pa.z - pb.z
      })

      for (const node of sortedNodes) {
        const pos = positions[node.id]
        if (!pos) continue
        const p = project(pos)
        const cfg = CATEGORY_CFG[node.category] || CATEGORY_CFG.peer
        const radius = cfg.radius * p.scale
        const isHighlight = node.id === highlightNode

        // Glow for highlight
        if (isHighlight) {
          ctx!.beginPath()
          ctx!.arc(p.sx, p.sy, radius * 1.6, 0, Math.PI * 2)
          ctx!.fillStyle = 'rgba(255, 215, 0, 0.3)'
          ctx!.fill()
        }

        // Node circle
        ctx!.beginPath()
        ctx!.arc(p.sx, p.sy, radius, 0, Math.PI * 2)
        ctx!.fillStyle = cfg.color
        ctx!.globalAlpha = node.status === 'completed' ? 1 : node.status === 'running' ? 0.8 : 0.5
        ctx!.fill()
        ctx!.globalAlpha = 1

        if (isHighlight) {
          ctx!.strokeStyle = '#ffd700'
          ctx!.lineWidth = 3
          ctx!.stroke()
        }

        // Label
        ctx!.fillStyle = '#333'
        ctx!.font = `bold ${10 * p.scale}px sans-serif`
        ctx!.textAlign = 'center'
        ctx!.textBaseline = 'middle'
        ctx!.fillText(node.label, p.sx, p.sy + radius + 12 * p.scale)
      }

      animRef.current = requestAnimationFrame(draw)
    }

    draw()

    canvas.onclick = (e) => {
      const rect = canvas!.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      // Find closest node
      let closest: TopoNode | null = null
      let minDist = 30
      for (const node of nodes) {
        const pos = positions[node.id]
        if (!pos) continue
        const p = project(pos)
        const dist = Math.sqrt((x - p.sx) ** 2 + (y - p.sy) ** 2)
        if (dist < minDist) {
          minDist = dist
          closest = node
        }
      }
      if (closest) onNodeClick?.(closest)
    }

    return () => {
      cancelAnimationFrame(animRef.current)
      window.removeEventListener('resize', resize)
    }
  }, [nodes, highlightNode, onNodeClick])

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100%', height: '100%', cursor: 'pointer', display: 'block' }}
    />
  )
}

export default Topology3D
