/**
 * PDF ?????? - ?? html2canvas ???? HTML ??? PDF
 * ?? jspdf.text() ?????????????
 * ?????????????html2canvas ??????? PDF
 */
import { ElMessage } from "element-plus"

export interface ExportTask {
  query: string; overallScore: number; matchVerdict: "MATCH" | "NOT_MATCH" | null
  analyses: any[]; candidates: any[]; urls: string[]
}

// 提取关键词（与 InterviewTab.vue 保持一致）
function extractKeywords(text: string): string[] {
  const keywords = new Set<string>()
  const patterns = [
    /[、](\w{2,6})(?=[、，,\n])/g,
    /(\w{2,6})经验/g,
    /(\w{2,6})能力/g,
    /(\w{2,6})管理/g,
    /(\w{2,6})技能/g,
  ]
  for (const p of patterns) {
    let m: RegExpExecArray | null
    while ((m = p.exec(text)) !== null) {
      if (m[1] && m[1].length >= 2) keywords.add(m[1])
    }
  }
  return [...keywords].slice(0, 8)
}

// 生成候选人面试题（纯函数，供 PDF 使用）
function generatePdfQuestions(cand: any, jobQuery: string): { question: string; purpose: string }[] {
  const jd = jobQuery || ""
  const score = cand.score || 50
  const weakness = cand.weakness || ""
  const strength = cand.strength || ""
  const jdKeywords = extractKeywords(jd)
  const weaknessPoints = weakness.split(/[,;，；\n]/).filter((s: string) => s.trim())
  const questions: { question: string; purpose: string }[] = []

  if (jdKeywords.length > 0) {
    const topSkills = jdKeywords.slice(0, 3).join("、")
    questions.push({ question: `请详细描述您在${topSkills}方面的具体项目经验和管理方法。`, purpose: `考察候选人是否具备岗位所需的${topSkills}等核心能力。` })
  }
  if (weaknessPoints.length > 0) {
    const firstWeakness = weaknessPoints[0].trim().substring(0, 50)
    questions.push({ question: `从您的简历来看，在${firstWeakness}方面我们想了解更多。请举例说明您如何应对这方面的挑战？`, purpose: `针对候选人的能力短板${firstWeakness}进行深入考察，评估其自我认知和改进能力。` })
  }
  if (jd.match(/管理|团队|领导|协调|项目经理|带领/i)) {
    questions.push({ question: '请分享一个您成功带领团队完成复杂项目的案例，包括项目规模、遇到的困难以及您的解决思路。', purpose: '评估候选人的项目管理能力、团队领导力和问题解决能力。' })
  } else {
    questions.push({ question: '请分享一个您在工作中最具挑战性的经历，以及您是如何克服的。', purpose: '评估候选人的抗压能力、问题解决能力和学习能力。' })
  }
  if (strength) {
    const strPoints = strength.split(/[,;，；\n]/).filter((s: string) => s.trim())
    if (strPoints.length > 0) {
      questions.push({ question: `您的优势是${strPoints[0].substring(0, 30)}，能否举一个具体案例说明这项优势如何帮助您取得工作成果？`, purpose: `验证候选人自述的优势${strPoints[0].substring(0, 20)}是否属实，考察其总结和表达能力。` })
    }
  }
  while (questions.length < 4) { questions.push({ question: '请谈谈您未来3-5年的职业规划，以及这个岗位如何与您的规划契合？', purpose: '评估候选人的职业稳定性和岗位匹配度。' }) }
  return questions.slice(0, 6)
}

