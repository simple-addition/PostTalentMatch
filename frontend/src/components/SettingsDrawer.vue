<template>
  <el-drawer v-model="visible" title="⚙️ 全局配置" size="600">
    <div style="padding: 0 8px; overflow-y: auto; height: calc(100vh - 120px)">
      <el-divider content-position="left">🤖 AI 模型配置</el-divider>
      <el-form label-position="top">
        <el-form-item label="当前使用的模型名称（手写输入）">
          <el-input v-model="config.currentModel" placeholder="例如: gpt-4o / deepseek-chat / claude-3-sonnet / 自定义模型名" />
        </el-form-item>
        <el-form-item label="API Base URL">
          <el-input v-model="config.apiBaseUrl" placeholder="https://api.openai.com/v1" />
        </el-form-item>
        <el-form-item label="API Key">
          <el-input v-model="config.apiKey" type="password" show-password placeholder="sk-..." />
        </el-form-item>
        <el-form-item>
          <div style="display:flex;align-items:center;gap:8px;width:100%">
            <el-button @click="testSingleModelViaBackend" size="small" type="primary" :disabled="!config.currentModel || !config.apiBaseUrl || !config.apiKey">🧪 测试连接</el-button>
            <span v-if="singleTestResult !== undefined" :style="{color:singleTestResult ? '#67C23A' : '#F56C6C', fontSize:'12px', marginLeft:'8px'}">{{ singleTestResult ? '✓ 连接正常' : '✗ 连接失败' }}</span>
            <span v-if="singleTestLoading" style="color:#909399;font-size:12px">测试中...</span>
            <span v-if="singleTestErrorMsg" style="color:#F56C6C;font-size:12px;margin-left:4px">{{ singleTestErrorMsg }}</span>
          </div>
        </el-form-item>
        <el-divider content-position="left" style="margin-top:0">多模型配置（可选）</el-divider>
        <div v-for="(m, idx) in config.models" :key="idx" style="border:1px solid #e0e0e0;border-radius:8px;padding:12px;margin-bottom:12px;background:#fafafa">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
            <span style="font-weight:600;font-size:13px">模型 {{ idx + 1 }}</span>
            <div>
              <el-radio v-model="config.defaultModelIdx" :value="idx" size="small" style="margin-right:8px">设为默认使用</el-radio>
              <el-button @click="removeModel(idx)" circle size="small" type="danger" plain>-</el-button>
            </div>
          </div>
          <el-input v-model="m.name" placeholder="模型名称" size="small" style="margin-bottom:6px" />
          <el-input v-model="m.baseUrl" placeholder="API Base URL" size="small" style="margin-bottom:6px" />
          <el-input v-model="m.apiKey" type="password" show-password placeholder="API Key" size="small" style="margin-bottom:6px" />
          <div style="display:flex;align-items:center;gap:8px;margin-top:4px">
            <el-button @click="validateModel(idx)" size="small" type="primary" :disabled="!m.name || !m.baseUrl || !m.apiKey">🔌 验证接口</el-button>
            <span v-if="validationResults[idx] !== undefined" :style="{color:validationResults[idx] ? '#67C23A' : '#F56C6C', fontSize:'12px'}">
              {{ validationResults[idx] ? '✓ 接口连通正常' : '✗ 接口验证失败' }}
            </span>
            <span v-if="validationLoading[idx]" style="color:#909399;font-size:12px">验证中...</span>
          </div>
        </div>
        <el-button type="dashed" @click="addModel" size="small" style="width:100%">+ 添加模型</el-button>
        <el-alert v-if="!hasDefaultModel" title="请勾选一个模型为「设为默认使用」，否则AI分析任务将无法启动" type="warning" :closable="false" show-icon style="margin-top:8px" />
      </el-form>
      <div style="margin-top:24px;padding:16px 0;border-top:1px solid #e4e7ed;display:flex;justify-content:flex-end;gap:12px"><el-button type="primary" @click="saveConfig" size="large" style="width:200px">💾 保存配置</el-button></div>
      <el-divider content-position="left">🔍 搜索引擎</el-divider>
      <el-form label-position="top">
        <el-form-item label="首选搜索引擎">
          <el-radio-group v-model="config.primarySearchEngine">
            <el-radio value="bing_cn">必应 Bing 国内站 (cn.bing.com)【默认】</el-radio>
            <el-radio value="baidu">百度</el-radio>
            <el-radio value="sogou">搜狗</el-radio>
            <el-radio value="custom">自定义</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item v-if="config.primarySearchEngine === 'custom'" label="自定义 URL">
          <el-input v-model="config.customSearchUrl" placeholder="https://..." />
        </el-form-item>
        <el-form-item label="Search API Key（可选）">
          <el-input v-model="config.searchApiKey" type="password" show-password placeholder="API Key" />
        </el-form-item>
        <el-alert title="系统优先使用 Bing 国内站进行网页搜索抓取，无需 API Key" type="info" :closable="false" show-icon style="margin-top:8px" />
      <el-form-item>
          <div style="display:flex;align-items:center;gap:8px;width:100%">
            <el-button @click="testSearchEngine" size="small" type="primary">🧪 测试搜索引擎</el-button>
            <span v-if="searchTestResult !== undefined" :style="{color:searchTestResult ? '#67C23A' : '#F56C6C', fontSize:'12px', marginLeft:'8px'}">{{ searchTestResult ? '✓ 正常' : '✗ 失败' }}</span>
            <span v-if="searchTestMsg" style="color:#909399;font-size:12px;margin-left:4px">{{ searchTestMsg }}</span>
            <span v-if="searchTestLoading" style="color:#909399;font-size:12px">测试中...</span>
          </div>
        </el-form-item>
      </el-form>
      <el-divider content-position="left">📋 默认采集网址（分类分组管理）</el-divider>
      <el-card style="margin-bottom:12px" size="small">
        <template #header><div style="display:flex;align-items:center;justify-content:space-between"><span style="font-weight:600">🏢 企业信息类</span><el-tag size="small" type="danger">权重: 最高</el-tag></div></template>
        <div v-for="(u, idx) in config.urlGroups.company" :key="'c'+idx" style="display:flex;align-items:center;margin-bottom:6px;gap:6px">
          <el-switch v-model="u.enabled" size="small" /><el-input v-model="u.url" placeholder="https://..." size="small" style="flex:1" />
          <el-tag v-if="u.label" size="small">{{ u.label }}</el-tag>
          <el-button @click="removeUrl('company', idx)" circle size="small" type="danger" plain>-</el-button>
        </div>
        <el-button type="dashed" @click="addUrl('company')" size="small">+ 添加企业信息网址</el-button>
      </el-card>
      <el-card style="margin-bottom:12px" size="small">
        <template #header><div style="display:flex;align-items:center;justify-content:space-between"><span style="font-weight:600">💼 招聘平台类</span><el-tag size="small" type="warning">权重: 中</el-tag></div></template>
        <div v-for="(u, idx) in config.urlGroups.job" :key="'j'+idx" style="display:flex;align-items:center;margin-bottom:6px;gap:6px">
          <el-switch v-model="u.enabled" size="small" /><el-input v-model="u.url" placeholder="https://..." size="small" style="flex:1" />
          <el-tag v-if="u.label" size="small">{{ u.label }}</el-tag>
          <el-button @click="removeUrl('job', idx)" circle size="small" type="danger" plain>-</el-button>
        </div>
        <el-button type="dashed" @click="addUrl('job')" size="small">+ 添加招聘平台网址</el-button>
      </el-card>
      <el-card style="margin-bottom:12px" size="small">
        <template #header><div style="display:flex;align-items:center;justify-content:space-between"><span style="font-weight:600">👥 社交人脉类</span><el-tag size="small" type="success">权重: 次之</el-tag></div></template>
        <div v-for="(u, idx) in config.urlGroups.social" :key="'s'+idx" style="display:flex;align-items:center;margin-bottom:6px;gap:6px">
          <el-switch v-model="u.enabled" size="small" /><el-input v-model="u.url" placeholder="https://..." size="small" style="flex:1" />
          <el-tag v-if="u.label" size="small">{{ u.label }}</el-tag>
          <el-button @click="removeUrl('social', idx)" circle size="small" type="danger" plain>-</el-button>
        </div>
        <el-button type="dashed" @click="addUrl('social')" size="small">+ 添加社交人脉网址</el-button>
      </el-card>
      <el-collapse style="margin-bottom:12px">
        <el-collapse-item v-for="(urls, gKey) in config.urlGroups.extras" :key="gKey" :title="'➕ ' + extraGroupLabel(gKey)">
          <div v-for="(u, idx) in urls" :key="gKey+idx" style="display:flex;align-items:center;margin-bottom:4px;gap:6px">
            <el-switch v-model="u.enabled" size="small" /><el-input v-model="u.url" placeholder="https://..." size="small" style="flex:1" />
            <el-button @click="removeExtraUrl(gKey, idx)" circle size="small" type="danger" plain>-</el-button>
          </div>
          <el-button type="dashed" @click="addExtraUrl(gKey)" size="small">+ 添加</el-button>
        </el-collapse-item>
      </el-collapse>
      <div style="text-align:center;margin-top:24px;margin-bottom:40px">
        <el-button type="primary" @click="saveConfig" size="large" style="width:100%">💾 保存配置</el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, watch, reactive, computed } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps<{ visible: boolean }>()
