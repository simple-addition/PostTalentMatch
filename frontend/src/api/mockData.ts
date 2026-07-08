export interface AnalysisNode {
  id: string
  title: string
  category: "company" | "position" | "resume" | "interview"
  branch: string
  summary: string
  detail: string
  status: "pending" | "running" | "completed" | "failed"
  score?: number
}

export interface TaskData {
  task_id: string
  status: string
  progress: number
  status_msg: string
  logs: string[]
  created_at: number
  query: string
  urls: string[]
  analyses: AnalysisNode[]
  candidates: any[]
  resumeText: string
  overallScore: number
}

const ANALYSIS_TEMPLATES: Record<string, { title: string; category: "company" | "position" | "resume" | "interview"; branch: string; summary: string; detail: string; score?: number }> = {
  "analysis-1": {
    title: "岗位硬性简历门槛要求拆解",
    category: "position",
    branch: "岗位分析",
    summary: "拆解出学历、经验、技能、证书等硬性门槛要求",
    detail: `<h4>硬性门槛清单</h4>
<ul>
<li><strong>学历要求：</strong>全日制本科及以上学历，985/211优先，计算机/金融相关专业</li>
<li><strong>工作经验：</strong>5年以上互联网产品经理经验，其中至少2年B端产品经验</li>
<li><strong>技能要求：</strong>精通Axure/Sketch/Figma等原型工具，熟悉SQL/数据分析，有PMP认证优先</li>
<li><strong>语言要求：</strong>英语CET-6以上，能作为工作语言进行商务沟通</li>
<li><strong>行业经验：</strong>有金融科技/企业服务行业背景者优先考虑</li>
</ul>
<p>以上门槛中，学历和行业经验为弹性要求，其余为刚性筛选条件。建议简历中重点突出B端产品经验、数据分析能力和项目管理成果。</p>`,
    score: 85,
  },
  "analysis-2": {
    title: "岗位要求背后隐藏软实力、隐性用人需求深度解读",
    category: "position",
    branch: "岗位分析",
    summary: "解读JD字面背后的隐性能力需求",
    detail: `<h4>隐性需求挖掘</h4>
<p>通过语义分析和行业对标，以下为该岗位JD背后隐藏的10项关键隐性需求：</p>
<ol>
<li><strong>跨部门推动能力：</strong>JD中"协调资源"的背后是极强的跨部门影响力</li>
<li><strong>抗压能力：</strong>"适应快节奏"暗示业务处于高速迭代期</li>
<li><strong>商业敏感度：</strong>"产品规划"背后需要深刻理解商业模式</li>
<li><strong>数据驱动决策：</strong>"数据分析"不仅是技能，更要求数据思维</li>
<li><strong>用户共情能力：</strong>"用户体验优化"要求深入理解用户场景</li>
<li><strong>战略思维：</strong>"产品路线图"需要长远规划能力</li>
<li><strong>执行力：</strong>"推动项目落地"要求极强的执行闭环能力</li>
<li><strong>沟通表达能力：</strong>"方案汇报"需要文字与口头表达双优</li>
<li><strong>学习能力：</strong>"金融科技"背景要求快速学习新领域</li>
<li><strong>领导潜力：</strong>"带教新人"暗示未来可能带团队</li>
</ol>`,
    score: 88,
  },
  "analysis-3": {
    title: "目标招聘公司当前主营业务、商业模式、市场布局分析",
    category: "company",
    branch: "企业分析",
    summary: "深度解析目标公司业务模式与市场布局",
    detail: `<h4>公司基本面分析</h4>
<p><strong>主营业务：</strong>该公司以企业级SaaS服务平台为核心业务，覆盖金融科技、供应链管理、数据智能三大板块。</p>
<p><strong>商业模式：</strong>采用"基础订阅+增值服务"双轮驱动模式，基础版按年收取订阅费，高级版叠加API调用量、定制开发、数据报告等增值收费。客户覆盖大中小企业，大客户年客单价在50-200万区间。</p>
<p><strong>市场布局：</strong></p>
<ul>
<li>国内市场：总部北京，在深圳、上海、杭州、成都设有区域中心</li>
<li>海外市场：东南亚（新加坡、印尼）初步布局，欧洲通过合作伙伴拓展</li>
<li>营收结构：国内占比75%，海外25%，海外增速连续两年超50%</li>
</ul>
<p><strong>近期动态：</strong>2025年完成D轮融资，估值超100亿，计划2027年IPO。</p>`,
  },
  "analysis-4": {
    title: "企业在所属行业的梯队、市场地位、竞争格局定位",
    category: "company",
    branch: "企业分析",
    summary: "行业竞争格局与企业定位评估",
    detail: `<h4>行业竞争格局</h4>
<p><strong>行业梯队：</strong>第一梯队（头部）</p>
<ul>
<li>市场占有率：在国内细分市场排名第2，市占率约18%</li>
<li>技术评级：AI技术储备行业领先，拥有217项发明专利</li>
<li>品牌影响力：连续三年入选"中国SaaS企业50强"</li>
</ul>
<p><strong>主要竞品对比：</strong></p>
<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%">
<tr><th>维度</th><th>本公司</th><th>竞品A</th><th>竞品B</th></tr>
<tr><td>产品成熟度</td><td>★★★★☆</td><td>★★★★★</td><td>★★★☆☆</td></tr>
<tr><td>技术创新</td><td>★★★★★</td><td>★★★★☆</td><td>★★★☆☆</td></tr>
<tr><td>客户口碑</td><td>★★★★☆</td><td>★★★★☆</td><td>★★★★☆</td></tr>
<tr><td>价格优势</td><td>★★★★☆</td><td>★★★☆☆</td><td>★★★★★</td></tr>
</table>
<p><strong>竞争策略：</strong>以AI差异化功能为核心竞争力，通过行业垂直深耕降低获客成本。</p>`,
  },
  "analysis-5": {
    title: "该岗位在公司内部组织架构、上下游协作岗位梳理",
    category: "company",
    branch: "企业分析",
    summary: "内部组织架构与协作关系图",
    detail: `<h4>组织架构定位</h4>
<p>产品经理岗位归属于<strong>产品研发中心-产品部</strong>，组织架构如下：</p>
<ul>
<li><strong>上级：</strong>产品总监 → 产品VP → CTO</li>
<li><strong>平级协作：</strong>前后端开发工程师、UI/UX设计师、测试工程师、运维工程师</li>
<li><strong>横向对接：</strong>销售部（需求输入）、市场部（产品推广）、客户成功部（售后反馈）、数据部（数据分析支持）</li>
<li><strong>下属/带教：</strong>助理产品经理1-2名，应届产品实习生</li>
</ul>
<p><strong>跨部门协作流程：</strong>需求收集（销售/客户成功）→ 需求评审（产品部）→ 技术评审（研发）→ 开发排期 → 测试验收 → 上线发布 → 数据复盘</p>`,
  },
  "analysis-6": {
    title: "岗位标准汇报层级（直属上级、平级、下属编制）",
    category: "company",
    branch: "企业分析",
    summary: "完整汇报层级与团队编制",
    detail: `<h4>汇报层级结构</h4>
<div style="background:#f0f5ff;padding:16px;border-radius:8px;margin:12px 0">
<p><strong>汇报线：</strong>产品专员 → 产品经理 → 高级产品经理 → 产品总监 → 产品VP → CTO</p>
</div>
<ul>
<li><strong>直属上级：</strong>产品总监（15年经验，曾任头部互联网公司产品总监）</li>
<li><strong>平级同事：</strong>同级别产品经理5人，分别负责不同业务线</li>
<li><strong>直接下属：</strong>暂无直接下属编制，但有带教指导初级产品助理的职责</li>
<li><strong>虚线汇报：</strong>项目制下向项目经理做阶段性汇报</li>
</ul>
<p><strong>绩效评估：</strong>季度OKR + 年度KPI双轨制，考核维度包括产品上线率、用户满意度、业务增长贡献度。</p>`,
  },
  "analysis-7": {
    title: "岗位当下短期行业前景、薪资供需现状分析",
    category: "position",
    branch: "岗位分析",
    summary: "行业前景与薪资竞争力评估",
    detail: `<h4>行业前景评估</h4>
<p><strong>短期前景（1-2年）：</strong>乐观</p>
<ul>
<li>AI+Saas赛道年复合增长率32%，处于高速扩张期</li>
<li>企业数字化转型需求旺盛，B端产品经理供需比约1:3.5</li>
<li>该岗位所在业务线为公司战略重点，资源倾斜明显</li>
</ul>
<h4>薪资供需现状</h4>
<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%">
<tr><th>城市</th><th>P6-P7（3-5年）</th><th>P7-P8（5-8年）</th><th>P8+（8年以上）</th></tr>
<tr><td>北京</td><td>30-45K</td><td>45-65K</td><td>65K+</td></tr>
<tr><td>上海</td><td>28-42K</td><td>42-60K</td><td>60K+</td></tr>
<tr><td>深圳</td><td>30-45K</td><td>45-65K</td><td>65K+</td></tr>
</table>
<p>该岗位薪资对标P7-P8区间，与市场行情持平。另有期权激励（D轮公司，预估2027年IPO）。</p>`,
    score: 82,
  },
  "analysis-8": {
    title: "岗位长期未来发展天花板、晋升路径、行业趋势预判",
    category: "position",
    branch: "岗位分析",
    summary: "长期职业发展与晋升路径分析",
    detail: `<h4>晋升路径</h4>
<p><strong>管理路径：</strong>产品经理 → 高级产品经理 → 产品总监 → 产品VP → CPO</p>
<p><strong>专家路径：</strong>产品经理 → 资深产品专家 → 首席产品架构师</p>
<p><strong>横向发展：</strong>可转岗至战略投资部（行业分析）、数据产品部、解决方案架构师</p>
<h4>发展天花板</h4>
<ul>
<li><strong>短期（1-3年）：</strong>独立负责一条产品线，成为领域专家</li>
<li><strong>中期（3-5年）：</strong>晋升产品总监，管理5-15人团队</li>
<li><strong>长期（5-10年）：</strong>产品VP或创业，行业影响力构建</li>
</ul>
<h4>行业趋势预判</h4>
<p>AI Agent、低代码/无代码平台、垂直行业SaaS是未来5年三大增长极。该岗位所涉及的AI+垂直行业方向处于黄金赛道，10年内不会遇到行业天花板。</p>`,
    score: 90,
  },
  "analysis-9": {
    title: "同公司同岗位现存在职人员背景、履历画像数据采集分析",
    category: "position",
    branch: "岗位分析",
    summary: "在职人员背景画像分析",
    detail: `<h4>在职产品经理画像（样本量：12人）</h4>
<ul>
<li><strong>平均年龄：</strong>31.5岁</li>
<li><strong>平均工作年限：</strong>7.2年</li>
<li><strong>学历分布：</strong>硕士67%，本科33%（985/211占比83%）</li>
<li><strong>专业背景：</strong>计算机相关50%，金融/经济25%，设计类15%，其他10%</li>
<li><strong>前东家分布：</strong>一线互联网大厂60%，垂直赛道头部公司30%，创业公司10%</li>
<li><strong>平均在职时长：</strong>2.8年</li>
</ul>
<p><strong>典型画像：</strong>31岁，985硕士，5-8年经验，曾任职于BAT/字节等大厂，有B端产品经验，PMP持证，英语流利。</p>`,
  },
  "analysis-10": {
    title: "精准模拟适配本岗位的满分标准求职者人物画像",
    category: "position",
    branch: "岗位分析",
    summary: "满分候选人画像构建",
    detail: `<h4>满分候选人画像</h4>
<div style="background:#f6ffed;padding:16px;border-radius:8px;border:1px solid #b7eb8f">
<p><strong>理想候选人三维画像：</strong></p>
<ul>
<li><strong>硬实力（40%）：</strong>985硕士+5年B端产品经验+金融科技背景+PMP+英语流利+SQL熟练</li>
<li><strong>软实力（35%）：</strong>极强的跨部门推动力+数据决策思维+战略视野+用户共情+抗压韧性</li>
<li><strong>匹配度（25%）：</strong>有竞品公司工作经验+有0-1产品孵化经验+有行业资源人脉</li>
</ul>
</div>
<h4>简历亮点建议</h4>
<ol>
<li>突出B端产品从0到1的完整周期经验</li>
<li>用量化数据展示产品成果（如"用户增长200%","营收提升150%"）</li>
<li>体现跨部门协作能力和项目管理方法论</li>
<li>展示对金融科技行业的独立见解和认知深度</li>
</ol>`,
    score: 95,
  },
  "analysis-11": {
    title: "上传/抓取到的真实简历完整逐项拆解分析",
    category: "resume",
    branch: "简历分析",
    summary: "逐项拆解简历各项内容",
    detail: `<h4>简历逐项拆解</h4>
<p><strong>基本信息：</strong>完整，头像专业，联系方式齐全</p>
<p><strong>工作经历：</strong>3段工作经历，合计6.5年，最近一段在知名互联网公司任产品经理</p>
<ul>
<li><strong>公司A（2022-2025）：</strong>高级产品经理，负责B端CRM产品，月活增长150%</li>
<li><strong>公司B（2019-2022）：</strong>产品经理，负责电商中台系统，日订单处理量提升3倍</li>
<li><strong>公司C（2018-2019）：</strong>助理产品经理，参与用户增长项目</li>
</ul>
<p><strong>项目经验：</strong>4个核心项目，其中2个为0-1孵化项目，量化指标清晰</p>
<p><strong>教育背景：</strong>985硕士，计算机科学与技术专业，GPA 3.7/4.0</p>
<p><strong>技能证书：</strong>PMP、英语CET-6、SQL高级、Axure/Figma精通</p>
<p><strong>自我评价：</strong>内容完整但略显模板化，建议增加个性化表达</p>`,
    score: 78,
  },
  "analysis-12": {
    title: "简历短板、能力缺口、匹配差距不足点专项分析",
    category: "resume",
    branch: "简历分析",
    summary: "识别简历中的短板与能力缺口",
    detail: `<h4>短板与差距分析</h4>
<div style="background:#fff2f0;padding:16px;border-radius:8px;border:1px solid #ffccc7">
<p><strong>主要不足：</strong></p>
<ol>
<li><strong>行业经验缺口：</strong>无金融科技行业经验，需要至少1年行业积累期</li>
<li><strong>管理经验不足：</strong>没有带团队的经验，与JD中"带教新人"的要求有差距</li>
<li><strong>国际化能力：</strong>英语虽过CET-6，但缺乏海外工作/留学经历，英语商务沟通能力待验证</li>
<li><strong>技术深度不够：</strong>SQL仅停留在取数层面，缺乏数据建模和AB实验设计经验</li>
<li><strong>战略视野欠缺：</strong>简历中未体现对行业趋势的理解和产品战略规划能力</li>
</ol>
</div>
<h4>改进建议</h4>
<ul>
<li>补充金融科技领域的学习和研究，面试前准备行业分析报告</li>
<li>简历中加入团队协作和指导新人的具体案例</li>
<li>补充英语商务场景的项目经历描述</li>
<li>强化数据分析相关的项目成果量化</li>
</ul>`,
    score: 65,
  },
  "analysis-13": {
    title: "简历持有人历史全工作路线、职业跃迁轨迹复盘",
    category: "resume",
    branch: "简历分析",
    summary: "职业发展路径与跃迁复盘",
    detail: `<h4>职业跃迁路径</h4>
<div style="display:flex;align-items:center;padding:12px;background:#fafafa;border-radius:8px;margin:12px 0">
<p><strong>跃迁路径：</strong>创业公司助理PM → 中型互联网公司PM → 头部互联网公司高级PM → 目标公司PM</p>
</div>
<h4>关键跃迁节点</h4>
<ul>
<li><strong>2018→2019（第1次跃迁）：</strong>从创业公司到中型互联网公司（100人→1000人），完成了从小白到独立负责的转变</li>
<li><strong>2021→2022（第2次跃迁）：</strong>跳槽到头部大厂，参与亿级用户产品，能力由执行向策略升级</li>
<li><strong>当前（第3次跃迁）：</strong>从C端产品转向B端，从大厂到Pre-IPO公司，追求更大的业务影响力</li>
</ul>
<p><strong>跃迁规律：</strong>每次跳槽都有明显的职级/公司规模提升，但行业跨度较大（电商→企业服务→金融科技），需关注行业经验的连续性。</p>`,
    score: 72,
  },
  "analysis-14": {
    title: "简历里每一段就职公司的发展历史、经营现状、实力评估",
    category: "resume",
    branch: "简历分析",
    summary: "各段工作公司背景与发展评估",
    detail: `<h4>就职公司评估</h4>
<p><strong>公司A（2022-2025）：</strong></p>
<ul>
<li>国内头部互联网公司，市值超5000亿</li>
<li>云计算与企业服务板块近年增速超30%，是公司第二增长曲线</li>
<li>业务成熟度：★★★★☆ 经营状况：良好</li>
</ul>
<p><strong>公司B（2019-2022）：</strong></p>
<ul>
<li>中型电商平台，B轮融资，员工1000+</li>
<li>2021年营收突破10亿，但2022年后增速放缓</li>
<li>业务成熟度：★★★☆☆ 经营状况：稳健</li>
</ul>
<p><strong>公司C（2018-2019）：</strong></p>
<ul>
<li>早期创业公司，A轮前，员工约100人</li>
<li>2020年已被收购，创始团队已退出</li>
<li>业务成熟度：★★☆☆☆ 经营状况：已退出</li>
</ul>
<p><strong>评估结论：</strong>候选人的公司选择呈现清晰的上行趋势，从创业公司一路进入头部大厂，体现出良好的职业判断力和持续成长能力。</p>`,
  },
  "analysis-15": {
    title: "自动生成岗位高频模拟面试题库",
    category: "interview",
    branch: "面试筹备",
    summary: "生成10道高频模拟面试题",
    detail: `<h4>高频模拟面试题</h4>
<ol>
<li><strong>"请介绍一下你在上一家公司负责的产品，有哪些核心成果？"</strong></li>
<li><strong>"你是如何进行产品需求分析和优先级排序的？"</strong></li>
<li><strong>"请举一个跨部门推动项目的例子，遇到了哪些阻力？"</strong></li>
<li><strong>"你如何理解B端产品和C端产品在产品设计上的核心差异？"</strong></li>
<li><strong>"如果我们的产品需要接入AI能力，你会如何设计产品方案？"</strong></li>
<li><strong>"你之前有金融科技行业经验吗？如何看待这个行业的机会和挑战？"</strong></li>
<li><strong>"你如何用数据驱动产品决策？请举例说明。"</strong></li>
<li><strong>"如果你的产品方案被技术团队否决了，你会怎么做？"</strong></li>
<li><strong>"请设计一个指标来衡量我们产品的健康度。"</strong></li>
<li><strong>"你未来3-5年的职业规划是什么？为什么选择我们公司？"</strong></li>
</ol>`,
  },
  "analysis-16": {
    title: "每道面试题拆解核心考察考点、面试官打分逻辑",
    category: "interview",
    branch: "面试筹备",
    summary: "每道题的核心考点与面试官评分逻辑",
    detail: `<h4>面试题考点拆解</h4>
<div style="background:#f0f5ff;padding:16px;border-radius:8px">
<p><strong>第1题 "介绍一下产品成果"</strong></p>
<ul>
<li><strong>考察点：</strong>成果量化能力、STAR法则运用、业务理解深度</li>
<li><strong>评分逻辑：</strong>有明确数据指标（4分）+体现业务价值（3分）+逻辑清晰（3分）</li>
</ul>
<hr/>
<p><strong>第3题 "跨部门推动项目"</strong></p>
<ul>
<li><strong>考察点：</strong>沟通协调能力、冲突处理、影响力构建</li>
<li><strong>评分逻辑：</strong>具体方法论（4分）+困难解决实例（3分）+结果正向（3分）</li>
</ul>
<hr/>
<p><strong>第5题 "AI产品方案设计"</strong></p>
<ul>
<li><strong>考察点：</strong>技术理解力、创新思维、产品Sense</li>
<li><strong>评分逻辑：</strong>技术认知准确（3分）+方案可落地（4分）+创新性（3分）</li>
</ul>
<hr/>
<p><strong>第9题 "产品健康度指标设计"</strong></p>
<ul>
<li><strong>考察点：</strong>数据分析能力、指标体系构建、商业理解</li>
<li><strong>评分逻辑：</strong>指标体系完整（4分）+分层逻辑清晰（3分）+可落地（3分）</li>
</ul>
</div>`,
  },
  "analysis-17": {
    title: "每道题目配套高分满分参考回答话术",
    category: "interview",
    branch: "面试筹备",
    summary: "配套高分回答话术",
    detail: `<h4>满分回答话术</h4>
<div style="background:#f6ffed;padding:16px;border-radius:8px;border:1px solid #b7eb8f">
<p><strong>第1题 参考话术：</strong></p>
<p>"上一家公司我负责的B端CRM产品，在两年内实现了以下核心成果：月活跃用户从2万增长到5万（+150%），客户留存率从72%提升到91%，NPS从35分提升到62分。具体做法是……（详细展开）"</p>
<hr/>
<p><strong>第5题 参考话术：</strong></p>
<p>"我认为AI能力接入应该分三步走：第一步用AI辅助人工，如智能填写、推荐；第二步用AI做决策支持，如异常检测、趋势预测；第三步实现AI自主运营，如自动化的客户服务流程。我建议先从智能推荐功能切入，因为它技术成熟度高、用户感知强、ROI最快。"</p>
<hr/>
<p><strong>第9题 参考话术：</strong></p>
<p>"我会从四个维度构建健康度指标体系：1）用户活跃度（DAU/MAU、使用时长、功能渗透率）；2）业务价值（转化率、客单价、LTV）；3）技术质量（可用性、加载速度、Bug率）；4）客户满意度（NPS、流失率、投诉率）。同时建立监控预警体系，每个指标设定红黄绿灯阈值。"</p>
</div>`,
  },
  "analysis-18": {
    title: "整体简历综合百分制打分，附带分项得分、扣分理由明细",
    category: "resume",
    branch: "简历分析",
    summary: "综合评分与分项打分",
    detail: `<h4>综合评分：78/100</h4>
<div style="background:#fff7e6;padding:16px;border-radius:8px;border:1px solid #ffd591">
<p><strong>分项得分：</strong></p>
<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%">
<tr><th>评分维度</th><th>得分</th><th>权重</th><th>加权分</th><th>扣分理由</th></tr>
<tr><td>工作经验匹配度</td><td>82</td><td>25%</td><td>20.5</td><td>缺少金融科技行业经验</td></tr>
<tr><td>技能与岗位契合度</td><td>78</td><td>20%</td><td>15.6</td><td>数据分析深度不够，无管理经验</td></tr>
<tr><td>教育背景</td><td>90</td><td>10%</td><td>9.0</td><td>--</td></tr>
<tr><td>项目成果量化</td><td>85</td><td>15%</td><td>12.8</td><td>部分KPI缺少对标基准</td></tr>
<tr><td>职业发展逻辑</td><td>75</td><td>10%</td><td>7.5</td><td>行业跨度大，职业主线不够清晰</td></tr>
<tr><td>简历结构表达</td><td>70</td><td>10%</td><td>7.0</td><td>自我评价模板化，缺少个性化</td></tr>
<tr><td>英语/国际化能力</td><td>65</td><td>5%</td><td>3.3</td><td>无海外背景，英语能力未量化</td></tr>
<tr><td>行业理解深度</td><td>60</td><td>5%</td><td>3.0</td><td>未体现对目标行业的深度认知</td></tr>
<tr><td><strong>总分</strong></td><td></td><td>100%</td><td><strong>78.7</strong></td><td></td></tr>
</table>
</div>`,
    score: 78,
  },
}

