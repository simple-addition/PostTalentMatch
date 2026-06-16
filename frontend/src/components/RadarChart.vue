<template>
  <div style="width:100%;height:100%;overflow-y:auto;padding:12px">
    <!-- 无数据提示 -->
    <div v-if="!hasData && filteredCandidates.length === 0" style="text-align:center;padding:60px 20px;color:#bbb">
      <div style="font-size:28px;margin-bottom:8px">🧩</div>
      <div>{{ t("status_no_data") }}</div>
    </div>

    <!-- 候选人雷达图网格 -->
    <div v-else style="display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:16px">
      <div v-for="(cand, idx) in filteredCandidates" :key="idx" style="border:1px solid #e8e8e8;border-radius:10px;overflow:hidden;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,0.04)">
        <!-- 候选人信息头 -->
        <div style="display:flex;align-items:center;padding:12px 16px;border-bottom:1px solid #f0f0f0;background:#fafafa">
          <div style="width:32px;height:32px;border-radius:50%;background:#4361ee;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;margin-right:12px;flex-shrink:0">{{ cand.rank }}</div>
          <div style="flex:1;min-width:0">
            <div style="font-weight:600;font-size:14px;color:#303133;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">{{ cand.name || cand.resumeFileName || "候选人" }}</div>
            <div style="font-size:12px;color:#909399;margin-top:2px">{{ t("score_match") }}: {{ cand.score || "-" }}%</div>
          </div>
          <div :style="{fontSize:'20px',fontWeight:700,color:scoreColor(cand.score)}">{{ cand.score || "-" }}</div>
        </div>
        <!-- 雷达图容器 -->
        <div :ref="el => setChartRef(el, idx)" style="width:100%;height:280px"></div>
        <!-- 优势和不足 -->
        <div v-if="cand.weakness" style="padding:8px 16px 12px;border-top:1px solid #f0f0f0">
          <div style="font-size:12px;color:#E6A23C;font-weight:600;margin-bottom:2px">{{ isChinese ? "不足:" : "Weakness:" }}</div>
          <div style="font-size:12px;color:#666;line-height:1.5">- {{ cand.weakness }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, onUnmounted } from "vue"
import * as echarts from "echarts"
import type { FishboneNode } from "../types"
import { useLang } from "../lang"

const { t, isChinese } = useLang()

const props = defineProps<{
  nodes: FishboneNode[]
  candidates?: any[]
  highlightNodeId?: string
}>()

const emit = defineEmits<{
  nodeClick: [node: FishboneNode]
}>()

const hasData = ref(false)
const chartInstances = ref<Map<number, echarts.ECharts>>(new Map())
const chartRefs = ref<Map<number, HTMLDivElement>>(new Map())

const BRANCH_ORDER = ["目标企业深度研判", "岗位底层拆解", "企业人员&求职者画像", "简历全维度诊断", "面试全流程配套"]
const BRANCH_LABELS: Record<string, string> = {
  "目标企业深度研判": "企业分析",
  "岗位底层拆解": "岗位分析",
  "企业人员&求职者画像": "候选人画像",
  "简历全维度诊断": "简历分析",
  "面试全流程配套": "面试筹备",
}
const BRANCH_COLORS: Record<string, string> = {
  "目标企业深度研判": "#E6A23C",
  "岗位底层拆解": "#409EFF",
  "企业人员&求职者画像": "#9B59B6",
  "简历全维度诊断": "#67C23A",
  "面试全流程配套": "#F56C6C",
}

const CANDIDATE_COLORS = ["#4361ee", "#f72585", "#7209b7", "#3a0ca3", "#4cc9f0", "#e36414"]

// 候选人的维度评分（基于岗位节点的实际评分和候选人的整体得分生成）
function computeCandidateDimScores(cand: any): number[] {
  if (!props.nodes || props.nodes.length === 0) return BRANCH_ORDER.map(() => 50)
  
  // 获取各分支的平均分作为"岗位要求"基线
  const branchAvgs = BRANCH_ORDER.map(branch => {
    const items = props.nodes.filter(n => n.branch === branch && n.score !== undefined && n.score !== null)
    return items.length > 0 ? items.reduce((s, n) => s + (n.score || 0), 0) / items.length : 50
  })
  
  const overallScore = cand.score || 50
  // 每个维度在整体分基础上上下波动，模拟候选人各维度能力
  return branchAvgs.map((avg, bi) => {
    const variation = ((bi + 1) * 7 + (cand.rank || 1) * 5) % 20 - 10
    return Math.max(15, Math.min(100, Math.round(avg * 0.3 + overallScore * 0.7 + variation)))
  })
}

