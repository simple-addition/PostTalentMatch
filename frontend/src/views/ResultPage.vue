<template><div style="height:100vh;display:flex;overflow:hidden"><div style="width:45%;min-width:380px;border-right:1px solid #e0e0e0;display:flex;flex-direction:column;background:#f5f7fa"><AnalysisPanel :taskStatus="task" :logs="parsedLogs" /></div><div style="flex:1;overflow-y:auto;background:#f5f7fa"><template v-if="!task"><el-result icon="info" :title="t('waiting_analysis')" style="margin-top:80px"><template #sub-title>{{ t("analysis_ready") }}</template></el-result></template><template v-else><div style="padding:16px 20px 0"><el-card style="margin-bottom:12px"><div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap"><div v-if="task.matchVerdict !== null && task.matchVerdict !== undefined" style="text-align:center;min-width:100px"><div style="font-size:12px;color:#999;margin-bottom:4px">{{ t("match_conclusion") }}</div><div :style="{fontSize:'20px',fontWeight:700,padding:'6px 16px',borderRadius:'20px',background:task.matchVerdict==='MATCH'?'#f0f9eb':'#fef0f0',color:task.matchVerdict==='MATCH'?'#67C23A':'#F56C6C',border:'2px solid '+(task.matchVerdict==='MATCH'?'#67C23A':'#F56C6C')}">{{ task.matchVerdict === 'MATCH' ? t('match_verdict_match') : t('match_verdict_no_match') }}</div></div><div style="text-align:center"><div style="font-size:12px;color:#999">{{ t("score_title") }}</div><div :style="{fontSize:'36px',fontWeight:700,color:task.overallScore>=80?'#67C23A':task.overallScore>=60?'#E6A23C':'#F56C6C'}">{{ task.overallScore || '-' }}</div><div style="font-size:12px;color:#999">/100 {{ t("score_match") }}</div></div><div style="flex:1;min-width:150px"><div style="font-size:12px;color:#999;margin-bottom:4px">{{ t("score_match") }}</div><el-progress :percentage="Number(task.overallScore) || 0" :stroke-width="18" :color="task.overallScore>=80?'#67C23A':task.overallScore>=60?'#E6A23C':'#F56C6C'" :format="()=>task.overallScore+'%'" /></div></div><div style="font-size:13px;color:#333;line-height:1.6;margin-top:12px;padding-top:12px;border-top:1px solid #eee"><div style="margin-top:8px"><div style="font-size:14px;font-weight:600;margin-bottom:6px">{{ t("match_conclusion") }}</div><div v-if="task.matchVerdict === 'MATCH'" style="background:#f0f9eb;border:1px solid #b7eb8f;border-radius:8px;padding:12px;font-size:13px;line-height:1.8"><div style="color:#389e0d;font-weight:600;margin-bottom:4px">{{ t("conclusion_match") }}</div><div style="color:#555;white-space:pre-line">{{ t("conclusion_match_detail") }}</div></div><div v-else-if="task.matchVerdict === 'NOT_MATCH' && task.overallScore >= 50" style="background:#fff7e6;border:1px solid #ffd591;border-radius:8px;padding:12px;font-size:13px;line-height:1.8"><div style="color:#d46b08;font-weight:600;margin-bottom:4px">{{ t("conclusion_partial") }}</div><div style="color:#555;white-space:pre-line">{{ t("conclusion_partial_detail") }}</div></div><div v-else-if="task.matchVerdict === 'NOT_MATCH'" style="background:#fef0f0;border:1px solid #ffa39e;border-radius:8px;padding:12px;font-size:13px;line-height:1.8"><div style="color:#cf1322;font-weight:600;margin-bottom:4px">{{ t("conclusion_no_match") }}</div><div style="color:#555;white-space:pre-line">{{ t("conclusion_no_match_detail") }}</div></div><div v-else style="background:#f5f5f5;border:1px solid #d9d9d9;border-radius:8px;padding:12px;font-size:13px;color:#999">{{ t("status_no_data") }}</div></div></div></el-card></div><div style="padding:0 20px"><el-tabs v-model="activeTab" type="border-card"><el-tab-pane :label="'1. ' + t('tab_company')" name="company"><AnalysisTab :analyses="filteredAnalyses('company')" /></el-tab-pane><el-tab-pane :label="'2. ' + t('tab_position')" name="position"><AnalysisTab :analyses="filteredAnalyses('position')" /></el-tab-pane><el-tab-pane :label="'3. ' + t('tab_resume')" name="resume"><AnalysisTab :analyses="filteredAnalyses('resume')" /></el-tab-pane><el-tab-pane :label="'4. ' + t('tab_interview')" name="interview"><AnalysisTab :analyses="filteredAnalyses('interview')" /></el-tab-pane><el-tab-pane :label="'5. ' + t('tab_candidates')" name="candidates"><CandidatesTab :candidates="task.candidates||[]" /></el-tab-pane></el-tabs></div><div style="text-align:center;padding:20px"><el-button type="primary" @click="handleExport" :loading="exporting">{{ t("btn_export_pdf") }}</el-button><el-button @click="$router.push('/search')">{{ t("btn_new_analysis") }}</el-button><el-button @click="$router.push('/config')">{{ t("btn_config") }}</el-button></div></template></div></div></template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue"
import { useLang } from "../lang"
import { useRoute, useRouter } from "vue-router"
import { ElMessage } from "element-plus"
import api from "../api/http"
import AnalysisPanel from "../components/AnalysisPanel.vue"
import AnalysisTab from "../components/AnalysisTab.vue"
import CandidatesTab from "../components/CandidatesTab.vue"

