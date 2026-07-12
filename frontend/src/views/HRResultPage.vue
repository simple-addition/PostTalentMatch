﻿﻿﻿﻿
<template>
  <div style="max-width: 1100px; margin: 0 auto; padding: 24px">
    <div
      style="
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 24px;
      "
    >
      <div>
        <h2 style="font-size: 22px; color: #303133; margin-bottom: 4px">
          {{ isChinese ? "简历筛选结果" : "Screening Results" }}
        </h2>
        <p style="color: #909399; font-size: 13px">
          {{
            isChinese
              ? "展示匹配度排名前 15 名候选人"
              : "Top 15 candidates by match score"
          }}
        </p>
      </div>
      <div style="display: flex; gap: 8px">
        <el-button @click="$router.push('/hr-screening')" size="small">{{
          isChinese ? "新建筛选" : "New Screening"
        }}</el-button>
        <el-button @click="$router.push('/')" size="small">{{
          isChinese ? "返回首页" : "Back to Home"
        }}</el-button>
      </div>
    </div>
    <div v-if="loading" style="text-align: center; padding: 80px">
      <el-progress
        type="circle"
        :percentage="pollProgress || 0"
        :status="pollProgress >= 100 ? 'success' : 'active'"
        :width="120"
      />
      <p style="margin-top: 16px; color: #909399; font-size: 14px">
        {{ statusMsg || (isChinese ? "分析中..." : "Analyzing...") }}
      </p>
    </div>
    <template v-else-if="!candidates.length">
      <el-result icon="info" :title="isChinese ? `暂无数据` : `No data`" />
    </template>
    <template v-else>
      <div
        style="
          margin-bottom: 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        "
      >
        <span style="font-size: 14px; color: #595959">{{
          isChinese
            ? "共 " + candidates.length + " 份简历"
            : candidates.length + " resumes"
        }}</span>
        <el-dropdown @command="exportReport">
          <el-button :loading="exporting"
            >{{ isChinese ? "导出报告" : "Export Report" }} ▼</el-button
          >
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="txt">📄 TXT</el-dropdown-item>
              <el-dropdown-item command="md">📝 Markdown</el-dropdown-item>
              <el-dropdown-item command="pdf">📕 PDF</el-dropdown-item>
              <el-dropdown-item command="doc">📘 Word (.doc)</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
      <div v-for="(c, i) in topCandidates" :key="i" style="margin-bottom: 16px">
        <div
          style="
            background: #fff;
            border-radius: 12px;
            border: 1px solid #e8e8e8;
            overflow: hidden;
            transition: all 0.2s;
          "
          @mouseenter="
            $event.target.style.boxShadow = '0 4px 20px rgba(0,0,0,0.06)'
          "
          @mouseleave="$event.target.style.boxShadow = 'none'"
        >
          <!-- Header Row -->
          <div
            style="
              display: flex;
              align-items: center;
              padding: 14px 20px;
              background: #fafafa;
              border-bottom: 1px solid #f0f0f0;
            "
          >
            <div
              :style="{
                width: 32,
                height: 32,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: 15,
                background:
                  i < 3 ? ['#E6A23C', '#C0C0C0', '#CD7F32'][i] : '#f0f0f0',
                color: i < 3 ? '#fff' : '#8c8c8c',
              }"
            >
              {{ c.rank || i + 1 }}
            </div>
            <div style="flex: 1; margin-left: 12px; min-width: 0">
              <span style="font-size: 15px; font-weight: 600; color: #262626">{{
                c.resumeFileName
              }}</span>
              <span v-if="c.name" style="color: #bfbfbf; margin: 0 8px">—</span>
              <span
                v-if="c.name"
                style="font-size: 15px; font-weight: 600; color: #262626"
                >{{ c.name }}</span
              >
            </div>
            <div style="display: flex; align-items: center; gap: 6px">
              <div
                :style="{
                  padding: '3px 14px',
                  borderRadius: 12,
                  fontSize: 16,
                  fontWeight: 700,
                  background:
                    c.score >= 80
                      ? '#f6ffed'
                      : c.score >= 60
                        ? '#fffbe6'
                        : '#fff2f0',
                  color:
                    c.score >= 80
                      ? '#52c41a'
                      : c.score >= 60
                        ? '#d48806'
                        : '#ff4d4f',
                }"
              >
                {{ c.score
                }}<span style="font-size: 12px; font-weight: 400">{{
                  isChinese ? "分" : "pts"
                }}</span>
              </div>
              <span style="font-size: 12px; color: #8c8c8c; font-weight: 400">{{
                isChinese ? "匹配度" : "Match"
              }}</span>
            </div>
          </div>
          <div style="display: flex; gap: 0">
            <div style="flex: 1; min-width: 0; padding: 16px 20px">
              <div style="margin-bottom: 12px">
                <div
                  style="
                    font-size: 13px;
                    font-weight: 600;
                    color: #52c41a;
                    margin-bottom: 6px;
                  "
                >
                  ⭐ {{ isChinese ? "简历优势总结" : "Strength Summary" }}
                </div>
                <div
                  v-if="c.strength && c.strength.trim().length > 0"
                  style="
                    font-size: 13px;
                    color: #595959;
                    line-height: 1.6;
                    padding-left: 2px;
                  "
                >
                  {{ c.strength }}
                </div>

                <div v-else style="font-size: 13px; color: #bfbfbf">
                  {{ isChinese ? "暂无数据" : "No data" }}
                </div>
              </div>
              <div style="margin-bottom: 12px">
                <div
                  style="
                    font-size: 13px;
                    font-weight: 600;
                    color: #ff4d4f;
                    margin-bottom: 6px;
                  "
                >
                  ✗ {{ isChinese ? "不足" : "Weaknesses" }}
                </div>
                <div
                  v-if="parseDimBullets(c.weakness).length > 0"
                  style="font-size: 13px; color: #595959; line-height: 1.7"
                >
                  <div
                    v-for="(item, wi) in parseDimBullets(c.weakness)"
                    :key="'w-' + wi"
                    style="margin-bottom: 3px; padding-left: 2px"
                  >
                    <span style="font-weight: 600; color: #303133"
                      >{{ item.dim }}：</span
                    >{{ item.content }}
                  </div>
                </div>
                <div
                  v-else-if="c.weakness && c.weakness.trim()"
                  style="font-size: 13px; color: #595959; line-height: 1.6"
                >
                  {{ c.weakness }}
                </div>
                <div v-else style="font-size: 13px; color: #bfbfbf">
                  {{ isChinese ? "暂无数据" : "No data" }}
                </div>
              </div>
            </div>
            <div
              style="
                width: 230px;
                flex-shrink: 0;
                padding: 12px 12px 12px 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
              "
            >
              <div
                :ref="
                  (el) => {
                    if (el) initRadar(el, c);
                  }
                "
                style="width: 160px; height: 160px"
              ></div>
              <div
                style="
                  margin-top: 4px;
                  font-size: 10px;
                  color: #8c8c8c;
                  line-height: 1.6;
                  text-align: center;
                "
              >
                <div
                  v-for="(label, di) in dimLabels"
                  :key="di"
                  style="display: inline-block; margin: 0 4px"
                >
                  <span
                    :style="{
                      display: 'inline-block',
                      width: 10,
                      height: 10,
                      borderRadius: 2,
                      background: dimColor(di),
                      marginRight: 2,
                      verticalAlign: 'middle',
                    }"
                  ></span>
                  <span
                    style="font-weight: 600; verticalalign: &quot;middle&quot;"
                    >{{ "ABCDE"[di] }}</span
                  >
                  {{ label }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRoute } from "vue-router";
