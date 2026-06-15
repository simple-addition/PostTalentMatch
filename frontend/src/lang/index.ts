import { ref, computed, watch } from "vue"
import zh from "./zh"
import en from "./en"

const LANG_MAP: Record<string, any> = {
  "zh-CN": zh,
  "en": en,
}

const AI_LANG_MAP: Record<string, string> = {
  "zh-CN": "中文简体",
  "en": "English",
}

const currentLang = ref(localStorage.getItem("preferred-lang") || "zh-CN")

watch(currentLang, (val) => {
  localStorage.setItem("preferred-lang", val)
})

function getAiLangInstruction(lang: string): string {
  const displayLang = AI_LANG_MAP[lang] || "Chinese"
  const instr = "IMPORTANT: You MUST output ALL content in " + displayLang + " language throughout this entire analysis."
  return instr
}

export function useLang() {
  const langData = computed(() => LANG_MAP[currentLang.value] || zh)
  const t = (key: string): string => langData.value?.[key] ?? key
  const switchLang = (lang: string) => { currentLang.value = lang }
  const aiLangInstruction = computed(() => getAiLangInstruction(currentLang.value))
  const isChinese = computed(() => currentLang.value === "zh-CN")
  return { currentLang, t, switchLang, aiLangInstruction, isChinese, getAiLangInstruction }
}
