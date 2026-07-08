<template>
  <div>
    <div v-if="!analyses || analyses.length === 0" style="text-align:center;padding:40px;color:#999">
      该分类{{ t("status_no_data") }}
    </div>
    <div v-else>
      <div v-for="(a, idx) in numberedAnalyses" :key="a.id" style="margin-bottom: 12px; border: 1px solid #eee; border-radius: 8px; overflow: hidden">
        <!-- 节点标题栏 -->
        <div
          style="display: flex; align-items: center; justify-content: space-between; padding: 10px 16px; background: #fafafa; cursor: pointer"
          @click="toggleExpand(a.id)"
        >
          <div style="display: flex; align-items: center; gap: 8px">
            <span style="font-weight: 500; font-size: 14px; color: #333">{{ a.nodeNumber || (idx + 1) }} {{ a.title }}</span>
            <el-tag v-if="a.score !== undefined" size="small" :type="scoreType(a.score)">{{ a.score }}分</el-tag>
          </div>
          <div style="display: flex; align-items: center; gap: 8px">
            <el-button size="small" type="warning" plain @click.stop="handleRecalc(a)">🔄 重算</el-button>
            <el-icon><ArrowDown v-if="!isExpanded(a.id)" /><ArrowUp v-else /></el-icon>
          </div>
        </div>
        <!-- 展开内容 -->
        <div v-show="isExpanded(a.id)" style="padding: 16px; border-top: 1px solid #eee; background: #fff">
          <div style="font-size: 13px; color: #666; margin-bottom: 8px; font-style: italic">{{ a.summary }}</div>
          <div class="analysis-detail" v-html="a.detail" style="line-height: 1.8; font-size: 14px; color: #333"></div>
          <div style="margin-top: 12px; text-align: right">
            <el-button size="small" text @click="copyText(a.detail)">📋 复制</el-button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from "vue"
import { useLang } from "../lang"
import { ElMessage } from "element-plus"
import { ArrowDown, ArrowUp } from "@element-plus/icons-vue"

// 编号映射（与 AnalysisPanel.vue 保持一致）
const BRANCH_NUM: Record<string, { num: string; label: string }> = {
  "目标企业深度研判": { num: "1", label: "企业分析" },
  "岗位底层拆解":     { num: "2", label: "岗位分析" },
  "简历全维度诊断":   { num: "3", label: "简历分析" },
  "面试全流程配套":   { num: "4", label: "面试筹备" },
  "企业人员&求职者画像": { num: "5", label: "候选人" },
}

const NODE_POS: Record<string, string> = {
  B1:"1",B2:"2",B3:"3",B4:"4",
  A1:"1",A2:"2",A3:"3",A4:"4",
  D1:"1",D2:"2",D3:"3",D4:"4",D5:"5",
  E1:"1",E2:"2",E3:"3",
  C1:"1",C2:"2",
}

function computeNodeNumber(nodeId: string, branch: string): string {
  const bn = BRANCH_NUM[branch]
  if (!bn) return ""
  if (nodeId && nodeId.includes("-")) {
    const parts = nodeId.split("-")
    const pNum = NODE_POS[parts[0]] || ""
    return bn.num + "." + pNum + "." + parts[1]
  }
  return bn.num + "." + (NODE_POS[nodeId] || "")
}

const { t } = useLang()

const props = defineProps<{
  analyses: any[]
}>()

// 给 analyses 加上编号
const numberedAnalyses = computed(() => {
  return (props.analyses || []).map(a => ({
    ...a,
    nodeNumber: a.nodeNumber || computeNodeNumber(a.node_id, a.branch),
  }))
})

const expandedIds = ref<Set<string>>(new Set())

function toggleExpand(id: string) {
  if (expandedIds.value.has(id)) expandedIds.value.delete(id)
  else expandedIds.value.add(id)
}

function isExpanded(id: string) {
  return expandedIds.value.has(id)
}

function scoreType(score: number) {
  return score >= 80 ? "success" : score >= 60 ? "warning" : "danger"
}

function handleRecalc(analysis: any) {
  ElMessage.success(t("tip_retry_submitted") + ": " + analysis.title)
}

function copyText(html: string) {
  const div = document.createElement("div")
  div.innerHTML = html
  const text = div.textContent || div.innerText || ""
  navigator.clipboard.writeText(text).then(() => {
    ElMessage.success(t("copied_ok"))
  })
}
</script>

<style scoped>
.analysis-detail :deep(h4) { margin: 16px 0 8px; font-size: 15px; color: #333; }
.analysis-detail :deep(p) { margin: 8px 0; }
.analysis-detail :deep(ul), .analysis-detail :deep(ol) { padding-left: 20px; margin: 8px 0; }
.analysis-detail :deep(li) { margin: 4px 0; line-height: 1.6; }
.analysis-detail :deep(table) { width: 100%; margin: 12px 0; border-collapse: collapse; }
.analysis-detail :deep(th) { background: #f0f0f0; padding: 8px 12px; text-align: left; font-weight: 600; border: 1px solid #ddd; }
.analysis-detail :deep(td) { padding: 8px 12px; border: 1px solid #eee; }
.analysis-detail :deep(hr) { border: none; border-top: 1px solid #eee; margin: 12px 0; }
.analysis-detail :deep(strong) { color: #222; }
</style>
