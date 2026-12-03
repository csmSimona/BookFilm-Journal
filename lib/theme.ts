import type { Palette, PaletteId, PosterTheme, ThemeColors } from "./types";

/**
 * 统一主题配置模块（Design Theme System）。
 *
 * 所有海报模板只能通过这里的 Theme 配置获取配色，禁止在海报组件中硬编码颜色。
 * 新增主题时只需在 THEMES 中追加一条 PosterTheme，不需要修改任何海报组件。
 *
 * 兼容说明：旧模板仍通过 p.bg / p.ink / p.soft / p.line / p.accent / p.surface
 * 取色（见 toPalette 的别名映射），新代码请使用 ThemeColors 中的完整 token。
 */

export const THEMES: Record<PaletteId, PosterTheme> = {
  "mist-forest": {
    id: "mist-forest",
    name: "雾林绿",
    latinName: "MIST FOREST",
    description: "自然、安静、知性",
    colors: {
      background: "#DCE8E3",
      surface: "#EDF2EE",
      textPrimary: "#254D43",
      textSecondary: "#54776B",
      accent: "#6E9585",
      accentSecondary: "#A9C4B8",
      divider: "#B8CEC4",
      muted: "#8CA69A",
      coverBackground: "#C8D9D1",
      decorative: "#78998A",
    },
  },
  lavender: {
    id: "lavender",
    name: "暮紫",
    latinName: "LAVENDER",
    description: "艺术、浪漫、细腻",
    colors: {
      background: "#D9D5E8",
      surface: "#E9E6F1",
      textPrimary: "#383451",
      textSecondary: "#625D82",
      accent: "#827BA8",
      accentSecondary: "#A8A1C8",
      divider: "#BDB8D3",
      muted: "#9690B2",
      coverBackground: "#C8C2DD",
      decorative: "#7B739D",
    },
  },
  "blue-hour": {
    id: "blue-hour",
    name: "蓝调时刻",
    latinName: "BLUE HOUR",
    description: "现代、理性、冷静",
    colors: {
      background: "#DCE6F2",
      surface: "#ECF1F7",
      textPrimary: "#193D68",
      textSecondary: "#496B92",
      accent: "#416F9F",
      accentSecondary: "#91AFCB",
      divider: "#B6C9DC",
      muted: "#829CB7",
      coverBackground: "#CAD8E8",
      decorative: "#6386AC",
    },
  },
  "rose-edit": {
    id: "rose-edit",
    name: "玫瑰编辑",
    latinName: "ROSE EDIT",
    description: "复古、文艺、柔和",
    colors: {
      background: "#EBD6D5",
      surface: "#F4E6E3",
      textPrimary: "#6C343A",
      textSecondary: "#935A60",
      accent: "#A45D64",
      accentSecondary: "#C99B9D",
      divider: "#D8B5B3",
      muted: "#B18184",
      coverBackground: "#E0C2C1",
      decorative: "#AA6C70",
    },
  },
  terra: {
    id: "terra",
    name: "陶土",
    latinName: "TERRA",
    description: "温暖、自然、有生活气息",
    colors: {
      background: "#E8DCC5",
      surface: "#F1E9DA",
      textPrimary: "#51412F",
      textSecondary: "#806447",
      accent: "#A66E4D",
      accentSecondary: "#BD8868",
      divider: "#D2BFA4",
      muted: "#A68B6B",
      coverBackground: "#DDCDB3",
      decorative: "#A77A57",
    },
  },
  glacier: {
    id: "glacier",
    name: "冰川蓝",
    latinName: "GLACIER",
    description: "清透、现代、克制",
    colors: {
      background: "#D4E1E2",
      surface: "#E8EFF0",
      textPrimary: "#29494E",
      textSecondary: "#527A7F",
      accent: "#598C91",
      accentSecondary: "#93B5B7",
      divider: "#B1C9C9",
      muted: "#82A5A6",
      coverBackground: "#C1D4D5",
      decorative: "#6E999B",
    },
  },
  monochrome: {
    id: "monochrome",
    name: "灰阶档案",
    latinName: "MONOCHROME",
    description: "瑞士国际主义、极简、理性",
    colors: {
      background: "#E3E0D8",
      surface: "#F0EEE8",
      textPrimary: "#25292A",
      textSecondary: "#626A6C",
      accent: "#444E51",
      accentSecondary: "#A8AAA6",
      divider: "#C5C5BE",
      muted: "#929794",
      coverBackground: "#D4D2CA",
      decorative: "#727A7B",
    },
  },
  cobalt: {
    id: "cobalt",
    name: "钴蓝赭橙",
    latinName: "COBALT",
    description: "大胆、现代、具有设计感",
    colors: {
      background: "#E2D9C9",
      surface: "#F0E8DB",
      textPrimary: "#243F64",
      textSecondary: "#526984",
      accent: "#A45132",
      accentSecondary: "#C5B18D",
      divider: "#C8BBA6",
      muted: "#927D65",
      coverBackground: "#D6C9B5",
      decorative: "#A45132",
    },
  },

  // —— 经典配色（旧版保留，token 由原 6 色扩展补齐）——
  ivory: {
    id: "ivory",
    name: "暖白",
    latinName: "IVORY",
    description: "温润纸感、安静耐看",
    series: "classic",
    colors: {
      background: "#F4F1EA",
      surface: "#FBFAF5",
      textPrimary: "#25221D",
      textSecondary: "#8C8577",
      accent: "#8A6544",
      accentSecondary: "#C2AF9C",
      divider: "#D8D1C2",
      muted: "#A9A192",
      coverBackground: "#E9E5DB",
      decorative: "#A08B6F",
    },
  },
  sage: {
    id: "sage",
    name: "灰绿",
    latinName: "SAGE",
    description: "草本灰绿、清淡素雅",
    series: "classic",
    colors: {
      background: "#E9ECE2",
      surface: "#F2F4EC",
      textPrimary: "#252A24",
      textSecondary: "#7C8479",
      accent: "#5C6D58",
      accentSecondary: "#A3B0A0",
      divider: "#C9D0C2",
      muted: "#9BA398",
      coverBackground: "#DDE2D7",
      decorative: "#6E7F6B",
    },
  },
  ink: {
    id: "ink",
    name: "墨夜",
    latinName: "INK",
    description: "深色夜幕、金铜点缀",
    series: "classic",
    colors: {
      background: "#1C1B19",
      surface: "#242220",
      textPrimary: "#F1ECE0",
      textSecondary: "#A39B8B",
      accent: "#C2A67F",
      accentSecondary: "#D6C2A0",
      divider: "#3B3833",
      muted: "#6E675C",
      coverBackground: "#2E2B27",
      decorative: "#8A7B62",
    },
  },
  sand: {
    id: "sand",
    name: "暖沙",
    latinName: "SAND",
    description: "沙色暖调、温暖包容",
    series: "classic",
    colors: {
      background: "#F3EDE1",
      surface: "#FAF6EC",
      textPrimary: "#2E2820",
      textSecondary: "#8E8270",
      accent: "#A9744A",
      accentSecondary: "#C9A182",
      divider: "#DCCEBB",
      muted: "#B0A695",
      coverBackground: "#E7DECB",
      decorative: "#9C6B45",
    },
  },
  mist: {
    id: "mist",
    name: "雾蓝",
    latinName: "MIST",
    description: "清晨雾蓝、克制冷静",
    series: "classic",
    colors: {
      background: "#E7EDF0",
      surface: "#F1F6F8",
      textPrimary: "#1F2A31",
      textSecondary: "#75838D",
      accent: "#44677A",
      accentSecondary: "#8FA6B3",
      divider: "#C4D1D8",
      muted: "#9BA8B1",
      coverBackground: "#D8E1E6",
      decorative: "#5A7A8C",
    },
  },
  forest: {
    id: "forest",
    name: "森绿",
    latinName: "FOREST",
    description: "深夜林色、浅苔笔触",
    series: "classic",
    colors: {
      background: "#1E2521",
      surface: "#252D28",
      textPrimary: "#EDE8DC",
      textSecondary: "#98A395",
      accent: "#B9C4A8",
      accentSecondary: "#CDD6BD",
      divider: "#38413B",
      muted: "#6F7A6E",
      coverBackground: "#2C342E",
      decorative: "#8A9682",
    },
  },
};

