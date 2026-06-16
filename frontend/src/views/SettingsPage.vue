<template>
  <div style="max-width:860px;margin:0 auto;padding:24px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px">
      <h2 style="font-size:22px;color:#303133">{{ t("config_title") }}</h2>
      <el-button @click="$router.push('/search')" size="small">{{ isChinese ? '返回首页' : 'Back' }}</el-button>
    </div>
    <el-card shadow="never" style="margin-bottom:16px;border-radius:8px;">
      <template #header><span style="font-weight:600;font-size:15px">🤖 {{ t("config_ai_header") }}</span></template>
      <el-form label-position="top">
        <div v-for="(m, idx) in cfg.models" :key="idx" style="border:1px solid #ebeef5;border-radius:6px;padding:12px;margin-bottom:12px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <span style="font-weight:500;font-size:13px;color:#606266">Model #{{ idx+1 }}</span>
            <div style="display:flex;gap:6px;align-items:center">
              <el-radio v-model="cfg.defaultModelIdx" :value="idx" size="small">{{ t("config_ai_default") }}</el-radio>
              <el-button @click="testModel(idx)" size="small" type="primary" :loading="testingIdx === idx">{{ t("config_ai_verify") }}</el-button>
              <el-button @click="removeModel(idx)" size="small" type="danger" plain>{{ t("btn_delete") }}</el-button>
            </div>
          </div>
          <el-row :gutter="12">
            <el-col :span="8"><el-input v-model="m.name" :placeholder="t('config_ai_model')" size="small" /></el-col>
            <el-col :span="10"><el-input v-model="m.baseUrl" placeholder="https://api.openai.com/v1" size="small" /></el-col>
            <el-col :span="6"><el-input v-model="m.apiKey" type="password" show-password placeholder="sk-..." size="small" /></el-col>
          </el-row>
          <div v-if="m.testResult" :style="{marginTop:'8px',fontSize:'12px',color:m.testResult.ok?'#67C23A':'#F56C6C'}">{{ m.testResult.msg }}</div>
        </div>
        <el-button type="dashed" @click="addModel" size="small">+ {{ t("config_ai_add") }}</el-button>
        <div v-if="!hasDefaultModel" style="margin-top:8px;font-size:12px;color:#E6A23C">⚠️ {{ t("config_ai_no_default") }}</div>
        <div v-if="testResultMsg" :style="{marginTop:'12px',padding:'8px',borderRadius:'4px',fontSize:'13px',background:testResultOk?'#f0f9eb':'#fef0f0',color:testResultOk?'#67C23A':'#F56C6C'}">{{ testResultMsg }}</div>
      </el-form>
    </el-card>
    <el-card shadow="never" style="margin-bottom:16px;border-radius:8px;">
      <template #header><span style="font-weight:600;font-size:15px">🔍 {{ t("config_search_header") }}</span></template>
      <el-form label-position="top">
        
        <el-form-item :label="isChinese ? 'Search API Config' : 'Search API Config'">
          <el-row :gutter="12" style="width:100%">
            <el-col :span="14"><el-input v-model="cfg.searchApiUrl" placeholder="API URL" size="small" /></el-col>
            <el-col :span="8"><el-input v-model="cfg.searchApiKey" type="password" show-password placeholder="API Key" size="small" /></el-col>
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
                <el-switch v-model="cfg.categoryNodes['company'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="cfg.categoryNodes['company'].subNodes" size="small" style="width:100%">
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
                <el-switch v-model="cfg.categoryNodes['position'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="cfg.categoryNodes['position'].subNodes" size="small" style="width:100%">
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
                <el-switch v-model="cfg.categoryNodes['resume'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="cfg.categoryNodes['resume'].subNodes" size="small" style="width:100%">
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
                <el-switch v-model="cfg.categoryNodes['profile'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="cfg.categoryNodes['profile'].subNodes" size="small" style="width:100%">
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
                <el-switch v-model="cfg.categoryNodes['interview'].enabled" size="small" />
                <span style="font-size:14px;font-weight:600">1️⃣ 企业分析 开关</span>
              </div>
              <el-table :data="cfg.categoryNodes['interview'].subNodes" size="small" style="width:100%">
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
          <el-input v-model="cfg.customPrompt" type="textarea" :rows="4" :placeholder="isChinese ? '例如：聚焦分析该企业的技术实力和市场竞争力...' : 'e.g. Focus on analyzing the technical strength and market competitiveness...'" />
        </el-form-item>
      </el-form>
    </el-card>

<el-card shadow="never" style="margin-bottom:16px;border-radius:8px;">
      <template #header><span style="font-weight:600;font-size:15px">👁 {{ isChinese ? '功能显示设置' : 'Feature Visibility' }}</span></template>
      <el-form label-position="top">
        <el-form-item>
          <el-switch v-model="cfg.showResumeUpload" :active-text="isChinese ? '显示简历上传' : 'Show Resume'" :inactive-text="isChinese ? '隐藏简历上传' : 'Hide Resume'" />
        </el-form-item>
        <el-form-item>
          <el-switch v-model="cfg.showUrlCollection" :active-text="isChinese ? '显示数据采集' : 'Show URL Collection'" :inactive-text="isChinese ? '隐藏数据采集' : 'Hide URL Collection'" />
        </el-form-item>
      </el-form>
    </el-card>
    <div style="text-align:center;margin:24px 0">
      <el-button type="primary" size="large" style="padding:12px 48px;font-size:16px" @click="saveConfig">{{ isChinese ? '保存配置' : 'Save Config' }}</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from "vue"
