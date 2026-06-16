<template>
  <div>
    <div v-if="!candidates || candidates.length === 0" style="text-align:center;padding:40px;color:#999">
      {{ t("status_no_data") }}
    </div>
    <div v-else>
      <div style="margin-bottom:12px;font-size:13px;color:#666">
        {{ isChinese ? '共' + candidates.length + '份简历，显示前' + displayCount + '名' : displayCount + ' of ' + candidates.length + ' resumes' }}
      </div>
      <div v-for="(c, i) in displayCandidates" :key="i" style="border:1px solid #e0e0e0;border-radius:8px;margin-bottom:12px;overflow:hidden">
        <div style="display:flex;align-items:center;padding:12px 16px;background:#f5f7fa;border-bottom:1px solid #e0e0e0">
          <div style="width:28px;height:28px;border-radius:50%;background:#409EFF;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px;margin-right:12px">{{ c.rank }}</div>
          <div style="flex:1">
            <div style="font-weight:600;font-size:14px;color:#303133">{{ c.name || c.resumeFileName || '简历 #' + (i+1) }}</div>
            <div v-if="c.position || c.company" style="font-size:12px;color:#909399;margin-top:2px">
              {{ [c.position, c.company].filter(Boolean).join(' @ ') }}
            </div>
          </div>
          <div style="text-align:right">
            <div :style="{fontSize:'22px',fontWeight:700,color:c.score>=80?'#67C23A':c.score>=60?'#E6A23C':'#F56C6C'}">{{ c.score || '-' }}</div>
            <div style="font-size:11px;color:#999">/100</div>
          </div>
        </div>
        <div style="padding:12px 16px;font-size:13px;color:#555;line-height:1.6;white-space:pre-wrap">
          <div v-if="c.conclusion" style="margin-bottom:8px">
            <strong>{{ isChinese ? '匹配评价：' : 'Match Assessment: ' }}</strong>{{ c.conclusion }}
          </div>
          <div v-if="c.strength" style="margin-bottom:4px;color:#67C23A">
            <strong>{{ isChinese ? '优势：' : 'Strengths: ' }}</strong>{{ c.strength }}
          </div>
          <div v-if="c.weakness" style="color:#F56C6C">
            <strong>{{ isChinese ? '不足：' : 'Weaknesses: ' }}</strong>{{ c.weakness }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue"
import { useLang } from "../lang"

const { t, isChinese } = useLang()

const props = defineProps<{
  candidates: any[]
  topN?: number
}>()

const displayCount = computed(() => {
  const n = props.topN ?? 5
  return n === 0 ? props.candidates.length : Math.min(n, props.candidates.length)
})

const displayCandidates = computed(() => {
  const sorted = [...props.candidates].sort((a, b) => (b.score || 0) - (a.score || 0))
  return sorted.slice(0, displayCount.value)
})
</script>
