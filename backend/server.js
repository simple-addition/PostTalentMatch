const express = require('express')
const cors = require('cors')
const { v4: uuidv4 } = require('uuid')

const app = express()
const PORT = 8000

app.use(cors())
app.use(express.json({ limit: '50mb' }))

const tasks = {}

const mockAnalyses = [
  { id: 'a1', title: '岗位硬性简历门槛要求拆解', category: 'position', branch: '岗位分析', summary: '拆解学历、经验、技能等硬性门槛', detail: '<p>分析招聘简章中的硬性要求，包括学历、工作经验、技术技能等方面。</p>', score: 85, status: 'completed' },
  { id: 'a2', title: '隐性用人需求深度解读', category: 'position', branch: '岗位分析', summary: '解读JD背后的软实力要求', detail: '<p>通过语义分析挖掘JD字面背后的隐性能力需求，如沟通能力、团队协作等。</p>', score: 88, status: 'completed' },
  { id: 'a3', title: '企业主营业务与商业模式分析', category: 'company', branch: '企业分析', summary: '解析目标公司业务模式', detail: '<p>分析目标公司的主营业务、商业模式和市场布局情况。</p>', status: 'completed' },
  { id: 'a4', title: '企业市场地位与竞争格局', category: 'company', branch: '企业分析', summary: '行业竞争格局评估', detail: '<p>评估企业在行业中的梯队位置和市场竞争格局。</p>', status: 'completed' },
  { id: 'a5', title: '组织架构与协作关系', category: 'company', branch: '企业分析', summary: '内部组织架构梳理', detail: '<p>分析岗位在公司内部的组织架构位置和上下游协作关系。</p>', status: 'completed' },
  { id: 'a6', title: '汇报层级与团队编制', category: 'company', branch: '企业分析', summary: '汇报层级结构', detail: '<p>梳理岗位的汇报层级、直属上级、平级同事和下属编制情况。</p>', status: 'completed' },
  { id: 'a7', title: '行业前景与薪资现状', category: 'position', branch: '岗位分析', summary: '短期行业前景评估', detail: '<p>分析当前行业供需情况、薪资水平和就业前景。</p>', score: 82, status: 'completed' },
  { id: 'a8', title: '长期发展与晋升路径', category: 'position', branch: '岗位分析', summary: '职业发展天花板', detail: '<p>分析岗位的长期发展路径、晋升通道和行业趋势。</p>', score: 90, status: 'completed' },
  { id: 'a9', title: '在职人员背景画像', category: 'position', branch: '岗位分析', summary: '同岗位人员画像', detail: '<p>分析同公司同岗位在职人员的背景和履历特征。</p>', status: 'completed' },
  { id: 'a10', title: '标准满分求职者画像', category: 'position', branch: '岗位分析', summary: '理想候选人画像', detail: '<p>构建适配本岗位的满分标准求职者人物画像。</p>', score: 95, status: 'completed' },
  { id: 'a11', title: '简历内容逐项拆解', category: 'resume', branch: '简历分析', summary: '简历内容分析', detail: '<p>逐项拆解简历各项内容，包括工作经历、项目经验、技能证书等。</p>', score: 78, status: 'completed' },
  { id: 'a12', title: '简历短板与差距分析', category: 'resume', branch: '简历分析', summary: '能力缺口识别', detail: '<p>识别简历中的短板、能力缺口和与岗位的匹配差距。</p>', score: 65, status: 'completed' },
  { id: 'a13', title: '职业跃迁轨迹复盘', category: 'resume', branch: '简历分析', summary: '职业发展路径', detail: '<p>复盘简历持有人的职业发展路径和跃迁轨迹。</p>', score: 72, status: 'completed' },
  { id: 'a14', title: '就职公司实力评估', category: 'resume', branch: '简历分析', summary: '各段公司评估', detail: '<p>评估简历中每段就职公司的发展历史和经营现状。</p>', status: 'completed' },
  { id: 'a15', title: '模拟面试题库生成', category: 'interview', branch: '面试筹备', summary: '高频面试题', detail: '<p>生成针对该岗位的高频模拟面试题库。</p>', status: 'completed' },
  { id: 'a16', title: '面试题考点拆解', category: 'interview', branch: '面试筹备', summary: '考点与打分逻辑', detail: '<p>拆解每道面试题的核心考察考点和面试官打分逻辑。</p>', status: 'completed' },
  { id: 'a17', title: '高分回答话术', category: 'interview', branch: '面试筹备', summary: '参考回答', detail: '<p>为每道题目配套标准高分参考回答话术。</p>', status: 'completed' },
  { id: 'a18', title: '综合评分与扣分明细', category: 'resume', branch: '简历分析', summary: '百分制评分', detail: '<p>综合百分制评分，附带分项得分和扣分明细说明。</p>', score: 78, status: 'completed' },
]

