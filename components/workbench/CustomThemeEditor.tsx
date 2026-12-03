"use client";

import { useState } from "react";
import { newCustomThemeId } from "@/lib/theme";
import type { ThemeColors, PosterTheme } from "@/lib/types";
import { useJournalStore } from "@/store/useJournalStore";
import { cn } from "@/lib/utils";
import { ThemeThumb } from "./ThemeThumb";

/** 十个设计 token 的中文标签与顺序。 */
const TOKEN_FIELDS: { key: keyof ThemeColors; label: string }[] = [
  { key: "background", label: "背景" },
  { key: "surface", label: "衬底" },
  { key: "textPrimary", label: "主文字" },
  { key: "textSecondary", label: "辅文字" },
  { key: "accent", label: "强调" },
  { key: "accentSecondary", label: "次强调" },
  { key: "divider", label: "分割线" },
  { key: "muted", label: "弱化" },
  { key: "coverBackground", label: "封面衬底" },
  { key: "decorative", label: "装饰" },
];

/**
 * 自定义配色编辑卡：名称 + 10 个设计 token 颜色。
 * editing 为 "new" 时新建（保存后生成 custom-<ts> id）；为 PosterTheme 时编辑现有配色。
 */
export function CustomThemeEditor({
  initial,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: PosterTheme;
  /** 保存成功后回调（参数为保存后的主题，含最终 id）。 */
  onSave: (theme: PosterTheme) => void;
  /** 仅编辑现有配色时提供删除按钮。 */
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial.name === "自定义配色" ? "" : initial.name);
  const [colors, setColors] = useState<ThemeColors>({ ...initial.colors });
  const patch = (key: keyof ThemeColors, value: string) =>
    setColors((c) => ({ ...c, [key]: value }));

  return (
    <div className="mt-2 border border-[#D8D1C2] bg-white/70 p-3">
      <div className="flex items-center justify-between gap-3">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="配色名称（如：奶油咖啡）"
          className="w-44 border-b border-[#CFC7B8] bg-transparent pb-1 text-[11px] tracking-[0.06em] text-[#252525] outline-none placeholder:text-[#B3AA9A] focus:border-[#252525]"
        />
        <div className="flex items-center gap-2">
          {onDelete ? (
            <button
              type="button"
              onClick={onDelete}
              className="text-[10px] tracking-[0.1em] text-[#A45D64] transition-colors hover:text-[#6C343A]"
            >
              删除
            </button>
          ) : null}
          <button
            type="button"
            onClick={onCancel}
            className="text-[10px] tracking-[0.1em] text-[#8C8577] transition-colors hover:text-[#252525]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={() =>
              onSave({
                ...initial,
                name: name.trim() || "自定义配色",
                colors,
              })
            }
            className="border border-[#252525] bg-[#252525] px-3 py-1 text-[10px] tracking-[0.12em] text-[#F5F3EE] transition-opacity hover:opacity-85"
          >
            保存并使用
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-5 gap-x-3 gap-y-2">
        {TOKEN_FIELDS.map(({ key, label }) => (
          <label
            key={key}
            className="flex cursor-pointer items-center gap-1.5"
            title={`${label} · ${colors[key]}`}
          >
            <span
              className="relative h-[18px] w-[18px] overflow-hidden rounded-full border border-black/15"
              style={{ background: colors[key] }}
            >
              <input
                type="color"
                value={colors[key]}
                onChange={(e) => patch(key, e.target.value)}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </span>
            <span className="text-[9.5px] text-[#5B5548]">{label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

/**
 * 自定义配色分组条：已保存的自定义主题按钮 + 新建入口 + 内嵌编辑卡。
 * 供单本作品面板与月度/年度主题面板复用。
 */
export function CustomThemeStrip({
  activeId,
  baseColors,
  onApply,
  thumbWidth = 52,
}: {
  activeId: string;
  /** 新建配色的默认基色（通常传当前生效主题的 colors）。 */
  baseColors: ThemeColors;
  /** 点击自定义配色 / 保存配色后回调。 */
  onApply: (id: string) => void;
  thumbWidth?: number;
}) {
  const customThemes = useJournalStore((s) => s.customThemes);
  const saveCustomTheme = useJournalStore((s) => s.saveCustomTheme);
  const deleteCustomTheme = useJournalStore((s) => s.deleteCustomTheme);
  /** "new" = 新建；PosterTheme = 编辑现有。 */
  const [editing, setEditing] = useState<"new" | PosterTheme | null>(null);
  const list = Object.values(customThemes);

  const handleSave = (theme: PosterTheme) => {
    const final: PosterTheme = editing === "new" ? { ...theme, id: newCustomThemeId() } : theme;
    saveCustomTheme(final);
    setEditing(null);
    onApply(final.id);
  };

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between">
        <div className="text-[7.5px] tracking-[0.18em] text-[#B3AA9A]">自定义配色 · CUSTOM</div>
        <button
          type="button"
          onClick={() => setEditing("new")}
          className={cn(
            "text-[9px] tracking-[0.08em] transition-colors",
            editing === "new" ? "text-[#252525]" : "text-[#8A6544] hover:text-[#252525]",
          )}
        >
          ＋ 新建配色
        </button>
      </div>

      {list.length > 0 ? (
        <div className="slim-scroll mt-1.5 flex gap-2 overflow-x-auto pb-1">
          {list.map((theme) => {
            const active = activeId === theme.id;
            return (
              <div key={theme.id} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => onApply(theme.id)}
                  title={`${theme.name} — 自定义配色`}
                  className={cn(
                    "group flex w-[62px] flex-col items-center gap-1 border p-1 transition-colors",
                    active
                      ? "border-[#252525] bg-white/80 shadow-[0_2px_0_0_#252525]"
                      : "border-transparent hover:border-[#CFC7B8] hover:bg-white/40",
                  )}
                >
                  <ThemeThumb colors={theme.colors} width={thumbWidth} />
                  <span
                    className={cn(
                      "w-full truncate text-center text-[9px] leading-none tracking-[0.06em]",
                      active ? "text-[#252525]" : "text-[#5B5548]",
                    )}
                  >
                    {theme.name}
                  </span>
                  <span
                    className={cn(
                      "h-[3px] w-[3px] rounded-full",
                      active ? "bg-[#252525]" : "bg-transparent",
                    )}
                  />
                </button>
                <button
                  type="button"
                  title="编辑此配色"
                  onClick={() => setEditing(theme)}
                  className="absolute right-0 top-0 flex h-[14px] w-[14px] items-center justify-center border border-[#CFC7B8] bg-white text-[8px] leading-none text-[#5B5548] transition-colors hover:border-[#252525] hover:text-[#252525]"
                >
                  ✎
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-1.5 text-[9px] tracking-[0.06em] text-[#B3AA9A]">
          还没有自定义配色——点「＋ 新建配色」，基于当前主题调整十个颜色后保存
        </div>
      )}

      {editing ? (
        <CustomThemeEditor
          initial={
            editing === "new"
              ? {
                  id: "preview",
                  name: "自定义配色",
                  latinName: "CUSTOM",
                  description: "用户自定义配色",
                  series: "custom",
                  colors: { ...baseColors },
                }
              : editing
          }
          onSave={handleSave}
          onDelete={
            editing !== "new"
              ? () => {
                  deleteCustomTheme(editing.id);
                  setEditing(null);
                }
              : undefined
          }
          onCancel={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}