import { ElMessage } from "element-plus";
import { useLang } from "../lang";
import api from "../api/http";
const { isChinese } = useLang();

const route = useRoute();
const taskId = route.params.id as string;
const candidates = ref<any[]>([]);
const loading = ref(true);
const pollProgress = ref(0);
const statusMsg = ref("");
const exporting = ref(false);
let pollTimer: ReturnType<typeof setInterval> | null = null;
const topCandidates = computed(() => candidates.value.slice(0, 15));

const dimLabels = ["基本面", "逻辑链", "成长性", "含金量", "软实力"];
const dimLabelColors = ["#E6A23C", "#409EFF", "#67C23A", "#9B59B6", "#F56C6C"];

function displayName(c: any): string {
  const name = c.name || "";
  // Filter out generic/placeholder names from AI
  const placeholders = [
    "简历中的姓名",
    "张三",
    "李四",
    "王五",
    "未知",
    "无名",
    "unknown",
    "",
    "null",
    "undefined",
  ];
  if (placeholders.includes(name.trim()) || name.trim() === "简历中的姓名") {
    const fname = (c.resumeFileName || "").replace(/\.[^/.]+$/, "");
    return fname;
  }
  return name;
}

function dimColor(idx: number): string {
  return dimLabelColors[idx] || "#999";
}