const emit = defineEmits<{ "update:visible": [v: boolean] }>()
const visible = ref(false)
watch(() => props.visible, (v) => { visible.value = v })
watch(visible, (v) => emit("update:visible", v))

const validationResults = ref<Record<number, boolean>>({})
const validationLoading = ref<Record<number, boolean>>({})
const singleTestResult = ref<boolean | undefined>(undefined)
const singleTestLoading = ref(false)
const singleTestErrorMsg = ref("")
const searchTestResult = ref<boolean | undefined>(undefined)
const searchTestLoading = ref(false)
const searchTestMsg = ref("")

const extraLabels: Record<string, string> = {
  industry: "行业垂直资讯站",
  finance: "财报券商研报平台",
  overseas: "海外职场社交站",
  media: "媒体新闻门户",
}

function extraGroupLabel(key: string) { return extraLabels[key] || key }

const defaultPresets = {
  company: [
    { url: "https://www.tianyancha.com", enabled: true, label: "天眼查" },
    { url: "https://www.qichacha.com", enabled: true, label: "企查查" },
    { url: "https://www.36kr.com", enabled: true, label: "36氪" },
  ],
  job: [
    { url: "https://www.zhipin.com", enabled: true, label: "Boss直聘" },
    { url: "https://www.zhilian.com", enabled: true, label: "智联招聘" },
    { url: "https://www.51job.com", enabled: true, label: "前程无忧" },
    { url: "https://www.liepin.com", enabled: true, label: "猎聘" },
  ],
  social: [
    { url: "https://maimai.cn", enabled: true, label: "脉脉" },
    { url: "https://www.zhihu.com", enabled: true, label: "知乎职场" },
  ],
}

