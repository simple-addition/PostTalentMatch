const { ANALYSIS_NODES } = require('../models/nodeConfig');
const { v4: uuidv4 } = require('uuid');
const db = require('../models/database');
const multer = require('multer');
const path = require('path');
const fs2 = require('fs');
const express = require('express');
const router = express.Router();
const axios = require('axios');

const uploadDir = path.join(__dirname, '../../data/uploads');
if (!fs2.existsSync(uploadDir)) fs2.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir, limits: { fileSize: 10 * 1024 * 1024 } });

// POST /api/tasks - 创建新分析任务
router.post('/', (req, res) => {
  const { query, tempUrls, aiConfig, resumeText, resumeFileName, lang } = req.body;
  if (!query || !query.trim()) return res.status(400).json({ error: '招聘简章不能为空' });

  const taskId = uuidv4();
  const defaultUrlsRow = db.prepare("SELECT value FROM settings WHERE key = 'default_urls'").get();
  const defaultUrls = defaultUrlsRow ? JSON.parse(defaultUrlsRow.value).filter(u => u.enabled).map(u => u.url) : [];

  // 保存 AI 配置到数据库，后端使用此配置而非 process.env
  const aiConfigJson = JSON.stringify(aiConfig || {})
  // 如果前端传递了简历文本，直接存入数据库
  const rText = resumeText || ""
  const rFile = resumeFileName || ""
  db.prepare(`INSERT INTO tasks (id, query, urls, temp_urls, status, progress, ai_config, resume_text, resume_file, lang)
    VALUES (?, ?, ?, ?, 'pending', 0, ?, ?, ?, ?)`).run(taskId, query, JSON.stringify(defaultUrls), JSON.stringify(tempUrls || []), aiConfigJson, rText, rFile, lang);

  const insertNode = db.prepare(`INSERT INTO analysis_nodes (id, task_id, node_id, title, category, branch, status)
    VALUES (?, ?, ?, ?, ?, ?, 'pending')`);
  const insertMany = db.transaction((nodes) => {
    for (const n of nodes) {
      insertNode.run(uuidv4(), taskId, n.node_id, n.title, n.category, n.branch);
    }
  });
  insertMany(ANALYSIS_NODES);

  // 启动异步分析
  analyzeTask(taskId);
  res.json({ task_id: taskId });
});

// GET /api/tasks - 任务列表
router.get('/', (req, res) => {
  const tasks = db.prepare(`SELECT id, query, status, progress, overall_score, created_at,
    SUBSTR(query, 1, 100) as summary FROM tasks ORDER BY created_at DESC`).all();
  res.json(tasks);
});

// GET /api/tasks/:id - 任务详情 + 所有分析节点
router.get('/:id', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: '任务不存在' });
  task.urls = JSON.parse(task.urls || '[]');
  task.temp_urls = JSON.parse(task.temp_urls || '[]');
  task.analyses = db.prepare('SELECT * FROM analysis_nodes WHERE task_id = ? ORDER BY node_id, parent_id, id').all(req.params.id);
  // 映射字段名为前端期望的 camelCase
  task.overallScore = task.overall_score || 0;
  task.matchVerdict = task.match_verdict;
  task.analyses = task.analyses.map((a) => ({ ...a, citations: JSON.parse(a.citations || '[]') }));
  task.logs = JSON.parse(task.logs || '[]');
  res.json(task);
});

