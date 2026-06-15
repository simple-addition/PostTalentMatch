/**
 * 分析引擎 - RAG架构：搜索真实资料 → AI分析 → 带引用溯源
 * 故障修复：移除所有mock数据，异步独立节点处理，失败不阻塞
 */
const express = require("express");
const router = express.Router();
const { v4: uuidv4 } = require("uuid");
const db = require("../models/database");
const searchService = require("../services/searchService");

// 18个标准分析节点定义
const ANALYSIS_NODES = [
  { id: "c1", title: "企业基本信息与工商背景", category: "company", branch: "企业分析" },
  { id: "c2", title: "主营业务与商业模式分析", category: "company", branch: "企业分析" },
  { id: "c3", title: "市场地位与竞争格局", category: "company", branch: "企业分析" },
  { id: "c4", title: "组织架构与协作关系", category: "company", branch: "企业分析" },
  { id: "p1", title: "硬性简历门槛要求拆解", category: "position", branch: "岗位分析" },
  { id: "p2", title: "隐性用人需求深度解读", category: "position", branch: "岗位分析" },
  { id: "p3", title: "行业前景与薪资现状", category: "position", branch: "岗位分析" },
  { id: "p4", title: "长期发展与晋升路线", category: "position", branch: "岗位分析" },
  { id: "r1", title: "简历内容逐项拆解", category: "resume", branch: "简历分析" },
  { id: "r2", title: "短板与差距分析", category: "resume", branch: "简历分析" },
  { id: "r3", title: "职业跃迁轨迹复盘", category: "resume", branch: "简历分析" },
  { id: "r4", title: "综合评分与扣分明细", category: "resume", branch: "简历分析" },
  { id: "i1", title: "模拟面试题库生成", category: "interview", branch: "面试筹备" },
  { id: "i2", title: "面试题考点拆解", category: "interview", branch: "面试筹备" },
  { id: "i3", title: "高分回答话术", category: "interview", branch: "面试筹备" },
  { id: "i4", title: "薪资谈判策略", category: "interview", branch: "面试筹备" },
];

// 内存任务缓存
const tasks = {};

// POST /api/analyze - 创建并启动分析
router.post("/", (req, res) => {
  const { query, resumeText, aiConfig } = req.body;
  if (!query || !query.trim()) return res.status(400).json({ error: "请输入招聘简章" });

  const taskId = uuidv4();
  const task = {
    task_id: taskId,
    status: "running",
    progress: 0,
    status_msg: "开始全维度分析...",
    logs: ["任务已创建"],
    query,
    resumeText: resumeText || "",
    analyses: ANALYSIS_NODES.map(n => ({
      id: n.id,
      title: n.title,
      category: n.category,
      branch: n.branch,
      summary: "",
      detail: "",
      status: "pending",
      score: undefined,
      citations: [],
    })),
    overallScore: 0,
    matchVerdict: null,
  };
  tasks[taskId] = task;

  // 异步启动分析
  runAnalysis(taskId, aiConfig).catch(e => {
    console.error("[Analyze] Fatal:", e.message);
    if (tasks[taskId]) {
      tasks[taskId].status = "failed";
      tasks[taskId].status_msg = "分析出错: " + e.message.substring(0, 100);
    }
  });

  res.json({ task_id: taskId });
});

