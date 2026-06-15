<template>
  <div>
    <div v-if="!candidates || candidates.length === 0" style="text-align:center;padding:40px;color:#999">
      暂未找到匹配候选人
    </div>
    <div v-else>
      <el-table :data="candidates" stripe size="small" style="margin-bottom: 16px">
        <el-table-column prop="rank" label="排名" width="60" />
        <el-table-column prop="name" label="姓名" />
        <el-table-column prop="company" label="公司" />
        <el-table-column prop="position" label="岗位" />
        <el-table-column label="匹配度" width="110">
          <template #default="{ row }">
            <el-progress :percentage="row.confidence" :status="row.confidence >= 80 ? 'success' : row.confidence >= 60 ? '' : 'exception'" :stroke-width="14" />
          </template>
        </el-table-column>
        <el-table-column label="匹配理由" min-width="160">
          <template #default="{ row }">{{ row.match_reason }}</template>
        </el-table-column>
      </el-table>

      <!-- 人物画像 -->
      <el-collapse v-model="activeProfile" accordion>
        <el-collapse-item v-for="(c, idx) in candidates" :key="idx" :title="'#' + c.rank + ' ' + c.name + ' - ' + c.company + '（匹配度 ' + c.confidence + '%）'" :name="idx">
          <el-descriptions :column="2" border size="small">
            <el-descriptions-item label="姓名">{{ c.name }}</el-descriptions-item>
            <el-descriptions-item label="匹配度">{{ c.confidence }}%</el-descriptions-item>
            <el-descriptions-item label="当前公司">{{ c.company }}</el-descriptions-item>
            <el-descriptions-item label="岗位">{{ c.position }}</el-descriptions-item>
            <el-descriptions-item label="工作年限">{{ c.experience }}</el-descriptions-item>
            <el-descriptions-item label="城市">{{ c.city }}</el-descriptions-item>
            <el-descriptions-item label="技能标签" :span="2">{{ c.skills }}</el-descriptions-item>
            <el-descriptions-item label="信息来源" :span="2">{{ c.sources }}</el-descriptions-item>
            <el-descriptions-item label="匹配理由" :span="2">{{ c.match_reason }}</el-descriptions-item>
          </el-descriptions>
        </el-collapse-item>
      </el-collapse>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue"

defineProps<{
  candidates: any[]
}>()

const activeProfile = ref(0)
</script>
