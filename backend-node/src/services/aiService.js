const axios = require('axios');

/**
 * AI服务 - 兼容OpenAI协议的大模型调用
 * 配置项从 .env 读取：AI_BASE_URL, AI_API_KEY, AI_MODEL
 */

async function callAI(prompt, systemPrompt) {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey || apiKey === 'sk-your-api-key-here') {
    throw new Error('API key not configured');
  }
  const response = await axios.post(
    `${process.env.AI_BASE_URL}/chat/completions`,
    {
      model: process.env.AI_MODEL || 'gpt-4o',
      messages: [
        { role: 'system', content: systemPrompt || '你是一位资深招聘分析专家和职业顾问。请用中文输出专业、详细的分析结果，包含结构化段落和评分。' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 4096
    },
    {
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: 60000
    }
  );
  const text = response.data.choices[0].message.content;
  return parseResult(text);
}

function parseResult(text) {
  // Try to extract score from text
  let score = null;
  const scoreMatch = text.match(/(?:综合)?评分[：:]\s*(\d+)/);
  if (scoreMatch) score = Math.min(100, Math.max(0, parseInt(scoreMatch[1])));

  // First paragraph as summary
  const paragraphs = text.split('\n\n').filter(p => p.trim());
  const summary = paragraphs.length > 0 ? paragraphs[0].replace(/<[^>]*>/g, '').substring(0, 200) : '';

  // Wrap in HTML if not already
  let detail = text;
  if (!detail.includes('<')) {
    detail = detail.split('\n').filter(l => l.trim()).map(l => {
      if (l.match(/^\d+[\.\、]/)) return `<p><strong>${l}</strong></p>`;
      if (l.startsWith('-') || l.startsWith('•')) return `<li>${l.substring(1).trim()}</li>`;
      if (l.startsWith('#')) return `<h4>${l.replace(/^#+\s*/, '')}</h4>`;
      return `<p>${l}</p>`;
    }).join('\n');
    detail = `<div>${detail}</div>`;
  }

  return { summary: summary || '分析完成', detail, score };
}

/**
 * 为每个节点构建专门的AI分析提示词
 */
function buildNodePrompt(nodeId, query, resumeText) {
  const resumeSection = resumeText ? `\n\n## 简历数据\n${resumeText.substring(0, 3000)}` : '';
  
  const prompts = {
    A1: `基于以下招聘简章，逐条拆解该岗位的硬性简历门槛和任职基础要求。\n\n招聘简章：${query}${resumeSection}\n\n请分条列出学历、经验、技能、证书等硬性要求，并标注每条是刚性门槛还是弹性要求。`,
    A2: `基于以下招聘简章，深度解读岗位要求背后隐藏的隐性用人需求和软实力考核点。\n\n招聘简章：${query}\n\n分析JD字里行间的潜台词，挖掘10项以上隐性能力需求，每项附解释。`,
    A3: `基于招聘简章，梳理该岗位在公司内部的部门归属、上下游协作岗位。\n\n招聘简章：${query}\n\n画出组织架构关系，说明上级部门、平级协作岗位、对接的外部部门。`,
    A4: `分析该岗位的汇报层级关系。\n\n招聘简章：${query}\n\n说明：直属上级岗位、平级同事、有无下属编制、绩效评估方式。`,
    B1: `基于招聘简章中的公司信息，分析该公司主营业务、商业模式和市场布局。\n\n${query}${resumeSection}`,
    B2: `分析该企业在所属行业的市场地位和竞争格局。\n\n${query}\n\n包含市场占有率、行业梯队、主要竞品对比。`,
    B3: `分析该岗位当下的短期行业前景和薪资供需现状。\n\n招聘简章：${query}\n\n包含薪资区间、供需比、行业增速。`,
    B4: `分析该岗位的长期发展天花板和晋升路径。\n\n招聘简章：${query}\n\n包含管理路径和专家路径、行业长期趋势预判。`,
    C1: `基于招聘简章，统计分析同公司同岗位在职人员的履历画像。\n\n${query}\n\n包含平均年龄、学历分布、前东家背景、在职时长等。`,
    C2: `构建匹配该岗位的满分标准求职者模拟画像。\n\n${query}\n\n包含硬实力、软实力、匹配度三维画像，以及简历亮点建议。`,
    D1: `基于简历数据，逐项拆解分析简历内容。\n\n${resumeSection}\n\n包含基本信息、工作经历、项目经验、教育背景、技能证书的逐项评价。`,
    D2: `分析简历中的能力短板和匹配差距。\n\n招聘简章：${query}\n简历：${resumeSection}\n\n找出3-5项主要不足，并给出改进建议。`,
    D3: `复盘简历持有人的职业发展路径和跃迁轨迹。\n\n${resumeSection}\n\n分析每次跳槽的变化、职业发展的逻辑和规律。`,
    D4: `评估简历中每一段就职公司的发展历史和经营现状。\n\n${resumeSection}\n\n逐家公司评估其业务成熟度、经营状况、在行业中的地位。`,
    D5: `对简历进行综合百分制评分。\n\n招聘简章：${query}\n简历：${resumeSection}\n\n按8个维度分别打分，列出加权总分和扣分理由。输出评分：XX分`,
    E1: `基于招聘简章，生成10道高频模拟面试题。\n\n${query}\n\n每题包含问题本身。`,
    E2: `为以下面试题拆解核心考察考点和面试官打分逻辑。\n\n请针对B端产品经理岗位的标准面试题进行分析。`,
    E3: `为面试题配套高分满分参考回答话术。\n\n请针对B端产品经理岗位的面试题给出回答范例。`,
  };
  return prompts[nodeId] || `请对以下招聘简章进行全面分析：\n\n${query}`;
}

module.exports = { callAI, buildNodePrompt, parseResult };
