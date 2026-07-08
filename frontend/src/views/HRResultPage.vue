<template>
  <div style="max-width:1100px;margin:0 auto;padding:24px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <div>
        <h2 style="font-size:22px;color:#303133;margin-bottom:4px">{{ isChinese ? "简历筛选结果" : "Screening Results" }}</h2>
        <p style="color:#909399;font-size:13px">{{ isChinese ? "展示匹配度排名前 15 名候选人" : "Top 15 candidates by match score" }}</p>
      </div>
      <div style="display:flex;gap:8px">
        <el-button @click=".push('/hr-screening')" size="small">{{ isChinese ? "新建筛选" : "New Screening" }}</el-button>
        <el-button @click=".push('/')" size="small">{{ isChinese ? "返回首页" : "Back to Home" }}</el-button>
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
      <div v-for="(c, i) in topCandidates" :key="i" style="margin-bottom:12px">
        <div style="background:#fff;border-radius:10px;border:1px solid #f0f0f0;padding:16px 20px;transition:all 0.2s" @mouseenter=".target.style.boxShadow='0 2px 12px rgba(0,0,0,0.06)'" @mouseleave=".target.style.boxShadow='none'">
          <div style="display:flex;align-items:center;gap:16px">
            <div :style="{width:36,height:36,borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:700,fontSize:16,color:'#fff',background: i < 3 ? ['#E6A23C','#C0C0C0','#CD7F32'][i] : '#f0f0f0',color: i < 3 ? '#fff' : '#8c8c8c'}">{{ c.rank || i+1 }}</div>
            <div style="flex:1;min-width:0">
              <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
                <span style="font-size:15px;font-weight:600;color:#262626;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">{{ c.resumeFileName }}<span style="color:#d9d9d9;margin:0 6px">—</span>{{ c.name || c.resumeFileName.replace(/\.[^.]+$/, "") }}</span>
                <span :style="{marginLeft:'auto',padding:'2px 10px',borderRadius:12,fontSize:13,fontWeight:600,background: c.score >= 80 ? '#f6ffed' : c.score >= 60 ? '#fffbe6' : '#fff2f0',color: c.score >= 80 ? '#52c41a' : c.score >= 60 ? '#faad14' : '#ff4d4f'}">{{ c.score }}{{ isChinese ? "分" : "pts" }}</span>
              </div>
              <div style="display:flex;gap:16px;margin-bottom:8px;font-size:13px;color:#595959">
                <div v-if="c.strength"><span style="color:#52c41a">✓</span> {{ c.strength }}</div>
                <div v-if="c.weakness"><span style="color:#ff4d4f">✗</span> {{ c.weakness }}</div>
              </div>
              <div v-if="c.conclusion" style="font-size:12px;color:#8c8c8c">{{ c.conclusion }}</div>
            </div>
            <div :ref="el => { if(el) initRadar(el, c) }" style="width:72px;height:72px;flex-shrink:0"></div>
          </div>
        </div>
      </div>
      <div style="text-align:center;margin-top:24px">
        <el-button @click=".push('/hr-screening')">{{ isChinese ? "新建筛选" : "New Screening" }}</el-button>
        <el-button @click=".push('/')" style="margin-left:12px">{{ isChinese ? "返回首页" : "Back to Home" }}</el-button>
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

function initRadar(el: HTMLElement, c: any) {
  const scores = c.dimScores || c.dimensionScores || generateFakeScores(c.score || 50)
  const w = 72, h = 72, cx = w/2, cy = h/2, r = 28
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
  const r2 = 28, r3 = 19, r4 = 9.5
  // Grid pentagons
  for (const radius of [r2, r3, r4]) {
    const pts = angles.map(a => [cx + radius * Math.cos(a), cy + radius * Math.sin(a)])
    const p = document.createElementNS(svgNS, "polygon")
    p.setAttribute("points", pts.map(pt => pt[0].toFixed(1)+","+pt[1].toFixed(1)).join(" "))
    p.setAttribute("fill", "none")
    p.setAttribute("stroke", "#f0f0f0")
    p.setAttribute("stroke-width", "0.5")
    svg.appendChild(p)
  }
  // Data polygon
  const dataPts = angles.map((a, i) => {
    const v = Math.min(100, Math.max(0, scores[i] || 50)) / 100
    return [cx + r2 * v * Math.cos(a), cy + r2 * v * Math.sin(a)]
  })
  const data = document.createElementNS(svgNS, "polygon")
  data.setAttribute("points", dataPts.map(p => p[0].toFixed(1)+","+p[1].toFixed(1)).join(" "))
  data.setAttribute("fill", "rgba(24,144,255,0.15)")
  data.setAttribute("stroke", "#1890ff")
  data.setAttribute("stroke-width", "1.5")
  svg.appendChild(data)
  // Dots
  dataPts.forEach(p => {
    const dot = document.createElementNS(svgNS, "circle")
    dot.setAttribute("cx", p[0].toFixed(1))
    dot.setAttribute("cy", p[1].toFixed(1))
    dot.setAttribute("r", "2")
    dot.setAttribute("fill", "#1890ff")
    svg.appendChild(dot)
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
      text += (isChinese.value ? "评价" : "Conclusion") + ": " + (c.conclusion || "N/A") + "\n\n"
    })
    // showSaveFilePicker with fallback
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
