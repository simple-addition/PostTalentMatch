<template>
  <div style="display:flex;flex-direction:column;height:100%">
    <!-- 进度条-->
    <div style="padding:12px 16px 0">
      <el-progress :percentage="pct" :stroke-width="14" :color="progressColor" :format="progressFormat" />
      <div v-if="taskStatus?.status_msg" style="font-size:12px;color:#909399;margin-top:4px;text-align:center">{{ taskStatus.status_msg }}</div>
      <div v-if="showLogs.length > 0" style="margin-top:4px">
        <el-tag v-for="(log, i) in showLogs" :key="i" size="small" style="margin-right:4px;margin-bottom:2px">{{ log }}</el-tag>
      </div>
    </div>

    <!-- 视图切换 -->
    <div style="display:flex;gap:8px;padding:8px 16px">
      <el-radio-group v-model="viewMode" size="small">
        <el-radio-button value="radar">🧩 {{ t('chart_radar') }}</el-radio-button>
        <el-radio-button value="fishbone">🌳 {{ t('chart_mindmap') }}</el-radio-button>
        <el-radio-button value="3d">🌐 {{ t('chart_3d') }}</el-radio-button>
      </el-radio-group>
    </div>

    <!-- 雷达图(默认) -->
    <div v-show="viewMode === 'radar'" style="flex:1;min-height:0">
      <RadarChart ref="radarRef" :nodes="analysisNodes" :candidates="candidateList" @nodeClick="onNodeClick" />
    </div>
    <!-- 思维导图 -->
    <div v-show="viewMode === 'fishbone'" style="flex:1;min-height:0">
      <FishboneChart ref="fishboneRef" :nodes="analysisNodes" :highlightNodeId="highlightId" @nodeClick="onNodeClick" />
    </div>

    <!-- 3D拓扑 -->
    <div v-show="viewMode === '3d'" style="flex:1;min-height:0">
      <Network3D ref="network3dRef" :nodes="topologyNodes" :candidates="candidateList" :highlightNodeId="highlightId" :visible="viewMode === '3d'" @nodeClick="onTopologyClick" />
    </div>

    <!-- 节点详情弹窗 -->
    <el-drawer v-model="drawerVisible" :title="selectedTitle" size="420" direction="ltr">
      <template v-if="selectedNode">
        <div style="padding:0 8px">
          <div style="font-size:12px;color:#999;margin-bottom:8px">
            分类: {{ selectedNode.category }} | 分支: {{ selectedNode.branch }} | 状态 {{ statusText(selectedNode.status) }}
          </div>
          <el-divider />
          <div v-if="selectedNode.summary" class="analysis-detail">
            <h4>摘要</h4>
            <p>{{ selectedNode.summary }}</p>
          </div>
          <div v-if="selectedNode.detail && selectedNode.detail !== selectedNode.summary" class="analysis-detail">
            <h4>详细分析</h4>
            <div v-html="selectedNode.detail"></div>
          </div>
          <div v-if="selectedNode.score !== undefined && selectedNode.score !== null" style="margin-top:12px">
            <el-tag :type="selectedNode.score >= 80 ? 'success' : selectedNode.score >= 60 ? 'warning' : 'danger'">
              评分: {{ selectedNode.score }}/100
            </el-tag>
          </div>
          <div v-if="selectedNode.citations && selectedNode.citations.length > 0" style="margin-top:12px">
            <h4 style="font-size:13px;color:#666">参考资料</h4>
            <div v-for="(cit, i) in selectedNode.citations" :key="i" style="font-size:12px;margin:4px 0">
              <a :href="cit.url || cit" target="_blank" style="color:#409EFF">[来源{{i+1}}] {{ cit.title || cit.url || cit }}</a>
            </div>
          </div>
          <div style="margin-top:16px">
            <el-button size="small" @click="handleRecalculate" :disabled="!selectedNode.id">🔄 重新分析此节点</el-button>
          </div>
        </div>
      </template>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue"
import { useLang } from "../lang"
import { ElMessage } from "element-plus"
import FishboneChart from "./FishboneChart.vue"
import RadarChart from "./RadarChart.vue"
import Network3D from "./Network3D.vue"
import type { FishboneNode } from "../types"
import api from "../api/http"

