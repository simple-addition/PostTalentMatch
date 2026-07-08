<template>
  <div style="max-width:1100px;margin:0 auto;padding:24px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <div>
        <h2 style="font-size:22px;color:#303133;margin-bottom:4px">🏆 {{ isChinese ? "简历筛选结果" : "Screening Results" }}</h2>
        <p style="color:#909399;font-size:13px">{{ isChinese ? "展示匹配度排名前 15 名候选人" : "Top 15 candidates by match score" }}</p>
      </div>
      <div style="display:flex;gap:8px">
        <el-button @click=".push('/hr-screening')" size="small">🔄 {{ isChinese ? "新建筛选" : "New Screening" }}</el-button>
        <el-button @click=".push('/')" size="small">🏠 {{ isChinese ? "首页" : "Home" }}</el-button>
      </div>
    </div>
    <div v-if="loading" style="text-align:center;padding:80px">
      <el-progress type="circle" :percentage="pollProgress || 0" :status="pollProgress >= 100 ? 'success' : 'active'" :width="120" />
      <p style="margin-top:16px;color:#909399;font-size:14px">{{ statusMsg || (isChinese ? "分析中..." : "Analyzing...") }}</p>
    </div>
    <template v-else-if="!candidates.length">
      <el-result icon="info" :title="isChinese ? '暂无数据' : 'No data'" />
    </template>
    <template v-else>
      <div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
        <el-tag type="success" size="large">{{ isChinese ? "共 " + candidates.length + " 份简历参与筛选" : candidates.length + " resumes screened" }}</el-tag>
        <el-button type="primary" @click="exportReport" :loading="exporting">📄 {{ isChinese ? "导出报告" : "Export Report" }}</el-button>
      </div>
      <div v-for="(c, i) in topCandidates" :key="i" style="margin-bottom:16px">
        <el-card :body-style="{padding:'0'}" shadow="hover">
          <div style="display:flex;align-items:stretch;min-height:140px">
            <div :style="{width:'60px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'24px',fontWeight:700,color:'#fff',background: i < 3 ? ['#E6A23C','#C0C0C0','#CD7F32'][i] : '#909399',borderRadius:'8px 0 0 8px'}">{{ c.rank || i+1 }}</div>
            <div style="flex:1;padding:16px 20px">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
                <h3 style="font-size:18px;color:#303133;margin:0">{{ c.name || (c.resumeFileName ? c.resumeFileName.replace(/\.[^.]+$/, "") : ("Candidate #" + (i+1))) }}</h3>
                <div style="display:flex;align-items:center;gap:8px">
                  <el-progress type="circle" :percentage="c.score || 0" :width="56" :stroke-width="6" :color="c.score >= 80 ? '#67C23A' : c.score >= 60 ? '#E6A23C' : '#F56C6C'" />
                  <span :style="{fontSize:'13px',fontWeight:600,color: c.score >= 80 ? '#67C23A' : c.score >= 60 ? '#E6A23C' : '#F56C6C'}">{{ c.score }}{{ isChinese ? "分" : "pts" }}</span>
                </div>
              </div>
              <el-row :gutter="16" style="margin-top:8px">
                <el-col :span="12"><div style="font-size:12px;color:#666"><span style="color:#67C23A;font-weight:600">✅ {{ isChinese ? "优势" : "Strength" }}:</span> {{ c.strength || "N/A" }}</div></el-col>
                <el-col :span="12"><div style="font-size:12px;color:#666"><span style="color:#F56C6C;font-weight:600">⚠️ {{ isChinese ? "不足" : "Weakness" }}:</span> {{ c.weakness || "N/A" }}</div></el-col>
              </el-row>
              <div v-if="c.conclusion" style="font-size:13px;color:#606266;margin-top:8px">{{ c.conclusion }}</div>
            </div>
          </div>
        </el-card>
      </div>
      <div style="text-align:center;margin-top:24px">
        <el-button @click=".push('/hr-screening')" size="large">🔄 {{ isChinese ? "新建筛选" : "New Screening" }}</el-button>
        <el-button @click=".push('/')" size="large" style="margin-left:12px">🏠 {{ isChinese ? "返回首页" : "Back to Home" }}</el-button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue"
import { useRoute, useRouter } from "vue-router"
import { ElMessage } from "element-plus"
import { useLang } from "../lang"
import api from "../api/http"
const { t, isChinese } = useLang()
const route = useRoute()
const router = useRouter()
const taskId = route.params.id as string
const candidates = ref<any[]>([])
const loading = ref(true)
const pollProgress = ref(0)
const statusMsg = ref("")
const exporting = ref(false)
let pollTimer: ReturnType<typeof setInterval> | null = null
const topCandidates = computed(() => candidates.value.slice(0, 15))
async function fetchResult() {
  if (!taskId) return
  try {
    const res = await api.get("/tasks/" + taskId)
    const t = res.data
    if (t.candidates && t.candidates.length > 0) {
      candidates.value = (typeof t.candidates === "string" ? JSON.parse(t.candidates) : t.candidates).slice(0, 15)
      loading.value = false; stopPoll()
    } else { pollProgress.value = t.progress || 0; statusMsg.value = t.status_msg || (isChinese.value ? "分析中..." : "Analyzing...") }
  } catch (e) { console.warn("[HRResult] Fetch error", e) }
}
function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null } }
onMounted(() => { fetchResult(); pollTimer = setInterval(fetchResult, 2000) })
onUnmounted(() => stopPoll())
async function exportReport() {
  exporting.value = true
  try {
    let text = isChinese.value ? "简历筛选报告\n\n" : "Resume Screening Report\n\n"
    topCandidates.value.forEach((c: any, i: number) => {
      text += "#" + (c.rank || i+1) + " " + (c.name || c.resumeFileName || "Candidate") + " - " + c.score + (isChinese.value ? "分\n" : "pts\n")
      text += (isChinese.value ? "优势" : "Strength") + ": " + (c.strength || "N/A") + "\n"
      text += (isChinese.value ? "不足" : "Weakness") + ": " + (c.weakness || "N/A") + "\n"
      text += (isChinese.value ? "评价" : "Conclusion") + ": " + (c.conclusion || "N/A") + "\n\n"
    })
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = "hr_screening_" + taskId + ".txt"; a.click(); URL.revokeObjectURL(url)
    ElMessage.success(isChinese.value ? "报告已导出" : "Report exported")
  } catch (e: any) { ElMessage.error(isChinese.value ? "导出失败" : "Export failed") }
  finally { exporting.value = false }
}
</script>
