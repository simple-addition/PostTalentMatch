﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿
<template>
  <div style="max-width: 920px; margin: 0 auto; padding: 24px">
    <h2 style="margin-bottom: 4px; font-size: 22px; color: #303133">
      {{ t("app_title") }}
    </h2>
    <div
      style="
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 24px;
      "
    >
      <div>
        <p style="color: #909399; font-size: 13px">{{ t("app_subtitle") }}</p>
      </div>
      <div style="display: flex; align-items: center; gap: 8px">
        <el-button @click="$router.push('/config')" size="small"
          >⚙️ {{ t("btn_config") }}</el-button
        >
        <span style="font-size: 12px; color: #999">{{ t("lang_label") }}</span>
        <el-select
          v-model="currentLang"
          size="small"
          style="width: 130px"
          @change="handleLangChange"
        >
          <el-option :label="t('lang_zh')" value="zh-CN" />
          <el-option :label="t('lang_en')" value="en" />
        </el-select>
      </div>
    </div>

    <!-- Job Info -->
    <el-card
      shadow="never"
      style="margin-bottom: 16px; border-radius: 8px; border: 1px solid #e4e7ed"
    >
      <template #header>
        <div style="display: flex; align-items: center; gap: 8px">
          <span style="font-weight: 600; font-size: 15px; color: #303133"
            >📪 {{ t("form_jd_text") }}</span
          >
          <el-tag size="small" type="info">{{
            isChinese ? "必填" : "Required"
          }}</el-tag>
        </div>
      </template>
      <el-form label-position="top">
        <el-form-item :label="t('form_jd_text')">
          <el-input
            v-model="form.jdText"
            type="textarea"
            :rows="4"
            :placeholder="t('jd_placeholder')"
          />
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Company Name -->
    <el-card
      shadow="never"
      style="margin-bottom: 16px; border-radius: 8px; border: 1px solid #e4e7ed"
    >
      <template #header>
        <div style="display: flex; align-items: center; gap: 8px">
          <span style="font-weight: 600; font-size: 15px; color: #303133"
            ><strong>{{ t("form_company_label") }}</strong></span
          >
          <el-tag size="small" type="warning">{{
            isChinese ? "必填" : "Required"
          }}</el-tag>
        </div>
      </template>
      <el-form label-position="top">
        <el-form-item :label="t('form_company_label')">
          <el-input
            v-model="form.companyName"
            :placeholder="t('company_placeholder')"
            size="large"
            style="font-weight: 600"
          />
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Resume Upload -->
    <el-card
      v-if="getShowResume()"
      shadow="never"
      style="margin-bottom: 16px; border-radius: 8px; border: 1px solid #e4e7ed"
    >
      <template #header>
        <div style="display: flex; align-items: center; gap: 8px">
          <span style="font-weight: 600; font-size: 15px; color: #303133"
            >📫 {{ t("form_resume") }}</span
          >
          <el-tag size="small" type="warning">{{
            isChinese ? "可选" : "Optional"
          }}</el-tag>
        </div>
      </template>
      <div style="display: flex; flex-direction: column; gap: 8px">
        <div>
          <input
            type="file"
            ref="fileInputRef"
            multiple
            accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg,.bmp,.webp"
            style="display: none"
            @change="handleNativeFileSelect"
          /><el-button
            size="small"
            type="primary"
            @click="$refs.fileInputRef.click()"
            >{{ t("resume_upload_btn") }}</el-button
          ><span style="margin-left: 8px; font-size: 12px; color: #909399">{{
            uploadedFiles.length > 0
              ? isChinese
                ? "已选择 " + uploadedFiles.length + " 份文件"
                : uploadedFiles.length + " files selected"
              : ""
          }}</span>
        </div>
      </div>
      <div style="font-size: 12px; color: #909399; margin-top: 4px">
        {{ t("resume_multi_hint") }}
      </div>
    </el-card>

    <!-- Data Collection -->
    <el-card
      v-if="getShowUrlCollection()"
      shadow="never"
      style="margin-bottom: 16px; border-radius: 8px; border: 1px solid #e4e7ed"
    >
      <template #header>
        <div style="display: flex; align-items: center; gap: 8px">
          <span style="font-weight: 600; font-size: 15px; color: #303133"
            >🔆 {{ t("config_url_header_full") }}</span
          >
          <el-tag size="small" type="info">{{
            isChinese ? "可选" : "Optional"
          }}</el-tag>
        </div>
      </template>
      <el-form label-position="top">
        <el-form-item :label="t('config_url_header')">
          <div
            v-for="(url, idx) in form.urls"
            :key="idx"
            style="
              display: flex;
              align-items: center;
              margin-bottom: 8px;
              gap: 8px;
            "
          >
            <el-input
              v-model="form.urls[idx]"
              :placeholder="t('url_placeholder')"
            >
              <template #prepend>
                <el-select v-model="form.urlTypes[idx]" style="width: 100px">
                  <el-option :label="t('config_url_company')" value="company" />
                  <el-option :label="t('config_url_job')" value="job" />
                  <el-option
                    :label="isChinese ? '行业资讯' : 'Industry'"
                    value="industry"
                  />
                  <el-option
                    :label="isChinese ? '其他' : 'Other'"
                    value="other"
                  />
                </el-select>
              </template>
            </el-input>
            <el-button
              v-if="form.urls.length > 1"
              @click="removeUrl(idx)"
              circle
              size="small"
              ><el-icon><Close /></el-icon
            ></el-button>
            <el-button
              @click="openUrl(form.urls[idx])"
              circle
              size="small"
              :disabled="!form.urls[idx]"
              ><el-icon><Link /></el-icon
            ></el-button>
          </div>
          <div style="display: flex; gap: 8px; margin-top: 4px">
            <el-button type="dashed" @click="addUrl" size="small"
              >+ {{ t("btn_add") }}</el-button
            >
            <el-button
              type="dashed"
              @click="$router.push('/config')"
              size="small"
              >⚙️ {{ t("btn_config") }}</el-button
            >
          </div>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Analyze Button -->
    <div style="text-align: center; margin: 32px 0">
      <el-button
        type="primary"
        size="large"
        style="
          padding: 16px 48px;
          font-size: 16px;
          font-weight: 600;
          border-radius: 8px;
        "
        @click="handleStart"
        :loading="loading"
      >
        {{ t("btn_analyse") }}
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from "vue";
import { useLang } from "../lang";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { Close, Link } from "@element-plus/icons-vue";
import api from "../api/http";
import { useConfigStore } from "../store/config";

