# 书影志 · BookFilm Journal

把读过的书、看过的电影、听过的音乐，做成值得保存的东西——一张月度杂志海报、一张单本作品的海报、一本可以翻页的阅读手账。

所有数据保存在你自己的浏览器里，无需登录、不上传服务器。

<img src="docs/screenshots/home.jpg" alt="书影志首页 — 功能入口" />

## 功能总览

| 功能 | 路由 | 说明 |
| --- | --- | --- |
| 月度海报 | `/workbench` | 书影音月度杂志海报、年度回顾、单本作品海报、数据导入 |
| 阅读手账 | `/reading-journal` | 可翻页的数字阅读手账：书目、书摘、想法装订成册 |
| 主题画廊 | `/gallery` | 全部模板 × 配色的真实渲染预览 |

首页（`/`）是功能介绍与入口导航。

---

## 一、月度海报（工作台）

左侧编辑、右侧实时预览，把每个月的书影音整理成一张 1242 × 1660 的杂志风海报。

<img src="docs/screenshots/workbench.jpg" alt="月度海报工作台" />

- **书 · 影 · 音三类记录**：标题、作者/导演/音乐人、年份、评分、短评与封面，支持拖拽排序。
- **十一种海报模板**：四组新系列共 8 套独立版式——`ARCHIVE`（博物馆档案 / 私人图书馆）、`EDITORIAL`（独立月刊 / 文化公报）、`VISUAL`（胶片日记 / 情绪拼贴）、`PERSONAL`（私人手账 / 文化报告），另有 3 套经典模板（`CLASSIC EDITION` / `CLASSIC COLLECTION` / `CLASSIC NOTES`）。每套模板拥有独立的排版逻辑，支持两套布局切换。
- **四种拼图布局**：单封、双封、三封、等分栅格，按作品数量自动优化封面尺寸，不做数量截断。
- **六套配色**：暖白、灰绿、墨夜、暖沙、雾蓝、森绿。
- **灵活的时间范围**：单月、季度、自定义多月份；连续月份自动压缩为区间标题（如 `SEP–OCT`），跨年自动标注年份；多月份可在汇总视图里按月编辑。
- **年度回顾 / 单本作品**：年度海报独立保存配色；任一作品可单独生成一张海报并补充豆瓣链接等信息。
- **导入数据面板**：`.laketable` / `.xlsx` 文件导入（自动识别阅读/观影、按年月归档）、四个导入模板下载、微信读书在线导入、一键清除全部数据。

### 经典模板预览

| CLASSIC EDITION | CLASSIC COLLECTION | CLASSIC NOTES |
| --- | --- | --- |
| <img src="docs/screenshots/poster-edition.jpg" width="260" alt="CLASSIC EDITION" /> | <img src="docs/screenshots/poster-collection.jpg" width="260" alt="CLASSIC COLLECTION" /> | <img src="docs/screenshots/poster-notes.jpg" width="260" alt="CLASSIC NOTES" /> |

多月份汇总（例如九月 + 十月），标题会自动变为 `SEP–OCT` 并标注年份：

<img src="docs/screenshots/multi-month.jpg" width="420" alt="多月份海报" />

## 二、阅读手账

一本连续装订的数字手账：一本书排完即接下一本，像翻一本真的笔记本。

<img src="docs/screenshots/reading-journal.jpg" alt="阅读手账" />

- **装订与翻页**：所有书按读完时间装订成册，四种翻页效果（翻书 / 滑动 / 覆盖），桌面双页、移动端单页自适应。
- **目录与排序**：两级目录（年份分组、可折叠、每年读完数量），支持「旧→新 / 新→旧」排序切换——目录与正文装订顺序联动，偏好自动记住。
- **书摘与想法**：划线书摘 + 想法按书归档；八种标识样式（徽标 / 图标 / 经典符号可自选字符 / 样式类）与自定义标识颜色。
- **搜索与跳转**：全文搜索书摘、想法、书评，点击结果直接跳转到对应页。
- **字体切换**：手写体（内置漫语手写体）/ 宋体 / 黑体 / 楷体，网页与导出文件均支持。
- **导出**：EPUB（Canvas 生成独立封面、标识样式完整保留）与单文件 HTML（目录抽屉、搜索、字体切换、排序切换全部内置，零外部依赖，适配移动端）。