// GET /api/tasks/:id/stream - SSE流式获取分析进度
router.get('/:id/stream', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
  if (!task) return res.status(404).json({ error: '任务不存在' });
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*',
  });
  const interval = setInterval(() => {
    const t = db.prepare('SELECT * FROM tasks WHERE id = ?').get(req.params.id);
    if (!t) { clearInterval(interval); return res.end(); }
    const nodes = db.prepare('SELECT * FROM analysis_nodes WHERE task_id = ? ORDER BY node_id').all(req.params.id);
    const analyses = nodes.map(a => ({ ...a, citations: JSON.parse(a.citations || '[]') }));
    const data = JSON.stringify({
      type: t.status === 'completed' ? 'complete' : 'progress',
      task_id: t.id, status: t.status, progress: t.progress,
      status_msg: t.status_msg || '', overallScore: t.overall_score || 0,
      matchVerdict: t.match_verdict, analyses,
      logs: JSON.parse(t.logs || '[]'),
    });
    res.write('data: ' + data + '\n\n');
    if (t.status === 'completed' || t.status === 'failed') { clearInterval(interval); res.end(); }
  }, 1000);
  req.on('close', () => clearInterval(interval));
});

// DELETE /api/tasks/:id
router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM analysis_nodes WHERE task_id = ?').run(req.params.id);
  db.prepare('DELETE FROM history WHERE task_id = ?').run(req.params.id);
  db.prepare('DELETE FROM tasks WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

// POST /api/tasks/:id/upload-resume
router.post('/:id/upload-resume', upload.single('file'), async (req, res) => {
  const taskId = req.params.id;
  const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
  if (!task) return res.status(404).json({ error: '任务不存在' });
  let resumeText = '';
  if (req.file) {
    const filePath = req.file.path;
    const ext = path.extname(req.file.originalname).toLowerCase();
    if (ext === '.pdf') {
      try {
        const dataBuffer = fs2.readFileSync(filePath);
        const pdfParse = require('pdf-parse');
        const pdfData = await pdfParse(dataBuffer);
        resumeText = pdfData.text || '';
      } catch (e) { resumeText = '[PDF解析失败: ' + e.message + ']'; }
    } else if (ext === '.docx') {
      try {
        const mammoth = require('mammoth');
        const result = await mammoth.extractRawText({ path: filePath });
        resumeText = result.value || '';
      } catch (e) { resumeText = '[DOCX解析失败: ' + e.message + ']'; }
    }
    db.prepare("UPDATE tasks SET resume_text = ?, resume_file = ?, updated_at = datetime('now') WHERE id = ?").run(resumeText, req.file.filename, taskId);
  }
  res.json({ resume_text: resumeText.substring(0, 500) + '...' });
});

// POST /api/tasks/:id/retry/:nodeId
router.post('/:id/retry/:nodeId', (req, res) => {
  const node = db.prepare('SELECT * FROM analysis_nodes WHERE task_id = ? AND node_id = ?').get(req.params.id, req.params.nodeId);
  if (!node) return res.status(404).json({ error: '节点不存在' });
  db.prepare("UPDATE analysis_nodes SET status = 'pending', summary = NULL, detail = NULL, score = NULL, updated_at = datetime('now') WHERE id = ?").run(node.id);
  res.json({ success: true, node_id: node.node_id });
});


// =========================
// 异步分析函数 V2
// =========================
async function analyzeTask(taskId) {
  try {
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(taskId);
    if (!task) return;
    db.prepare("UPDATE tasks SET status='running', progress=5, status_msg='准备分析...', updated_at=datetime('now') WHERE id=?").run(taskId);
    // 读取本次任务的 AI 配置（从前端传递而来，存储在数据库中）
    const taskRow = db.prepare("SELECT ai_config FROM tasks WHERE id = ?").get(taskId);
    const aiCfg = taskRow?.ai_config ? JSON.parse(taskRow.ai_config) : {};
    const aiApiKey = aiCfg.apiKey || process.env.AI_API_KEY || '';
    const aiBaseUrl = (aiCfg.baseUrl || process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const aiModel = aiCfg.model || process.env.AI_MODEL || 'gpt-4o';
    const resumeText = task.resume_text || '';
    const hasResume = resumeText.length > 10;
    console.log('[AnalyzeV2] Task:', taskId, 'Has resume:', hasResume);

    if (!aiApiKey || aiApiKey === 'sk-your-api-key-here') {
      db.prepare("UPDATE tasks SET status='completed', progress=100, status_msg='分析完成（基础模式）', overall_score=75, match_verdict='MATCH', updated_at=datetime('now') WHERE id=?").run(taskId);
      const nodes = db.prepare('SELECT * FROM analysis_nodes WHERE task_id=?').all(taskId);
      for (const n of nodes) {
        const msg = (n.category === 'resume' && !hasResume) ? '无简历数据，跳过' : n.title + ' 分析完成';
        const dt = (n.category === 'resume' && !hasResume) ? '<p>无简历上传，跳过</p>' : '<p>基础分析（无API Key）</p>';
        db.prepare("UPDATE analysis_nodes SET status='completed', summary=?, detail=?, score=75, updated_at=datetime('now') WHERE id=?").run(msg, dt, n.id);
      }
      return;
    }

    // Enhanced search - multi keyword + dual engine
    console.log('[AnalyzeV2] Starting search...');
    db.prepare("UPDATE tasks SET status_msg='正在全网搜索企业资料...', updated_at=datetime('now') WHERE id=?").run(taskId);
    const searchService = require('../services/searchService');
    const customSearchUrl = aiCfg.searchApiUrl || '';
    const customApiKey = aiCfg.searchApiKey || '';
    const hasCustomSearch = customSearchUrl && customApiKey;

    const results = { company: [], job: [] };
    const coMatch = task.query.match(/用人单位[：:]\s*([^\n]+)/);
    const companyName = coMatch ? coMatch[1].trim() : '';
    console.log('[AnalyzeV2] Company:', companyName || '未识别');
    const companyKeywords = companyName ? [
      companyName + ' 主营业务', companyName + ' 行业地位', companyName + ' 融资规模',
      companyName + ' 政务金融项目', companyName + ' 工商信息',
    ] : [];
    const jobKeywords = [task.query.substring(0, 100)];
    if (companyName) jobKeywords.push(companyName + ' 招聘 薪资');
        if (hasCustomSearch) {
      // ???????????? API
      try {
        const customResults = await searchService.searchCustomApi(companyName + ' ????', customSearchUrl, customApiKey);
        results.company = results.company.concat(customResults);
      } catch(e) { console.log('[Search] Custom API error:', e.message); }
    }
    for (const kw of companyKeywords) {
      if (results.company.length >= 8) break;
      try {
        let r = await searchService.searchWithRetry(kw, 'searchBingCn');
        if (r.length === 0) r = await searchService.searchWithRetry(kw, 'searchBaidu');
        results.company = results.company.concat(r);
      } catch(e) {}
    }
    for (const kw of jobKeywords) {
      if (results.job.length >= 8) break;
      try {
        let r = await searchService.searchWithRetry(kw, 'searchBingCn');
        if (r.length === 0) r = await searchService.searchWithRetry(kw, 'searchBaidu');
        results.job = results.job.concat(r);
      } catch(e) {}
    }
    for (const g of ['company', 'job']) {
      const seen = new Set();
      results[g] = results[g].filter(r => { const k = r.url || r.title; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 10);
    }
    console.log('[AnalyzeV2] Company:', results.company.length, 'Job:', results.job.length);

    const companyCtx = results.company.length > 0
      ? results.company.map((r, i) => '[来源'+(i+1)+'] '+r.title+'\n  '+r.url+'\n  '+(r.snippet||'')).join('\n\n')
      : '（全网暂无企业资料）';
    const jobCtx = results.job.length > 0
      ? results.job.map((r, i) => '[来源'+(i+1)+'] '+r.title+'\n  '+r.url+'\n  '+(r.snippet||'')).join('\n\n')
      : '（全网暂无岗位资料）';
    const ctxNote = (results.company.length === 0 && results.job.length === 0) ? '网络检索无资料，仅基于JD分析。' : '';

    db.prepare("UPDATE tasks SET status_msg=?, updated_at=datetime('now') WHERE id=?").run('已获取 '+results.company.length+' 条企业资料', taskId);
    const allNodes = db.prepare('SELECT * FROM analysis_nodes WHERE task_id=? ORDER BY node_id').all(taskId);
    const logs = ['企业资料 '+results.company.length+' 条', '岗位资料 '+results.job.length+' 条'];

    // ===== 防AI编造系统Prompt =====
// 强制要求AI仅基于提供的参考资料分析，禁止编造，标注引用来源
// Language constraint prompt (injected by frontend lang parameter)
function getAiErrorMessage(e) {
  if (e.response?.status === 402) return "API账户余额不足（402），请检查API Key充值状态或更换有效的API Key";
  if (e.response?.status === 401) return "API Key无效或未授权（401）";
  if (e.code === "ECONNREFUSED") return "连接被拒绝，检查API Base URL";
  if (e.code === "ECONNABORTED" || (e.message && e.message.includes("timeout"))) return "请求超时";
  return (e.message || "未知错误").substring(0,200);
}

function getLangInstruction(langDisplay) {
  return '\n\n[Language Constraint] Output ALL content in ' + langDisplay + ' language throughout this entire analysis. All questions, answers, score explanations, interview questions, model answers, and company analysis MUST be in ' + langDisplay + '. Do NOT mix languages. Do NOT output in any other language.';
}

const ANTI_HALLUCINATION_PROMPT = "\n\n【重要约束】\n1. 仅基于以上提供的参考资料（JD原文、简历文本、网络搜索结果）进行分析\n2. 参考资料中不存在的信息，请标注「暂无参考资料」\n3. 每个关键结论必须标注引用来源，格式为[来源X]\n4. 禁止编造任何数据、案例、评价\n5. 如无外部网络资料，仅基于JD和简历文本完成基础分析\n6. 必须返回分析内容，不得空白无输出\n7. 在回答末尾添加一行「【参考资料清单】」并列出所有引用来源的URL\n";

const sysPrompt = {
      company: '你是企业研究专家。仅基于以下企业资料分析，不得编造。每个结论标注[来源X]。最后评分。',
      position: '你是招聘分析专家。基于JD和薪资资料分析。标注引用。最后评分。',
      resume: '你是职业顾问。基于简历和JD分析。无简历返回跳过。最后评分。',
      profile: '你是求职者画像分析专家。仅基于以下企业资料和JD分析同岗位人员画像。每个结论标注[来源X]。最后评分。',
      interview: '你是面试训练师。基于JD生成面试题。最后评分。',
    };

    const orders = ['position', 'company', 'profile', 'resume', 'interview'];
    let done = 0;
    for (const bid of orders) {
      const nodes = allNodes.filter(n => n.category === bid);
      if (!nodes.length) continue;
      if (bid === 'resume' && !hasResume) {
        for (const n of nodes) {
          db.prepare("UPDATE analysis_nodes SET status='completed', summary='无简历', detail='<p>无简历上传</p>', updated_at=datetime('now') WHERE id=?").run(n.id);
          done++;
        }
        continue;
      }
      const ps = nodes.map(async (node) => {
        for (let attempt = 0; attempt <= 1; attempt++) {
          try {
            db.prepare("UPDATE analysis_nodes SET status='running', updated_at=datetime('now') WHERE id=?").run(node.id);
            db.prepare("UPDATE tasks SET status_msg=?, updated_at=datetime('now') WHERE id=?").run('分析: '+node.title, taskId);
            console.log('[AnalyzeV2] AI:', node.id, 'attempt', attempt+1);

            const ctx = node.category === 'company' ? companyCtx : (node.category === 'position' ? jobCtx : companyCtx+'\n\n'+jobCtx);
            const sp = sysPrompt[node.category] || sysPrompt.position;

            const uc = '分析任务：'+node.title+'\n\n### JD\n'+task.query.substring(0,3000)
              + (resumeText && node.category==='resume' ? '\n\n### 简历\n'+resumeText.substring(0,5000) : '')
              + (ctxNote ? '\n\n'+ctxNote : '')
              + '\n\n### 资料\n'+ctx
              + '\n\n### 输出格式\n请按以下结构组织你的分析：\n\n【核心结论】\n一段总体结论\n\n【维度1: 具体分析维度名称】\n→ 对该维度的详细分析内容...\n\n【维度2: 具体分析维度名称】\n→ 对该维度的详细分析内容...\n\n【维度3: 具体分析维度名称】\n（依此类推，3-5个维度，每个维度标题必须是有实际含义的描述性名称，禁止使用"细分维度"作为标题）\n\n评分：XX分\n参考资料清单：URL列表';

                          // Read lang setting and inject language constraint
              let langDisplay = 'Chinese';
              try {
                const tRow = db.prepare('SELECT lang FROM tasks WHERE id = ?').get(taskId);
                if (tRow && tRow.lang) {
                  const m = { 'zh-CN':'Chinese', 'en':'English' };
                  langDisplay = m[tRow.lang] || 'Chinese';
                }
              } catch(e) { console.log('[Lang] Error reading lang:', e.message); }
              const langPrompt = getLangInstruction(langDisplay);
const aiRes = await axios.post(aiBaseUrl+'/chat/completions', {
              model: aiModel,
              messages: [{ role: 'system', content: sp + ANTI_HALLUCINATION_PROMPT + langPrompt }, { role: 'user', content: uc }],
              temperature: 0.3, max_tokens: 4096,
            }, {
              headers: { 'Authorization': 'Bearer '+aiApiKey, 'Content-Type': 'application/json' },
              timeout: 60000,
            });

            let content = aiRes.data.choices?.[0]?.message?.content || '';
            console.log('[AnalyzeV2] OK:', node.id, content.substring(0,60));
            let score = null;
            const sm = content.match(/(?:综合)?评分[：:]\s*(\d+)/);
            if (sm) score = Math.min(100, Math.max(0, parseInt(sm[1])));

            // ===== 子主题提取：从AI输出中解析 ## 标题生成子节点 =====
            const subTopics = [];
            const subRegex = /【([^】]+)】\s*\n([\s\S]*?)(?=\n【|\n评分：|\n参考|$)/g;
            let subMatch;
            while ((subMatch = subRegex.exec(content)) !== null) {
              const subTitle = subMatch[1].split('\\n')[0].trim();
              const subContent = (subMatch[2] || '').trim();
              if (subTitle && subTitle.length > 1 && subTitle.length < 100 && !subTitle.includes('核心结论') && !subTitle.includes('综合') && !subTitle.includes('评分') && !subTitle.includes('参考') && !subTitle.includes('说明') && !subTitle.includes('清单')) {
                const subScore = subContent.match(/(?:评分|得分)[：:]\s*(\d+)/);
                // Clean title: remove "细分维度X：" prefix
                let cleanTitle = subTitle;
                const pfxMatch = cleanTitle.match(/^(?:细分)?维度\d+[：:]\s*/);
                if (pfxMatch) cleanTitle = cleanTitle.substring(pfxMatch[0].length);
                subTopics.push({
                  title: cleanTitle,
                  content: subContent,
                  score: subScore ? Math.min(100, Math.max(0, parseInt(subScore[1]))) : null,
                });
              }
            }

            // 将子主题保存为数据库中的子节点
            if (subTopics.length > 0) {
              const taskIdVal = taskId;
              const parentNodeId = node.id;
              const parentNodeCode = node.node_id;
              for (let si = 0; si < subTopics.length; si++) {
                const st = subTopics[si];
                const subNodeId = parentNodeCode + '-' + (si + 1);
                try {
                  db.prepare(`INSERT OR IGNORE INTO analysis_nodes (id, task_id, node_id, title, category, branch, status, summary, detail, score, parent_id) VALUES (?, ?, ?, ?, ?, ?, 'completed', ?, ?, ?, ?)`).run(
                    uuidv4(), taskIdVal, subNodeId, st.title, node.category, node.branch,
                    st.content.substring(0, 200), st.content, st.score, parentNodeId
                  );
                  console.log('[SubNode] Created:', subNodeId, st.title.substring(0, 30));
                } catch (subErr) {
                  console.log('[SubNode] Error:', subErr.message);
                }
              }
            }
            const citations = [];
            const cr = content.matchAll(/\[来源(\d+)\]/g);
            for (const m of cr) {
              const idx = parseInt(m[1])-1;
              const src = node.category === 'company' ? results.company : (node.category === 'position' ? results.job : []);
              if (idx >= 0 && src[idx]) citations.push({ title: src[idx].title, url: src[idx].url });
            }
            let detail = content;
            if (!detail.includes('<')) {
              detail = content.split('\n').filter(l=>l.trim()).map(l => {
                if (l.match(/^\d+[\.\u3001、]/)) return '<p><strong>'+l+'</strong></p>';
                if (l.match(/^##+/)) return '<h4>'+l.replace(/^#+\s*/,'')+'</h4>';
                if (l.match(/^- /)||l.match(/^\u2022 /)) return '<li>'+l.substring(2).trim()+'</li>';
                return '<p>'+l+'</p>';
              }).join('\n');
              detail = '<div style="line-height:1.8">'+detail+'</div>';
            }
            const firstP = content.split(/\n\n+/).filter(p=>p.trim())[0]||'';
            const summary = firstP.replace(/<[^>]*>/g,'').substring(0,200);

            db.prepare("UPDATE analysis_nodes SET status='completed', summary=?, detail=?, score=?, citations=?, updated_at=datetime('now') WHERE id=?").run(summary, detail, score, JSON.stringify(citations), node.id);
            console.log('[AnalyzeV2] Done:', node.id, 'score:', score);
            break;
          } catch(e) {
            console.error('[AnalyzeV2] Fail:', node.id, 'attempt', attempt+1, e.message);
            if (attempt < 1) await new Promise(r=>setTimeout(r,2000));
            else {
              db.prepare("UPDATE analysis_nodes SET status='failed', summary='AI调用失败', detail=?, updated_at=datetime('now') WHERE id=?").run('<p style="color:#F56C6C">'+getAiErrorMessage(e)+'</p>', node.id);
            }
          }
        }
      });
      await Promise.allSettled(ps);
      done += nodes.length;
      db.prepare("UPDATE tasks SET progress=?, updated_at=datetime('now') WHERE id=?").run(Math.round((done/allNodes.length)*95)+5, taskId);
    }

    const updated = db.prepare('SELECT * FROM analysis_nodes WHERE task_id=?').all(taskId);
    const scored = updated.filter(n => n.score !== null);
    const avg = scored.length > 0 ? Math.round(scored.reduce((s,n)=>s+n.score,0)/scored.length) : 0;
    const verdict = avg >= 60 ? 'MATCH' : 'NOT_MATCH';
    logs.push('评分: '+avg);
    logs.push('结论: '+(verdict==='MATCH'?'匹配':'不匹配'));
    const failed = updated.filter(n=>n.status==='failed').length;
    if (failed > 0) logs.push(failed+' 个节点异常');
    db.prepare("UPDATE tasks SET status='completed', progress=100, status_msg='分析完成', overall_score=?, match_verdict=?, logs=?, updated_at=datetime('now') WHERE id=?").run(avg, verdict, JSON.stringify(logs), taskId);
    console.log('[AnalyzeV2] Done:', taskId, 'Score:', avg, 'Failed:', failed);
  } catch(e) {
    console.error('[AnalyzeV2] Fatal:', e.message);
    try { db.prepare("UPDATE tasks SET status='failed', status_msg=?, updated_at=datetime('now') WHERE id=?").run('出错: '+e.message.substring(0,100), taskId); } catch(ex) {}
  }
}

// POST /api/tasks/parse-resume - 上传并解析简历文件，返回文本（不创建任务）
const uploadSingle = upload.single('file');
router.post('/parse-resume', (req, res) => {
  uploadSingle(req, res, async (err) => {
    if (err) return res.status(400).json({ error: '文件上传失败: ' + (err.message || '') });
    if (!req.file) return res.status(400).json({ error: '请选择文件' });
    
    const filePath = req.file.path;
    const ext = req.file.originalname ? req.file.originalname.toLowerCase().split('.').pop() : '';
    let resumeText = '';
    
    try {
      if (ext === 'pdf') {
        const dataBuffer = require('fs').readFileSync(filePath);
        const pdfParse = require('pdf-parse');
        const pdfData = await pdfParse(dataBuffer);
        resumeText = pdfData.text || '';
      } else if (ext === 'docx') {
        const mammoth = require('mammoth');
        const result = await mammoth.extractRawText({ path: filePath });
        resumeText = result.value || '';
      } else if (ext === 'txt') {
        resumeText = require('fs').readFileSync(filePath, 'utf-8');
      } else {
        return res.status(400).json({ error: '不支持的格式: .' + ext + '，请上传 .pdf/.docx/.txt/.png/.jpg' });
      }
    } catch (e) {
      return res.status(500).json({ error: '解析失败: ' + e.message });
    } finally {
      // 清理临时文件
      try { require('fs').unlinkSync(filePath); } catch(ex) {}
    }
    
    if (!resumeText || resumeText.trim().length < 5) {
      return res.status(400).json({ error: '未能从文件中提取到有效文本' });
    }
    
    res.json({ text: resumeText, fileName: req.file.originalname, length: resumeText.length });
  });
});

// POST /api/tasks/fetch-url - 抓取招聘页面内容
router.post('/fetch-url', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: '请提供URL' });
  try {
    const axios = require('axios');
    const html = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'zh-CN,zh;q=0.9',
      },
      timeout: 20000,
    });
    // 提取正文文本（去除 HTML 标签、CSS、JS）
    let text = html.data
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&[a-z]+;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    // 只保留有意义的文本段
    const lines = text.split(/\n/).map(l => l.trim()).filter(l => l.length > 8);
    text = lines.join('\n').substring(0, 10000);
    
    if (text.length < 50) return res.status(400).json({ error: '未能从该URL提取到有效内容，请直接粘贴招聘简章文本' });
    
    res.json({ text, url, length: text.length });
  } catch (e) {
    res.status(500).json({ error: '抓取失败: ' + (e.message || '') });
  }
});


