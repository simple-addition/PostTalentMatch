<template>
  <div style="max-width: 920px; margin: 0 auto; padding: 24px">
    <h2 style="margin-bottom: 4px; font-size: 22px; color: #303133">{{ t("app_title") }}</h2>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <div><p style="color: #909399; font-size: 13px">{{ t("app_subtitle") }}</p></div>
      <div style="display:flex;align-items:center;gap:8px">
        <span style="font-size:12px;color:#999">{{ t("lang_label") }}</span>
        <el-select v-model="currentLang" size="small" style="width:130px" @change="handleLangChange">
          <el-option :label="t('lang_zh')" value="zh-CN" />
          <el-option :label="t('lang_en')" value="en" />
        </el-select>
      </div>
    </div>

    <!-- Job Info -->
    <el-card shadow="never" style="margin-bottom: 16px; border-radius: 8px; border: 1px solid #e4e7ed">
      <template #header>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px;color:#303133">📪 {{ t("form_jd_text") }}</span>
          <el-tag size="small" type="info">{{ isChinese ? "必填" : "Required" }}</el-tag>
        </div>
      </template>
      <el-form label-position="top">
        <el-form-item :label="t('form_jd_text')">
          <el-input v-model="form.jdText" type="textarea" :rows="4" :placeholder="t('jd_placeholder')" />
        </el-form-item>
        <el-divider style="margin:8px 0">
          <el-tag size="small" type="success">{{ isChinese ? "或" : "OR" }}</el-tag>
        </el-divider>
        <el-form-item :label="t('form_jd_url')">
          <div style="display:flex;gap:8px">
            <el-input v-model="form.jdUrl" :placeholder="t('url_placeholder')" style="flex:1" />
            <el-button @click="fetchJdFromUrl" :loading="fetchingUrl" type="primary" :disabled="!form.jdUrl">{{ t("btn_fetch") }}</el-button>
          </div>
          <div style="font-size:12px;color:#909399;margin-top:4px">{{ t("fetch_url_hint") }}</div>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Company Name -->
    <el-card shadow="never" style="margin-bottom: 16px; border-radius: 8px; border: 1px solid #e4e7ed">
      <template #header>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px;color:#303133"><strong>{{ t("form_company_label") }}</strong></span>
          <el-tag size="small" type="warning">{{ isChinese ? "必填" : "Required" }}</el-tag>
        </div>
      </template>
      <el-form label-position="top">
        <el-form-item :label="t('form_company_label')">
          <el-input v-model="form.companyName" :placeholder="t('company_placeholder')" size="large" style="font-weight:600" />
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Resume Upload -->
    <el-card v-if="getShowResume()" shadow="never" style="margin-bottom: 16px; border-radius: 8px; border: 1px solid #e4e7ed">
      <template #header>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px;color:#303133">📫 {{ t("form_resume") }}</span>
          <el-tag size="small" type="warning">{{ isChinese ? "可选" : "Optional" }}</el-tag>
        </div>
      </template>
      <el-upload ref="uploadRef" :auto-upload="false" :show-file-list="true" accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.bmp,.webp" :limit="1" :on-change="handleFileChange">
        <el-button size="small" type="primary">{{ t("resume_upload_btn") }}</el-button>
        <template #tip>
          <div style="font-size: 12px; color: #999; margin-top: 4px">{{ t("resume_type_hint") }}</div>
        </template>
      </el-upload>
    </el-card>

    <!-- Data Collection -->
    <el-card v-if="getShowUrlCollection()" shadow="never" style="margin-bottom: 16px; border-radius: 8px; border: 1px solid #e4e7ed">
      <template #header>
        <div style="display:flex;align-items:center;gap:8px">
          <span style="font-weight:600;font-size:15px;color:#303133">🔆 {{ t("config_url_header_full") }}</span>
          <el-tag size="small" type="info">{{ isChinese ? "可选" : "Optional" }}</el-tag>
        </div>
      </template>
      <el-form label-position="top">
        <el-form-item :label="t('config_url_header')">
          <div v-for="(url, idx) in form.urls" :key="idx" style="display: flex; align-items: center; margin-bottom: 8px; gap: 8px">
            <el-input v-model="form.urls[idx]" :placeholder="t('url_placeholder')">
              <template #prepend>
                <el-select v-model="form.urlTypes[idx]" style="width: 100px">
                  <el-option :label="t('config_url_company')" value="company" />
                  <el-option :label="t('config_url_job')" value="job" />
                  <el-option :label="isChinese ? '行业资讯' : 'Industry'" value="industry" />
                  <el-option :label="isChinese ? '其他' : 'Other'" value="other" />
                </el-select>
              </template>
            </el-input>
            <el-button v-if="form.urls.length > 1" @click="removeUrl(idx)" circle size="small"><el-icon><Close /></el-icon></el-button>
            <el-button @click="openUrl(form.urls[idx])" circle size="small" :disabled="!form.urls[idx]"><el-icon><Link /></el-icon></el-button>
          </div>
          <div style="display: flex; gap: 8px; margin-top: 4px">
            <el-button type="dashed" @click="addUrl" size="small">+ {{ t("btn_add") }}</el-button>
            <el-button type="dashed" @click="$router.push('/config')" size="small">⚙️ {{ t("btn_config") }}</el-button>
          </div>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Analyze Button -->
    <div style="text-align:center;margin:32px 0">
      <el-button type="primary" size="large" style="padding:16px 48px;font-size:16px;font-weight:600;border-radius:8px" @click="handleStart" :loading="loading">
        {{ t("btn_analyse") }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from "vue"
import { useLang } from "../lang"
import { useRouter } from "vue-router"
import { ElMessage } from "element-plus"
import { Close, Link } from "@element-plus/icons-vue"
import api from "../api/http"

const { t, currentLang, isChinese, switchLang } = useLang()
const router = useRouter()
const uploadRef = ref()
const loading = ref(false)
const fetchingUrl = ref(false)
const uploadedFile = ref<File | null>(null)

const form = reactive({
  jdText: "",
  jdUrl: "",
  companyName: "",
  urls: [""],
  urlTypes: ["company"],
})

function addUrl() { form.urls.push(""); form.urlTypes.push("company") }
function removeUrl(idx: number) { form.urls.splice(idx, 1); form.urlTypes.splice(idx, 1) }
function openUrl(url: string) { if (url) window.open(url, "_blank") }

function handleFileChange(file: any) {
  uploadedFile.value = file.raw || file
  console.log("[SearchPage] File selected:", uploadedFile.value?.name)
}

function handleLangChange(val: string) {
  switchLang(val)
  ElMessage.info(t("tip_lang_changed"))
}

function isValidJD(text: string): boolean {
  const keywords = ["招聘", "岗位", "职责", "要求", "任职", "工作", "薪资", "经验", "学历", "Job", "Position", "Responsibilities", "Qualifications"]
  const lower = text.toLowerCase()
  return keywords.some(k => lower.includes(k))
}

async function fetchJdFromUrl() {
  if (!form.jdUrl.trim()) return
  fetchingUrl.value = true
  try {
    const res = await api.post("/tasks/fetch-url", { url: form.jdUrl })
    const text = res.data.text || ""
    if (text.length > 50) {
      form.jdText = text
      ElMessage.success(isChinese.value ? "抓取成功" : "Fetched successfully")
    } else {
      ElMessage.warning(isChinese.value ? "未能从该URL提取到有效内容" : "Could not extract content from URL")
    }
  } catch (e: any) {
    ElMessage.error(isChinese.value ? "抓取失败: " + (e.response?.data?.error || e.message) : "Fetch failed: " + (e.response?.data?.error || e.message))
  } finally {
    fetchingUrl.value = false
  }
}

// Read global config for feature visibility
function getShowResume() {
  try {
    const cfg = JSON.parse(localStorage.getItem("global_config") || "{}");
    return cfg.showResumeUpload !== false;
  } catch(e) { return true; }
}
function getShowUrlCollection() {
  try {
    const cfg = JSON.parse(localStorage.getItem("global_config") || "{}");
    return cfg.showUrlCollection !== false;
  } catch(e) { return true; }
}

async function handleStart() {
  // Validation 1: Job info (text or URL)
  const hasText = form.jdText.trim().length > 0
  const hasUrl = form.jdUrl.trim().length > 0
  if (!hasText && !hasUrl) {
    ElMessage.warning(t("tip_no_jd"))
    return
  }

  // Validation 2: Company name
  if (!form.companyName.trim()) {
    ElMessage.warning(t("tip_no_company_name"))
    return
  }

  // Validation 3: AI model
  try {
    const cfg = JSON.parse(localStorage.getItem("global_config") || "{}")
    const idx = cfg.defaultModelIdx ?? -1
    const ms = cfg.models || []
    const singleOk = cfg.useSingleAsDefault && cfg.currentModel && cfg.apiBaseUrl && cfg.apiKey
    const multiOk = idx >= 0 && idx < ms.length && ms[idx].name && ms[idx].baseUrl && ms[idx].apiKey
    if (!singleOk && !multiOk) {
      ElMessage.warning(t("tip_no_default_model"))
      return
    }
  } catch (e: any) {
    ElMessage.warning(isChinese.value ? "读取配置异常" : "Config read error")
    return
  }

  loading.value = true
  try {
    const rawCfg = JSON.parse(localStorage.getItem("global_config") || "{}")
    const ms = rawCfg.models || []
    const idx = rawCfg.defaultModelIdx ?? -1
    let aiModel = "", aiBaseUrl = "", aiApiKey = ""
    if (idx >= 0 && idx < ms.length && ms[idx].name) {
      aiModel = ms[idx].name; aiBaseUrl = ms[idx].baseUrl; aiApiKey = ms[idx].apiKey
    } else if (rawCfg.useSingleAsDefault && rawCfg.currentModel && rawCfg.apiBaseUrl) {
      aiModel = rawCfg.currentModel; aiBaseUrl = rawCfg.apiBaseUrl; aiApiKey = rawCfg.apiKey
    }

    let resumeText = ""
    let resumeFileName = ""
    // Only parse resume if a valid File object was uploaded
    if (uploadedFile.value && uploadedFile.value instanceof File) {
      resumeFileName = uploadedFile.value.name
      if (resumeFileName.endsWith(".txt")) {
        try {
          resumeText = await uploadedFile.value.text()
        } catch (e: any) {
          console.error("[SearchPage] Failed to read .txt:", e.message)
        }
      } else {
        try {
          const fd = new FormData()
          fd.append("file", uploadedFile.value)
          const parseRes = await api.post("/tasks/parse-resume", fd)
          resumeText = parseRes.data.text || ""
        } catch (e: any) {
          ElMessage.warning(isChinese.value ? "简历文件解析失败: " + (e.response?.data?.error || e.message) : "Resume parse failed: " + (e.response?.data?.error || e.message))
        }
      }
    } else {
      // Clear invalid file reference
      uploadedFile.value = null
    }

    const payload: any = {
      query: form.jdText,
      companyName: form.companyName,
      lang: currentLang.value,
      urls: form.urls.filter((u: string) => u.trim()),
      aiConfig: { model: aiModel, baseUrl: aiBaseUrl, apiKey: aiApiKey },
    }
    if (resumeText) { payload.resumeText = resumeText; payload.resumeFileName = resumeFileName }

    const cfg = JSON.parse(localStorage.getItem("global_config") || "{}")
    const groups = cfg.urlGroups || {}
    const allUrls: string[] = []
    for (const g of ["company", "job", "social"]) {
      if (groups[g]) allUrls.push(...groups[g].filter((u: any) => u.enabled).map((u: any) => u.url))
    }
    if (groups.extras) {
      for (const k of Object.keys(groups.extras)) {
        allUrls.push(...groups.extras[k].filter((u: any) => u.enabled).map((u: any) => u.url))
      }
    }
    payload.urls = [...new Set([...payload.urls, ...allUrls.filter(Boolean)])]

    const res = await api.post("/tasks", payload)
    const taskId = res.data.task_id
    localStorage.setItem("current_task_id", taskId)
    localStorage.setItem("last_analysis_time", String(Date.now()))
    router.push("/result/" + taskId)
  } catch (e: any) {
    ElMessage.error(isChinese.value ? "创建任务失败: " + (e.response?.data?.error || e.message) : "Task creation failed: " + (e.response?.data?.error || e.message))
  } finally {
    loading.value = false
  }
}
</script>
