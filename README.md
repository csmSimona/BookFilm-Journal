# Monthly Journal · 书影音月度记录

把每个月读过的书、看过的电影和听过的专辑，整理成一张 1242 × 1660 的杂志风海报。

左侧编辑、右侧实时预览，所有修改自动保存在浏览器本地，随时可导出高清 PNG。

<img src="docs/screenshots/workbench.jpg" alt="Monthly Journal 工作台" />

## 功能特性

- **书 · 影 · 音三类记录**：标题、作者/导演/音乐人、年份、0.5 分制评分、短评与封面，支持拖拽调整顺序。
- **十一种海报模板**：四组新系列共 8 套独立版式——`ARCHIVE`（博物馆档案 / 私人图书馆）、`EDITORIAL`（独立月刊 / 文化公报）、`VISUAL`（胶片日记 / 情绪拼贴）、`PERSONAL`（私人手账 / 文化报告），另有 3 套经典模板（`CLASSIC EDITION` / `CLASSIC COLLECTION` / `CLASSIC NOTES`）。每套模板拥有独立的排版逻辑，支持两套布局切换。
- **四种拼图布局**：单封拼图、双封拼图、三封拼图、等分栅格，按作品数量自动优化封面尺寸，封面再多也会完整展示，不做数量截断。
- **六套配色**：暖白、灰绿、墨夜、暖沙、雾蓝、森绿。
- **灵活的时间范围**：单月、季度、自定义多月份；连续月份自动压缩为区间标题（如 `SEP–OCT`），跨年自动标注年份。
- **多月份也能编辑**：在汇总视图里按月份切换，直接增删改作品与排序，改动只影响该月份。
- **音乐封面适配**：专辑方图按 1:1 完整显示、不裁切，书影封面保持满幅竖版。
- **一键导出**：导出 1242 × 1660 高清 PNG，适合打印或发社交平台。
- **数据导入**：支持导入 `.laketable` 记录文件，自动按年月归档。
- **本地自动保存**：所有内容保存在浏览器 `localStorage`，无需登录、不上传服务器。

## 技术栈

- [Next.js 16](https://nextjs.org/)（App Router + Turbopack）
- React 19 + TypeScript
- Tailwind CSS v4
- Zustand（含 persist 本地持久化）
- html-to-image（海报导出）

## 快速开始

环境要求：Node.js 20.9 及以上。

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可使用。

生产构建与本地预览：

```bash
npm run build
npm run start
```

## 使用方式

1. **选择时间范围**：顶部切换「单月 / 季度 / 多月份」。季度下可切换年份与季度，多月份下勾选任意月份。
2. **录入内容**：在左侧对应分类点击「添加」，填写标题、作者、年份、评分与感受；点击封面可上传图片。
3. **调整顺序**：悬停条目左侧出现的拖拽手柄，上下拖动即可排序。
4. **选择模板与配色**：顶部先选系列（ARCHIVE / EDITORIAL / VISUAL / PERSONAL / CLASSIC），再选择该系列下的模板，以及颜色与布局。
5. **设置主题与最爱**：填写「本月主题」，并在「本期最爱」下拉中选择当月（或当前汇总范围）的代表作品。
6. **导出海报**：点击右上角「导出海报」下载 PNG。

> 数据只保存在当前浏览器。清空缓存或更换浏览器会丢失记录，重要内容建议定期导出海报留存。

## 经典模板预览

| CLASSIC EDITION | CLASSIC COLLECTION | CLASSIC NOTES |
| --- | --- | --- |
| <img src="docs/screenshots/poster-edition.jpg" width="260" alt="CLASSIC EDITION" /> | <img src="docs/screenshots/poster-collection.jpg" width="260" alt="CLASSIC COLLECTION" /> | <img src="docs/screenshots/poster-notes.jpg" width="260" alt="CLASSIC NOTES" /> |

多月份汇总（例如九月 + 十月），标题会自动变为 `SEP–OCT` 并标注年份：

<img src="docs/screenshots/multi-month.jpg" width="420" alt="多月份海报" />

## 目录结构

```
app/                    # 页面入口与全局样式
components/
  editor/               # 左侧编辑面板（月份、主题、作品列表、导入）
  poster/
    templates/          # 海报模板（8 套新系列 + 3 套经典）
    shared.tsx          # 封面、分隔线、评分等共用组件
lib/
  types.ts              # 数据模型与分类元信息
  palettes.ts           # 配色方案
  period.ts             # 单月/季度/多月份的时间范围计算
store/
  useJournalStore.ts    # Zustand 状态、持久化与作品增删改排序
docs/screenshots/       # README 展示图
```
