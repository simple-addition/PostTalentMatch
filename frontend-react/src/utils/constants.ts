/** 18个分析节点的完整配置 - 对应需求二所有节点(A1-E3) */
export const NODE_CONFIG = [
  // 分支A: 岗位底层拆解
  { id: 'A1', title: '岗位硬性简历门槛、任职基础要求逐条拆解', branch: '岗位底层拆解', category: 'position', order: 1 },
  { id: 'A2', title: '岗位字面要求背后隐藏隐性用人需求、软实力考核点深度解读', branch: '岗位底层拆解', category: 'position', order: 2 },
  { id: 'A3', title: '岗位内部组织架构、上下游协作岗位梳理', branch: '岗位底层拆解', category: 'position', order: 3 },
  { id: 'A4', title: '岗位标准汇报层级（直属上级、平级协作、有无下属编制）', branch: '岗位底层拆解', category: 'position', order: 4 },
  // 分支B: 目标企业深度研判
  { id: 'B1', title: '招聘企业主营业务、商业模式、市场布局分析', branch: '目标企业深度研判', category: 'company', order: 5 },
  { id: 'B2', title: '企业在所属行业的市场地位、梯队、竞争格局定位', branch: '目标企业深度研判', category: 'company', order: 6 },
  { id: 'B3', title: '该岗位当下短期行业供需、薪资、就职前景现状', branch: '目标企业深度研判', category: 'company', order: 7 },
  { id: 'B4', title: '岗位长期未来发展天花板、晋升路线、行业长期趋势预判', branch: '目标企业深度研判', category: 'company', order: 8 },
  // 分支C: 企业人员&求职者画像
  { id: 'C1', title: '同公司同岗位现有在职人员履历、背景画像统计分析', branch: '企业人员&求职者画像', category: 'profile', order: 9 },
  { id: 'C2', title: '匹配本岗位的标准满分求职者模拟人物画像', branch: '企业人员&求职者画像', category: 'profile', order: 10 },
  // 分支D: 简历全维度诊断
  { id: 'D1', title: '上传/抓取到的原始简历完整逐项内容拆解分析', branch: '简历全维度诊断', category: 'resume', order: 11 },
  { id: 'D2', title: '简历能力短板、匹配差距、求职不足点专项剖析', branch: '简历全维度诊断', category: 'resume', order: 12 },
  { id: 'D3', title: '简历持有人完整历史工作路线、职业跃迁轨迹复盘', branch: '简历全维度诊断', category: 'resume', order: 13 },
  { id: 'D4', title: '简历每一段就职公司的发展历史、经营现状、实力评估', branch: '简历全维度诊断', category: 'resume', order: 14 },
  { id: 'D5', title: '简历整体百分制综合评分 + 分项得分、扣分明细说明', branch: '简历全维度诊断', category: 'resume', order: 15 },
  // 分支E: 面试全流程配套
  { id: 'E1', title: '匹配岗位的高频模拟面试题库批量生成', branch: '面试全流程配套', category: 'interview', order: 16 },
  { id: 'E2', title: '每一道面试题拆解核心考察考点、面试官打分逻辑', branch: '面试全流程配套', category: 'interview', order: 17 },
  { id: 'E3', title: '每道题目配套标准高分满分参考回答话术', branch: '面试全流程配套', category: 'interview', order: 18 },
]

/** 五大分支配置 */
export const BRANCH_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  '岗位底层拆解': { label: '岗位底层拆解', color: '#409EFF', icon: '💼' },
  '目标企业深度研判': { label: '目标企业深度研判', color: '#E6A23C', icon: '🏢' },
  '企业人员&求职者画像': { label: '企业人员&求职者画像', color: '#9B59B6', icon: '👤' },
  '简历全维度诊断': { label: '简历全维度诊断', color: '#67C23A', icon: '📄' },
  '面试全流程配套': { label: '面试全流程配套', color: '#F56C6C', icon: '🎯' },
}

/** Tab映射 */
export const TAB_CONFIG = [
  { key: 'position', label: '💼 岗位底层拆解', branch: '岗位底层解拆' },
  { key: 'company', label: '🏢 目标企业深度研判', branch: '目标企业深度研判' },
  { key: 'profile', label: '👤 企业人员&求职者画像', branch: '企业人员&求职者画像' },
  { key: 'resume', label: '📄 简历全维度诊断', branch: '简历全维度诊断' },
  { key: 'interview', label: '🎯 面试全流程配套', branch: '面试全流程配套' },
]

/** 状态标签配置 */
export const STATUS_CONFIG: Record<string, { color: string; text: string }> = {
  pending: { color: '#d9d9d9', text: '待分析' },
  running: { color: '#fadb14', text: '分析中' },
  completed: { color: '#52c41a', text: '已完成' },
  failed: { color: '#ff4d4f', text: '失败' },
}
