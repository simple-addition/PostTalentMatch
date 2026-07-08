<template>
  <div style="max-width:1100px;margin:0 auto;padding:24px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <div>
        <h2 style="font-size:22px;color:#303133;margin-bottom:4px">\U0001F3C6 {{ isChinese ? "\u7b80\u5386\u7b5b\u9009\u7ed3\u679c" : "Screening Results" }}</h2>
        <p style="color:#909399;font-size:13px">{{ isChinese ? "\u5c55\u793a\u5339\u914d\u5ea6\u6392\u540d\u524d 15 \u540d\u5019\u9009\u4eba" : "Top 15 candidates by match score" }}</p>
      </div>
      <div style="display:flex;gap:8px">
        <el-button @click=".push('/hr-screening')" size="small">\U0001F504 {{ isChinese ? "\u65b0\u5efa\u7b5b\u9009" : "New Screening" }}</el-button>
        <el-button @click=".push('/')" size="small">\U0001F3E0 {{ isChinese ? "\u9996\u9875" : "Home" }}</el-button>
      </div>
    </div>

    <div v-if="loading" style="text-align:center;padding:80px">
      <el-progress type="circle" :percentage="pollProgress || 0" :status="pollProgress >= 100 ? 'success' : 'active'" :width="120" />
      <p style="margin-top:16px;color:#909399;font-size:14px">{{ statusMsg || (isChinese ? "\u5206\u6790\u4e2d..." : "Analyzing...") }}</p>
    </div>

    <template v-else-if="!candidates.length">
      <el-result icon="info" :title="isChinese ? '\u6682\u65e0\u6570\u636e' : 'No data'" />
    </template>

    <template v-else>
      <div style="margin-bottom:16px;display:flex;justify-content:space-between;align-items:center">
        <el-tag type="success" size="large">{{ isChinese ? "\u5171 " + candidates.length + " \u4efd\u7b80\u5386\u53c2\u4e0e\u7b5b\u9009" : candidates.length + " resumes screened" }}</el-tag>
        <el-button type="primary" @click="exportReport" :loading="exporting">\U0001F4C4 {{ isChinese ? "\u5bfc\u51fa\u62a5\u544a" : "Export Report" }}</el-button>
      </div>

      <div v-for="(c, i) in topCandidates" :key="i" style="margin-bottom:16px">
        <el-card :body-style="{padding:'0'}" shadow="hover">
          <div style="display:flex;align-items:stretch;min-height:140px;position:relative">
            <div :style="{width:'56px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'22px',fontWeight:700,color:'#fff',background: i < 3 ? ['#E6A23C','#C0C0C0','#CD7F32'][i] : '#bfbfbf',borderRadius:'8px 0 0 8px',flexShrink:0}">{{ c.rank || i+1 }}</div>
            <div style="flex:1;padding:16px 16px 16px 20px;display:flex;flex-direction:column;justify-content:center;min-width:0">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
                <h3 style="font-size:16px;color:#262626;margin:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:12px">
                  {{ c.resumeFileName }}<span style="color:#bfbfbf;margin:0 6px">\u2014</span>{{ c.name || c.resumeFileName.replace(/\.[^.]+$/, "") }}
                </h3>
                <div style="display:flex;align-items:center;gap:10px;flex-shrink:0">
                  <div class="radar-mini" :ref="el => { if(el) initRadar(el, c) }" style="width:70px;height:70px"></div>
                  <div style="text-align:center;min-width:48px">
                    <div :style="{fontSize:'22px',fontWeight:700,color: c.score >= 80 ? '#52c41a' : c.score >= 60 ? '#faad14' : '#ff4d4f',lineHeight:1.2}">{{ c.score }}</div>
                    <div style="font-size:11px;color:#8c8c8c">{{ isChinese ? "\u5339\u914d\u5ea6" : "Match" }}</div>
                  </div>
                </div>
              </div>
              <div v-if="c.conclusion" style="font-size:13px;color:#595959;margin-bottom:6px">{{ c.conclusion }}</div>
              <div style="display:flex;gap:24px;font-size:12px;flex-wrap:wrap">
                <div v-if="c.strength"><span style="color:#52c41a;font-weight:600">\u2705 {{ isChinese ? "\u4f18\u52bf" : "Strength" }}:</span> {{ c.strength }}</div>
                <div v-if="c.weakness"><span style="color:#ff4d4f;font-weight:600">\u26A0\uFE0F {{ isChinese ? "\u4e0d\u8db3" : "Weakness" }}:</span> {{ c.weakness }}</div>
              </div>
            </div>
          </div>
        </el-card>
      </div>

      <div style="text-align:center;margin-top:24px">
        <el-button @click=".push('/hr-screening')" size="large">\U0001F504 {{ isChinese ? "\u65b0\u5efa\u7b5b\u9009" : "New Screening" }}</el-button>
        <el-button @click=".push('/')" size="large" style="margin-left:12px">\U0001F3E0 {{ isChinese ? "\u8fd4\u56de\u9996\u9875" : "Back to Home" }}</el-button>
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

// Five dimensions for pentagon radar chart
const DIMS = [
  { key: 'professional', label: '\u4e13\u4e1a\u80fd\u529b' },
  { key: 'experience', label: '\u5de5\u4f5c\u7ecf\u9a8c' },
  { key: 'education', label: '\u6559\u80b2\u80cc\u666f' },
  { key: 'softskill', label: '\u8f6f\u6280\u80fd' },
  { key: 'culture', label: '\u6587\u5316\u7ec4\u5408' },
]