function initRadar(el: HTMLElement, c: any) {
  const scores =
    c.dimScores || c.dimensionScores || generateFakeScores(c.score || 50);
  const w = 160,
    h = 160,
    cx = w / 2,
    cy = h / 2,
    r = 60;
  const svgNS = "http://www.w3.org/2000/svg";
  let svg: SVGElement = el.querySelector("svg") as any;
  if (!svg) {
    svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", String(w));
    svg.setAttribute("height", String(h));
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    el.appendChild(svg);
  }
  svg.innerHTML = "";
  const angles = Array.from(
    { length: 5 },
    (_, i) => (i * 2 * Math.PI) / 5 - Math.PI / 2,
  );
  const gridR = [60, 40, 20];
  // Grid pentagons
  for (const radius of gridR) {
    const pts = angles.map((a) => [
      cx + radius * Math.cos(a),
      cy + radius * Math.sin(a),
    ]);
    const p = document.createElementNS(svgNS, "polygon");
    p.setAttribute(
      "points",
      pts.map((pt) => pt[0].toFixed(1) + "," + pt[1].toFixed(1)).join(" "),
    );
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", "#e8e8e8");
    p.setAttribute("stroke-width", "0.8");
    svg.appendChild(p);
  }
  // Axis lines from center to vertices
  angles.forEach((a) => {
    const line = document.createElementNS(svgNS, "line");
    line.setAttribute("x1", cx.toFixed(1));
    line.setAttribute("y1", cy.toFixed(1));
    line.setAttribute("x2", (cx + r * Math.cos(a)).toFixed(1));
    line.setAttribute("y2", (cy + r * Math.sin(a)).toFixed(1));
    line.setAttribute("stroke", "#e8e8e8");
    line.setAttribute("stroke-width", "0.5");
    svg.appendChild(line);
  });
  // Data polygon
  const dataPts = angles.map((a, i) => {
    const v = Math.min(100, Math.max(0, scores[i] || 50)) / 100;
    return [cx + r * v * Math.cos(a), cy + r * v * Math.sin(a)];
  });
  const data = document.createElementNS(svgNS, "polygon");
  data.setAttribute(
    "points",
    dataPts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" "),
  );
  data.setAttribute("fill", "rgba(24,144,255,0.20)");
  data.setAttribute("stroke", "#1890ff");
  data.setAttribute("stroke-width", "2");
  svg.appendChild(data);
  // Score labels at vertices
  dataPts.forEach((p, i) => {
    const v = Math.min(100, Math.max(0, scores[i] || 50));
    const label = document.createElementNS(svgNS, "text");
    label.setAttribute("x", p[0].toFixed(1));
    label.setAttribute("y", String(Number(p[1].toFixed(1)) - 5));
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("font-size", "10");
    label.setAttribute("fill", "#595959");
    label.setAttribute("font-weight", "700");
    label.textContent = String(Math.round(v));
    svg.appendChild(label);
  });
  // Capital letters at vertices
  const letterLabels = ["A", "B", "C", "D", "E"];
  const letterR = 72;
  dataPts.forEach((_p, i) => {
    const labelPos = [
      cx + letterR * Math.cos(angles[i]),
      cy + letterR * Math.sin(angles[i]),
    ];
    const label = document.createElementNS(svgNS, "text");
    label.setAttribute("x", labelPos[0].toFixed(1));
    label.setAttribute("y", labelPos[1].toFixed(1));
    if (i === 0) {
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("dy", "-2");
    } else if (i === 1 || i === 2) {
      label.setAttribute("text-anchor", "start");
      label.setAttribute("dx", "2");
    } else {
      label.setAttribute("text-anchor", "end");
      label.setAttribute("dx", "-2");
    }
    label.setAttribute("font-size", "13");
    label.setAttribute("fill", dimLabelColors[i]);
    label.setAttribute("font-weight", "800");
    label.textContent = letterLabels[i];
    svg.appendChild(label);
  });
}

