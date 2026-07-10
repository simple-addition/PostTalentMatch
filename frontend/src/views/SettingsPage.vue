﻿﻿﻿﻿﻿﻿﻿<template>
  <div style="max-width:860px;margin:0 auto;padding:24px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <h2 style="font-size:22px;color:#303133">{{ t("config_title") }}</h2>
      <el-button @click="$router.push('/search')" size="small">{{ isChinese ? '返回首页' : 'Back' }}</el-button>
    </div>
    <el-card shadow="never" style="margin-bottom:16px;border-radius:8px;">
      <template #header><span style="font-weight:600;font-size:15px">🤖 {{ t("config_ai_header") }}</span></template>
      <el-form label-position="top">
        <div v-for="(m, idx) in store.config.models" :key="idx" style="border:1px solid #ebeef5;border-radius:6px;padding:12px;margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span style="font-weight:500;font-size:13px;color:#606266">Model #{{ idx+1 }}</span>
            <div style="display:flex;gap:6px;align-items:center">
              <el-radio v-model="store.config.defaultModelIdx" :value="idx" size="small">{{ t("config_ai_default") }}</el-radio>
              <el-button @click="testModel(idx)" size="small" type="primary" :loading="testingIdx === idx">{{ t("config_ai_verify") }}</el-button>
              <el-button @click="removeModel(idx)" size="small" type="danger" plain>{{ t("btn_delete") }}</el-button>
            </div>
          </div>
          <el-row :gutter="12">
            <el-col :span="5">
              <el-select v-model="m.provider" size="small" style="width:100%" @change="onProviderChange(m)">
                <el-option label="OpenAI" value="openai" />
                <el-option label="Ollama" value="ollama" />
                <el-option label="LocalAI" value="localai" />
                <el-option label="LM Studio" value="lmstudio" />
                <el-option label="其他" value="other" />
              </el-select>
            </el-col>
            <el-col :span="7"><el-input v-model="m.name" :placeholder="t('config_ai_model')" size="small" /></el-col>
            <el-col :span="7"><el-input v-model="m.baseUrl" :placeholder="getProviderPlaceholder(m.provider)" size="small" /></el-col>
            <el-col :span="5"><el-input v-model="m.apiKey" type="password" show-password :placeholder="getProviderKeyPlaceholder(m.provider)" size="small" /></el-col>
          </el-row>
          <div v-if="m.provider === 'ollama' || m.provider === 'localai' || m.provider === 'lmstudio'" style="margin-top:6px;font-size:12px;color:#909399">
            {{ isChinese ? '💡 本地模型无需 API Key，留空即可。需先启动本地服务（如 ollama run <model_name>）' : "💡 Local models usually don't need API Key. Start local service first (e.g. ollama run <model_name>)" }}
          </div>
          <div v-if="m.testResult" :style="{marginTop:'8px',fontSize:'12px',color:m.testResult.ok?'#67C23A':'#F56C6C'}">{{ m.testResult.msg }}</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
          <el-button type="dashed" @click="addModel" size="small">+ {{ t("config_ai_add") }}</el-button>
          <el-button type="success" @click="addLocalOllama" size="small" plain>🦙 + Ollama</el-button>
          <el-button type="success" @click="addLocalLMStudio" size="small" plain>🤖 + LM Studio</el-button>
          <el-button type="success" @click="addLocalAI" size="small" plain>🧠 + LocalAI</el-button>
        </div>
        <div v-if="!hasDefaultModel" style="margin-top:8px;font-size:12px;color:#E6A23C">⚠️ {{ t("config_ai_no_default") }}</div>
        <div v-if="testResultMsg" :style="{marginTop:'12px',padding:'8px',borderRadius:'4px',fontSize:'13px',background:testResultOk?'#f0f9eb':'#fef0f0',color:testResultOk?'#67C23A':'#F56C6C'}">{{ testResultMsg }}</div>
      </el-form>
    </el-card>
    <el-card shadow="never" style="margin-bottom:16px;border-radius:8px;">
      <template #header><span style="font-weight:600;font-size:15px">🔍 {{ t("config_search_header") }}</span></template>
      <el-form label-position="top">
        
        <el-form-item :label="isChinese ? 'Search API Config' : 'Search API Config'">
          <el-row :gutter="12" style="width:100%">
            <el-col :span="14"><el-input v-model="store.config.searchApiUrl" placeholder="API URL" size="small" /></el-col>
            <el-col :span="8"><el-input v-model="store.config.searchApiKey" type="password" show-password placeholder="API Key" size="small" /></el-col>
            <el-col :span="2"><el-button @click="testSearchApi" size="small" :loading="testingSearch" type="primary">{{ t("btn_test") }}</el-button></el-col>
          </el-row>
        </el-form-item>
        <div v-if="searchTestResult" :style="{fontSize:'12px',color:searchTestResult.ok?'#67C23A':'#F56C6C',marginTop:'-8px'}">{{ searchTestResult.msg }}</div>
      </el-form>
    </el-card>
    <el-card shadow="never" style="margin-bottom:16px;border-radius:8px;">
      <template #header><span style="font-weight:600;font-size:15px">🌐 {{ t("config_url_header") }}</span></template>
      <p style="color:#909399;font-size:13px">{{ isChinese ? '点击保存按钮保持配置生效' : 'Click Save to persist config' }}</p>
    </el-card>

    <!-- AI Analysis Items with Sub-nodes -->
    <el-card shadow="never" style="margin-bottom:16px;border-radius:8px;">
      <template #header><span style="font-weight:600;font-size:15px">📊 {{ isChinese ? '分析项目配置' : 'Analysis Items' }}</span></template>
      <el-form label-position="top">
        <el-form-item :label="isChinese ? '勾选需要执行的AI分析项目（含二级子项），未勾选的将跳过' : 'Select items & sub-items to analyze'">
          <el-collapse v-model="activeAnalysisCategory" accordion style="width:100%">
            <el-collapse-item :title="'1️⃣ 企业分析 (company)'" name="company">
              <div style="margin-bottom:8px;display:flex;align-items:center;gap:12px">
                <el-switch v-model="store.config.categoryNodes['company'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="store.config.categoryNodes['company'].subNodes" size="small" style="width:100%">
                <el-table-column label="On/Off" width="70">
                  <template #default="{row}">
                    <el-switch v-model="row.enabled" size="small" />
                  </template>
                </el-table-column>
                <el-table-column prop="label" label="分析项目" min-width="200" />
                <el-table-column prop="id" label="ID" width="60" />
              </el-table>
            </el-collapse-item>
            <el-collapse-item :title="'2️⃣ 岗位分析 (position)'" name="position">
              <div style="margin-bottom:8px;display:flex;align-items:center;gap:12px">
                <el-switch v-model="store.config.categoryNodes['position'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="store.config.categoryNodes['position'].subNodes" size="small" style="width:100%">
                <el-table-column label="On/Off" width="70">
                  <template #default="{row}">
                    <el-switch v-model="row.enabled" size="small" />
                  </template>
                </el-table-column>
                <el-table-column prop="label" label="分析项目" min-width="200" />
                <el-table-column prop="id" label="ID" width="60" />
              </el-table>
            </el-collapse-item>
            <el-collapse-item :title="'3️⃣ 简历分析 (resume)'" name="resume">
              <div style="margin-bottom:8px;display:flex;align-items:center;gap:12px">
                <el-switch v-model="store.config.categoryNodes['resume'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="store.config.categoryNodes['resume'].subNodes" size="small" style="width:100%">
                <el-table-column label="On/Off" width="70">
                  <template #default="{row}">
                    <el-switch v-model="row.enabled" size="small" />
                  </template>
                </el-table-column>
                <el-table-column prop="label" label="分析项目" min-width="200" />
                <el-table-column prop="id" label="ID" width="60" />
              </el-table>
            </el-collapse-item>
            <el-collapse-item :title="'4️⃣ 企业人员&求职者画像 (profile)'" name="profile">
              <div style="margin-bottom:8px;display:flex;align-items:center;gap:12px">
                <el-switch v-model="store.config.categoryNodes['profile'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="store.config.categoryNodes['profile'].subNodes" size="small" style="width:100%">
                <el-table-column label="On/Off" width="70">
                  <template #default="{row}">
                    <el-switch v-model="row.enabled" size="small" />
                  </template>
                </el-table-column>
                <el-table-column prop="label" label="分析项目" min-width="200" />
                <el-table-column prop="id" label="ID" width="60" />
              </el-table>
            </el-collapse-item>
            <el-collapse-item :title="'5️⃣ 面试筹备 (interview)'" name="interview">
              <div style="margin-bottom:8px;display:flex;align-items:center;gap:12px">
                <el-switch v-model="store.config.categoryNodes['interview'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="store.config.categoryNodes['interview'].subNodes" size="small" style="width:100%">
                <el-table-column label="On/Off" width="70">
                  <template #default="{row}">
                    <el-switch v-model="row.enabled" size="small" />
                  </template>
                </el-table-column>
                <el-table-column prop="label" label="分析项目" min-width="200" />
                <el-table-column prop="id" label="ID" width="60" />
              </el-table>
            </el-collapse-item>
          </el-collapse>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Custom Analysis Prompt -->
    <el-card shadow="never" style="margin-bottom:16px;border-radius:8px;">
      <template #header><span style="font-weight:600;font-size:15px">📝 {{ isChinese ? '分析提示词' : 'Analysis Prompt' }}</span></template>
      <el-form label-position="top">
        <el-form-item :label="isChinese ? '每次 AI 调用时附加的系统提示词，用于指导分析方向' : 'System prompt appended to every AI call to guide analysis direction'">
          <el-input v-model="store.config.customPrompt" type="textarea" :rows="4" :placeholder="isChinese ? '例如：聚焦分析该企业的技术实力和市场竞争力...' : 'e.g. Focus on analyzing the technical strength and market competitiveness...'" />
        </el-form-item>
      </el-form>
    </el-card>

