﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿﻿import { defineStore } from "pinia"
import { ref, computed } from "vue"

export interface AiModelEntry {
  provider: string
  name: string
  baseUrl: string
  apiKey: string
  testResult?: { ok: boolean; msg: string }
}

export interface UrlGroupEntry {
  url: string
  enabled: boolean
  label?: string
}

export interface AnalysisNodeDef {
  id: string
  enabled: boolean
}

export interface CategoryNodeDef {
  id: string
  enabled: boolean
  subNodes: AnalysisNodeDef[]
}

export interface GlobalConfig {
  // AI 模型
  currentModel: string
  apiBaseUrl: string
  apiKey: string
  useSingleAsDefault: boolean
  defaultModelIdx: number
  models: AiModelEntry[]

  // 搜索引擎
  primarySearchEngine: string
  customSearchUrl: string
  searchApiKey: string
  searchApiUrl: string
  customPrompt: string
  activeAnalysisCategory: string

  // URL 分组
  urlGroups: {
    company: UrlGroupEntry[]
    job: UrlGroupEntry[]
    social: UrlGroupEntry[]
    extras: Record<string, UrlGroupEntry[]>
  }

  // 功能开关
  showResumeUpload: boolean
  showUrlCollection: boolean

  // 分析节点
  analysisNodes: AnalysisNodeDef[]
  categoryNodes: Record<string, CategoryNodeDef>

  // 导出
  topN: number
}

// 根据后端 ANALYSIS_NODES 定义构建默认分类节点结构
function buildDefaultCategoryNodes(): Record<string, CategoryNodeDef> {
  const defs: Record<string, { label: string; subIds: string[] }> = {
    company: { label: "企业分析", subIds: ["B1", "B2", "B3", "B4"] },
    position: { label: "岗位分析", subIds: ["A1", "A2", "A3", "A4"] },
    resume: { label: "简历分析", subIds: ["D1", "D2", "D3", "D4", "D5"] },
    profile: { label: "企业人员&求职者画像", subIds: ["C1", "C2"] },
    interview: { label: "面试筹备", subIds: ["E1", "E2", "E3"] },
  }
  const result: Record<string, CategoryNodeDef> = {}
  for (const [id, def] of Object.entries(defs)) {
    result[id] = {
      id,
      enabled: true,
      subNodes: def.subIds.map((sid) => ({ id: sid, enabled: true })),
    }
  }
  return result
}

const DEFAULT_CONFIG: GlobalConfig = {
  currentModel: "gpt-4o",
  apiBaseUrl: "https://api.openai.com/v1",
  apiKey: "",
  useSingleAsDefault: false,
  defaultModelIdx: -1,
  models: [],
  primarySearchEngine: "bing_cn",
  customSearchUrl: "",
  searchApiKey: "",
  searchApiUrl: "",
  customPrompt: "",
  activeAnalysisCategory: "company",
  urlGroups: { company: [], job: [], social: [], extras: {} },
  showResumeUpload: true,
  showUrlCollection: true,
  analysisNodes: [],
  categoryNodes: buildDefaultCategoryNodes(),
  topN: 5,
}

const STORAGE_KEY = "global_config"

function loadFromStorage(): Partial<GlobalConfig> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  return {}
}

function saveToStorage(cfg: GlobalConfig) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)) } catch { /* quota */ }
}

export const useConfigStore = defineStore("config", () => {
  const stored = loadFromStorage()
  // 深度合并 categoryNodes：以默认结构为底，补齐缺失分类，避免空对象覆盖默认值
  const mergedCategoryNodes = { ...buildDefaultCategoryNodes(), ...(stored.categoryNodes || {}) }
  for (const key of Object.keys(buildDefaultCategoryNodes())) {
    if (!mergedCategoryNodes[key]) {
      mergedCategoryNodes[key] = buildDefaultCategoryNodes()[key]
    }
  }
  const config = ref<GlobalConfig>({ ...DEFAULT_CONFIG, ...stored, categoryNodes: mergedCategoryNodes })

  const hasDefaultModel = computed(() => {
    if (config.value.useSingleAsDefault) {
      return !!(config.value.currentModel && config.value.apiBaseUrl && config.value.apiKey)
    }
    const idx = config.value.defaultModelIdx
    if (idx >= 0 && idx < config.value.models.length) {
      const m = config.value.models[idx]
      return !!(m.name && m.baseUrl && m.apiKey)
    }
    return false
  })

  const activeAiConfig = computed(() => {
    const c = config.value
    if (c.useSingleAsDefault) {
      return { model: c.currentModel, baseUrl: c.apiBaseUrl, apiKey: c.apiKey }
    }
    const idx = c.defaultModelIdx
    if (idx >= 0 && idx < c.models.length) {
      const m = c.models[idx]
      return { model: m.name, baseUrl: m.baseUrl, apiKey: m.apiKey }
    }
    const first = c.models.find((m) => m.name && m.baseUrl && m.apiKey)
    if (first) return { model: first.name, baseUrl: first.baseUrl, apiKey: first.apiKey }
    return { model: "", baseUrl: "", apiKey: "" }
  })

  function save() { saveToStorage(config.value) }

  function addModel(entry?: Partial<AiModelEntry>) {
    config.value.models.push({
            provider: entry?.provider ?? 'openai',
      name: entry?.name ?? "",
      baseUrl: entry?.baseUrl ?? "",
      apiKey: entry?.apiKey ?? "",
      testResult: entry?.testResult,
    })
    save()
  }

  function removeModel(idx: number) {
    config.value.models.splice(idx, 1)
    if (config.value.defaultModelIdx === idx) config.value.defaultModelIdx = -1
    else if (config.value.defaultModelIdx > idx) config.value.defaultModelIdx--
    save()
  }

  function addUrl(group: string, entry?: Partial<UrlGroupEntry>) {
    const ug = config.value.urlGroups as Record<string, any>
    if (group === "extras") return
    if (!ug[group]) ug[group] = []
    ug[group].push({ url: entry?.url ?? "", enabled: entry?.enabled ?? true, label: entry?.label ?? "" })
    save()
  }

  function removeUrl(group: string, idx: number) {
    const ug = config.value.urlGroups as Record<string, any>
    if (ug[group]) ug[group].splice(idx, 1)
    save()
  }

  function addExtraUrl(gk: string, entry?: Partial<UrlGroupEntry>) {
    const extras = config.value.urlGroups.extras
    if (!extras[gk]) extras[gk] = []
    extras[gk].push({ url: entry?.url ?? "", enabled: entry?.enabled ?? false, label: entry?.label ?? "" })
    save()
  }

  function removeExtraUrl(gk: string, idx: number) {
    const extras = config.value.urlGroups.extras
    if (extras[gk]) extras[gk].splice(idx, 1)
    save()
  }

  function setShowResumeUpload(val: boolean) { config.value.showResumeUpload = val; save() }
  function setShowUrlCollection(val: boolean) { config.value.showUrlCollection = val; save() }
  function setTopN(val: number) { config.value.topN = val; save() }

  function updateConfig(partial: Partial<GlobalConfig>) {
    config.value = { ...config.value, ...partial }
    save()
  }

  return {
    config,
    hasDefaultModel,
    activeAiConfig,
    save,
    addModel,
    removeModel,
    addUrl,
    removeUrl,
    addExtraUrl,
    removeExtraUrl,
    setShowResumeUpload,
    setShowUrlCollection,
    setTopN,
    updateConfig,
  }
})


