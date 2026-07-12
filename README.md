# PostTalentMatch — 职位与简历智能匹配分析平台

AI 驱动的深度评估系统，支持猎头全维度分析与企业 HR 批量简历筛选。

## 🚀 功能概览

### 1. 猎头全维度分析（`/search`）
- 全网信息采集（企业官网、招聘平台、社交媒体）
- 18 项深度分析维度：企业研判、岗位拆解、候选人画像、简历诊断、面试筹备
- 鱼骨图可视化展示分析结果
- 支持 PDF/Word/Markdown 报告导出

### 2. 企业 HR 批量简历筛选（`/hr-screening`）
- 一次上传最多 **100 份** 简历（支持 PDF/DOCX/TXT）
- AI 自动对照岗位要求进行匹配度评估
- 按匹配度排名，展示 **TOP 15** 候选人
- 每个候选人附带 **五维能力雷达图**（基本面、逻辑链、成长性、含金量、软实力与动机）
- 分维度展示优势与不足

### 3. 简历解析
- **浏览器端 PDF 解析**：使用 pdfjs-dist 直接在前端解析 PDF，无需后端依赖
- 支持格式：`.pdf` `.doc` `.docx` `.txt` `.png` `.jpg`

### 4. 报告导出
- **TXT** — 纯文本格式
- **Markdown** — 结构化文档
- **HTML**（PDF 选项） — 完美支持中文
- **Word (.doc)** — 兼容 HTML 格式

### 5. 全局配置
- 多模型 AI 配置管理（OpenAI / DeepSeek / Ollama / LocalAI / LM Studio）
- 搜索引擎配置（Bing / SerpAPI / 自定义）
- 默认 URL 源管理
- 分析节点自定义开关

## 🛠️ 技术架构

```
frontend/          — Vue 3 + TypeScript + Vite 前端
  ├── src/views/   — 页面组件
  ├── src/store/   — Pinia 状态管理（含 AI 配置）
  └── src/api/     — Axios HTTP 客户端

backend-node/      — Node.js + Express 后端
  ├── src/routes/  — API 路由
  ├── src/models/  — SQLite 数据库模型
  └── src/services/— AI 服务与搜索服务
```

## ⚙️ 快速开始

### 环境要求
- Node.js >= 18
- npm >= 9

### 安装与运行

```bash
# 1. 安装后端依赖
cd backend-node
npm install
cp .env.example .env  # 配置 AI API Key

# 2. 启动后端（端口 8000）
node src/index.js

# 3. 安装前端依赖
cd ../frontend
npm install

# 4. 启动前端（端口 3000，API 代理到 8000）
npm run dev
```

### AI 模型配置

打开 http://localhost:3000/config 进行配置：

| 提供商 | Base URL | Model 名称 |
|--------|----------|-----------|
| OpenAI | `https://api.openai.com/v1` | `gpt-4o` / `gpt-4o-mini` |
| DeepSeek | `https://api.deepseek.com/v1` | `deepseek-chat` |
| Ollama | `http://localhost:11434/v1` | `llama3` （本地启动） |
| LocalAI | `http://localhost:8080/v1` | `gpt-4` （本地启动） |

> API Key 仅存储在浏览器 localStorage 中，不会上传到 GitHub。

## 📁 项目结构

```
PostTalentMatch/
├── frontend/               # Vue 3 + Vite 前端
│   └── src/
│       ├── views/          # 页面
│       │   ├── HomePage.vue          # 首页
│       │   ├── SearchPage.vue        # 猎头全维度分析
│       │   ├── ResultPage.vue        # 分析结果
│       │   ├── HRScreeningPage.vue   # HR 简历筛选
│       │   ├── HRResultPage.vue      # 筛选结果（含雷达图）
│       │   └── SettingsPage.vue      # 全局配置
│       ├── store/config.ts           # Pinia 配置状态
│       ├── components/               # 通用组件
│       └── lang/                     # 国际化（中/英）
├── backend-node/           # Node.js + Express 后端
│   └── src/
│       ├── routes/tasks.js           # 任务管理 + AI 分析
│       ├── models/database.js        # SQLite 数据库
│       └── services/                 # AI & 搜索服务
└── backend/                # Python 后端（备用）
```

## 🔄 API 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/tasks` | 创建分析任务（支持 `type: hr_screening`） |
| GET | `/api/tasks/:id` | 获取任务状态与结果 |
| POST | `/api/tasks/parse-resume` | 上传并解析简历文件 |
| POST | `/api/tasks/test-ai` | 测试 AI 连接 |
| GET | `/api/health` | 健康检查 |

## 📄 许可

MIT