const mockCandidates = [
  { rank: 1, name: '张三', company: '阿里巴巴', position: '高级产品经理', confidence: 78, match_reason: '经验匹配度高，B端产品经验丰富', experience: '6.5年', city: '杭州', skills: 'B端产品设计、数据分析', sources: 'LinkedIn' },
  { rank: 2, name: '李四', company: '腾讯', position: '产品经理', confidence: 72, match_reason: '技术背景扎实', experience: '5年', city: '深圳', skills: '产品设计、项目管理', sources: '招聘平台' },
  { rank: 3, name: '王五', company: '字节跳动', position: '高级产品经理', confidence: 68, match_reason: '增长经验丰富', experience: '4年', city: '北京', skills: '用户增长、数据分析', sources: '脉脉' },
]

app.post('/tasks', (req, res) => {
  const { query, urls, url_types, has_resume } = req.body
  
  if (!query || !query.trim()) {
    return res.status(400).json({ detail: '请输入招聘简章' })
  }

  const taskId = uuidv4()
  tasks[taskId] = {
    task_id: taskId,
    status: 'running',
    progress: 10,
    status_msg: '任务已创建，正在初始化分析引擎...',
    logs: ['任务已创建', '正在解析招聘简章...'],
    query,
    urls: urls || [],
    url_types: url_types || [],
    has_resume,
    created_at: Date.now(),
    analyses: [],
    candidates: [],
    overallScore: 0
  }

  let step = 0
  const steps = [
    { progress: 25, msg: '正在抓取多渠道信息...' },
    { progress: 45, msg: '企业分析完成 ✓' },
    { progress: 65, msg: '岗位分析完成 ✓' },
    { progress: 80, msg: '简历分析完成 ✓' },
    { progress: 95, msg: '面试筹备分析完成 ✓' },
    { progress: 100, msg: '全维度分析完成' }
  ]

  const simulateAnalysis = () => {
    if (step < steps.length) {
      const s = steps[step]
      tasks[taskId].progress = s.progress
      tasks[taskId].status_msg = s.msg
      tasks[taskId].logs.push(s.msg)
      step++
      setTimeout(simulateAnalysis, 800)
    } else {
      tasks[taskId].status = 'completed'
      tasks[taskId].analyses = mockAnalyses
      tasks[taskId].candidates = mockCandidates
      tasks[taskId].overallScore = 78
    }
  }

  setTimeout(simulateAnalysis, 500)

  res.json({ task_id: taskId })
})

app.get('/tasks/:id', (req, res) => {
  const { id } = req.params
  const task = tasks[id]

  if (!task) {
    return res.status(404).json({ detail: '任务不存在' })
  }

  res.json(task)
})

app.get('/tasks', (req, res) => {
  const taskList = Object.values(tasks).map(t => ({
    id: t.task_id,
    task_id: t.task_id,
    query: t.query,
    status: t.status,
    progress: t.progress,
    created_at: t.created_at,
    analyses: t.analyses,
    candidates: t.candidates,
    overallScore: t.overallScore,
    status_msg: t.status_msg,
    logs: t.logs
  }))
  res.json(taskList)
})

app.delete('/tasks/:id', (req, res) => {
  const { id } = req.params
  
  if (!tasks[id]) {
    return res.status(404).json({ detail: '任务不存在' })
  }

  delete tasks[id]
  res.json({ message: '任务已删除' })
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