import { useLang } from "../lang"
import { ElMessage } from "element-plus"
import api from "../api/http"

const { t, isChinese } = useLang()
const STORAGE_KEY = "global_config"

function getDefaults() {
  return {
    models: [] as Array<{ name: string; baseUrl: string; apiKey: string; testResult?: any }>,
    defaultModelIdx: -1,
    searchApiUrl: "https://www.baidu.com/",
    searchApiKey: "",
    defaultSearchEngine: "bing",
    showResumeUpload: true,
    showUrlCollection: true,
    topN: 5,
    activeAnalysisCategory: "company",
    categoryNodes: {
      "company": {"enabled":true,"subNodes":[{"id":"B1","label":"招聘企业主营业务、商业模式、市场布局分析","enabled":true},{"id":"B2","label":"企业行业市场地位、梯队、竞争格局定位","enabled":true},{"id":"B3","label":"短期行业供需、薪资、就职前景现状","enabled":true},{"id":"B4","label":"长期发展天花板、晋升路线、行业趋势预判","enabled":true}]},
      "position": {"enabled":true,"subNodes":[{"id":"A1","label":"岗位硬性门槛、任职基础要求逐条拆解","enabled":true},{"id":"A2","label":"隐性用人需求、软实力考核点深度解读","enabled":true},{"id":"A3","label":"内部组织架构、上下游协作岗位梳理","enabled":true},{"id":"A4","label":"汇报层级、直属上级、平级协作、下属编制","enabled":true}]},
      "resume": {"enabled":true,"subNodes":[{"id":"D1","label":"上传/抓取简历逐项内容拆解分析","enabled":true},{"id":"D2","label":"简历能力短板、匹配差距、不足剖析","enabled":true},{"id":"D3","label":"历史工作路线、职业跃迁轨迹复盘","enabled":true},{"id":"D4","label":"历任公司发展历史、经营现状评估","enabled":true},{"id":"D5","label":"百分制综合评分 + 分项得分、扣分明细","enabled":true}]},
      "profile": {"enabled":true,"subNodes":[{"id":"C1","label":"同公司在职人员履历背景画像分析","enabled":true},{"id":"C2","label":"匹配本岗位满分求职者模拟画像","enabled":true}]},
      "interview": {"enabled":true,"subNodes":[{"id":"E1","label":"高频模拟面试题库批量生成","enabled":true},{"id":"E2","label":"每道题核心考察考点、打分逻辑","enabled":true},{"id":"E3","label":"每道题配套标准高分参考回答话术","enabled":true}]},
    },
    analysisNodes: [
      { id: "company", label: "企业分析", enabled: true },
      { id: "position", label: "岗位分析", enabled: true },
      { id: "resume", label: "简历分析", enabled: true },
      { id: "profile", label: "企业人员&求职者画像", enabled: true },
      { id: "interview", label: "面试筹备", enabled: true },
    ],
    customPrompt: "",
    urlGroups: { company: [], job: [], social: [], extras: {} },
  }
}

import { watch } from "vue"
const cfg = reactive(getDefaults())
const testingIdx = ref<number | null>(null)
const testingSearch = ref(false)
const testResultMsg = ref("")
const testResultOk = ref(false)
const searchTestResult = ref<{ ok: boolean; msg: string } | null>(null)

const hasDefaultModel = computed(() => cfg.defaultModelIdx >= 0 && cfg.defaultModelIdx < cfg.models.length)


// Auto-save visibility toggles immediately when changed
watch(() => cfg.showResumeUpload, () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...cfg })); } catch(e) {} })
watch(() => cfg.analysisNodes, () => { 
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...cfg })); } catch(e) {} 
}, { deep: true })
watch(() => cfg.showUrlCollection, () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...cfg })); } catch(e) {} })

onMounted(() => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      Object.assign(cfg, data)
      console.log("[Settings] Loaded", cfg.models.length, "models");
    }
  } catch (e: any) {
    console.error("[Settings] Load error:", e.message);
  }
})

function saveConfig() {
  try {
    if (cfg.defaultModelIdx < 0 && cfg.models.length > 0) {
      const firstValidIdx = cfg.models.findIndex((m) => m.name && m.baseUrl && m.apiKey)
      if (firstValidIdx >= 0) cfg.defaultModelIdx = firstValidIdx
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...cfg }))
    ElMessage.success(isChinese.value ? "配置已保存" : "Config saved")
  } catch (e: any) {
    ElMessage.error(isChinese.value ? "保存失败: " + e.message : "Save failed: " + e.message)
  }
}

function addModel() { cfg.models.push({ name: "", baseUrl: "", apiKey: "" }) }

function removeModel(idx: number) {
  cfg.models.splice(idx, 1)
  if (cfg.defaultModelIdx === idx) cfg.defaultModelIdx = -1
  else if (cfg.defaultModelIdx > idx) cfg.defaultModelIdx--
}

async function testModel(idx: number) {
  const m = cfg.models[idx]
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
  if (!cfg.searchApiUrl || !cfg.searchApiKey) {
    ElMessage.warning(isChinese.value ? "请填写搜索 API 地址和密钥" : "Fill search API URL and key")
    return
  }
  testingSearch.value = true
  try {
    const res = await api.post("/tasks/test-search-api", { apiUrl: cfg.searchApiUrl, apiKey: cfg.searchApiKey })
    searchTestResult.value = { ok: res.data.ok, msg: res.data.detail || res.data.msg || "OK" }
  } catch (e: any) {
    searchTestResult.value = { ok: false, msg: e.response?.data?.detail || e.message }
  } finally { testingSearch.value = false }
}
</script>