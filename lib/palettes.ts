import type { Palette, PaletteId } from "./types";

export const PALETTES: Record<PaletteId, Palette> = {
  ivory: {
    id: "ivory",
    name: "暖白",
    latinName: "IVORY",
    bg: "#F4F1EA",
    ink: "#25221D",
    soft: "#8C8577",
    line: "#D8D1C2",
    accent: "#8A6544",
    surface: "#FBFAF5",
  },
  sage: {
    id: "sage",
    name: "灰绿",
    latinName: "SAGE",
    bg: "#E9ECE2",
    ink: "#252A24",
    soft: "#7C8479",
    line: "#C9D0C2",
    accent: "#5C6D58",
    surface: "#F2F4EC",
  },
  ink: {
    id: "ink",
    name: "墨夜",
    latinName: "INK",
    bg: "#1C1B19",
    ink: "#F1ECE0",
    soft: "#A39B8B",
    line: "#3B3833",
    accent: "#C2A67F",
    surface: "#242220",
  },
  sand: {
    id: "sand",
    name: "暖沙",
    latinName: "SAND",
    bg: "#F3EDE1",
    ink: "#2E2820",
    soft: "#8E8270",
    line: "#DCCEBB",
    accent: "#A9744A",
    surface: "#FAF6EC",
  },
  mist: {
    id: "mist",
    name: "雾蓝",
    latinName: "MIST",
    bg: "#E7EDF0",
    ink: "#1F2A31",
    soft: "#75838D",
    line: "#C4D1D8",
    accent: "#44677A",
    surface: "#F1F6F8",
  },
  forest: {
    id: "forest",
    name: "森绿",
    latinName: "FOREST",
    bg: "#1E2521",
    ink: "#EDE8DC",
    soft: "#98A395",
    line: "#38413B",
    accent: "#B9C4A8",
    surface: "#252D28",
  },
};

export const PALETTE_LIST = Object.values(PALETTES);

export const TEMPLATE_META = {
  edition: {
    name: "CLASSIC EDITION",
    cn: "经典杂志",
    code: "01",
    hint: "杂志拼图",
    layouts: [
      { id: "a", label: "单封拼图" },
      { id: "c", label: "双封拼图" },
      { id: "d", label: "三封拼图" },
      { id: "b", label: "等分栅格" },
    ],
  },
  collection: {
    name: "CLASSIC COLLECTION",
    cn: "经典收藏",
    code: "02",
    hint: "错落档案 · 封面为主",
    layouts: [
      { id: "a", label: "错落排列" },
      { id: "b", label: "对齐排列" },
    ],
  },
  notes: {
    name: "CLASSIC NOTES",
    cn: "经典手记",
    code: "03",
    hint: "文字优先 · 留白节奏",
    layouts: [
      { id: "a", label: "标准行距" },
      { id: "b", label: "紧凑排版" },
    ],
  },
  museum: {
    name: "MUSEUM ARCHIVE",
    cn: "博物馆档案",
    code: "04",
    hint: "博物馆展览目录 · 藏品标签",
    layouts: [
      { id: "a", label: "展厅网格" },
      { id: "b", label: "藏品目录" },
    ],
  },
  library: {
    name: "PRIVATE LIBRARY",
    cn: "私人图书馆",
    code: "05",
    hint: "书架陈列 · 封面与书脊",
    layouts: [
      { id: "a", label: "书架陈列" },
      { id: "b", label: "书脊索引" },
    ],
  },
  monthly: {
    name: "MONTHLY EDITION",
    cn: "独立月刊",
    code: "06",
    hint: "大字号月份 · 不对称网格",
    layouts: [
      { id: "a", label: "主视觉" },
      { id: "b", label: "目录页" },
    ],
  },
  gazette: {
    name: "CULTURE GAZETTE",
    cn: "文化公报",
    code: "07",
    hint: "多栏报纸 · 图文短评",
    layouts: [
      { id: "a", label: "三栏版面" },
      { id: "b", label: "头条版面" },
    ],
  },
  filmroll: {
    name: "FILM DIARY",
    cn: "胶片日记",
    code: "08",
    hint: "胶片画格 · 连续叙事",
    layouts: [
      { id: "a", label: "三格胶片" },
      { id: "b", label: "五格长卷" },
    ],
  },
  moodboard: {
    name: "MOODBOARD",
    cn: "情绪拼贴",
    code: "09",
    hint: "自由拼贴 · 主题取色",
    layouts: [
      { id: "a", label: "自由拼贴" },
      { id: "b", label: "网格拼贴" },
    ],
  },
  personal: {
    name: "PERSONAL NOTES",
    cn: "私人手账",
    code: "10",
    hint: "纸张纹理 · 手写便签",
    layouts: [
      { id: "a", label: "方格纸" },
      { id: "b", label: "横线纸" },
    ],
  },
  report: {
    name: "CULTURE REPORT",
    cn: "文化报告",
    code: "11",
    hint: "大字数据 · 理性网格",
    layouts: [
      { id: "a", label: "数据看板" },
      { id: "b", label: "极简清单" },
    ],
  },
} as const;

export const TEMPLATE_GROUPS: {
  id: string;
  name: string;
  cn: string;
  ids: (keyof typeof TEMPLATE_META)[];
}[] = [
  { id: "classic", name: "CLASSIC", cn: "经典", ids: ["edition", "collection", "notes"] },
  { id: "archive", name: "ARCHIVE", cn: "档案", ids: ["museum", "library"] },
  { id: "editorial", name: "EDITORIAL", cn: "编辑", ids: ["monthly", "gazette"] },
  { id: "visual", name: "VISUAL", cn: "视觉", ids: ["filmroll", "moodboard"] },
  { id: "personal", name: "PERSONAL", cn: "私人", ids: ["personal", "report"] },
];