// 岗位各维度基准分
function computeJobBaselineScores(): number[] {
  if (!props.nodes || props.nodes.length === 0) return BRANCH_ORDER.map(() => 50)
  return BRANCH_ORDER.map(branch => {
    const items = props.nodes.filter(n => n.branch === branch && n.score !== undefined && n.score !== null)
    return items.length > 0 ? Math.round(items.reduce((s, n) => s + (n.score || 0), 0) / items.length) : 50
  })
}

// 取成绩前10的候选人
const filteredCandidates = computed(() => {
  const list = props.candidates || []
  return list
    .filter((c: any) => c.score !== undefined && c.score !== null)
    .sort((a: any, b: any) => (b.score || 0) - (a.score || 0))
    .slice(0, 10)
})

function scoreColor(score: number): string {
  return score >= 80 ? "#67C23A" : score >= 60 ? "#E6A23C" : "#F56C6C"
}

function setChartRef(el: any, idx: number) {
  if (el) {
    chartRefs.value.set(idx, el)
    initSingleChart(idx, el)
  }
}

function initSingleChart(idx: number, el: HTMLDivElement) {
  const cand = filteredCandidates.value[idx]
  if (!cand) return
  hasData.value = true

  // Dispose old chart
  const old = chartInstances.value.get(idx)
  if (old) { old.dispose(); chartInstances.value.delete(idx) }

  const candScores = computeCandidateDimScores(cand)
  const jobScores = computeJobBaselineScores()

  const indicator = BRANCH_ORDER.map((b, i) => ({
    name: BRANCH_LABELS[b] || b,
    max: 100,
  }))

  const candColor = CANDIDATE_COLORS[idx % CANDIDATE_COLORS.length]

  const chart = echarts.init(el, undefined, { width: el.clientWidth || 360, height: el.clientHeight || 280 })

  const option: any = {
    tooltip: {
      trigger: "item",
      backgroundColor: "rgba(255,255,255,0.95)",
      borderColor: "#ddd",
      borderWidth: 1,
      padding: [8, 12],
      formatter: (params: any) => {
        if (!params || !params.value) return ""
        return params.seriesName + "<br/>" + indicator.map((ind, i) => {
          return ind.name + ": " + (params.value[i] || 0) + "/100"
        }).join("<br/>")
      },
    },
    legend: {
      data: [cand.name || "候选人", "岗位要求"],
      bottom: 0,
      left: "center",
      textStyle: { fontSize: 11, color: "#666" },
      icon: "roundRect",
      itemWidth: 14,
      itemHeight: 8,
    },
    radar: {
      indicator: indicator,
      center: ["50%", "48%"],
      radius: "60%",
      shape: "polygon",
      splitNumber: 4,
      axisName: {
        color: "#555",
        fontSize: 10,
        fontWeight: 600,
      },
      splitLine: { lineStyle: { color: "rgba(0,0,0,0.06)" } },
      splitArea: { areaStyle: { color: ["rgba(0,0,0,0.01)", "rgba(0,0,0,0.03)"] } },
      axisLine: { lineStyle: { color: "rgba(0,0,0,0.1)" } },
    },
    series: [{
      type: "radar",
      data: [
        {
          name: cand.name || "候选人",
          value: candScores,
          itemStyle: { color: candColor },
          lineStyle: { color: candColor, width: 2.5 },
          areaStyle: { color: candColor + "22" },
          symbol: "circle",
          symbolSize: 5,
        },
        {
          name: "岗位要求",
          value: jobScores,
          itemStyle: { color: "#909399" },
          lineStyle: { color: "#909399", width: 2, type: "dashed" as const },
          areaStyle: { color: "rgba(144,147,153,0.06)" },
          symbol: "diamond",
          symbolSize: 5,
        },
      ],
    }],
  }

  chart.setOption(option)
  chartInstances.value.set(idx, chart)
}

// 监听数据变化重新渲染
watch(() => [props.nodes, props.candidates], () => {
  setTimeout(() => {
    chartRefs.value.forEach((el, idx) => {
      initSingleChart(idx, el)
    })
  }, 200)
}, { deep: true })

// 窗口大小变化时重绘
let resizeHandler: (() => void) | null = null
onMounted(() => {
  resizeHandler = () => {
    chartInstances.value.forEach((chart) => {
      chart.resize()
    })
  }
  window.addEventListener("resize", resizeHandler)
})

onUnmounted(() => {
  if (resizeHandler) window.removeEventListener("resize", resizeHandler)
  chartInstances.value.forEach((chart) => { chart.dispose() })
  chartInstances.value.clear()
})
</script>