<el-card shadow="never" style="margin-bottom:16px;border-radius:8px;">
      <template #header><span style="font-weight:600;font-size:15px">👁 {{ isChinese ? '功能显示设置' : 'Feature Visibility' }}</span></template>
      <el-form label-position="top">
        <el-form-item>
          <el-switch v-model="store.config.showResumeUpload" :active-text="isChinese ? '显示简历上传' : 'Show Resume'" :inactive-text="isChinese ? '隐藏简历上传' : 'Hide Resume'" />
        </el-form-item>
        <el-form-item>
          <el-switch v-model="store.config.showUrlCollection" :active-text="isChinese ? '显示数据采集' : 'Show URL Collection'" :inactive-text="isChinese ? '隐藏数据采集' : 'Hide URL Collection'" />
        </el-form-item>
      </el-form>
    </el-card>
    <div style="text-align:center;margin:24px 0">
      <el-button type="primary" size="large" style="padding:12px 48px;font-size:16px" @click="saveConfig">{{ isChinese ? '保存配置' : 'Save Config' }}</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from "vue"
import { useLang } from "../lang"
import { useRouter } from "vue-router"
import { useConfigStore } from "../store/config"
import { ElMessage } from "element-plus"
import api from "../api/http"

const { t, isChinese } = useLang()