function loadConfig() {
  try {
    const s = JSON.parse(localStorage.getItem("global_config") || "{}")
    return {
      currentModel: s.currentModel || "gpt-4o",
      apiBaseUrl: s.apiBaseUrl || "https://api.openai.com/v1",
      apiKey: s.apiKey || "",
      models: (s.models || []).map((m: any) => ({ name: m.name, baseUrl: m.baseUrl, apiKey: m.apiKey, validated: m.validated !== undefined ? m.validated : false })),
      defaultModelIdx: s.defaultModelIdx ?? -1,
      primarySearchEngine: s.primarySearchEngine || "bing_cn",
      customSearchUrl: s.customSearchUrl || "",
      searchApiKey: s.searchApiKey || "",
      urlGroups: {
        company: (s.urlGroups?.company || defaultPresets.company).map((u: any) => ({ ...u })),
        job: (s.urlGroups?.job || defaultPresets.job).map((u: any) => ({ ...u })),
        social: (s.urlGroups?.social || defaultPresets.social).map((u: any) => ({ ...u })),
        extras: s.urlGroups?.extras || {
          industry: [{ url: "https://www.huxiu.com", enabled: false, label: "虎嗅" }, { url: "https://www.latepost.com", enabled: false, label: "晚点" }],
          finance: [{ url: "https://data.eastmoney.com", enabled: false, label: "东方财富" }],
          overseas: [{ url: "https://www.glassdoor.com", enabled: false, label: "Glassdoor" }],
          media: [{ url: "https://www.thepaper.cn", enabled: false, label: "澎湃新闻" }],
        },
      },
    }
  } catch (e) {
    console.error("[Config] loadConfig failed, using defaults:", e)
    return getDefaultConfig()
  }
}