/** 默认主题：雾林绿（也是未知 id 时的兜底）。 */
export const DEFAULT_THEME_ID: PaletteId = "mist-forest";

export const THEME_LIST = Object.values(THEMES);

/** 第一期 8 套主题（不含经典）。 */
export const MAIN_THEMES = THEME_LIST.filter((t) => t.series !== "classic");
/** 旧版保留的经典配色 6 套。 */
export const CLASSIC_THEMES = THEME_LIST.filter((t) => t.series === "classic");

/** 将 Theme 配置映射为完整的 Palette（含旧字段别名），供所有海报模板消费。 */
export function toPalette(theme: PosterTheme): Palette {
  const c: ThemeColors = theme.colors;
  return {
    id: theme.id,
    name: theme.name,
    latinName: theme.latinName,
    ...c,
    // Legacy aliases — 旧模板字段，与完整 token 一一对应
    bg: c.background,
    ink: c.textPrimary,
    soft: c.textSecondary,
    line: c.divider,
  };
}

export const PALETTES: Record<PaletteId, Palette> = Object.fromEntries(
  Object.values(THEMES).map((theme) => [theme.id, toPalette(theme)]),
) as Record<PaletteId, Palette>;

/** 未知 / 旧版 palette id 的兜底取值。 */
export function safePalette(id: string | undefined | null): Palette {
  if (id && id in PALETTES) return PALETTES[id as PaletteId];
  return PALETTES[DEFAULT_THEME_ID];
}

