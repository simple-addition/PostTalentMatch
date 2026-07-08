<template>
  <div ref="containerRef" style="width:100%;height:100%;min-height:450px;position:relative;background:#fafbfc;border-radius:8px;overflow:hidden">
    <div v-if="!hasData" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#bbb;text-align:center;z-index:10">
      <div style="font-size:24px;margin-bottom:8px">🐟</div>
      <div>等待分析启动...</div>
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * ============================================================
 * 标准横向鱼骨图 V3 — G6 Graph 自定义鱼骨坐标布局
 * ============================================================
 * 层级结构：
 *   Depth 0: 主轴根节点(招聘岗位)
 *   Depth 1: 5根一级大骨(每根斜向25°附着主脊椎)
 *   Depth 2: 18个二级刺节点(唯一带状态闪烁层)
 *   Depth 3: 三级细分项(随父节点状态动态加载)
 *   Depth 4+: 四级及更深拆解(无限递归下钻)
 *
 * 渲染规则:
 *   初始化: 主脊椎 + 5大骨 + 18个二级节点预位(opacity=0.3灰色)
 *   Running/Completed: 二级节点opacity→100% + 深层子节点加载
 *   闪烁: 仅depth=2的running节点
 *
 * 线条粗细: 主脊椎6px > 一级大骨4px > 二级刺2px > 深层1px
 * 连线样式: 所有连线使用贝塞尔平滑曲线
 * ============================================================
 */
import { ref, onMounted, watch, onUnmounted, nextTick } from "vue"
import G6 from "@antv/g6"
import type { FishboneNode } from "../types"

const props = defineProps<{
  nodes: FishboneNode[]
  highlightNodeId?: string
}>()

const emit = defineEmits<{
  nodeClick: [node: FishboneNode]
}>()

const containerRef = ref<HTMLDivElement>()
const hasData = ref(false)
let graph: G6.Graph | null = null
let blinkTimer: ReturnType<typeof setInterval> | null = null

// ===== 固定全局尺寸&角度常量 =====
// 主轴脊椎
const SPINE_Y_BASE = 260
const SPINE_START = 40
const SPINE_END = 780
const SPINE_LW = 6

// 根节点
const ROOT_W = 160
const ROOT_H = 48

// 5根一级大骨——角度统一±25°
const BONE_ANGLES = [32, -32, 32, -32, 32]
const BONE_LENGTH = 180
const BONE_LW = 4

// 二级18个鱼刺节点
const RIB_OFFSET = 18    // 垂直偏移14px
const RIB_LW = 2

// 深层递归子节点
const DEEPER_OFFSET = 30  // 基础偏移25px

// 分支组件
const BRANCH_ORDER = [
  "岗位底层拆解",
  "目标企业深度研判",
  "企业人员&求职者画像",
  "简历全维度诊断",
  "面试全流程配套",
]
const BRANCH_LABEL: Record<string, string> = {
  "岗位底层拆解": "2.岗位分析",
  "目标企业深度研判": "1.企业分析",
  "企业人员&求职者画像": "5.候选人",
  "简历全维度诊断": "3.简历分析",
  "面试全流程配套": "4.面试筹备",
}
const BRANCH_COLORS: Record<string, string> = {
  "岗位底层拆解": "#409EFF",
  "目标企业深度研判": "#E6A23C",
  "企业人员&求职者画像": "#9B59B6",
  "简历全维度诊断": "#67C23A",
  "面试全流程配套": "#F56C6C",
}
const NODE_ID_NUM: Record<string, string> = {
  A1:"2.1",A2:"2.2",A3:"2.3",A4:"2.4",
  B1:"1.1",B2:"1.2",B3:"1.3",B4:"1.4",
  C1:"5.1",C2:"5.2",
  D1:"3.1",D2:"3.2",D3:"3.3",D4:"3.4",D5:"3.5",
  E1:"4.1",E2:"4.2",E3:"4.3",
}

let nodeDataMap: Record<string, FishboneNode> = {}
let childrenMap: Record<string, FishboneNode[]> = {}

function rad(d: number): number { return d * Math.PI / 180 }

function getBoneX(bi: number): number {
  return SPINE_END - 30 - ((SPINE_END - 30 - SPINE_START) / 6) * (bi + 1)
}