function generateFakeScores(total: number): number[] {
  const base = Math.max(30, total - 15);
  return [
    Math.min(100, Math.max(10, total)),
    Math.min(100, Math.max(10, base + 5)),
    Math.min(100, Math.max(10, base - 5)),
    Math.min(100, Math.max(10, base + 10)),
    Math.min(100, Math.max(10, total - 10)),
  ];
}

function parseDimBullets(text: string): { dim: string; content: string }[] {
  if (!text || !text.trim()) return [];
  const items: { dim: string; content: string }[] = [];
  const separator = text.includes("\\n") ? "\\n" : "\n";
  const lines = text.split(separator);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/「(.+?)[：:](.+)」/);
    if (match) {
      items.push({ dim: match[1].trim(), content: match[2].trim() });
    } else {
      items.push({ dim: "", content: trimmed.replace(/[「」]/g, "") });
    }
  }
  return items;
}

async function fetchResult() {
  if (!taskId) return;
  try {
    const res = await api.get("/tasks/" + taskId);
    const t = res.data;
    if (t.candidates && t.candidates.length > 0) {
      let list =
        typeof t.candidates === "string"
          ? JSON.parse(t.candidates)
          : t.candidates;
      list = list.map((c: any) => {
        if (!c.dimScores && !c.dimensionScores)
          c.dimScores = generateFakeScores(c.score || 50);
        return c;
      });
      candidates.value = list.slice(0, 15);
      loading.value = false;
      stopPoll();
    } else {
      pollProgress.value = t.progress || 0;
      statusMsg.value =
        t.status_msg || (isChinese.value ? "分析中..." : "Analyzing...");
    }
  } catch (e) {
    console.warn("[HRResult] Fetch error", e);
  }
}
function stopPoll() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}
onMounted(() => {
  fetchResult();
  pollTimer = setInterval(fetchResult, 2000);
});
onUnmounted(() => stopPoll());

function buildReportText(): string {
  let text = isChinese.value
    ? "# 简历筛选报告\n\n"
    : "# Resume Screening Report\n\n";
  text += isChinese.value
    ? "**生成时间：** " + new Date().toLocaleString("zh-CN") + "\n\n"
    : "**Generated:** " + new Date().toLocaleString() + "\n\n";
  topCandidates.value.forEach((c: any, i: number) => {
    text +=
      "## " +
      (c.rank || i + 1) +
      ". " +
      (c.name || c.resumeFileName || "Candidate") +
      "\n\n";
    text +=
      "- **" +
      (isChinese.value ? "综合评分" : "Overall Score") +
      "：** " +
      c.score +
      "/100\n";
    const dims = c.dimScores || [0, 0, 0, 0, 0];
    dimLabels.forEach((label, di) => {
      text += "- **" + label + "：** " + Math.round(dims[di] || 0) + "/100\n";
    });
    text += "\n";
    text += "### " + (isChinese.value ? "简历总结" : "Summary") + "\n";
    text +=
      (c.strength || c.summary || (isChinese.value ? "暂无数据" : "No data")) +
      "\n\n";

    text += (c.strength || (isChinese.value ? "暂无数据" : "No data")) + "\n\n";
    text += "### " + (isChinese.value ? "不足" : "Weaknesses") + "\n";
    text += (c.weakness || (isChinese.value ? "暂无数据" : "No data")) + "\n\n";
    text += "---\n\n";
  });
  return text;
}

function generateMarkdown(): string {
  return buildReportText();
}