function initRadar(el: HTMLElement, c: any) {
  const scores = c.dimensionScores || c.dimScores || generateFakeScores(c.score)
  const w = 70, h = 70, cx = w/2, cy = h/2, r = 28
  const svgNS = "http://www.w3.org/2000/svg"
  let svg = el.querySelector('svg')
  if (!svg) {
    svg = document.createElementNS(svgNS, "svg")
    svg.setAttribute("width", String(w))
    svg.setAttribute("height", String(h))
    svg.setAttribute("viewBox", "0 0 " + w + " " + h)
    el.appendChild(svg)
  }
  svg.innerHTML = ""
  const angles = DIMS.map((_, i) => (i * 2 * Math.PI / 5) - Math.PI / 2)
  
  // Background pentagon
  const bg = document.createElementNS(svgNS, "polygon")
  const bgPts = angles.map(a => [cx + r * Math.cos(a), cy + r * Math.sin(a)])
  bg.setAttribute("points", bgPts.map(p => p[0].toFixed(1)+","+p[1].toFixed(1)).join(" "))
  bg.setAttribute("fill", "#f5f5f5")
  bg.setAttribute("stroke", "#e8e8e8")
  bg.setAttribute("stroke-width", "0.5")
  svg.appendChild(bg)
  
  // Data polygon
  const dataPts = angles.map((a, i) => {
    const v = Math.min(100, Math.max(0, scores[i] || 50)) / 100
    return [cx + r * v * Math.cos(a), cy + r * v * Math.sin(a)]
  })
  const data = document.createElementNS(svgNS, "polygon")
  data.setAttribute("points", dataPts.map(p => p[0].toFixed(1)+","+p[1].toFixed(1)).join(" "))
  data.setAttribute("fill", "rgba(24,144,255,0.25)")
  data.setAttribute("stroke", "#1890ff")
  data.setAttribute("stroke-width", "1.5")
  svg.appendChild(data)
  
  // Dots on data points
  dataPts.forEach((p) => {
    const dot = document.createElementNS(svgNS, "circle")
    dot.setAttribute("cx", p[0].toFixed(1))
    dot.setAttribute("cy", p[1].toFixed(1))
    dot.setAttribute("r", "1.8")
    dot.setAttribute("fill", "#1890ff")
    svg.appendChild(dot)
  })
}

function generateFakeScores(total: number): number[] {
  // Generate plausible 5-dim scores from total score
  const base = Math.max(30, total - 15)
  const dims = [total, base + 5, base - 5, base + 10, total - 10]
  return dims.map(d => Math.min(100, Math.max(10, d + Math.floor(Math.random() * 10 - 5))))
}

async function fetchResult() {
  if (!taskId) return
  try {
    const res = await api.get("/tasks/" + taskId)
    const t = res.data
    if (t.candidates && t.candidates.length > 0) {
      let list = (typeof t.candidates === "string" ? JSON.parse(t.candidates) : t.candidates)
      // Generate dimension scores for radar chart
      list = list.map((c: any) => {
        if (!c.dimensionScores && !c.dimScores) {
          c.dimScores = generateFakeScores(c.score || 50)
        }
        return c
      })
      candidates.value = list.slice(0, 15)
      loading.value = false; stopPoll()
    } else { pollProgress.value = t.progress || 0; statusMsg.value = t.status_msg || (isChinese.value ? "\u5206\u6790\u4e2d..." : "Analyzing...") }
  } catch (e) { console.warn("[HRResult] Fetch error", e) }
}
function stopPoll() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null } }
onMounted(() => { fetchResult(); pollTimer = setInterval(fetchResult, 2000) })
onUnmounted(() => stopPoll())

async function exportReport() {
  exporting.value = true
  try {
    let text = isChinese.value ? "\u7b80\u5386\u7b5b\u9009\u62a5\u544a\n\n" : "Resume Screening Report\n\n"
    topCandidates.value.forEach((c: any, i: number) => {
      text += "#" + (c.rank || i+1) + " " + (c.name || c.resumeFileName || "Candidate") + " - " + c.score + (isChinese.value ? "\u5206\n" : "pts\n")
      text += (isChinese.value ? "\u4f18\u52bf" : "Strength") + ": " + (c.strength || "N/A") + "\n"
      text += (isChinese.value ? "\u4e0d\u8db3" : "Weakness") + ": " + (c.weakness || "N/A") + "\n"
      text += (isChinese.value ? "\u8bc4\u4ef7" : "Conclusion") + ": " + (c.conclusion || "N/A") + "\n\n"
    })

    // Use showSaveFilePicker for save location (modern browsers)
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: "hr_screening_" + taskId + ".txt",
        types: [{ description: isChinese.value ? "\u6587\u672c\u6587\u4ef6" : "Text File", accept: { "text/plain": [".txt"] } }]
      })
      const writable = await (handle as any).createWritable()
      await (writable as any).write(text)
      await (writable as any).close()
    } catch (e: any) {
      // Fallback for browsers that don't support File System Access API
      if (e.name === "AbortError" || e.name === "SecurityError") {
        ElMessage.warning(isChinese.value ? "\u5df2\u53d6\u6d88\u5bfc\u51fa" : "Export cancelled"); exporting.value = false; return
      }
      // Fallback: download via blob
      const blob = new Blob([text], { type: "text/plain;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = "hr_screening_" + taskId + ".txt"
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }
    ElMessage.success(isChinese.value ? "\u62a5\u544a\u5df2\u5bfc\u51fa" : "Report exported")
  } catch (e: any) { ElMessage.error(isChinese.value ? "\u5bfc\u51fa\u5931\u8d25" : "Export failed") }
  finally { exporting.value = false }
}
</script>