// ===== 构建鱼骨数据 =====
function buildFishBoneData() {
  const nodes: any[] = []
  const edges: any[] = []
  nodeDataMap = {}
  childrenMap = {}

  if (!props.nodes || props.nodes.length === 0) return { nodes, edges }
  hasData.value = true

  // Step 0: 构建索引
  for (const n of props.nodes) {
    nodeDataMap[n.id] = n
    const nd = n as any
    if (nd.node_id) nodeDataMap[nd.node_id] = n
    const pid = nd.parent_id
    if (pid) {
      if (!childrenMap[pid]) childrenMap[pid] = []
      childrenMap[pid].push(n)
    }
  }

  // 找出18个主节点（无 parent_id）
  const mainNodes: FishboneNode[] = []
  for (const n of props.nodes) {
    if (!(n as any).parent_id) mainNodes.push(n)
  }

  const branchMap: Record<string, FishboneNode[]> = {}
  for (const n of mainNodes) {
    const b = (n as any).branch || n.category || "其他"
    if (!branchMap[b]) branchMap[b] = []
    branchMap[b].push(n)
  }

  // ===== Depth 0: 主脊椎 + 根节点 =====
  nodes.push(
    { id: "sp-s", x: SPINE_START, y: SPINE_Y_BASE, style: { opacity: 0 }, type: "circle", size: 1 },
    { id: "sp-e", x: SPINE_END - 30, y: SPINE_Y_BASE, style: { opacity: 0 }, type: "circle", size: 1 },
  )
  edges.push({
    id: "spine",
    source: "sp-s", target: "sp-e",
    style: {
      stroke: "#37474f", lineWidth: SPINE_LW, lineAppendWidth: 10, endArrow: false,
      strokeOpacity: 0.85,
    },
  })
  nodes.push({
    id: "root", x: SPINE_END, y: SPINE_Y_BASE,
    label: "招聘岗位分析", type: "rect",
    size: [ROOT_W, ROOT_H],
    style: {
      fill: "#1a237e", stroke: "#283593", lineWidth: 4, radius: 6,
      shadowBlur: 15, shadowColor: "rgba(26,35,126,0.4)",
    },
    labelCfg: { style: { fill: "#fff", fontSize: 14, fontWeight: "bold" } },
  })

  // ===== Depth 1: 5根一级大骨 =====
  for (let bi = 0; bi < BRANCH_ORDER.length; bi++) {
    const branch = BRANCH_ORDER[bi]
    const bLabel = BRANCH_LABEL[branch] || branch
    const bColor = BRANCH_COLORS[branch] || "#78909c"
    const ix = getBoneX(bi)
    const angleDeg = BONE_ANGLES[bi]
    const angleRad = rad(angleDeg)

    // 大骨终点
    const ex = ix - BONE_LENGTH * Math.cos(angleRad)
    const ey = SPINE_Y_BASE - BONE_LENGTH * Math.sin(angleRad)

    const boneId = "bone-" + branch
    nodes.push({
      id: boneId, x: ex, y: ey,
      label: bLabel, type: "rect",
      size: [110, 28],
      style: { fill: "#eee", stroke: bColor, lineWidth: 3, radius: 4, fillOpacity: 0.5 },
      labelCfg: { style: { fontSize: 10, fontWeight: 600, fill: "#999" } },
      _isBone: true, _depth: 1, _branch: branch,
    })

    // 大骨连线（贝塞尔曲线）
    nodes.push({ id: "bs-" + branch, x: ix, y: SPINE_Y_BASE, style: { opacity: 0 }, type: "circle", size: 1 })
    edges.push({
      id: "eb-" + branch,
      source: "bs-" + branch, target: boneId,
      style: {
        stroke: bColor, lineWidth: BONE_LW, lineAppendWidth: 8,
        endArrow: { path: G6.Arrow.triangle(8, 10, 0), fill: bColor },
        opacity: 0.6,
      },
    })

    // ===== Depth 2: 18个二级鱼刺节点 =====
    const items = branchMap[branch] || []
    for (let ni = 0; ni < items.length; ni++) {
      const item = items[ni]
      const nd = item as any
      const nid = nd.node_id || item.id
      const st = item.status || "pending"
      const isRun = st === "running"
      const isDone = st === "completed"
      const isPend = st === "pending"
      const nodeNum = NODE_ID_NUM[nid] || ""

      // 沿大骨方向均匀分布
      const count = items.length
      const t = (ni + 0.5) / count
      const bx = ix - (ix - ex) * t
      const by = SPINE_Y_BASE - (SPINE_Y_BASE - ey) * t

      // 垂直偏移14px
      const perpAngle = angleRad + Math.PI / 2
      const ppX = Math.cos(perpAngle) * RIB_OFFSET * (angleDeg > 0 ? -1 : 1)
      const ppY = Math.sin(perpAngle) * RIB_OFFSET * (angleDeg > 0 ? -1 : 1)
      const nx = bx + ppX
      const ny = by + ppY

      // 状态色
      let fill = "#fafafa"
      let stroke = "#d9d9d9"
      let txtColor = "#999"
      let nodeOpacity = 0.3  // pending默认低透明度预位
      if (isDone) { fill = "#e8f5e9"; stroke = "#43a047"; txtColor = "#1b5e20"; nodeOpacity = 1 }
      else if (isRun) { fill = "#fff8e1"; stroke = "#f9a825"; txtColor = "#e65100"; nodeOpacity = 1 }

      const title = item.title || ""
      const shortTitle = title.length > 10 ? title.substring(0, 10) + "…" : title
      const label = nodeNum ? nodeNum + " " + shortTitle : shortTitle

      nodes.push({
        id: item.id, x: nx, y: ny,
        label, type: "rect",
        size: [100, 22],
        style: {
          fill, stroke, lineWidth: isRun ? 3 : 2, radius: 2,
          opacity: nodeOpacity, fillOpacity: nodeOpacity,
          cursor: "pointer",
          shadowBlur: isRun ? 8 : 0,
          shadowColor: isRun ? "rgba(249,168,37,0.5)" : "transparent",
        },
        labelCfg: { style: { fontSize: 9, fontWeight: isDone ? 500 : 400, fill: txtColor, opacity: nodeOpacity } },
        _nodeId: nid, _nodeNum: nodeNum, _status: st, _depth: 2,
        _hasDetail: true, _branch: branch,
      })

      // 连线: 贝塞尔曲线
      nodes.push({ id: "mp-" + item.id, x: bx, y: by, style: { opacity: 0 }, type: "circle", size: 1 })
      edges.push({
        id: "er-" + item.id,
        source: "mp-" + item.id, target: item.id,
        style: {
          stroke, lineWidth: RIB_LW, lineAppendWidth: 6,
          strokeOpacity: nodeOpacity * 0.7,
        },
      })

      // ===== Depth 3+: 递归加载深层子节点 =====
      // 仅当二级节点running/completed时才加载深层
      if (!isPend) {
        const level3Children = childrenMap[item.id] || []
        if (level3Children.length > 0) {
          const deeperNodes = buildRecursive(
            item.id, nx, ny,
            angleDeg + (angleDeg > 0 ? -15 : 15),
            3,
            angleDeg > 0 ? 1 : -1,
            DEEPER_OFFSET,
            isDone  // 完成节点显示深层
          )
          for (const dn of deeperNodes) {
            if (dn.type === "node") {
              if (!nodes.find((n: any) => n.id === dn.id)) nodes.push(dn.data)
            } else if (dn.type === "edge") {
              edges.push(dn.data)
            }
          }
        }
      }
    }
  }

  return { nodes, edges }
}

