<template>
  <div ref="chartRef" style="width:100%;height:100%;min-height:450px;position:relative">
    <div v-if="!hasData" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#bbb;text-align:center">
      <div style="font-size:28px;margin-bottom:8px">🎯</div>
      <div>等待分析数据...</div>
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * 旭日图 (Sunburst Chart) - ECharts 实现
 * 层级结构: 中心(招聘岗位分析) → 第一环(1.~5.分支) → 第二环(1.1,1.2…子节点) → 第三环+(1.1.1…细分维度)
 * 配色: 已完成=绿色系渐变, 运行中=黄色, 待处理=灰色
 * 交互: 点击扇形区弹出对应节点详情
 */
import { ref, onMounted, watch, onUnmounted } from "vue"
import * as echarts from "echarts"
import type { FishboneNode } from "../types"

const props = defineProps<{
  nodes: FishboneNode[]
  highlightNodeId?: string
}>()

const emit = defineEmits<{
  nodeClick: [node: FishboneNode]
}>()

const chartRef = ref<HTMLDivElement>()
const hasData = ref(false)
let chart: echarts.ECharts | null = null

// 分支配置
const BRANCH_CFG: Record<string, { num: string; label: string }> = {
  "目标企业深度研判":   { num: "1", label: "企业分析" },
  "岗位底层拆解":       { num: "2", label: "岗位分析" },
  "简历全维度诊断":     { num: "3", label: "简历分析" },
  "面试全流程配套":     { num: "4", label: "面试筹备" },
  "企业人员&求职者画像": { num: "5", label: "候选人" },
}
const BRANCH_ORDER = ["目标企业深度研判", "岗位底层拆解", "企业人员&求职者画像", "简历全维度诊断", "面试全流程配套"]

/** 从 node_id 推断该节点在所属分支内的序号 */
const NODE_POS: Record<string, string> = {
  B1:"1",B2:"2",B3:"3",B4:"4",
  A1:"1",A2:"2",A3:"3",A4:"4",
  D1:"1",D2:"2",D3:"3",D4:"4",D5:"5",
  E1:"1",E2:"2",E3:"3",
  C1:"1",C2:"2",
}

function computeNumber(nodeId: string, branch: string): string {
  const cfg = BRANCH_CFG[branch]
  if (!cfg) return nodeId || ""
  if (nodeId && nodeId.includes("-")) {
    const parts = nodeId.split("-")
    const pNum = NODE_POS[parts[0]] || ""
    const subIdx = parts.slice(1).join(".")
    return cfg.num + "." + pNum + "." + subIdx
  }
  return cfg.num + "." + (NODE_POS[nodeId] || "")
}

/** 构建 ECharts 旭日图数据集 */
function buildSunburstData() {
  if (!props.nodes || props.nodes.length === 0) return null
  hasData.value = true

  // parent_id → children
  const childrenMap: Record<string, FishboneNode[]> = {}
  for (const n of props.nodes) {
    const pid = (n as any).parent_id
    if (pid) {
      if (!childrenMap[pid]) childrenMap[pid] = []
      childrenMap[pid].push(n)
    }
  }

  // 分组顶级节点
  const branchMap: Record<string, FishboneNode[]> = {}
  for (const n of props.nodes) {
    if ((n as any).parent_id) continue
    const key = n.branch || n.category || "其他"
    if (!branchMap[key]) branchMap[key] = []
    branchMap[key].push(n)
  }

  // 递归构建子节点
  function buildChildren(items: FishboneNode[], level: number): any[] {
    if (level > 5 || !items) return []
    return items.map((item) => {
      const subItems = childrenMap[item.id] || []
      const st = item.status || "pending"
      const isDone = st === "completed"
      const isRun = st === "running"
      const nodeNum = (item as any).nodeNumber || computeNumber((item as any).node_id || item.id, item.branch || "")
      const name = nodeNum + " " + (item.title.length > 15 ? item.title.substring(0, 15) + "…" : item.title)
      const score = item.score || 50

      // 颜色：已完成→绿色渐变，运行中→黄色，待处理→灰色
      let color = "#d9d9d9"
      let borderColor = "#bfbfbf"
      if (isDone) {
        // 基于评分渐变：50分→浅绿, 100分→深绿
        const g = Math.round(180 + (score / 100) * 75)
        color = `rgb(220, ${Math.min(g, 255)}, 220)`
        borderColor = score >= 80 ? "#389e0d" : score >= 60 ? "#d4b106" : "#bfbfbf"
      } else if (isRun) {
        color = "#fff8e1"
        borderColor = "#f9a825"
      }

      return {
        name: name,
        value: isDone ? score + 10 : (isRun ? 30 : 20),
        itemStyle: { color, borderColor, borderWidth: isRun ? 3 : 1.5, borderRadius: 2 },
        _raw: { id: item.id, title: (item as any).displayTitle || (nodeNum + " " + item.title), branch: item.branch, category: item.category, summary: item.summary, detail: item.detail, score: item.score, status: st, citations: (item as any).citations || [] },
        children: subItems.length > 0 ? buildChildren(subItems, level + 1) : undefined,
      }
    })
  }

  // 构建分支节点（第一环）
  const branchNodes: any[] = []
  for (const branch of BRANCH_ORDER) {
    const items = branchMap[branch]
    if (!items || items.length === 0) continue
    const cfg = BRANCH_CFG[branch]
    if (!cfg) continue

    const children = buildChildren(items, 1)
    const allDone = items.every((n: FishboneNode) => n.status === "completed")
    const hasRun = items.some((n: FishboneNode) => n.status === "running")

    branchNodes.push({
      name: cfg.num + ". " + cfg.label,
      // 分支总面积 = 子节点分数之和
      value: children.reduce((s: number, c: any) => s + (c.value || 20), 0) / Math.max(1, children.length),
      itemStyle: {
        color: allDone ? "#e6f7e6" : hasRun ? "#fff8e1" : "#f0f0f0",
        borderColor: cfg.num === "1" ? "#E6A23C" : cfg.num === "2" ? "#409EFF" : cfg.num === "3" ? "#67C23A" : cfg.num === "4" ? "#F56C6C" : "#9B59B6",
        borderWidth: 2,
      },
      children: children,
    })
  }

  return {
    name: "招聘岗位分析",
    // 根节点值 = 各分支平均值
    value: branchNodes.reduce((s: number, b: any) => s + (b.value || 50), 0) / Math.max(1, branchNodes.length),
    itemStyle: { color: "#1a237e", borderColor: "#283593", borderWidth: 3, borderRadius: 4 },
    children: branchNodes,
  }
}

