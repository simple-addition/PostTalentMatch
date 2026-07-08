# 求职者全维度深度评估系统

> AI 驱动的求职者与岗位深度匹配分析平台 — 基于 RAG 架构，支持全网信息抓取与多维度智能评估

---

## 功能概览

- **智能分析** — 支持岗位解析、企业研判、简历诊断、面试筹备等 18 个维度深度分析
- **批量简历处理** — 支持一次性上传最多 **50 份简历**，AI 批量解析并生成候选人排名评分
- **多模型支持** — 兼容 OpenAI / Ollama / LocalAI / LM Studio 等多种 AI 后端（一键切换）
- **全网采集** — 自动抓取招聘网站岗位、企业信息、行业资讯等多源数据
- **AI 防编造** — RAG 架构，强制基于真实参考资料分析，每个结论标注引用来源
- **多语言支持** — 支持中文简体 / English 切换
- **3D 拓扑图** — 可交互的 3D 节点网络可视化
- **呈现图表** — 支持鱼骨图、雷达图、思维导图多种可视化模式
- **完整报告** — 支持导出全量分析 PDF 报告（支持中文正确渲染）

---

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Vue 3 + TypeScript + Vite |
| UI 框架 | Element Plus |
| 可视化 | G6 (鱼骨图) + Three.js (3D 拓扑) + ECharts (雷达图) |
| 后端 | Node.js + Express |
| 数据库 | SQLite (better-sqlite3) |
| 状态管理 | Pinia |
| PDF | html2canvas + jsPDF |
| AI 接入 | OpenAI / Ollama / LocalAI / LM Studio 等兼容协议 |
| 搜索 | Bing / 百度双引擎抓取 |
| 文件解析 | pdf-parse + mammoth + tesseract.js |

---

## 快速启动

### 前提条件

- Node.js >= 18
- npm >= 9

### 1. 克隆项目

```bash
git clone https://github.com/simple-addition/PostTalentMatch.git
cd PostTalentMatch
```

### 2. 安装前端依赖

```bash
cd frontend
npm install
cd ..
```

### 3. 安装后端依赖

```bash
cd backend-node
npm install
cd ..
```

### 4. 启动服务

启动后端（端口 8000）:

```bash
cd backend-node
npm run start
```

另开一个终端，启动前端（端口 3000）:

```bash
cd frontend
npm run dev
```

