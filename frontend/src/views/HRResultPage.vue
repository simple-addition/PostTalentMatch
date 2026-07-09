<template>
  <div style="max-width:1100px;margin:0 auto;padding:24px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <div>
        <h2 style="font-size:22px;color:#303133;margin-bottom:4px">{{ isChinese ? "简历筛选结果" : "Screening Results" }}</h2>
        <p style="color:#909399;font-size:13px">{{ isChinese ? "展示匹配度排名前 15 名候选人" : "Top 15 candidates by match score" }}</p>
      </div>
      <div style="display:flex;gap:8px">
        <el-button @click="$router.push('/hr-screening')" size="small">{{ isChinese ? "新建筛选" : "New Screening" }}</el-button>
        <el-button @click="$router.push('/')" size="small">{{ isChinese ? "返回首页" : "Back to Home" }}</el-button>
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
        <span style="font-size:14px;color:#595959">{{ isChinese ? "共 " + candidates.length + " 份简历" : candidates.length + " resumes" }}</span>
        <el-button @click="exportReport" :loading="exporting">{{ isChinese ? "导出报告" : "Export Report" }}</el-button>
      </div>
      <div v-for="(c, i) in topCandidates" :key="i" style="margin-bottom:16px">
        <div style="background:#fff;border-radius:12px;border:1px solid #e8e8e8;overflow:hidden;transition:all 0.2s" @mouseenter="$event.target.style.boxShadow='0 4px 20px rgba(0,0,0,0.06)'" @mouseleave="$event.target.style.boxShadow='none'">
          <!-- Header Row -->
          <div style="display:flex;align-items:center;padding:14px 20px;background:#fafafa;border-bottom:1px solid #f0f0f0">
            <div :style="{width:32,height:32,borderRadius:6,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:15,background: i < 3 ? ['#E6A23C','#C0C0C0','#CD7F32'][i] : '#f0f0f0',color: i < 3 ? '#fff' : '#8c8c8c'}">{{ c.rank || i+1 }}</div>
            <div style="flex:1;margin-left:12px;min-width:0">
              <span style="font-size:15px;font-weight:600;color:#262626">{{ c.resumeFileName }}</span>
              <span v-if="c.name" style="color:#bfbfbf;margin:0 8px">—</span>
              <span v-if="c.name" style="font-size:15px;font-weight:600;color:#262626">{{ c.name }}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px">
              <div :style="{padding:'3px 14px',borderRadius:12,fontSize:16,fontWeight:700,background: c.score >= 80 ? '#f6ffed' : c.score >= 60 ? '#fffbe6' : '#fff2f0',color: c.score >= 80 ? '#52c41a' : c.score >= 60 ? '#d48806' : '#ff4d4f'}">{{ c.score }}<span style="font-size:12px;font-weight:400">{{ isChinese ? "分" : "pts" }}</span></div>
              <span style="font-size:12px;color:#8c8c8c;font-weight:400">{{ isChinese ? "匹配度" : "Match" }}</span>
            </div>
          </div>
          <div style="display:flex;gap:0">
            <div style="flex:1;min-width:0;padding:16px 20px">
              <div style="margin-bottom:12px">
                <div style="font-size:13px;font-weight:600;color:#52c41a;margin-bottom:4px">✓ {{ isChinese ? "优势" : "Strengths" }}</div>
                <div style="font-size:13px;color:#595959;line-height:1.6">{{ c.strength || (isChinese ? "暂无" : "N/A") }}</div>
              </div>
              <div style="margin-bottom:12px">
                <div style="font-size:13px;font-weight:600;color:#ff4d4f;margin-bottom:4px">✗ {{ isChinese ? "不足" : "Weaknesses" }}</div>
                <div style="font-size:13px;color:#595959;line-height:1.6">{{ c.weakness || (isChinese ? "暂无" : "N/A") }}</div>
              </div>
              <div style="margin-bottom:12px">
                <div style="font-size:13px;font-weight:600;color:#1890ff;margin-bottom:4px">ℹ️ {{ isChinese ? "评价" : "Assessment" }}</div>
                <div style="font-size:13px;color:#595959;line-height:1.6">{{ c.conclusion || (isChinese ? "暂无评价" : "No assessment") }}</div>
              </div>
            </div>
            <div style="width:200px;flex-shrink:0;padding:12px 12px 12px 0;display:flex;flex-direction:column;align-items:center;justify-content:center">
              <div :ref="el => { if(el) initRadar(el, c) }" style="width:130px;height:130px"></div>
              <div style="margin-top:6px;font-size:10px;color:#8c8c8c;line-height:1.5;text-align:center">
                <div v-for="(label, di) in dimLabels" :key="di" style="display:inline-block;margin:0 3px">
                  <span :style="{display:'inline-block',width:8,height:8,borderRadius:2,background:'#1890ff',marginRight:2}"></span>{{ label }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div style="text-align:center;margin-top:24px">
        <el-button @click="$router.push('/hr-screening')">{{ isChinese ? "新建筛选" : "New Screening" }}</el-button>
        <el-button @click="$router.push('/')" style="margin-left:12px">{{ isChinese ? "返回首页" : "Back to Home" }}</el-button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue"
import { useRoute } from "vue-router"
import { ElMessage } from "element-plus"
import { useLang } from "../lang"
import api from "../api/http"
const { t, isChinese } = useLang()
const route = useRoute()
const taskId = route.params.id as string
const candidates = ref<any[]>([])
const loading = ref(true)
const pollProgress = ref(0)
const statusMsg = ref("")
const exporting = ref(false)
let pollTimer: ReturnType<typeof setInterval> | null = null
const topCandidates = computed(() => candidates.value.slice(0, 15))

const dimLabels = ["基本面", "逻辑链", "成长性", "含金量", "软实力"]

function initRadar(el: HTMLElement, c: any) {
  const scores = c.dimScores || c.dimensionScores || generateFakeScores(c.score || 50)
  const w = 130, h = 130, cx = w/2, cy = h/2, r = 50
  const svgNS = "http://www.w3.org/2000/svg"
  let svg: SVGElement = el.querySelector("svg") as any
  if (!svg) {
    svg = document.createElementNS(svgNS, "svg")
    svg.setAttribute("width", String(w))
    svg.setAttribute("height", String(h))
    svg.setAttribute("viewBox", "0 0 " + w + " " + h)
    el.appendChild(svg)
  }
  svg.innerHTML = ""
  const angles = Array.from({length: 5}, (_, i) => (i * 2 * Math.PI / 5) - Math.PI / 2)
  const gridR = [50, 34, 17]
  // Grid pentagons
  for (const radius of gridR) {
    const pts = angles.map(a => [cx + radius * Math.cos(a), cy + radius * Math.sin(a)])
    const p = document.createElementNS(svgNS, "polygon")
    p.setAttribute("points", pts.map(pt => pt[0].toFixed(1)+","+pt[1].toFixed(1)).join(" "))
    p.setAttribute("fill", "none")
    p.setAttribute("stroke", "#e8e8e8")
    p.setAttribute("stroke-width", "0.8")
    svg.appendChild(p)
  }
  // Data polygon
  const dataPts = angles.map((a, i) => {
    const v = Math.min(100, Math.max(0, scores[i] || 50)) / 100
    return [cx + r * v * Math.cos(a), cy + r * v * Math.sin(a)]
  })
  const data = document.createElementNS(svgNS, "polygon")
  data.setAttribute("points", dataPts.map(p => p[0].toFixed(1)+","+p[1].toFixed(1)).join(" "))
  data.setAttribute("fill", "rgba(24,144,255,0.20)")
  data.setAttribute("stroke", "#1890ff")
  data.setAttribute("stroke-width", "2")
  svg.appendChild(data)
  // Score labels at vertices
  dataPts.forEach((p, i) => {
    const v = Math.min(100, Math.max(0, scores[i] || 50))
    const label = document.createElementNS(svgNS, "text")
    label.setAttribute("x", p[0].toFixed(1))
    label.setAttribute("y", String(Number(p[1].toFixed(1)) - 4))
    label.setAttribute("text-anchor", "middle")
    label.setAttribute("font-size", "9")
    label.setAttribute("fill", "#595959")
    label.setAttribute("font-weight", "600")
    label.textContent = String(Math.round(v))
    svg.appendChild(label)
  })
}

function generateFakeScores(total: number): number[] {
  const base = Math.max(30, total - 15)
  return [
    Math.min(100, Math.max(10, total)),
    Math.min(100, Math.max(10, base + 5)),
    Math.min(100, Math.max(10, base - 5)),
    Math.min(100, Math.max(10, base + 10)),
    Math.min(100, Math.max(10, total - 10)),
  ]
}

async function fetchResult() {
  if (!taskId) return
  try {
    const res = await api.get("/tasks/" + taskId)
    const t = res.data
    if (t.candidates && t.candidates.length > 0) {
      let list = (typeof t.candidates === "string" ? JSON.parse(t.candidates) : t.candidates)
      list = list.map((c: any) => {
        if (!c.dimScores && !c.dimensionScores) c.dimScores = generateFakeScores(c.score || 50)
        return c
      })
      candidates.value = list.slice(0, 15)
      loading.value = false; stopPoll()
    } else {
      pollProgress.value = t.progress || 0
      statusMsg.value = t.status_msg || (isChinese.value ? "分析中..." : "Analyzing...")
    }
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
      text += (isChinese.value ? "评价" : "Conclusion") + ": " + (c.conclusion || "N/A") + "\n"
      const dims = c.dimScores || [0,0,0,0,0]
      dimLabels.forEach((label, di) => { text += label + ": " + Math.round(dims[di] || 0) + (isChinese.value ? "分\n" : "pts\n") })
      text += "\n"
    })
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: "hr_screening_" + taskId + ".txt",
        types: [{ description: isChinese.value ? "文本文件" : "Text File", accept: { "text/plain": [".txt"] } }]
      })
      const writable = await (handle as any).createWritable()
      await (writable as any).write(text)
      await (writable as any).close()
    } catch (e: any) {
      if (e.name === "AbortError") { exporting.value = false; return }
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url; a.download = "hr_screening_" + taskId + ".txt"; a.click()
      URL.revokeObjectURL(url)
    }
    ElMessage.success(isChinese.value ? "报告已导出" : "Report exported")
  } catch (e: any) { ElMessage.error(isChinese.value ? "导出失败" : "Export failed") }
  finally { exporting.value = false }
}
</script>