const store = useConfigStore()
const router = useRouter()
const testingIdx = ref<number | null>(null)
const testingSearch = ref(false)
const testResultMsg = ref("")
const testResultOk = ref(false)
const searchTestResult = ref<{ ok: boolean; msg: string } | null>(null)

const hasDefaultModel = computed(() => store.config.defaultModelIdx >= 0 && store.config.defaultModelIdx < store.config.models.length)


// Auto-save visibility toggles immediately when changed
watch(() => store.config.showResumeUpload, () => { try { localStorage.setItem("global_config", JSON.stringify({ ...store.config })); } catch(e) {} })
watch(() => store.config.analysisNodes, () => { 
  try { localStorage.setItem("global_config", JSON.stringify({ ...store.config })); } catch(e) {} 
}, { deep: true })
watch(() => store.config.showUrlCollection, () => { try { localStorage.setItem("global_config", JSON.stringify({ ...store.config })); } catch(e) {} })

onMounted(() => {
  // store 初始化时已从 localStorage 加载并合并默认 categoryNodes，此处无需重复加载
  console.log("[Settings] Loaded", store.config.models.length, "models");
})

function saveConfig() {
  try {
    if (store.config.defaultModelIdx < 0 && store.config.models.length > 0) {
      const firstValidIdx = store.config.models.findIndex((m) => m.name && m.baseUrl && m.apiKey)
      if (firstValidIdx >= 0) store.config.defaultModelIdx = firstValidIdx
    }
    localStorage.setItem("global_config", JSON.stringify({ ...store.config }))
    ElMessage.success(isChinese.value ? "配置已保存" : "Config saved")`n    router.push("/")
  } catch (e: any) {
    ElMessage.error(isChinese.value ? "保存失败: " + e.message : "Save failed: " + e.message)
  }
}

function addModel() { store.config.models.push({ provider: "openai", name: "", baseUrl: "", apiKey: "" }) }

function removeModel(idx: number) {
  store.config.models.splice(idx, 1)
  if (store.config.defaultModelIdx === idx) store.config.defaultModelIdx = -1
  else if (store.config.defaultModelIdx > idx) store.config.defaultModelIdx--
}

function onProviderChange(m: any) {
  const presets: Record<string, { baseUrl: string; name: string; apiKey: string }> = {
    ollama: { baseUrl: "http://localhost:11434/v1", name: "llama3", apiKey: "" },
    localai: { baseUrl: "http://localhost:8080/v1", name: "gpt-4", apiKey: "" },
    lmstudio: { baseUrl: "http://localhost:1234/v1", name: "local-model", apiKey: "" },
  };
  const p = presets[m.provider];
  if (p) {
    if (!m.baseUrl || m.baseUrl === "https://api.openai.com/v1") m.baseUrl = p.baseUrl;
    if (m.provider !== "openai" && (!m.apiKey || m.apiKey === "sk-...")) m.apiKey = "";
  }
}

function getProviderPlaceholder(provider: string): string {
  const map: Record<string, string> = {
    openai: "https://api.openai.com/v1",
    ollama: "http://localhost:11434/v1",
    localai: "http://localhost:8080/v1",
    lmstudio: "http://localhost:1234/v1",
    other: "https://your-api.com/v1",
  };
  return map[provider] || "https://api.openai.com/v1";
}

function getProviderKeyPlaceholder(provider: string): string {
  return provider === "openai" ? "sk-..." : "API Key (可选)";
}

function addLocalOllama() {
  store.config.models.push({ provider: "ollama", name: "llama3", baseUrl: "http://localhost:11434/v1", apiKey: "" });
  store.save();
  ElMessage.success(isChinese.value ? "已添加 Ollama 本地模型，请确保已启动 ollama serve" : "Ollama local model added. Make sure ollama serve is running");
}

function addLocalLMStudio() {
  store.config.models.push({ provider: "lmstudio", name: "local-model", baseUrl: "http://localhost:1234/v1", apiKey: "" });
  store.save();
  ElMessage.success(isChinese.value ? "已添加 LM Studio 本地模型" : "LM Studio local model added");
}

function addLocalAI() {
  store.config.models.push({ provider: "localai", name: "gpt-4", baseUrl: "http://localhost:8080/v1", apiKey: "" });
  store.save();
  ElMessage.success(isChinese.value ? "已添加 LocalAI 本地模型" : "LocalAI local model added");
}

async function testModel(idx: number) {
  const m = store.config.models[idx]
  if (!m.name || !m.baseUrl || !m.apiKey) {
    ElMessage.warning(isChinese.value ? "请补全接口地址、密钥、模型名称" : "Please fill all fields")
    return
  }
  testingIdx.value = idx
  testResultMsg.value = ""
  try {
    const res = await api.post("/tasks/test-ai", { baseUrl: m.baseUrl, apiKey: m.apiKey, model: m.name })
    const ok = res.data.status === "ok" || !!res.data.content
    testResultMsg.value = ok ? (isChinese.value ? "✅ 接口连通成功" : "✅ OK!") : (isChinese.value ? "⚠️ 接口返回异常: " + (res.data.detail || "") : "⚠️ API error: " + (res.data.detail || ""))
    testResultOk.value = ok
    m.testResult = { ok, msg: testResultMsg.value }
  } catch (e: any) {
    const detail = e.response?.data?.detail || e.response?.data?.error || e.message
    testResultMsg.value = (isChinese.value ? "❌ 连接失败: " : "❌ Failed: ") + detail
    testResultOk.value = false
    m.testResult = { ok: false, msg: testResultMsg.value }
  } finally { testingIdx.value = null }
}

async function testSearchApi() {
  if (!store.config.searchApiUrl || !store.config.searchApiKey) {
    ElMessage.warning(isChinese.value ? "请填写搜索 API 地址和密钥" : "Fill search API URL and key")
    return
  }
  testingSearch.value = true
  try {
    const res = await api.post("/tasks/test-search-api", { apiUrl: store.config.searchApiUrl, apiKey: store.config.searchApiKey })
    searchTestResult.value = { ok: res.data.ok, msg: res.data.detail || res.data.msg || "OK" }
  } catch (e: any) {
    searchTestResult.value = { ok: false, msg: e.response?.data?.detail || e.message }
  } finally { testingSearch.value = false }
}
</script>