打开浏览器访问：[http://localhost:3000](http://localhost:3000)

---

## 使用指南

### 1. 全局配置

首次使用前，请先配置 AI 模型：

1. 点击右上角 **⚙️ 全局配置** 进入配置页
2. 在 **AI 模型配置** 区块：
   - 选择 Provider 类型：OpenAI / Ollama / LocalAI / LM Studio / 其他
   - 输入模型名称、Base URL、API Key（本地模型可留空 API Key）
   - 也可点击快捷按钮一键添加（🦙 + Ollama / 🤖 + LM Studio / 🧠 + LocalAI）
3. 点击 **验证接口** 确认连通
4. 勾选 `设为默认使用`，点击 **保存配置**
5. 在 **采集网址分组管理** 中配置数据来源网站

**本地模型配置示例：**

| Provider | Base URL | 说明 |
|---|---|---|
| Ollama | `http://localhost:11434/v1` | 需先启动 `ollama serve` 并拉取模型 |
| LM Studio | `http://localhost:1234/v1` | 启动后加载模型，开启本地 API 服务 |
| LocalAI | `http://localhost:8080/v1` | 启动 LocalAI 服务即可 |

> 所有 Provider 均兼容 OpenAI 协议格式，系统自动适配 Base URL 和 API Key 处理逻辑。

### 2. 启动分析

1. 回到首页，粘贴招聘简章文本（或粘贴招聘网站 URL 点击 `抓取`）
2. 输入 **招聘公司名称**（必填）
3. （可选）上传简历文件：
   - 支持 `.pdf / .doc / .docx / .txt / .png / .jpg / .jpeg / .bmp / .webp`
   - **最多可上传 50 份简历**，系统自动批量解析并生成候选人排名
4. 点击 **一键分析**
5. 系统自动跳转至分析结果页，实时显示分析进度

### 3. 查看结果

- 左侧面板展示分析进度、综合评分、匹配结论
- 右侧主区域可切换 3D 拓扑、鱼骨图、雷达图查看可视化分析
- 下方 Tab 分别展示企业、岗位、简历、面试等各模块详细分析内容
- 点击图表节点可查看对应详情，支持单节点重算
- 点击 **导出 PDF 报告** 保存完整分析报告

---

## 项目结构

```
PostTalentMatch/
├── frontend/                    # 前端项目 (Vue 3 + Vite)
│   ├── src/
│   │   ├── views/              # 页面组件
│   │   │   ├── SearchPage.vue      # 新建分析任务
│   │   │   ├── ResultPage.vue      # 分析结果
│   │   │   ├── SettingsPage.vue    # 全局配置（含多模型/本地大模型）
│   │   │   └── TasksPage.vue       # 历史任务
│   │   ├── components/         # 图表与功能组件
│   │   │   ├── FishboneChart.vue   # 鱼骨图
│   │   │   ├── Network3D.vue       # 3D 拓扑
│   │   │   ├── RadarChart.vue      # 雷达图
│   │   │   ├── AnalysisPanel.vue   # 分析面板
│   │   │   ├── AnalysisTab.vue     # 分析 Tab
│   │   │   ├── CandidatesTab.vue   # 候选人列表
│   │   │   ├── InterviewTab.vue    # 面试筹备
│   │   │   ├── SettingsDrawer.vue  # 配置抽屉
│   │   │   └── SunburstChart.vue   # 旭日图
│   │   ├── store/
│   │   │   └── config.ts           # 全局状态管理 (Pinia)
│   │   ├── lang/               # 多语言 (zh/en)
│   │   ├── api/http.ts         # HTTP 封装
│   │   ├── router/index.ts     # 路由配置
│   │   └── utils/pdfExport.ts  # PDF 导出
│   └── package.json
├── backend-node/                # 后端项目 (Express + SQLite)
│   ├── src/
│   │   ├── index.js                # 入口
│   │   ├── routes/
│   │   │   ├── tasks.js            # 任务 & AI 接口
│   │   │   ├── settings.js         # 设置接口
│   │   │   └── analyze.js          # 分析流
│   │   ├── services/
│   │   │   ├── aiService.js        # AI 调用服务
│   │   │   ├── searchService.js    # 搜索服务
│   │   │   └── modelManager.js     # 模型管理
│   │   └── models/
│   │       ├── database.js         # SQLite 连接
│   │       └── nodeConfig.js       # 节点配置
│   └── package.json
├── frontend-react/              # React 版本（开发中）
├── backend/                     # Python 后端（开发中）
├── .gitignore
└── README.md
```

---

## 常见问题

**Q: 分析无结果 / 空白输出怎么办？**

A: 请检查：
- AI 模型是否已配置并设为默认（**全局配置** → 勾选 `设为默认使用`）
- API Key 是否有效、账户余额是否充足
- 后端服务是否已启动在端口 8000

**Q: 可以同时上传多份简历吗？**

A: 可以。系统支持一次性选择最多 **50 份简历文件**（PDF / Word / TXT / 图片），AI 将批量解析并自动生成候选人评分排名。

**Q: 如何配置本地大模型？**

A: 进入 **⚙️ 全局配置** → **AI 模型配置**，选择 Provider 类型（Ollama / LocalAI / LM Studio），系统自动填充对应 Base URL。点击 `🦙 + Ollama` 等快捷按钮一键添加。本地模型无需 API Key，留空即可。

**Q: 招聘网站 URL 抓取失败？**

A: 部分网站有反爬机制，建议直接粘贴招聘简章文本。

**Q: PDF 导出乱码？**

A: 系统使用 html2canvas 渲染全量内容，不使用 jspdf.text() 直接写入，避免了中文乱码问题。

---

## 版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| v1.0.0 | 2026-07-08 | 初始版本：18 项多维分析、批量简历处理（50份）、多模型支持（OpenAI/本地大模型）、多语言、PDF 导出 |

---

## 贡献

欢迎提交 Issue 和 Pull Request。

## 版权

MIT License