const { t, currentLang } = useLang()
const route = useRoute()
const router = useRouter()
const task = ref<any>(null)
const activeTab = ref("company")
const exporting = ref(false)

const parsedLogs = computed(() => task.value?.logs || [])

function filteredAnalyses(category: string) {
  return (task.value?.analyses || []).filter((a: any) => a.category === category)
}

let pollTimer: ReturnType<typeof setInterval> | null = null

async function fetchTask() {
  const id = route.params.id as string
  if (!id) return
  try {
    const res = await api.get("/tasks/" + id)
    task.value = res.data

    // 自动保存到历史
    saveTaskToHistory(res.data)

    if (res.data.status === "completed" || res.data.status === "failed") stopPolling()
  } catch (e) {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null }
  }
}

function stopPolling() {
  if (pollTimer) { clearInterval(pollTimer); pollTimer = null }
}

onMounted(async () => {
  await fetchTask()
  if (task.value && task.value.status !== "completed" && task.value.status !== "failed") {
    pollTimer = setInterval(fetchTask, 1500)
  }
})

onUnmounted(() => stopPolling())

function saveTaskToHistory(t: any) {
  try {
    const h = JSON.parse(localStorage.getItem("analysis-history") || "[]")
    const i = h.findIndex((x: any) => x.task_id === t.task_id)
    const r = {
      task_id: t.task_id, query: t.query || "", status: t.status,
      overallScore: t.overallScore, matchVerdict: t.matchVerdict,
      created_at: t.created_at || Date.now(),
      summary: (t.query || "").substring(0, 100),
    }
    if (i >= 0) h[i] = r; else h.unshift(r)
    if (h.length > 50) h.length = 50
    localStorage.setItem("analysis-history", JSON.stringify(h))
  } catch (e) { /* ignore */ }
}

async function handleExport() {
  exporting.value = true
  try {
    const { exportFullReport } = await import("../utils/pdfExport")
    await exportFullReport(
      {
        query: task.value?.query || "",
        overallScore: task.value?.overallScore || 0,
        matchVerdict: task.value?.matchVerdict || null,
        analyses: task.value?.analyses || [],
        candidates: task.value?.candidates || [],
        urls: task.value?.urls || [],
      },
      (pct) => { /* progress tracking */ }
    )
  } catch (e: any) {
    // error handled in module
  } finally {
    exporting.value = false
  }
}



</script>