## 三、数据能力

### 导入

- **语雀多维表格导出文件**：`.laketable` / `.xlsx`，自动识别阅读（书名/作者/读完日期/书评…）与观影（电影名/导演/观影日期/影评…），按年月归档；日期兼容多种格式；可下载四个空白导入模板（阅读/观影 × xlsx/laketable）。
- **微信读书在线导入**：「导入数据」面板填入[官方 API Key](https://weread.qq.com/r/weread-skills)（扫码获取），在线拉取书架「读完」书目（含读完时间、分类、划线、想法、书评、评分），同时写入月度记录与阅读手账，进度实时显示。
- **阅读手账 Excel / JSON**：与导出模板同构，可往返编辑。
- **重复书目自动合并**：书名归一化对照后，已有记录缺失的字段用导入数据补齐（绝不覆盖已填内容），书摘按「原文 + 想法」内容去重并入。

### 导出

- 海报 PNG（1242 × 1660 高清）
- 阅读手账 EPUB / 单文件 HTML
- 月度记录 Excel / JSON、阅读手账 Excel / JSON

### 本地与隐私

数据全部保存在浏览器 IndexedDB / localStorage；微信读书 API Key 只存在你的浏览器，经服务端代理转发、不落盘。「导入数据」面板可一键清除全部数据。

## 技术栈

- [Next.js 16](https://nextjs.org/)（App Router + Turbopack）
- React 19 + TypeScript
- Tailwind CSS v4
- Zustand（含 persist 本地持久化）+ IndexedDB
- html-to-image（海报导出）/ JSZip（EPUB 打包）/ SheetJS（Excel）

## 快速开始

环境要求：Node.js 20.9 及以上。

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 进入首页。

生产构建与本地预览：

```bash
npm run build
npm run start
```

可选：配置微信读书 API Key 后可用 `npm run weread` 在命令行生成导入文件（见 `scripts/weread-import.mjs`）。

## 使用方式

1. **月度海报**：进入 `/workbench` → 顶部切换「月度 / 年度回顾 / 单本作品」→ 左侧录入内容、选模板配色 → 右上角「导出海报」。数据可在「导入数据」标签里从文件或微信读书导入。
2. **阅读手账**：进入 `/reading-journal` → 通过「导入数据」导入 Excel/JSON，或直接使用月度记录同步 → 目录点击跳书、搜索定位书摘 → 「导出手账」生成 EPUB / HTML。
3. **主题画廊**：进入 `/gallery` 一页对比全部模板与配色的真实渲染效果。

> 数据只保存在当前浏览器。清空缓存或更换浏览器会丢失记录，重要内容建议定期导出留存。

## 目录结构

```
app/
  page.tsx              # 首页（功能介绍与入口）
  workbench/            # 月度海报工作台
  reading-journal/      # 阅读手账
  gallery/              # 主题画廊
  api/weread/           # 微信读书网关代理
  api/cover-proxy/      # 封面图片代理
components/
  workbench/            # 工作台壳层与顶栏
  editor/               # 编辑面板（月度编辑、导入数据面板、单本/年度编辑）
  poster/
    templates/          # 海报模板（8 套新系列 + 3 套经典）
  reading-journal/      # 阅读手账（目录、翻页、导入导出对话框、标识/字体面板）
lib/
  types.ts              # 数据模型与分类元信息
  laketable.ts          # 语雀 laketable 解析
  monthly-excel.ts      # 月度 xlsx 导入解析
  monthly-template.ts   # 月度导入模板生成
  monthly-db.ts         # 月度记录 IndexedDB 持久化
  weread-client.ts      # 微信读书浏览器端采集
  reading-journal/      # 手账分页、合并、EPUB/HTML/数据导出、导入解析
store/                  # Zustand 状态（月度记录 / 阅读手账）
scripts/
  weread-import.mjs     # 微信读书命令行导入脚本（npm run weread）
docs/screenshots/       # README 展示图
```