// ===== 递归构建深层节点（无限深度） =====
function buildRecursive(
  parentId: string, baseX: number, baseY: number,
  angle: number, depth: number, side: number, offset: number,
  visible: boolean
): Array<{ type: string; data: any }> {
  const result: Array<{ type: string; data: any }> = []
  const children = childrenMap[parentId] || []
  if (children.length === 0) return result

  const pAngleRad = rad(angle)
  const perpAngle = pAngleRad + Math.PI / 2 * side

  for (let ci = 0; ci < children.length; ci++) {
    const child = children[ci]
    const st = child.status || "pending"
    const isRun = st === "running"
    const isDone = st === "completed"

    // 位置计算
    const mult = Math.floor(ci / 2) + 1
    const sideSign = ci % 2 === 0 ? 1 : -1
    const nx = baseX + Math.cos(perpAngle) * offset * mult * sideSign
    const ny = baseY + Math.sin(perpAngle) * offset * mult * sideSign

    // 节点尺寸
    const w = Math.max(100, 120 - 12 * depth)
    const h = Math.max(20, 28 - 3 * depth)
    const fs = Math.max(10, 13 - 1 * depth)

    const nodeId = (child as any).node_id || child.id
    const nodeNum = NODE_ID_NUM[nodeId] || ""
    const title = child.title || ""
    const shortTitle = title.length > Math.max(4, 10 - depth) ? title.substring(0, Math.max(4, 10 - depth)) + "…" : title
    const labelText = nodeNum ? nodeNum + " " + shortTitle : shortTitle

    // 状态色
    let fill = "#fafafa"
    let stroke = "#d9d9d9"
    let txtColor = "#999"
    let op = visible ? 0.9 : 0.3
    if (isDone) { fill = "#e8f5e9"; stroke = "#43a047"; txtColor = "#1b5e20"; op = 1 }
    else if (isRun) { fill = "#fff8e1"; stroke = "#f9a825"; txtColor = "#e65100"; op = 1 }

    // Edge: 贝塞尔曲线
    // 使用贝塞尔曲线代替直线
    const midX = (baseX + nx) / 2 - 15
    const midY = (baseY + ny) / 2 - 10

    const edgeId = "edeep-" + child.id
    result.push({
      type: "node",
      data: { id: "mid-" + child.id, x: baseX, y: baseY, style: { opacity: 0 }, type: "circle", size: 1 },
    })
    result.push({
      type: "node",
      data: { id: "ctl-" + child.id, x: midX, y: midY, style: { opacity: 0 }, type: "circle", size: 1 },
    })
    result.push({
      type: "edge",
      data: {
        id: edgeId,
        source: "mid-" + child.id,
        target: child.id,
        style: {
          stroke: isDone ? "#43a047" : isRun ? "#f9a825" : "#d9d9d9",
          lineWidth: Math.max(1, 4 - depth),
          strokeOpacity: op * 0.6,
          curveOffset: depth % 2 === 0 ? 10 : -10,
        },
      },
    })

    // Node
    result.push({
      type: "node",
      data: {
        id: child.id, x: nx, y: ny,
        label: labelText, type: "rect",
        size: [w, h],
        style: {
          fill, stroke, lineWidth: Math.max(1, 4 - depth), radius: 2,
          opacity: op, fillOpacity: op,
          cursor: "pointer",
        },
        labelCfg: { style: { fontSize: fs, fontWeight: isDone ? 500 : 400, fill: txtColor, opacity: op } },
        _nodeId: nodeId, _nodeNum: nodeNum, _status: st, _depth: depth,
        _hasDetail: true, _branch: (child as any).branch || "",
      },
    })

    // 递归下钻 - 无限深度
    const grandChildren = childrenMap[child.id] || []
    if (grandChildren.length > 0) {
      const subResult = buildRecursive(
        child.id, nx, ny,
        angle + (side * 10),
        depth + 1,
        side * -1,
        Math.max(15, offset - 5),
        visible && (isDone || isRun)
      )
      for (const sr of subResult) {
        result.push(sr)
      }
    }
  }
  return result
}

