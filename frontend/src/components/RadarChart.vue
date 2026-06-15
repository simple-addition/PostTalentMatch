<template>
  <div ref="chartRef" style="width:100%;height:100%;min-height:450px;position:relative">
    <div v-if="!hasData" style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);color:#bbb;text-align:center">
      <div style="font-size:28px;margin-bottom:8px">🧩</div>
      <div>??????...</div>
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * 雷达图 (Radar Chart) - ECharts 实现
 * 5个轴分别代表五大分析维度
 * 每个维度显示该分支下所有子节点的评分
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

const BRANCH_CFG: Record<string, { num: string; label: string; color: string }> = {
  "目标企业深度研判":   { num: "1", label: "企业分析", color: "#E6A23C" },
  "岗位底层拆解":       { num: "2", label: "岗位分析", color: "#409EFF" },
  "简历全维度诊断":     { num: "3", label: "简历分析", color: "#67C23A" },
  "面试全流程配套":     { num: "4", label: "面试筹备", color: "#F56C6C" },
  "企业人员&求职者画像": { num: "5", label: "候选人",   color: "#9B59B6" },
}

const BRANCH_ORDER = ["目标企业深度研判", "岗位底层拆解", "企业人员&求职者画像", "简历全维度诊断", "面试全流程配套"]

function computeBranchStats() {
  if (!props.nodes || props.nodes.length === 0) return null
  hasData.value = true

  // 分支€—子节点组织
  const branchData: Record<string, { scores: number[]; names: string[]; done: number; total: number }> = {}

  for (const branch of BRANCH_ORDER) {
    const items = props.nodes.filter(n => n.branch === branch && !(n as any).parent_id)
    const stats = { scores: [], names: [], done: 0, total: items.length }
    for (const item of items) {
      const cfg = BRANCH_CFG[branch]
      const num = cfg ? cfg.num + "." + (() => {
        const pos: Record<string, string> = { B1:"1",B2:"2",B3:"3",B4:"4", A1:"1",A2:"2",A3:"3",A4:"4", D1:"1",D2:"2",D3:"3",D4:"4",D5:"5", E1:"1",E2:"2",E3:"3", C1:"1",C2:"2" }
        return pos[(item as any).node_id] || ""
      })() : ""
      if (item.score !== undefined && item.score !== null) {
        stats.scores.push(item.score)
      }
      const shortName = (num ? num + " " : "") + (item.title.length > 8 ? item.title.substring(0, 8) + "…" : item.title)
      stats.names.push(shortName)
      if (item.status === "completed") stats.done++
    }
    branchData[branch] = stats
  }

  return branchData
}

function initChart() {
  if (!chartRef.value) return
  const el = chartRef.value
  const width = el.clientWidth || 600
  const height = el.clientHeight || 500

  if (chart) { chart.dispose(); chart = null }

  const stats = computeBranchStats()
  if (!stats) return

  chart = echarts.init(el, undefined, { width, height })

  // 构建雷达图数据
  const indicator = BRANCH_ORDER.map(b => {
    const cfg = BRANCH_CFG[b]
    const s = stats[b]
    return { name: (cfg?.num || "") + ". " + (cfg?.label || b), max: 100 }
  })

  // 主系列：各分支平均分
  const mainSeries = {
    name: "综合评分",
    value: BRANCH_ORDER.map(b => {
      const s = stats[b]
      return s.scores.length > 0 ? Math.round(s.scores.reduce((a, b) => a + b, 0) / s.scores.length) : 0
    }),
    itemStyle: { color: "#4361ee" },
    lineStyle: { color: "#4361ee", width: 3 },
    areaStyle: { color: "rgba(67,97,238,0.15)" },
  }

  // 子节点最高分系列
  const maxSeries = {
    name: "最高分",
    value: BRANCH_ORDER.map(b => {
      const s = stats[b]
      return s.scores.length > 0 ? Math.max(...s.scores) : 0
    }),
    itemStyle: { color: "#52c41a" },
    lineStyle: { color: "#52c41a", width: 2, type: "dashed" as const },
    areaStyle: { color: "rgba(82,196,26,0.08)" },
  }

  // 子节点最低分系列
  const minSeries = {
    name: "最低分",
    value: BRANCH_ORDER.map(b => {
      const s = stats[b]
      return s.scores.length > 0 ? Math.min(...s.scores) : 0
    }),
    itemStyle: { color: "#ff6b6b" },
    lineStyle: { color: "#ff6b6b", width: 2, type: "dashed" as const },
    areaStyle: { color: "rgba(255,107,107,0.05)" },
  }

  const option = {
    title: {
      text: "岗位匹配多维评分 — 雷达图",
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
    },
    legend: {
      data: ["综合评分", "最高分", "最低分"],
      bottom: 45,
      textStyle: { fontSize: 12, color: "#666" },
    },
    radar: {
      indicator: indicator,
      center: ["50%", "52%"],
      radius: "65%",
      shape: "polygon",
      splitNumber: 5,
      axisName: {
        color: "#333",
        fontSize: 11,
        fontWeight: 600,
      },
      splitLine: { lineStyle: { color: "rgba(0,0,0,0.08)" } },
      splitArea: { areaStyle: { color: ["rgba(0,0,0,0.02)", "rgba(0,0,0,0.04)"] } },
      axisLine: { lineStyle: { color: "rgba(0,0,0,0.12)" } },
    },
    series: [
      {
        type: "radar",
        data: [mainSeries, maxSeries, minSeries],
        symbol: "circle",
        symbolSize: 6,
        emphasis: {
          lineStyle: { width: 4 },
        },
      },
    ],
    graphic: [
      {
        type: "group",
        left: "center",
        bottom: 10,
        children: [
          { type: "text", left: "center", top: 0, style: { text: "每个维度显示该分支下所有子节点的平均分、最高分、最低分", fill: "#bbb", fontSize: 10 } },
        ],
      },
    ],
  }

  chart.setOption(option)
}

onMounted(() => { setTimeout(() => initChart(), 300) })

watch(() => props.nodes, () => { setTimeout(() => initChart(), 300) }, { deep: true })

onUnmounted(() => { if (chart) { chart.dispose(); chart = null } })
</script>