export async function exportFullReport(task: ExportTask, onProgress?: (pct: number) => void) {
  onProgress?.(5)
  try {
    const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
      import("html2canvas"), import("jspdf"),
    ])
    onProgress?.(15)

    // Build full HTML report
    const cats = [
      { id: "company", label: "企业分析" },
      { id: "position", label: "岗位分析" },
      { id: "resume", label: "简历分析" },
      { id: "interview", label: "面试筹备" },
    ]

    const verdictText = task.matchVerdict === "MATCH" ? "✔ 匹配" : task.matchVerdict === "NOT_MATCH" ? "✘ 不匹配" : "未评估"
    const verdictColor = task.matchVerdict === "MATCH" ? "#52c41a" : task.matchVerdict === "NOT_MATCH" ? "#ff4d4f" : "#999"

    let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body { font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif; padding: 40px; color: #333; line-height: 1.6; }
      h1 { font-size: 24px; text-align: center; color: #1a1a2e; margin-bottom: 4px; }
      .subtitle { text-align: center; font-size: 13px; color: #999; margin-bottom: 30px; }
      .verdict-bar { text-align: center; font-size: 20px; font-weight: bold; color: ` + "`${verdictColor}`" + `; margin: 20px 0; }
      h2 { font-size: 18px; color: #1a1a2e; border-bottom: 2px solid #e8e8e8; padding-bottom: 6px; margin: 30px 0 16px; }
      .node-card { background: #f8f9fa; border: 1px solid #e8e8e8; border-radius: 8px; padding: 14px; margin-bottom: 12px; }
      .node-title { font-size: 15px; font-weight: 600; color: #262626; }
      .node-score { float: right; font-size: 13px; font-weight: 600; }
      .node-summary { font-size: 12px; color: #555; margin-top: 8px; white-space: pre-wrap; }
      .citation { font-size: 11px; color: #1a73e8; margin-top: 4px; }
      table { width: 100%; border-collapse: collapse; margin: 12px 0; }
      th, td { border: 1px solid #e0e0e0; padding: 6px 10px; font-size: 12px; text-align: left; }
      th { background: #f0f0f5; font-weight: 600; }
      .source-list { font-size: 11px; color: #666; margin: 20px 0; }
      .source-list li { margin-bottom: 4px; word-break: break-all; }
    </style></head><body>
      <h1>求职者全维度深度评估报告</h1>
      <div class="subtitle">生成时间: ${new Date().toLocaleString("zh-CN")}</div>
      <div style="margin:20px 0;padding:16px;background:#f5f5f5;border-radius:8px">
        <div style="font-size:13px;color:#666;margin-bottom:6px">岗位信息</div>
        <div style="font-size:14px;color:#333">${(task.query || "").substring(0, 200)}${(task.query || "").length > 200 ? "..." : ""}</div>
      </div>
      <div class="verdict-bar" style="color:${verdictColor}">${verdictText} | 综合评分: ${task.overallScore || "-"}/100</div>`

    onProgress?.(30)

    for (const cat of cats) {
      const items = (task.analyses || []).filter((a: any) => a.category === cat.id)
      if (items.length === 0) continue
      html += `<h2>${cat.label}</h2>`
      for (let i = 0; i < items.length; i++) {
        const a = items[i]
        const scoreColor = a.score >= 80 ? "#52c41a" : a.score >= 60 ? "#faad14" : "#ff4d4f"
        html += `<div class="node-card">
          <div class="node-title">${i + 1}. ${a.title || ""}</div>
          <div class="node-score" style="color:${scoreColor}">${a.score !== undefined ? a.score + "/100" : ""}</div>
          <div class="node-summary">${(a.summary || a.detail || "").replace(/<[^>]*>/g, "").substring(0, 300)}</div>`
        if (a.citations && a.citations.length > 0) {
          for (const cite of a.citations.slice(0, 3)) {
            html += `<div class="citation">\u1dbe ${cite.title || ""}${cite.url ? " - " + cite.url : ""}</div>`
          }
        }
        html += `</div>`
      }
    }

    onProgress?.(50)

    // Score table
    const scored = (task.analyses || []).filter((a: any) => a.score !== undefined)
    if (scored.length > 0) {
      html += `<h2>评分明细</h2><table><tr><th>分析项</th><th>分类</th><th>得分</th></tr>`
      for (const a of scored) {
        html += `<tr><td>${a.title || ""}</td><td>${a.category || ""}</td><td>${a.score}/100</td></tr>`
      }
      html += `</table>`
    }

    onProgress?.(65)

    // Conclusion
    html += `<h2>匹配评估结论</h2>
      <div style="padding:16px;background:${task.matchVerdict === "MATCH" ? "#f0f9eb" : "#fef0f0"};border-radius:8px;font-size:15px;font-weight:600;color:${verdictColor}">
        ${verdictText}
      </div>
      <div style="margin-top:8px;font-size:13px;color:#555">
        综合评分: ${task.overallScore || "-"}/100
      </div>`

    onProgress?.(75)

    // Sources
    html += `
    <h2>候选人个性化面试问题</h2>
    <div style="margin-bottom:12px;font-size:13px;color:#666;padding:8px 12px;background:#f5f7fa;border-radius:6px">
      以下面试问题基于每位候选人的简历与岗位要求个性化生成，建议在面试环节针对性提问。
    </div>
    ` +
    (function() {
      const cands = (task.candidates || []).filter((c) => c.score !== undefined).sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 10)
      if (cands.length === 0) return '<div style="padding:12px;color:#999">暂无候选人数据</div>'
      return cands.map((cand, ci) => {
        const questions = generatePdfQuestions(cand, task.query || "")
        const qc = cand.score >= 80 ? "#52c41a" : cand.score >= 60 ? "#faad14" : "#ff4d4f"
        let h = '<div class="node-card" style="border-left:4px solid #409EFF;margin-bottom:14px"><div class="node-title" style="display:flex;align-items:center;gap:8px"><span>' + (cand.name || cand.resumeFileName || "候选人 " + (ci+1)) + '</span><span style="font-size:12px;color:' + qc + ';font-weight:600">匹配度: ' + (cand.score || "-") + '%</span></div>'
        for (let qi = 0; qi < questions.length; qi++) {
          h += '<div style="margin-top:8px;padding:8px 12px;background:#f8f9fa;border-radius:6px;border-left:3px solid #409EFF"><div style="font-weight:600;font-size:13px;color:#409EFF">问题 ' + (qi+1) + ': ' + questions[qi].question + '</div><div style="font-size:12px;color:#666;margin-top:4px;padding:4px 8px;background:#eef5ff;border-radius:4px"><span style="font-weight:600">考察目的:</span> ' + questions[qi].purpose + '</div></div>'
        }
        if (cand.weakness) {
          h += '<div style="margin-top:6px;font-size:11px;color:#E6A23C;padding:4px 8px;background:#fffbe6;border-radius:4px">不足: ' + cand.weakness + '</div>'
        }
        h += '</div>'
        return h
      }).join("")
    })()

    html += `<h2>参考资料来源</h2><ol class="source-list">`
    const allUrls = task.urls || []
    const allCites = new Set<string>()
    for (const a of (task.analyses || [])) if (a.citations) for (const c of a.citations) if (c.url) allCites.add(c.url)
    for (const url of [...new Set([...allUrls, ...allCites])]) {
      html += `<li>${url}</li>`
    }
    html += `</ol></body></html>`

    onProgress?.(80)

    // Render HTML to canvas, then add to PDF
    const container = document.createElement("div")
    container.style.position = "absolute"
    container.style.left = "-9999px"
    container.style.top = "0"
    container.style.width = "800px"
    container.innerHTML = html
    document.body.appendChild(container)

    try {
      const canvas = await html2canvas(container, {
        scale: 1.5,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
        width: 800,
        windowHeight: container.scrollHeight,
      })

      const imgData = canvas.toDataURL("image/jpeg", 0.95)
      const pdf = new jsPDF("p", "mm", "a4")
      const pw = pdf.internal.pageSize.getWidth()
      const ph = pdf.internal.pageSize.getHeight()
      const imgWidth = pw
      const imgHeight = (canvas.height * imgWidth) / canvas.width

      let heightLeft = imgHeight
      let position = 0
      pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight, undefined, "FAST")
      heightLeft -= ph

      while (heightLeft > 0) {
        position = heightLeft - imgHeight
        pdf.addPage()
        pdf.addImage(imgData, "JPEG", 0, position, imgWidth, imgHeight, undefined, "FAST")
        heightLeft -= ph
      }

      onProgress?.(95)

      // 保存 - 优先使用 showSaveFilePicker 让用户选择保存位置
      const fileName = "分析报告_" + new Date().toISOString().slice(0, 10) + ".pdf"
      // @ts-ignore
      if (window.showSaveFilePicker) {
        try {
          const handle = await window.showSaveFilePicker({
            suggestedName: fileName,
            startIn: "desktop",
          })
          const writable = await handle.createWritable()
          await writable.write(pdf.output("blob"))
          await writable.close()
        } catch (e: any) {
          if (e.name === "AbortError") {
            ElMessage.info("已取消导出")
            onProgress?.(100)
            return false
          }
          console.warn("showSaveFilePicker failed, fallback to download:", e.message)
          pdf.save(fileName)
        }
      } else {
        // 浏览器不支持 showSaveFilePicker，直接下载到默认目录
        pdf.save(fileName)
      }

      onProgress?.(100)
      ElMessage.success("PDF 完整报告导出成功！")
      return true
    } finally {
      document.body.removeChild(container)
    }
  } catch (e: any) {
    ElMessage.error("PDF 导出失败: " + (e.message || "未知错误"))
    throw e
  }
}
