<template>
  <div>
    <div v-if="(!candidates || candidates.length === 0) && interviewAnalyses.length === 0" style="text-align:center;padding:40px;color:#999">{{ t("status_no_data") }}</div>
    <div v-else>
      <!-- 岗位分析基础部分 -->
      <div v-if="interviewAnalyses.length > 0" style="margin-bottom:20px">
        <el-card shadow="never" style="border-radius:8px;border:1px solid #e4e7ed">
          <template #header>
            <span style="font-weight:600;font-size:15px">{{ isChinese ? "岗位通用面试题库" : "Common Interview Questions" }}</span>
          </template>
          <AnalysisTab :analyses="interviewAnalyses" />
        </el-card>
      </div>

      <!-- 每人简历定制的面试题 -->
      <div v-if="candidates && candidates.length > 0">
        <div v-for="(cand, idx) in topCandidates" :key="idx" style="margin-bottom:16px">
          <el-card shadow="never" style="border-radius:8px;border:1px solid #e4e7ed;border-left:4px solid #409EFF">
            <template #header>
              <div style="display:flex;align-items:center;gap:8px">
                <span style="font-weight:600;font-size:15px;color:#303133">{{ cand.name || cand.resumeFileName || ("候选人 " + (idx+1)) }}</span>
                <el-tag size="small" :type="scoreType(cand.score)" effect="plain">{{ isChinese ? "匹配度" : "Match" }}: {{ cand.score || "-" }}%</el-tag>
              </div>
            </template>
            <div style="font-size:13px;color:#666;margin-bottom:12px">
              {{ isChinese ? "基于该候选人简历与岗位要求生成的个性化面试问题：" : "Personalized interview questions based on resume & JD:" }}
            </div>
            <div v-for="(q, qi) in generateQuestions(cand, idx)" :key="qi" style="margin-bottom:10px;padding:10px 14px;background:#f8f9fa;border-radius:6px;border-left:3px solid #409EFF">
              <div style="font-weight:600;font-size:13px;color:#409EFF;margin-bottom:4px">{{ isChinese ? "问题 " : "Q" }}{{ qi + 1 }}: {{ q.question }}</div>
              <div v-if="q.purpose" style="font-size:12px;color:#666;margin-top:4px;padding:6px 8px;background:#eef5ff;border-radius:4px">
                <span style="font-weight:600">{{ isChinese ? "考察目的" : "Purpose" }}:</span> {{ q.purpose }}
              </div>
            </div>
          </el-card>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { useLang } from "../lang"
import AnalysisTab from "./AnalysisTab.vue"

const { t, isChinese } = useLang()

const props = defineProps<{
  candidates: any[]
  jobQuery?: string
  analyses?: any[]
}>()

function scoreType(score: number) {
  return score >= 80 ? "success" : score >= 60 ? "warning" : "danger"
}

// 原始面试分析
const interviewAnalyses = computed(() => {
  return (props.analyses || []).filter((a: any) => a.category === "interview")
})

// 按分数排序取前10
const topCandidates = computed(() => {
  const list = props.candidates || []
  return list
    .filter((c: any) => c.score !== undefined)
    .sort((a: any, b: any) => (b.score || 0) - (a.score || 0))
    .slice(0, 10)
})

// 根据候选人简历和岗位生成面试问题
function generateQuestions(cand: any, idx: number) {
  const jd = props.jobQuery || ""
  const name = cand.name || cand.resumeFileName || ""
  const score = cand.score || 50
  const weakness = cand.weakness || ""
  const strength = cand.strength || ""

  // 基于岗位关键词生成通用问题
  const jdKeywords = extractKeywords(jd)
  // 基于不足生成针对性问题
  const weaknessPoints = weakness.split(/[,;，；\n]/).filter(s => s.trim())

  const questions: { question: string; purpose: string }[] = []

  // 问题1: 基于岗位核心需求
  if (jdKeywords.length > 0) {
    const topSkills = jdKeywords.slice(0, 3).join("、")
    questions.push({
      question: `请详细描述您在${topSkills}方面的具体项目经验和管理方法。`,
      purpose: `考察候选人是否具备岗位所需的${topSkills}等核心能力。`,
    })
  }

  // 问题2: 基于候选人的不足
  if (weaknessPoints.length > 0) {
    const firstWeakness = weaknessPoints[0].trim().substring(0, 50)
    questions.push({
      question: `从您的简历来看，在${firstWeakness}方面我们想了解更多。请举例说明您如何应对这方面的挑战？`,
      purpose: `针对候选人的能力短板${firstWeakness}进行深入考察，评估其自我认知和改进能力。`,
    })
  }

  // 问题3: 管理经验（针对项目经理/管理岗位）
  if (jd.match(/管理|团队|领导|协调|项目经理|带领/i)) {
    questions.push({
      question: "请分享一个您成功带领团队完成复杂项目的案例，包括项目规模、遇到的困难以及您的解决思路。",
      purpose: "评估候选人的项目管理能力、团队领导力和问题解决能力。",
    })
  } else {
    questions.push({
      question: "请分享一个您在工作中最具挑战性的经历，以及您是如何克服的。",
      purpose: "评估候选人的抗压能力、问题解决能力和学习能力。",
    })
  }

  // 问题4: 基于强度
  if (strength) {
    const strPoints = strength.split(/[,;，；\n]/).filter(s => s.trim())
    if (strPoints.length > 0) {
      questions.push({
        question: `您的优势是${strPoints[0].substring(0, 30)}，能否举一个具体案例说明这项优势如何帮助您取得工作成果？`,
        purpose: `验证候选人自述的优势${strPoints[0].substring(0, 20)}是否属实，考察其总结和表达能力。`,
      })
    }
  }

  // 问题5: 行业认知
  if (jd.length > 5) {
    const companyMatch = jd.match(/公司[：:]\s*([^\n]+)/)
    const company = companyMatch ? companyMatch[1].trim() : ""
    if (company) {
      questions.push({
        question: `您对我们公司${company}所在的行业有什么了解？您认为自己能为公司带来哪些价值？`,
        purpose: "考察候选人对目标公司和行业的了解程度，以及职业规划的匹配度。",
      })
    } else {
      questions.push({
        question: "您如何看待这个岗位所在行业的未来发展趋势？您认为哪些能力将是行业最看重的？",
        purpose: "考察候选人的行业视野和对岗位的前瞻性思考能力。",
      })
    }
  }

  // 确保至少有4个问题
  while (questions.length < 4) {
    questions.push({
      question: "请谈谈您未来3-5年的职业规划，以及这个岗位如何与您的规划契合？",
      purpose: "评估候选人的职业稳定性和岗位匹配度。",
    })
  }

  return questions.slice(0, 6) // 最多6题
}

// 从岗位描述中提取关键词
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
</script>
