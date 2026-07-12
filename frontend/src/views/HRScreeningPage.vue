﻿﻿﻿<template>
  <div style="max-width:920px;margin:0 auto;padding:24px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <div>
        <h2 style="font-size:22px;color:#303133;margin-bottom:4px">🧑‍💼 {{ t("hr_title") }}</h2>
        <p style="color:#909399;font-size:13px">{{ t("hr_subtitle") }}</p>
      </div>
      <div style="display:flex;gap:8px">
        <el-button @click="$router.push('/')" size="small">🏠 {{ isChinese ? "返回首页" : "Home" }}</el-button>
        <el-button @click="$router.push('/config')" size="small">⚙️ {{ t("btn_config") }}</el-button>
      </div>
    </div>
    <el-card shadow="never" style="margin-bottom:16px;border-radius:8px;border:1px solid #e4e7ed">
      <template #header>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px;color:#303133">📝 {{ t("hr_jd_label") }}</span>
          <el-tag size="small" type="info">{{ isChinese ? "必填" : "Required" }}</el-tag>
        </div>
      </template>
      <el-input v-model="jdText" type="textarea" :rows="6" :placeholder="t('jd_placeholder')" />
    </el-card>
    <el-card shadow="never" style="margin-bottom:16px;border-radius:8px;border:1px solid #e4e7ed">
      <template #header>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px;color:#303133">📄 {{ t("hr_resume_upload") }}</span>
          <el-tag size="small" type="warning">{{ isChinese ? "必填" : "Required" }}</el-tag>
        </div>
      </template>
      <div>
        <input type="file" ref="fileInputRef" multiple accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.bmp,.webp" style="display:none" @change="handleFileSelect" />
        <el-button size="small" type="primary" @click="fileInputRef?.click()">{{ t("resume_upload_btn") }}</el-button>
        <span style="margin-left:8px;font-size:12px;color:#909399">{{ files.length > 0 ? (isChinese ? "已选择 " + files.length + " 份文件（最多100份）" : files.length + " files selected (max 100)") : "" }}</span>
      </div>
      <div style="font-size:12px;color:#909399;margin-top:8px">{{ isChinese ? "支持 .pdf / .doc / .docx / .txt / .png / .jpg / .jpeg / .bmp / .webp 格式，可一次性上传最多 100 份简历" : "Supports .pdf .doc .docx .txt .png .jpg .jpeg .bmp .webp. Upload up to 100 resumes." }}</div>
    </el-card>
    <el-button type="primary" size="large" block :loading="loading" @click="handleStart" style="height:48px;font-size:16px">🔍 {{ isChinese ? "开始简历筛选" : "Start Screening" }}</el-button>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue"
import { useRouter } from "vue-router"
import { ElMessage } from "element-plus"
import { useLang } from "../lang"
import { useConfigStore } from "../store/config"
import api from "../api/http"
import * as pdfjsLib from "pdfjs-dist"
pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.0.379/pdf.worker.min.js"

const { t, isChinese } = useLang()
const store = useConfigStore()
const router = useRouter()
const jdText = ref("")
const files = ref<File[]>([])
const fileInputRef = ref<any>(null)
const loading = ref(false)

function handleFileSelect(e: any) {
  const sel = e.target?.files
  if (!sel || sel.length === 0) return
  const MAX = 100, rem = MAX - files.value.length
  if (rem <= 0) { ElMessage.warning(isChinese.value ? "最多可上传100份简历" : "Max 100 resumes"); return }
  let a = 0
  for (const f of sel) {
    if (a >= rem) break
    if (f instanceof File && !files.value.some(ex => ex.name === f.name && ex.size === f.size)) { files.value.push(f); a++ }
  }
  if (a < sel.length) ElMessage.info(isChinese.value ? "已选择 " + files.value.length + " 份（达到上限100）" : files.value.length + " selected (max 100)")
  if (fileInputRef.value) fileInputRef.value.value = ""
}

async function handleStart() {
  if (!jdText.value.trim()) { ElMessage.warning(isChinese.value ? "请输入岗位描述" : "Enter job description"); return }
  if (files.value.length === 0) { ElMessage.warning(isChinese.value ? "请上传简历" : "Upload resumes"); return }
  const ac = store.activeAiConfig
  if (!ac.model || !ac.baseUrl) { ElMessage.warning(t("tip_no_default_model")); return }
  loading.value = true
  try {
    const texts: string[] = [], names: string[] = []
    for (const f of files.value) {
      try {
        if (f.name.endsWith(".txt")) { texts.push(await f.text()); names.push(f.name) }
        else { const fd = new FormData(); fd.append("file", f); const r = await api.post("/tasks/parse-resume", fd); if (r.data.text) { texts.push(r.data.text); names.push(f.name) } }
      } catch (e: any) { console.warn("[HR] Parse fail:", f.name, e.message) }
    }
    const res = await api.post("/tasks", { query: jdText.value, type: "hr_screening", resumeTexts: texts, resumeFileNames: names, aiConfig: { model: ac.model, baseUrl: ac.baseUrl, apiKey: ac.apiKey } })
    router.push("/hr-result/" + res.data.task_id)
  } catch (e: any) { ElMessage.error(isChinese.value ? "创建失败: " + (e.response?.data?.error || e.message) : "Failed: " + (e.message)) }
  finally { loading.value = false }
}
</script>