const { t, currentLang, isChinese, switchLang } = useLang();
const router = useRouter();
const store = useConfigStore();
const loading = ref(false);
const uploadedFile = ref<File | null>(null);

const form = reactive({
  jdText: "",
  jdUrl: "",
  companyName: "",
  urls: [""],
  urlTypes: ["company"],
});

function addUrl() {
  form.urls.push("");
  form.urlTypes.push("company");
}
function removeUrl(idx: number) {
  form.urls.splice(idx, 1);
  form.urlTypes.splice(idx, 1);
}
function openUrl(url: string) {
  if (url) window.open(url, "_blank");
}

// Multi-file upload handler using native file input
const fileInputRef = ref<any>(null);
const uploadedFiles = ref<File[]>([]);
function handleNativeFileSelect(e: any) {
  const files = e.target?.files;
  if (!files || files.length === 0) return;
  const MAX_FILES = 50;
  const remaining = MAX_FILES - uploadedFiles.value.length;
  if (remaining <= 0) {
    ElMessage.warning(isChinese.value ? "最多可上传50份简历" : "Maximum 50 resumes allowed");
    return;
  }
  let added = 0;
  for (const file of files) {
    if (added >= remaining) break;
    if (file instanceof File) {
      const exists = uploadedFiles.value.some(
        (f) => f.name === file.name && f.size === file.size,
      );
      if (!exists) {
        uploadedFiles.value.push(file);
        added++;
      }
    }
  }
  if (added < files.length) {
    ElMessage.info(isChinese.value ? "已选择 " + uploadedFiles.value.length + " 份文件（最多50份）" : uploadedFiles.value.length + " files selected (max 50)");
  }
  console.log(
    "[SearchPage] Files selected:",
    uploadedFiles.value.length,
    uploadedFiles.value.map((f) => f.name),
  );
  // Reset input so same files can be re-selected
  if (fileInputRef.value) fileInputRef.value.value = "";
}
function handleLangChange(val: string) {
  switchLang(val);
  ElMessage.info(t("tip_lang_changed"));
}