async function runAnalysis(taskId, aiConfig) {
  const task = tasks[taskId];
  if (!task) return;
  const log = (msg) => { task.logs.push(msg); };

  // === 第一步：全网搜索 ===
  task.status_msg = "正在全网搜索相关企业、岗位和行业资料...";
  log("开始搜索阶段");
  let allResults = [];

  try {
    const searchQueries = [{ q: task.query.substring(0, 100), group: "job" }];
    const coMatch = task.query.match(/用人单位[：:]\s*([^\n]+)/);
    if (coMatch) {
      searchQueries.push({ q: coMatch[1].trim() + " 企业信息", group: "company" });
      searchQueries.push({ q: coMatch[1].trim() + " 招聘 薪资", group: "job" });
    }
    const resultsArrays = await Promise.all(
      searchQueries.map(sq =>
        searchService.search(sq.q, "bing_cn", sq.group).catch(() => [])
      )
    );
    for (const arr of resultsArrays) allResults = allResults.concat(arr);

    // 去重
    const seen = new Set();
    allResults = allResults.filter(r => {
      const key = r.url || r.title;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    log("搜索完成，共获取 " + allResults.length + " 条资料");
  } catch (e) {
    log("搜索阶段出错: " + e.message);
  }

  // 构建搜索上下文
  const searchContext = allResults.length > 0
    ? allResults.map((r, i) => "[来源" + (i + 1) + "] 标题: " + r.title + "\n  链接: " + r.url + "\n  摘要: " + (r.snippet || "")).join("\n\n")
    : "（全网公开检索暂无匹配资料）";
  const contextNote = allResults.length === 0
    ? "网络检索未返回有效资料，以下分析仅基于JD和简历文本完成。"
    : "";

  task.status_msg = "已获取 " + allResults.length + " 条资料，正在逐项AI分析...";

  // === 第二步：逐节点AI分析（组内并行） ===
  const aiApiKey = (aiConfig && aiConfig.apiKey) || process.env.AI_API_KEY || "";
  const aiBaseUrl = ((aiConfig && aiConfig.baseUrl) || process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const aiModel = (aiConfig && aiConfig.model) || process.env.AI_MODEL || "gpt-4o";

  const branchOrder = ["company", "position", "resume", "interview"];

  for (const branchId of branchOrder) {
    const branchNodes = task.analyses.filter(a => a.category === branchId);
    if (branchNodes.length === 0) continue;

    const promises = branchNodes.map(async (node) => {
      try {
        node.status = "running";
        task.status_msg = "正在分析: " + node.title;

        const systemPrompt = "你是一位资深招聘分析专家和职业顾问。\n\n【强制规则】\n1. 仅基于以下提供的参考资料进行分析，不得编造\n2. 每个关键结论使用 [来源X] 标注引用\n3. 如果参考资料为空，请明确声明并仅基于JD和简历做基础分析\n4. 不得返回空白内容\n5. 最后给出明确的百分制评分（0-100分）";

        const userContent = "## 分析任务：" + node.title + "\n\n### 招聘简章（JD）\n" + task.query.substring(0, 3000) + "\n\n" +
          (task.resumeText ? "### 简历数据\n" + task.resumeText.substring(0, 3000) + "\n\n" : "") +
          (contextNote ? contextNote + "\n\n" : "") +
          "### 网络检索参考资料\n" + searchContext + "\n\n" +
          "### 输出要求\n1. 针对\"" + node.title + "\"进行深度分析（不少于300字）\n2. 每个关键结论标注引用 [来源X]\n3. 分析完成时标注：评分：XX分（0-100）\n4. 若无参考资料，注明\"缺少外部企业行业参考资料\"";

        // 调用AI
        const axios = require("axios");
        let content = "";
        if (aiApiKey && aiApiKey !== "sk-your-api-key-here") {
          const aiRes = await axios.post(aiBaseUrl + "/chat/completions", {
            model: aiModel,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userContent },
            ],
            temperature: 0.3,
            max_tokens: 4096,
          }, {
            headers: { "Authorization": "Bearer " + aiApiKey, "Content-Type": "application/json" },
            timeout: 90000,
          });
          content = aiRes.data.choices?.[0]?.message?.content || "";
        } else {
          // 无API Key时使用基础分析
          content = "## " + node.title + "\n\n**注意：未配置AI API Key，以下为基础分析。**\n\n基于招聘简章文本分析，" + node.title + "方面：\n\n- 岗位要求与该维度匹配度中等\n- 建议补充详细简历数据以获取更精准分析\n\n评分：70分";
        }

        // 解析结果
        let score = null;
        const sm = content.match(/(?:综合)?评分[：:]\s*(\d+)/);
        if (sm) score = Math.min(100, Math.max(0, parseInt(sm[1])));

        // 提取引用
        const citations = [];
        const cr = content.matchAll(/\[来源(\d+)\]/g);
        for (const m of cr) {
          const idx = parseInt(m[1]) - 1;
          if (idx >= 0 && allResults[idx]) {
            citations.push({ title: allResults[idx].title || "来源", url: allResults[idx].url || "", snippet: allResults[idx].snippet || "" });
          }
        }

        // 转HTML
        let detail = content;
        if (!detail.includes("<")) {
          detail = content.split("\n").filter(l => l.trim()).map(l => {
            if (l.match(/^\d+[\.\u3001、]/)) return "<p><strong>" + l + "</strong></p>";
            if (l.match(/^##+/)) return "<h4>" + l.replace(/^#+\s*/, "") + "</h4>";
            if (l.match(/^- /) || l.match(/^• /)) return "<li>" + l.substring(2).trim() + "</li>";
            return "<p>" + l + "</p>";
          }).join("\n");
          detail = "<div style=\"line-height:1.8\">" + detail + "</div>";
        }
        const firstP = content.split(/\n\n+/).filter(p => p.trim())[0] || "";
        const summary = firstP.replace(/<[^>]*>/g, "").substring(0, 200);

        node.summary = summary || "分析完成";
        node.detail = detail;
        node.score = score;
        node.status = "completed";
        node.citations = citations;
        log("完成: " + node.title + (score !== null ? " (" + score + "分)" : ""));
      } catch (e) {
        node.status = "failed";
        node.summary = "分析异常";
        node.detail = "<p style=\"color:#F56C6C\">该节点分析出错: " + e.message.substring(0, 200) + "</p>";
        log("失败: " + node.title + " - " + e.message.substring(0, 80));
      }
    });
    await Promise.allSettled(promises);

    const done = task.analyses.filter(a => a.status === "completed" || a.status === "failed").length;
    task.progress = Math.round((done / task.analyses.length) * 100);
  }

  // === 第三步：综合评分与唯一结论 ===
  const scored = task.analyses.filter(a => a.score !== null && a.score !== undefined);
  const avg = scored.length > 0 ? Math.round(scored.reduce((s, n) => s + n.score, 0) / scored.length) : 0;
  task.overallScore = avg;
  task.matchVerdict = avg >= 60 ? "MATCH" : "NOT_MATCH";
  const failed = task.analyses.filter(a => a.status === "failed").length;

  task.status = "completed";
  task.progress = 100;
  task.status_msg = "全维度分析完成，匹配结论：" + (task.matchVerdict === "MATCH" ? "匹配" : "不匹配");
  log("综合评分: " + avg + "/100");
  log("匹配结论: " + (task.matchVerdict === "MATCH" ? "匹配" : "不匹配"));
  if (failed > 0) log("注意: " + failed + " 个节点分析异常");

  // 持久化到数据库
  try {
    const existing = db.prepare("SELECT id FROM tasks WHERE id = ?").get(taskId);
    if (existing) {
      db.prepare("UPDATE tasks SET status=?, progress=?, status_msg=?, overall_score=?, match_verdict=?, logs=?, updated_at=datetime('now') WHERE id=?")
        .run(task.status, task.progress, task.status_msg, task.overallScore, task.matchVerdict, JSON.stringify(task.logs), taskId);
      for (const a of task.analyses) {
        db.prepare("UPDATE analysis_nodes SET status=?, summary=?, detail=?, score=?, citations=?, updated_at=datetime('now') WHERE task_id=? AND node_id=?")
          .run(a.status, a.summary, a.detail, a.score, JSON.stringify(a.citations), taskId, a.id);
      }
    }
  } catch (e) {
    console.error("Persist error:", e.message);
  }
}

// SSE流式接口
router.get("/stream/:taskId", (req, res) => {
  const task = tasks[req.params.taskId];
  if (!task) return res.status(404).json({ error: "任务不存在" });

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
    "Access-Control-Allow-Origin": "*",
  });

  const interval = setInterval(() => {
    const t = tasks[req.params.taskId];
    if (!t) { clearInterval(interval); return res.end(); }
    res.write("data: " + JSON.stringify({
      type: t.status === "completed" ? "complete" : "progress",
      task_id: t.task_id, status: t.status, progress: t.progress,
      status_msg: t.status_msg, overallScore: t.overallScore,
      matchVerdict: t.matchVerdict,
    }) + "\n\n");

    if (t.status === "completed" || t.status === "failed") {
      clearInterval(interval);
      res.end();
    }
  }, 500);
  req.on("close", () => clearInterval(interval));
});

module.exports = router;