const { t } = useLang()

const props = defineProps<{
  taskStatus: any
  logs: string[]
}>()

const viewMode = ref<string>("3d")
const fishboneRef = ref()
const network3dRef = ref()
const highlightId = ref<string>("")
const drawerVisible = ref(false)
const selectedNode = ref<any>(null)
const selectedTitle = ref("")

// 分支配色（匹配nodeConfig.js）
const BRANCH_COLORS: Record<string, string> = {
  "目标企业深度研判": "#E6A23C",
  "岗位底层拆解": "#409EFF",
  "企业人员&求职者画像": "#9B59B6",
  "简历全维度诊断": "#67C23A",
  "面试全流程配套": "#F56C6C",
}

function branchColor(branch?: string) {
  return BRANCH_COLORS[branch || ""] || "#909399"
}

function statusText(status?: string) {
  const map: Record<string, string> = { pending: t("status_pending"), running: t("status_running"), completed: t("status_completed"), failed: t("status_failed") }
  return map[status || ""] || status || "未知"
}

// 进度条
const pct = computed(() => {
  if (!props.taskStatus) return 0
  if (props.taskStatus.status === "completed") return 100
  return props.taskStatus.progress || 0
})

const progressColor = computed(() => {
  if (pct.value >= 80) return "#67C23A"
  if (pct.value >= 40) return "#E6A23C"
  return "#409EFF"
})

function progressFormat() {
  return pct.value + "%"
}

const showLogs = computed(() => (props.logs || []).slice(-3))

// 鱼骨图节点
// 分支编号映射（用户要求：企业分析=1, 岗位分析=2, 简历分析=3, 面试筹备=4, 候选人=5
const BRANCH_NUMBER_MAP: Record<string, { num: number; label: string }> = {
  '目标企业深度研判': { num: 1, label: '企业分析' },
  '岗位底层拆解': { num: 2, label: '岗位分析' },
  '简历全维度诊断': { num: 3, label: '简历分析' },
  '面试全流程配套': { num: 4, label: '面试筹备' },
  '企业人员&求职者画像': { num: 5, label: '候选人' },
}

// 节点在分支内的序号（基于 node_id，如 B1, A2
const NODE_INDEX_IN_BRANCH: Record<string, number> = {
  B1:1, B2:2, B3:3, B4:4,
  A1:1, A2:2, A3:3, A4:4,
  D1:1, D2:2, D3:3, D4:4, D5:5,
  E1:1, E2:2, E3:3,
  C1:1, C2:2,
}

/** 根据 node_id 递归生成完整编号，如 '1.1', '1.1.2' */
function computeNodeNumber(nodeId: string, branch: string): string {
  const branchInfo = BRANCH_NUMBER_MAP[branch]
  if (!branchInfo) return nodeId || ''

  // 子主题node_id 格式：A1-2, B3-1
  if (nodeId && nodeId.includes('-')) {
    const parts = nodeId.split('-')
    const parentNum = NODE_INDEX_IN_BRANCH[parts[0]] || 0
    return branchInfo.num + '.' + parentNum + '.' + parts[1]
  }

  // 一级分析节点
  const idx = NODE_INDEX_IN_BRANCH[nodeId] || 0
  return branchInfo.num + '.' + idx
}

const candidateList = computed(() => props.taskStatus?.candidates || [])

const analysisNodes = computed(() => {
  const analyses = props.taskStatus?.analyses || []
  return analyses.map((a: any) => {
    const nodeNumber = computeNodeNumber(a.node_id, a.branch)
    return {
      id: a.id,
      node_id: a.node_id,
      title: a.title,
      branch: a.branch,
      summary: a.summary,
      detail: a.detail,
      score: a.score,
      status: a.status,
      category: a.category,
      citations: a.citations || [],
      nodeNumber: nodeNumber,
      // 格式化显示标题：如"1.1 招聘企业主营业务..."
      displayTitle: nodeNumber + ' ' + a.title,
    }
  })
})