function getDefaultConfig() {
  return {
    currentModel: "gpt-4o",
    apiBaseUrl: "https://api.openai.com/v1",
    apiKey: "",
    models: [],
    defaultModelIdx: -1,
    primarySearchEngine: "bing_cn",
    customSearchUrl: "",
    searchApiKey: "",
    urlGroups: {
      company: defaultPresets.company.map(u => ({ ...u })),
      job: defaultPresets.job.map(u => ({ ...u })),
      social: defaultPresets.social.map(u => ({ ...u })),
      extras: {
        industry: [{ url: "https://www.huxiu.com", enabled: false, label: "虎嗅" }, { url: "https://www.latepost.com", enabled: false, label: "晚点" }],
        finance: [{ url: "https://data.eastmoney.com", enabled: false, label: "东方财富" }],
        overseas: [{ url: "https://www.glassdoor.com", enabled: false, label: "Glassdoor" }],
        media: [{ url: "https://www.thepaper.cn", enabled: false, label: "澎湃新闻" }],
      },
    },
  }
}

const config = reactive(loadConfig() as any)

const hasDefaultModel = computed(() => {
  // 多模型：检查默认模型勾选
  if (config.defaultModelIdx >= 0 && config.defaultModelIdx < config.models.length) return true
  // 单模型：检查顶部手写输入是否完整
  if (config.currentModel && config.apiBaseUrl && config.apiKey) return true
  return false
})

function addModel() {
  config.models.push({ name: "", baseUrl: "", apiKey: "", validated: false })
  if (config.models.length === 1) config.defaultModelIdx = 0
}

function removeModel(idx: number) {
  config.models.splice(idx, 1)
  if (config.defaultModelIdx === idx) config.defaultModelIdx = -1
  else if (config.defaultModelIdx > idx) config.defaultModelIdx--
}

async function validateModel(idx: number) {
  const m = config.models[idx]
  if (!m.name || !m.baseUrl || !m.apiKey) {
    ElMessage.warning('请补全接口地址、密钥、模型名称')
    return
  }
  validationLoading.value[idx] = true
  validationResults.value[idx] = undefined
  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    const res = await fetch(m.baseUrl.replace(/\/+$/, '') + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + m.apiKey },
      body: JSON.stringify({ model: m.name, messages: [{ role: 'user', content: '返回：接口连通成功' }], max_tokens: 50 }),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    if (res.ok) {
      const data = await res.json()
      const c = data?.choices?.[0]?.message?.content || ''
      validationResults.value[idx] = c.includes('接口连通成功')
      if (validationResults.value[idx]) {
        config.models[idx].validated = true
        localStorage.setItem("global_config", JSON.stringify(config))
        ElMessage.success('✓ 接口连通正常')
      } else {
        ElMessage.warning('接口返回内容异常，请检查模型配置')
      }
    } else {
      validationResults.value[idx] = false
      const errText = await res.text().catch(() => '')
      ElMessage.error('接口验证失败 (HTTP ' + res.status + '): ' + (errText || res.statusText))
    }
  } catch (e: any) {
    validationResults.value[idx] = false
    if (e.name === 'AbortError') ElMessage.error('接口超时，请检查 base_url 是否正确')
    else ElMessage.error('连接失败: ' + (e.message || '未知错误'))
  } finally {
    validationLoading.value[idx] = false
  }
}