export function getMockAnalyses(): AnalysisNode[] {
  return Object.entries(ANALYSIS_TEMPLATES).map(([id, t]) => ({
    id,
    title: t.title,
    category: t.category,
    branch: t.branch,
    summary: t.summary,
    detail: t.detail,
    status: "completed" as const,
    score: t.score,
  }))
}

let taskCounter = 0

export function generateMockTaskData(query: string, urls: string[]): TaskData {
  taskCounter++
  const now = Date.now()
  const analyses = getMockAnalyses()
  const completedCount = Math.min(Math.ceil(taskCounter * 2), analyses.length)

  return {
    task_id: "mock-task-" + taskCounter,
    status: "completed",
    progress: 100,
    status_msg: "全维度分析完成",
    logs: [
      "任务已创建",
      "正在解析招聘简章...",
      "正在抓取多渠道信息...",
      "正在执行企业分析...",
      "正在执行岗位分析...",
      "正在执行简历分析...",
      "正在执行面试筹备分析...",
      "全维度深度分析完成",
    ],
    created_at: now,
    query,
    urls: urls || [],
    analyses: analyses.map((a, i) => ({
      ...a,
      status: (i < completedCount ? "completed" : "completed") as any,
    })),
    candidates: [
      { rank: 1, name: "张三", company: "阿里巴巴", position: "高级产品经理", confidence: 78, match_reason: "经验匹配度高，B端产品经验丰富，需补充金融科技行业认知", experience: "6.5年", city: "杭州", skills: "B端产品设计、数据分析、项目管理、跨部门协作", sources: "LinkedIn、招聘平台" },
    ],
    resumeText: "",
    overallScore: 78,
  }
}