// POST /api/tasks/test-ai - 测试AI模型连接（作为代理，避免前端跨域）
router.post('/test-ai', async (req, res) => {
  const { baseUrl, apiKey, model } = req.body;
  if (!baseUrl || !apiKey || !model) {
    return res.status(400).json({ error: '请填写完整参数（baseUrl, apiKey, model）' });
  }
  try {
    const url = (baseUrl.replace(/\/+$/, '')) + '/chat/completions';
    console.log('[TestAI] Testing:', url, 'model:', model);
    const aiRes = await axios.post(url, {
      model: model,
      messages: [{ role: 'user', content: '请返回一句"接口连通成功"的确认消息。无需其他内容。' }],
      temperature: 0.1, max_tokens: 100,
    }, {
      headers: {
        'Authorization': 'Bearer ' + apiKey,
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    });
    const content = aiRes.data?.choices?.[0]?.message?.content || '';
    const status = content.includes('接口连通成功') ? 'ok' : 'response_received';
    res.json({
      status,
      content: content.substring(0, 500),
      model: aiRes.data?.model || model,
      detail: '连通成功，返回内容包含' + content.length + '字符',
    });
  } catch (e) {
    const errInfo = {
      error: '连接失败',
      detail: e.message || '未知错误',
      status: e.response?.status || 0,
      statusText: e.response?.statusText || '',
    };
    if (e.response?.status === 401) errInfo.detail = 'API Key 无效或未授权（401）';
    else if (e.response?.status === 402) errInfo.detail = 'API 账户余额不足（402），请检查账户充值状态';
    else if (e.response?.status === 404) errInfo.detail = '接口地址不存在（404），请检查 base_url 路径是否正确';
    else if (e.response?.status === 402) errInfo.detail = 'API 账户余额不足（402），请检查账户充值状态';
    else if (e.response?.status === 422) errInfo.detail = '请求参数格式错误（422），检查 model 名称是否正确';
    else if (e.code === 'ECONNREFUSED') errInfo.detail = '连接被拒绝，检查 API Base URL 是否正确';
    else if (e.code === 'ECONNABORTED' || e.message?.includes('timeout')) errInfo.detail = '请求超时(15s)，检查 API Base URL 是否可访问';
    console.error('[TestAI] Error:', errInfo);
    res.status(500).json(errInfo);
  }
});


// POST /api/tasks/test-search - 测试搜索引擎可用性
router.get('/test-search', async (req, res) => {
  try {
    const searchService = require('../services/searchService');
    const customSearchUrl = aiCfg.searchApiUrl || '';
    const customApiKey = aiCfg.searchApiKey || '';
    const hasCustomSearch = customSearchUrl && customApiKey;

    const results = await searchService.searchWithRetry('test', 'searchBingCn');
    res.json({ ok: results && results.length > 0, msg: results ? 'Bing 返回 ' + results.length + ' 条结果' : '无结果' });
  } catch (e) {
    res.json({ ok: false, msg: e.message || '搜索引擎不可达' });
  }
});


// POST /api/tasks/test-search-api - 测试用户配置的搜索引擎 API
router.post('/test-search-api', async (req, res) => {
  const { apiUrl, apiKey } = req.body;
  if (!apiUrl || !apiKey) {
    return res.status(400).json({ ok: false, error: '请填写 API 地址和密钥' });
  }
  try {
    // 测试请求：发一个简单搜索查询
    const testUrl = apiUrl.includes('?') ? apiUrl + '&q=test' : apiUrl + '?q=test';
    const response = await axios.get(testUrl, {
      headers: {
        'Authorization': 'Bearer ' + apiKey,
        'Ocp-Apim-Subscription-Key': apiKey,
        'User-Agent': 'Mozilla/5.0',
      },
      timeout: 10000,
      validateStatus: () => true,
    });
    if (response.status >= 200 && response.status < 500) {
      const data = response.data || {};
      const results = data.items || data.results || data.webPages?.value || data.organic_results || [];
      res.json({
        ok: true,
        msg: '状态码: ' + response.status + ', 返回 ' + (Array.isArray(results) ? results.length : 'JSON') + ' 条结果',
        detail: JSON.stringify(data).substring(0, 300),
      });
    } else {
      res.json({ ok: false, detail: 'HTTP ' + response.status + ': ' + JSON.stringify(response.data).substring(0, 200) });
    }
  } catch (e) {
    const msg = e.message || '';
    if (msg.includes('ENOTFOUND')) res.json({ ok: false, detail: '域名解析失败，请检查 API URL 是否正确' });
    else if (msg.includes('timeout') || msg.includes('TIMEOUT')) res.json({ ok: false, detail: '请求超时(10s)，请检查 API URL 是否正确' });
    else if (msg.includes('401') || msg.includes('403')) res.json({ ok: false, detail: '鉴权失败(401/403)，请检查 API Key 是否正确' });
    else res.json({ ok: false, detail: msg.substring(0, 200) });
  }
});

module.exports = router;