async function testSingleModelViaBackend() {
  if (!config.currentModel || !config.apiBaseUrl || !config.apiKey) {
    ElMessage.warning("请填写模型名称、API Base URL 和 API Key")
    return
  }
  singleTestLoading.value = true
  singleTestResult.value = undefined
  singleTestErrorMsg.value = ""
  try {
    const url = config.apiBaseUrl.replace(/\/+$/, "") + "/chat/completions"
    console.log("[TestSingleModel] URL:", url)
    console.log("[TestSingleModel] Model:", config.currentModel)
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 15000)
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + config.apiKey },
      body: JSON.stringify({ model: config.currentModel, messages: [{ role: "user", content: "返回：接口连通成功" }], max_tokens: 50 }),
      signal: controller.signal,
    })
    clearTimeout(timeoutId)
    console.log("[TestSingleModel] Status:", res.status, res.statusText)
    if (res.ok) {
      const rawText = await res.text()
      console.log("[TestSingleModel] Raw response:", rawText.substring(0, 500))
      let data
      try {
        data = JSON.parse(rawText)
      } catch (parseErr) {
        singleTestResult.value = false
        singleTestErrorMsg.value = "返回数据非JSON格式，请检查API地址是否正确。原始响应: " + rawText.substring(0, 200)
        ElMessage.error("接口返回异常: " + singleTestErrorMsg.value)
        return
      }
      const content = data?.choices?.[0]?.message?.content || ""
      console.log("[TestSingleModel] Extracted content:", content.substring(0, 200))
      if (content.includes("接口连通成功")) {
        singleTestResult.value = true
        singleTestErrorMsg.value = ""
        ElMessage.success("测试通过")
      } else {
        singleTestResult.value = false
        // 提供详细诊断
        const hasChoices = data?.choices?.length > 0
        const hasContent = data?.choices?.[0]?.message?.content
        const keys = Object.keys(data || {}).join(", ")
        singleTestErrorMsg.value = "返回内容未包含预期文本。"
        if (!hasChoices) singleTestErrorMsg.value += " 响应缺少 choices 字段（可用字段: " + keys + "）"
        else if (!hasContent) singleTestErrorMsg.value += " choices[0] 缺少 message.content"
        else singleTestErrorMsg.value += " 实际返回: " + content.substring(0, 100)
        ElMessage.error("接口返回异常: " + singleTestErrorMsg.value)
      }
    } else {
      singleTestResult.value = false
      const errText = await res.text().catch(() => "")
      singleTestErrorMsg.value = "HTTP " + res.status + " " + res.statusText
      if (errText) singleTestErrorMsg.value += ": " + errText.substring(0, 200)
      // 常见错误诊断
      if (res.status === 401) singleTestErrorMsg.value += "（API Key 无效或未授权）"
      else if (res.status === 404) singleTestErrorMsg.value += "（接口地址不存在，检查 base_url 路径）"
      else if (res.status === 422) singleTestErrorMsg.value += "（请求参数格式错误，检查 model 名称）"
      else if (res.status >= 500) singleTestErrorMsg.value += "（服务器内部错误）"
      ElMessage.error("连接失败: " + singleTestErrorMsg.value)
    }
  } catch (e: any) {
    singleTestResult.value = false
    if (e.name === "AbortError") {
      singleTestErrorMsg.value = "请求超时(15s)，检查 API Base URL 是否正确"
      ElMessage.error("连接超时: " + singleTestErrorMsg.value)
    } else if (e.message && e.message.includes("fetch")) {
      singleTestErrorMsg.value = "网络请求失败，检查 API Base URL 是否可访问"
      ElMessage.error("网络错误: " + singleTestErrorMsg.value)
    } else {
      singleTestErrorMsg.value = e.message || "未知错误"
      ElMessage.error("连接失败: " + singleTestErrorMsg.value)
    }
  } finally {
    singleTestLoading.value = false
  }
}

async function testSearchEngine() {
  searchTestLoading.value = true
  searchTestResult.value = undefined
  searchTestMsg.value = ""
  try {
    const engine = config.primarySearchEngine || "bing_cn"
    if (engine === "bing_cn") {
      const res = await fetch("https://cn.bing.com/search?q=test&count=1", { signal: AbortSignal.timeout(10000) })
      if (res.ok) {
        searchTestResult.value = true
        searchTestMsg.value = "Bing 国内站响应正常"
        ElMessage.success("Bing 搜索连接正常")
      } else {
        searchTestResult.value = false
        searchTestMsg.value = "Bing 状态码: " + res.status
        ElMessage.error("Bing 异常: " + res.status)
      }
    } else {
      searchTestResult.value = true
      searchTestMsg.value = "默认使用 Bing 国内站"
    }
  } catch (e: any) {
    searchTestResult.value = false
    searchTestMsg.value = (e.name === "TimeoutError" ? "超时" : (e.message || "未知"))
    ElMessage.error("搜索引擎测试失败: " + searchTestMsg.value)
  } finally {
    searchTestLoading.value = false
  }
}

function addUrl(g: string) { config.urlGroups[g].push({ url: "", enabled: true, label: "" }) }
function removeUrl(g: string, idx: number) { config.urlGroups[g].splice(idx, 1) }
function addExtraUrl(gk: string) { config.urlGroups.extras[gk].push({ url: "", enabled: false, label: "" }) }
function removeExtraUrl(gk: string, idx: number) { config.urlGroups.extras[gk].splice(idx, 1) }

function saveConfig() {
  localStorage.setItem("global_config", JSON.stringify(config))
  localStorage.setItem("ai_api_key", config.apiKey)
  localStorage.setItem("ai_base_url", config.apiBaseUrl)
  localStorage.setItem("ai_model", config.currentModel)
  localStorage.setItem("default_model_idx", String(config.defaultModelIdx))
  localStorage.setItem("ai_models", JSON.stringify(config.models))
  localStorage.setItem("search_engine", config.primarySearchEngine)
  localStorage.setItem("search_api_key", config.searchApiKey || "")
  ElMessage.success("配置已保存")
}
</script>