// 3D拓扑节点 - 基于实际分析数据动态生成
const topologyNodes = computed(() => {
  const nodes: FishboneNode[] = []
  const analyses = props.taskStatus?.analyses || []

  // 根节点- 使用岗位名称
  const query = props.taskStatus?.query || "目标岗位"
  nodes.push({ id: "root", title: query.substring(0, 20), branch: "root", summary: "核心目标岗位", category: "topo-center" })

  // 按分支分组
  const branchMap: Record<string, any[]> = {}
  for (const a of analyses) {
    const key = a.branch || a.category || "其他"
    if (!branchMap[key]) branchMap[key] = []
    branchMap[key].push(a)
  }

  // 为每个分支创建一级节点
  const branchOrder = ["目标企业深度研判", "岗位底层拆解", "企业人员&求职者画像", "简历全维度诊断", "面试全流程配套"]
  for (const branch of branchOrder) {
    const items = branchMap[branch]
    if (!items || items.length === 0) continue

    const branchNodeId = "branch-" + branch
    const allDone = items.every((i: any) => i.status === "completed")
    const anyRunning = items.some((i: any) => i.status === "running")
    const statusColor = allDone ? "#52c41a" : anyRunning ? "#faad14" : "#d9d9d9"

    nodes.push({
      id: branchNodeId,
      title: branch,
      branch: branch,
      summary: items.length + " 个子节点" + (allDone ? " ("+t("status_completed")+")" : anyRunning ? " ("+t("status_running")+")" : " ("+t("status_pending")+")"),
      category: "topo-branch",
      status: allDone ? "completed" : anyRunning ? "running" : "pending",
      score: undefined,
      style: { fill: statusColor, stroke: BRANCH_COLORS[branch] || "#909399", lineWidth: 3 },
    })

    // 为每个分析节点创建二级节点
    for (const item of items) {
      const nodeStatus = item.status || "pending"
      const statusFill = nodeStatus === "completed" ? "#f0fff0" : nodeStatus === "running" ? "#fffbe6" : "#fafafa"
      const statusStroke = nodeStatus === "completed" ? "#52c41a" : nodeStatus === "running" ? "#faad14" : "#d9d9d9"

      nodes.push({
        id: item.id,
        title: (item.title || "").length > 15 ? item.title.substring(0, 15) + ".." : item.title,
        branch: branch,
        summary: item.summary || "",
        category: item.category || "",
        status: nodeStatus,
        score: item.score,
        detail: item.detail,
        citations: item.citations || [],
        parentId: branchNodeId,
        style: { fill: statusFill, stroke: statusStroke, lineWidth: nodeStatus === "running" ? 3 : 2 },
      })
    }
  }

  return nodes
})

// 高亮正在运行的节点
watch(() => props.taskStatus?.analyses, (newAnalyses) => {
  if (!newAnalyses) return
  const running = newAnalyses.find((a: any) => a.status === "running")
  if (running) highlightId.value = running.id
}, { deep: true })

function onNodeClick(node: FishboneNode) {
  selectedNode.value = node
  selectedTitle.value = node.title
  highlightId.value = node.id
  drawerVisible.value = true
}

function onTopologyClick(node: FishboneNode) {
  selectedNode.value = node
  selectedTitle.value = node.title
  highlightId.value = node.id
  drawerVisible.value = true
}

function handleRecalculate() {
  if (!selectedNode.value?.id) return
  ElMessage.success("已提交重新分析请求")
}
</script>

<style>
.analysis-detail h4 { margin: 16px 0 8px; font-size: 15px; color: #333; }
.analysis-detail p { margin: 8px 0; line-height: 1.6; }
.analysis-detail ul, .analysis-detail ol { padding-left: 20px; margin: 8px 0; }
.analysis-detail li { margin: 4px 0; }
.analysis-detail table { width: 100%; margin: 12px 0; border-collapse: collapse; }
.analysis-detail th { background: #f0f0f0; padding: 8px 12px; text-align: left; font-weight: 600; }
.analysis-detail td { padding: 8px 12px; border-top: 1px solid #eee; }
.analysis-detail hr { border: none; border-top: 1px solid #eee; margin: 12px 0; }
</style>