function isValidJD(text: string): boolean {
  const keywords = [
    "招聘",
    "岗位",
    "职责",
    "要求",
    "任职",
    "工作",
    "薪资",
    "经验",
    "学历",
    "Job",
    "Position",
    "Responsibilities",
    "Qualifications",
  ];
  const lower = text.toLowerCase();
  return keywords.some((k) => lower.includes(k));
}

// Read which analysis categories and sub-nodes are enabled
function getEnabledAnalysisNodes() {
  try {
    const enabledCats = store.config.analysisNodes
      ? store.config.analysisNodes
          .filter((n: any) => n.enabled)
          .map((n: any) => n.id)
      : ["position", "company", "profile", "resume", "interview"];
    const enabledSubs: string[] = [];
    if (store.config.categoryNodes) {
      for (const catId of Object.keys(store.config.categoryNodes)) {
        const cat = store.config.categoryNodes[catId];
        if (cat.enabled && cat.subNodes) {
          for (const sub of cat.subNodes) {
            if (sub.enabled) enabledSubs.push(sub.id);
          }
        }
      }
    }
    return { categories: enabledCats, subNodes: enabledSubs };
  } catch (e) {
    return {
      categories: ["position", "company", "profile", "resume", "interview"],
      subNodes: [],
    };
  }
}

// Read global store.config for feature visibility
function getShowResume() {
  try {
    return store.config.showResumeUpload !== false;
  } catch (e) {
    return true;
  }
}
function getShowUrlCollection() {
  try {
    return store.config.showUrlCollection !== false;
  } catch (e) {
    return true;
  }
}

