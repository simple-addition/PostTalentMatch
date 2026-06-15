<template>
  <div style="max-width: 1000px; margin: 0 auto; padding: 20px">
    <h2 style="margin-bottom: 20px">🔍 搜索源配置</h2>

    <el-alert
      title="按分析分类配置搜索源，选择在不同分析阶段使用的数据来源"
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 20px"
    />

    <!-- 搜索源按分析分类 -->
    <el-card v-for="(group, gIdx) in sourceGroups" :key="gIdx" style="margin-bottom: 16px">
      <template #header>
        <div style="display: flex; align-items: center; gap: 8px">
          <span :style="{ color: group.color, fontSize: '18px' }">{{ group.icon }}</span>
          <span style="font-weight: 600">{{ group.name }}</span>
          <el-tag size="small" type="info">{{ group.description }}</el-tag>
        </div>
      </template>

      <div v-for="(source, sIdx) in group.sources" :key="sIdx" style="display: flex; align-items: center; padding: 10px 0; border-bottom: 1px solid #f0f0f0">
        <el-switch v-model="source.enabled" style="margin-right: 16px" />
        <div style="flex: 1">
          <div style="font-weight: 500; font-size: 14px; color: #333">
            {{ source.name }}
            <el-tag v-if="source.recommended" size="small" type="danger" style="margin-left: 6px">推荐</el-tag>
          </div>
          <div style="font-size: 12px; color: #999; margin-top: 2px">{{ source.description }}</div>
        </div>
        <div style="color: #999; font-size: 12px; white-space: nowrap">
          {{ source.responseTime }}
        </div>
      </div>

      <!-- 权重滑块 -->
      <div style="display: flex; align-items: center; margin-top: 12px; padding-top: 8px; border-top: 1px dashed #e8e8e8">
        <span style="font-size: 13px; color: #666; margin-right: 12px; white-space: nowrap">该分类权重:</span>
        <el-slider v-model="group.weight" :min="0" :max="100" style="flex: 1; margin-right: 12px" />
        <span style="font-size: 13px; color: #666; width: 40px; text-align: right">{{ group.weight }}%</span>
      </div>
    </el-card>

    <!-- 保存 -->
    <div style="text-align: center; margin-top: 24px">
      <el-button type="primary" size="large" @click="handleSave">保存配置</el-button>
      <el-button size="large" @click="$router.push('/search')">返回搜索</el-button>
    </div>

    <!-- 历史分析任务 -->
    <el-card style="margin-top: 24px">
      <template #header><span>⏳ 历史分析任务</span></template>
      <el-table v-if="historyList.length > 0" :data="historyList" stripe size="small">
        <el-table-column label="搜索简称" min-width="200">
          <template #default="{ row }">{{ row.summary }}</template>
        </el-table-column>
        <el-table-column label="综合评分" width="100">
          <template #default="{ row }">
            <el-tag :type="row.overallScore >= 80 ? 'success' : row.overallScore >= 60 ? 'warning' : 'info'">{{ row.overallScore || "-" }}分</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="时间" width="160">
          <template #default="{ row }">{{ new Date(row.created_at).toLocaleString("zh-CN") }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="$router.push('/result/' + row.task_id)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-empty v-else description="暂无历史分析记录" />
    </el-card>
  </div>
</template>


<script setup lang="ts">
import { ref, reactive } from "vue"
import { ElMessage } from "element-plus"

const historyList = ref<any[]>(() => { try { return JSON.parse(localStorage.getItem('analysis-history') || '[]') } catch(e) { return [] } })

const sourceGroups = reactive([
  {
    name: "问题定义",
    icon: "🎯",
    color: "#F56C6C",
    description: "明确搜索目标和关键信息",
    weight: 100,
    sources: [
      { name: "关键词解析引擎", description: "自动提取搜索关键词和实体", enabled: true, recommended: true, responseTime: "即时" },
      { name: "意图识别模型", description: "分析搜索意图，优化搜索方向", enabled: true, recommended: false, responseTime: "~1s" },
    ],
  },
  {
    name: "搜索渠道",
    icon: "🔗",
    color: "#E6A23C",
    description: "多渠道采集公开信息",
    weight: 90,
    sources: [
      { name: "LinkedIn", description: "职业社交网络，获取工作经历和技能信息", enabled: true, recommended: true, responseTime: "~3s" },
      { name: "脉脉", description: "国内职场社交平台", enabled: true, recommended: true, responseTime: "~2s" },
      { name: "企业官网", description: "目标公司官网信息", enabled: true, recommended: false, responseTime: "~5s" },
      { name: "行业媒体报道", description: "新闻和行业报道中的人物信息", enabled: true, recommended: false, responseTime: "~8s" },
      { name: "GitHub/技术社区", description: "技术背景人物的开源项目和社区信息", enabled: false, recommended: false, responseTime: "~4s" },
      { name: "百度百科/维基百科", description: "公共百科信息", enabled: true, recommended: false, responseTime: "~2s" },
    ],
  },
  {
    name: "分析维度",
    icon: "📊",
    color: "#409EFF",
    description: "多维度数据分析与交叉验证",
    weight: 80,
    sources: [
      { name: "社交关系图谱分析", description: "分析人脉关联和社交网络", enabled: true, recommended: true, responseTime: "~10s" },
      { name: "职业路径分析", description: "追踪职业发展轨迹和跳槽历史", enabled: true, recommended: false, responseTime: "~6s" },
      { name: "技能匹配引擎", description: "技能标签与岗位需求匹配度计算", enabled: true, recommended: false, responseTime: "~3s" },
      { name: "行业影响力评估", description: "基于公开数据的行业影响力评分", enabled: false, recommended: false, responseTime: "~8s" },
    ],
  },
  {
    name: "发现证据",
    icon: "🔍",
    color: "#67C23A",
    description: "收集和验证关键证据",
    weight: 70,
    sources: [
      { name: "公开项目数据", description: "GitHub、Gitee等平台的项目贡献", enabled: true, recommended: true, responseTime: "~4s" },
      { name: "媒体报道聚合", description: "聚合相关新闻报道和采访", enabled: true, recommended: false, responseTime: "~7s" },
      { name: "专利/论文检索", description: "学术和知识产权数据库", enabled: false, recommended: false, responseTime: "~12s" },
      { name: "社交媒体分析", description: "微博、知乎等社交平台内容分析", enabled: true, recommended: false, responseTime: "~5s" },
    ],
  },
  {
    name: "结论",
    icon: "✅",
    color: "#909399",
    description: "综合评估与任务生成",
    weight: 100,
    sources: [
      { name: "置信度评分模型", description: "多维度数据综合评分", enabled: true, recommended: true, responseTime: "~2s" },
      { name: "自动化报告生成", description: "生成人物画像和可执行任务清单", enabled: true, recommended: false, responseTime: "~5s" },
    ],
  },
])

function handleSave() {
  // 这里可以持久化配置到 localStorage 或 API
  localStorage.setItem("search-source-config", JSON.stringify(sourceGroups))
  ElMessage.success("搜索源配置已保存")
}
</script>