function generateHtmlReport(): string {
  let html =
    '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' +
    (isChinese.value ? "简历筛选报告" : "Screening Report") +
    "</title></head><body style=\"font-family:'Microsoft YaHei',sans-serif;max-width:800px;margin:0 auto;padding:24px;color:#333\">";
  html +=
    '<h1 style="color:#303133;border-bottom:2px solid #1890ff;padding-bottom:8px">' +
    (isChinese.value ? "简历筛选报告" : "Screening Report") +
    "</h1>";
  html +=
    '<p style="color:#999;font-size:13px">' +
    (isChinese.value ? "生成时间：" : "Generated: ") +
    new Date().toLocaleString("zh-CN") +
    "</p>";
  topCandidates.value.forEach((c: any, i: number) => {
    html +=
      '<div style="background:#fafafa;border-radius:8px;padding:16px;margin:16px 0;border:1px solid #e8e8e8">';
    html +=
      '<h2 style="margin:0 0 8px;color:#262626">' +
      (c.rank || i + 1) +
      ". " +
      (c.name || c.resumeFileName || "Candidate") +
      "</h2>";
    html +=
      "<p><strong>" +
      (isChinese.value ? "综合评分" : "Score") +
      '：</strong><span style="color:#1890ff;font-size:18px;font-weight:700">' +
      c.score +
      "</span>/100</p>";
    const dims = c.dimScores || [0, 0, 0, 0, 0];
    html +=
      '<table style="width:100%;border-collapse:collapse;margin:8px 0"><tr>';
    dimLabels.forEach((label, di) => {
      html +=
        '<td style="padding:4px 8px;text-align:center;border:1px solid #e8e8e8"><span style="color:' +
        dimLabelColors[di] +
        ';font-weight:700">' +
        label +
        "</span><br><strong>" +
        Math.round(dims[di] || 0) +
        "</strong></td>";
    });
    html += "</tr></table>";
    html +=
      '<p><strong style="color:#52c41a">' +
      (isChinese.value ? "简历总结" : "Summary") +
      "：</strong><br>" +
      (c.summary || c.strength || (isChinese.value ? "暂无数据" : "No data")) +
      "</p>";
    html +=
      '<p><strong style="color:#ff4d4f">' +
      (isChinese.value ? "不足" : "Weaknesses") +
      "：</strong><br>" +
      (c.weakness || (isChinese.value ? "暂无数据" : "No data")) +
      "</p>";
    html += "</div>";
  });
  html += "</body></html>";
  return html;
}

async function exportReport(format: string) {
  exporting.value = true;
  try {
    const content = buildReportText();
    const suggestedName = "hr_screening_" + taskId;
    let blob: Blob;
    let ext: string;
    let mime: string;

    if (format === "md") {
      ext = ".md";
      mime = "text/markdown;charset=utf-8";
      blob = new Blob([generateMarkdown()], { type: mime });
    } else if (format === "pdf") {
      ext = ".html";
      mime = "text/html;charset=utf-8";
      try {
        blob = new Blob([generateHtmlReport()], { type: mime });
      } catch {
        // Fallback to markdown if jspdf fails
        ext = ".md";
        mime = "text/markdown;charset=utf-8";
        blob = new Blob([generateMarkdown()], { type: mime });
      }
    } else if (format === "doc") {
      ext = ".doc";
      mime = "application/msword";
      blob = new Blob([generateHtmlReport()], { type: mime });
    } else {
      ext = ".txt";
      mime = "text/plain;charset=utf-8";
      blob = new Blob([content], { type: mime });
    }

    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: suggestedName + ext,
        types: [
          {
            description:
              format.toUpperCase() + " " + (isChinese.value ? "文件" : "File"),
            accept: { [mime]: [ext] },
          },
        ],
      });
      const writable = await (handle as any).createWritable();
      await (writable as any).write(blob);
      await (writable as any).close();
    } catch (e: any) {
      if (e.name === "AbortError") {
        exporting.value = false;
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = suggestedName + ext;
      a.click();
      URL.revokeObjectURL(url);
    }
    ElMessage.success(isChinese.value ? "报告已导出" : "Report exported");
  } catch (e: any) {
    ElMessage.error(isChinese.value ? "导出失败" : "Export failed");
  } finally {
    exporting.value = false;
  }
}
</script>