// ===== G6 渲染 =====
function initChart() {
  if (!containerRef.value) return
  const container = containerRef.value
  const width = container.clientWidth || 900
  const height = container.clientHeight || 500

  if (graph) { graph.destroy(); graph = null }

  const data = buildFishBoneData()
  if (!data || data.nodes.length === 0) return

  graph = new G6.Graph({
    container, width, height,
    modes: { default: ["drag-canvas", "zoom-canvas"] },
    defaultEdge: { style: { stroke: "#b0b0b0", lineWidth: 1.5 } },
    fitView: true, fitViewPadding: [30, 30, 30, 30], animate: false,
  })

  graph.data(data)
  graph.render()
  graph.fitView(true)

  // 点击事件
  graph.on("node:click", (evt: any) => {
    const item = evt.item
    if (!item) return
    const m = item.getModel()
    if (!m._hasDetail || m.id === "root" || m.id?.startsWith("sp-") || m.id?.startsWith("bone-") || m.id?.startsWith("bs-") || m.id?.startsWith("mp-") || m.id?.startsWith("mid-") || m.id?.startsWith("ctl-") || m._isBone) return

    const nid = m._nodeId || m.id
    const nodeData = nodeDataMap[nid]
    // 查找子数据
    const subTopics: any[] = []
    if (nodeData && childrenMap[nodeData.id]) {
      for (const c of childrenMap[nodeData.id]) {
        subTopics.push({ title: c.title, detail: c.detail, score: c.score })
      }
    }
    if (nodeData) {
      emit("nodeClick", {
        id: nodeData.id,
        title: (m._nodeNum || "") + " " + nodeData.title,
        branch: m._branch || "",
        summary: nodeData.summary || "",
        category: nodeData.category || "",
        detail: nodeData.detail,
        score: nodeData.score,
        status: nodeData.status,
        citations: (nodeData as any).citations || [],
        subTopics,
      })
    }
  })

  // 高亮监听
  watch(() => props.highlightNodeId, (nid) => {
    if (!graph || !nid) return
    graph.getNodes().forEach((node: any) => {
      const m = node.getModel()
      if (m.id === nid) {
        graph.updateItem(node, {
          style: { stroke: "#1565c0", lineWidth: 3, shadowColor: "rgba(21,101,192,0.5)", shadowBlur: 10, fill: "#e3f2fd" },
        })
      }
    })
  }, { immediate: false })

  // 闪烁 - 仅 depth=2
  if (blinkTimer) clearInterval(blinkTimer)
  blinkTimer = setInterval(() => {
    if (!graph) return
    graph.getNodes().forEach((node: any) => {
      const m = node.getModel()
      if (m._depth === 2 && m._status === "running") {
        const cur = node.getModel().style
        graph.updateItem(node, { style: { fill: cur?.fill === "#fff8e1" ? "#ffecb3" : "#fff8e1" } })
      }
    })
  }, 600)
}

onMounted(() => { nextTick(() => setTimeout(() => initChart(), 300)) })
watch(() => props.nodes, () => { nextTick(() => setTimeout(() => initChart(), 300)) }, { deep: true })
onUnmounted(() => {
  if (blinkTimer) clearInterval(blinkTimer)
  if (graph) { graph.destroy(); graph = null }
})
</script>
