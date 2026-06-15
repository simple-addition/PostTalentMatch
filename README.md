# 求职者全维度深度评估系统

> AI 驱动的求职者与岗位深度匹配分析平台 — 基于 RAG 架构，支持全网信息抓取与多维度智能评估

---

## 功能概览

- **智能分析** — 支持岗位解析、企业研判、简历诊断、面试筹备等 18 个维度深度分析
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
| PDF | html2canvas + jsPDF |
| AI 接入 | 支持 OpenAI / 自定义 API 接口 |
| 搜索 | Bing / 百度双引擎抓取 |
| 文件解析 | pdf-parse + mammoth + tesseract.js |

---

## 快速启动

### 前穮条件

- Node.js >= 18
- npm >= 9

### 1. 克隆项目

```bash
git clone https://github.com/[YOUR_USERNAME]/[REPO_NAME].git
cd [REPO_NAME]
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

1. 点击右上角“⚙️ 全局配置”进入配置页
2. 在“AI 模型配置”区块添加您的 API 配置（Base URL / API Key / 模型名称）
3. 点击“验证接口”确认连通
4. 勾选“设为默认使用”，点击“保存”
5. 在“采集网址分组管理”中配置数据来源网站

### 2. 启动分析

1. 回到首页，粘贴招聘简章文本（或粘贴招聘网站 URL 点击“抓取”）
2. 输入招聘公司名称
3. （可选）上传简历文件（支持 pdf/doc/docx/txt/图片）
4. 点击“一键分析”
5. 系统自动跳转至分析结果页，实时显示分析进度

### 3. 查看结果

- 左侧面板展示分析进度、综合评分、匹配结论
- 右侧主区域可切换 3D 拓扑、鱼骨图、雷达图查看可视化分析
- 下方 Tab 分别展示企业、岗位、简历、面试等各模块详细分析内容
- 点击图表节点可查看对应详情，支持单节点重算
- 点击“导出 PDF 报告”保存完整分析报告至桌面

---

## 项目结构

```
deep-search/
├── frontend/                 # 前端项目 (Vue 3 + Vite)
│   ├── src/
│   │   ├── views/           # 页面组件 (Search/Result/SettingsPage)
│   │   ├── components/      # 图表组件 (Fishbone/Network3D/Radar)
│   │   ├── lang/            # 多语言文件 (zh/en)
│   │   ├── utils/           # PDF 导出工具
│   │   ├── api/             # HTTP 封装
│   │   └── router/          # 路由配置
│   └── package.json
├── backend-node/              # 后端项目 (Express + SQLite)
│   ├── src/
│   │   ├── routes/          # API 路由 (tasks/settings/analyze)
│   │   ├── services/        # 搜索 / AI 服务
│   │   └── models/          # 数据库 / 节点配置
│   └── package.json
├── .gitignore
└── README.md
```

---

## API 接口概览

| 接口 | 方法 | 说明 |
|------|------|------|
| "/api/tasks" | POST | 创建分析任务
| "/api/tasks/:id" | GET | 获取任务详情
| "/api/tasks/:id/stream" | GET | SSE 流式进度
| "/api/tasks/parse-resume" | POST | 解析简历文件
| "/api/tasks/fetch-url" | POST | 抓取网页内容
| "/api/tasks/test-ai" | POST | 测试 AI 接口连通
| "/api/settings" | GET | 获取全局配置
| "/api/health" | GET | 服务健康检查

---

## 常见问题

**Q: 分析无结果 / 空白输出怎么办？**

A: 请检查：
- AI 模型是否已配置并设为默认
- API Key 是否有效、账户余额是否充足
- 后端服务是否已启动在端口 8000

**Q: 招聘网站 URL 抓取失败？**

A: 部分网站有反爬机制，建议直接粘贴招聘简章文本。

**Q: PDF 导出乱码？**

A: 系统使用 html2canvas 渲染全量内容，不使用 jspdf.text() 直接写入，避免了中文乱码问题。若仍出现，请确保浏览器已安装中文字体。

---

## 发布到 GitHub

### 方法一：命令行步骤

```bash
# 1. 在项目目录下初始化 Git
cd deep-search
git init

# 2. 添加所有文件
git add .

# 3. 创建第一个提交
git commit -m "Initial commit: AI驱动的求职者全维度深度评估系统"

# 4. 在 GitHub 创建仓库后，添加远程地址
git remote add origin https://github.com/[YOUR_USERNAME]/[REPO_NAME].git

# 5. 推送到 GitHub
git push -u origin main
```

### 方法二：GitHub Desktop（可视化操作）

1. 下载并安装 [GitHub Desktop](https://desktop.github.com/)
2. 打开 GitHub Desktop，登录账号
3. 点击 File > Add local repository，选择项目文件夹
4. 点击 “Create repository” 初始化本地仓库
5. 在 Commit 栏输入提交信息，点击 “Commit to main”
6. 点击 “Publish repository”，选择”Your account”，设置仓库名称，点击 “Publish repository”

> **注意：** 请确保已删除代码中的所有 API Key 和敏感信息。本项目的 API Key 通过前端配置页面设置，仅存储在浏览器本地，不会泄露。

---

## 贡献

欢迎提交 Issue 和 Pull Request。

## 版权

MIT License