/** 未知 id 时的取色：优先查用户自定义配色，再查预设主题，最后兜底默认。 */
export function paletteFromThemes(
  id: string | undefined | null,
  custom: Record<string, PosterTheme>,
): Palette {
  if (id && id in custom) return toPalette(custom[id]);
  return safePalette(id);
}

/** 由调色板反向构造 PosterTheme（自定义配色在编辑器中回显用）。 */
export function themeFromPalette(p: Palette): PosterTheme {
  return {
    id: p.id,
    name: p.name,
    latinName: p.latinName,
    description: "自定义配色",
    series: "custom",
    colors: {
      background: p.background,
      surface: p.surface,
      textPrimary: p.textPrimary,
      textSecondary: p.textSecondary,
      accent: p.accent,
      accentSecondary: p.accentSecondary,
      divider: p.divider,
      muted: p.muted,
      coverBackground: p.coverBackground,
      decorative: p.decorative,
    },
  };
}

/** 新建自定义配色的默认起点（复制当前生效主题即可得到基色，此处为最浅兜底）。 */
export function blankCustomTheme(id: PaletteId, base?: ThemeColors): PosterTheme {
  return {
    id,
    name: "自定义配色",
    latinName: "CUSTOM",
    description: "用户自定义配色",
    series: "custom",
    colors:
      base ?? {
        background: "#F4F1EA",
        surface: "#FBFAF5",
        textPrimary: "#25221D",
        textSecondary: "#8C8577",
        accent: "#8A6544",
        accentSecondary: "#C2AF9C",
        divider: "#D8D1C2",
        muted: "#A9A192",
        coverBackground: "#E9E5DB",
        decorative: "#A08B6F",
      },
  };
}

/** 生成新的自定义配色 id。 */
export function newCustomThemeId(): PaletteId {
  return `custom-${Date.now().toString(36)}`;
}

/** hex → rgba()：供模板在主题色基础上生成带透明度的颜色。 */
export function withAlpha(hex: string, alpha: number): string {
  const value = hex.replace("#", "");
  const full =
    value.length === 3
      ? value
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : value;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