function initChart() {
  if (!chartRef.value) return
  const el = chartRef.value
  const width = el.clientWidth || 600
  const height = el.clientHeight || 500

  if (chart) { chart.dispose(); chart = null }

  const data = buildSunburstData()
  if (!data) return

  chart = echarts.init(el, undefined, { width, height })

  const option = {
    title: {
      text: "岗位匹配多维分析 — 旭日图",
      left: "center",
      top: 8,
      textStyle: { fontSize: 14, fontWeight: 600, color: "#333" },
    },
    tooltip: {
      trigger: "item",
      backgroundColor: "rgba(255,255,255,0.95)",
      borderColor: "#ddd",
      borderWidth: 1,
      padding: [10, 14],
      formatter: function (params: any) {
        if (!params) return ""
        const name = params.name || ""
        const value = params.value || ""
        const pct = params.percent ? params.percent.toFixed(1) + "%" : ""
        return `<div style="font-weight:600;font-size:14px;margin-bottom:4px">${name}</div>
                <div style="font-size:12px;color:#666">面积占比: ${pct}</div>`
      },
    },
    series: [{
      type: "sunburst",
      data: [data],
      radius: ["8%", "92%"],
      center: ["50%", "52%"],
      sort: "asc",
      emphasis: { focus: "ancestor" },
      nodeClick: false, // 手动控制点击
      levels: [
        // 中心圆 (Level 0)
        {
          r0: "0%",
          r: "12%",
          label: { rotate: 0, fontSize: 10, color: "#fff", fontWeight: "bold" },
          itemStyle: { borderWidth: 2 },
        },
        // 分支环 (Level 1)
        {
          r0: "12%",
          r: "30%",
          label: { rotate: 0, fontSize: 11, color: "#333", fontWeight: 600, position: "outside" },
          itemStyle: { borderWidth: 2 },
        },
        // 子节点环 (Level 2)
        {
          r0: "30%",
          r: "55%",
          label: { rotate: "tangential", fontSize: 9, color: "#555" },
          itemStyle: { borderWidth: 1.5 },
        },
        // 细分维度环 (Level 3+)
        {
          r0: "55%",
          r: "75%",
          label: { rotate: "tangential", fontSize: 8, color: "#777" },
          itemStyle: { borderWidth: 1 },
        },
        // 最外环
        {
          r0: "75%",
          r: "88%",
          label: { rotate: "tangential", fontSize: 7, color: "#999" },
          itemStyle: { borderWidth: 0.5 },
        },
      ],
      label: {
        rotate: "radial",
        showMinAngle: 10,
        color: "#333",
        fontSize: 10,
        fontFamily: "PingFang SC, Microsoft YaHei, sans-serif",
      },
    }],
    // 图例
    graphic: [
      {
        type: "group",
        left: "center",
        bottom: 8,
        children: [
          { type: "text", left: "center", top: 0, style: { text: "颜色说明：■ 已完成(绿色)  ■ 分析中(黄色)  ■ 待处理(灰色)", fill: "#999", fontSize: 11 } },
          { type: "text", left: "center", top: 16, style: { text: "扇区大小反映匹配评分 | 点击任意扇区查看详情", fill: "#bbb", fontSize: 10 } },
        ],
      },
    ],
  }

  chart.setOption(option)

  // 点击事件
  chart.on("click", (params: any) => {
    if (!params || !params.data || !params.data._raw) return
    const raw = params.data._raw
    emit("nodeClick", {
      id: raw.id,
      title: raw.title,
      branch: raw.branch || "",
      summary: raw.summary || "",
      category: raw.category || "",
      detail: raw.detail,
      score: raw.score,
      status: raw.status,
      citations: raw.citations || [],
    })
  })
}

onMounted(() => { setTimeout(() => initChart(), 300) })

watch(() => props.nodes, () => { setTimeout(() => initChart(), 300) }, { deep: true })

onUnmounted(() => { if (chart) { chart.dispose(); chart = null } })
</script>