async function handleStart() {
  console.log("[SearchPage] handleStart called");
  console.log(
    "[SearchPage] Form state:",
    JSON.stringify({
      jdText: form.jdText.substring(0, 50),
      companyName: form.companyName,
    }),
  );
  console.log("[SearchPage] Uploaded files:", uploadedFiles.value.length);
  console.log("[SearchPage] Validation 1: Job info check"); // Validation 1: Job info (text or URL)
  const hasText = form.jdText.trim().length > 0;
  const hasUrl = form.jdUrl.trim().length > 0;
  if (!hasText && !hasUrl) {
    ElMessage.warning(t("tip_no_jd"));
    return;
  }

  // Validation 2: Company name
  if (!form.companyName.trim()) {
    ElMessage.warning(t("tip_no_company_name"));
    return;
  }

  console.log("[SearchPage] Validation 3: AI model check"); // Validation 3: AI model
  try {
    const ms = store.config.models || [];
    const idx = store.config.defaultModelIdx ?? -1;
    const hasValidModel = ms.some((m) => m.name && m.baseUrl && m.apiKey);
    const singleOk =
      store.config.useSingleAsDefault &&
      store.config.currentModel &&
      store.config.apiBaseUrl &&
      store.config.apiKey;
    const multiOk =
      idx >= 0 &&
      idx < ms.length &&
      ms[idx].name &&
      ms[idx].baseUrl &&
      ms[idx].apiKey;
    if (!singleOk && !multiOk && !hasValidModel) {
      ElMessage.warning(t("tip_no_default_model"));
      return;
    }
  } catch (e: any) {
    ElMessage.warning(isChinese.value ? "读取配置异常" : "Config read error");
    return;
  }

  loading.value = true;
  console.log("[SearchPage] Starting analysis...");
  try {
    const ms = store.config.models || [];
    const idx = store.config.defaultModelIdx ?? -1;
    let aiModel = "",
      aiBaseUrl = "",
      aiApiKey = "";
    if (idx >= 0 && idx < ms.length && ms[idx].name) {
      aiModel = ms[idx].name;
      aiBaseUrl = ms[idx].baseUrl;
      aiApiKey = ms[idx].apiKey;
    } else if (
      store.config.useSingleAsDefault &&
      store.config.currentModel &&
      store.config.apiBaseUrl
    ) {
      aiModel = store.config.currentModel;
      aiBaseUrl = store.config.apiBaseUrl;
      aiApiKey = store.config.apiKey;
    } else {
      const firstValid = ms.find((m) => m.name && m.baseUrl && m.apiKey);
      if (firstValid) {
        aiModel = firstValid.name;
        aiBaseUrl = firstValid.baseUrl;
        aiApiKey = firstValid.apiKey;
      }
    }

    let resumeText = "";
    let resumeFileName = "";
    // Process multiple resume files
    const resumeTexts: string[] = [];
    const resumeFileNames: string[] = [];
    if (uploadedFiles.value.length > 0) {
      for (const file of uploadedFiles.value) {
        try {
          if (file.name.endsWith(".txt")) {
            const text = await file.text();
            resumeTexts.push(text);
            resumeFileNames.push(file.name);
          } else {
            const fd = new FormData();
            fd.append("file", file);
            const parseRes = await api.post("/tasks/parse-resume", fd);
            if (parseRes.data.text) {
              resumeTexts.push(parseRes.data.text);
              resumeFileNames.push(file.name);
            }
          }
        } catch (e: any) {
          console.warn("[SearchPage] Failed to parse:", file.name, e.message);
        }
      }
      if (resumeTexts.length > 0) {
        resumeText = resumeTexts.join("\n\n=== 下一份简历 ===\n\n");
        resumeFileName = resumeFileNames.join(",");
      }
    }

    const payload: any = {
      query: form.jdText,
      companyName: form.companyName,
      lang: currentLang.value,
      urls: form.urls.filter((u: string) => u.trim()),
      aiConfig: {
        model: aiModel,
        baseUrl: aiBaseUrl,
        apiKey: aiApiKey,
        enabledNodes: getEnabledAnalysisNodes().categories,
        enabledSubNodes: getEnabledAnalysisNodes().subNodes,
      },
      resumeTexts: resumeTexts,
      resumeFileNames: resumeFileNames,
    };
    if (resumeText) {
      payload.resumeText = resumeText;
      payload.resumeFileName = resumeFileName;
    }

    const groups = store.config.urlGroups || {};
    const allUrls: string[] = [];
    for (const g of ["company", "job", "social"]) {
      if (groups[g])
        allUrls.push(
          ...groups[g].filter((u: any) => u.enabled).map((u: any) => u.url),
        );
    }
    if (groups.extras) {
      for (const k of Object.keys(groups.extras)) {
        allUrls.push(
          ...groups.extras[k]
            .filter((u: any) => u.enabled)
            .map((u: any) => u.url),
        );
      }
    }
    payload.urls = [...new Set([...payload.urls, ...allUrls.filter(Boolean)])];

    const res = await api.post("/tasks", payload);
    const taskId = res.data.task_id;
    localStorage.setItem("current_task_id", taskId);
    localStorage.setItem("last_analysis_time", String(Date.now()));
    router.push("/result/" + taskId);
  } catch (e: any) {
    ElMessage.error(
      isChinese.value
        ? "创建任务失败: " + (e.response?.data?.error || e.message)
        : "Task creation failed: " + (e.response?.data?.error || e.message),
    );
  } finally {
    loading.value = false;
  }
}
</script>


