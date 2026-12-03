"use client";

import * as React from "react";
import { cn } from "cn";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";

export interface EditorSelectOption {
  value: string;
  label: string;
}

/**
 * 编辑器风格下拉选择器（基于 base-ui Select）。
 * 极简下边框触发器 + 无圆角浮层菜单，与左侧编辑面板的排版语言一致。
 */
export function EditorSelect({
  value,
  options,
  onChange,
  placeholder,
  className,
  menuClassName,
}: {
  /** 当前选中值（空字符串表示未选择，显示 placeholder）。 */
  value: string;
  options: EditorSelectOption[];
  onChange: (value: string) => void;
  /** 未选择时的占位文案。 */
  placeholder?: string;
  /** 追加到触发器上的样式（字体 / 字号 / 颜色），按使用处覆盖默认值。 */
  className?: string;
  /** 追加到浮层菜单上的样式。 */
  menuClassName?: string;
}) {
  const current = options.find((o) => o.value === value);
  return (
    <Select
      value={value || null}
      onValueChange={(v) => onChange(typeof v === "string" ? v : String(v ?? ""))}
    >
      <SelectTrigger
        className={cn(
          "w-full rounded-none border-0 border-b border-[#DDD7CB] bg-transparent px-0 py-2 pr-5",
          "font-cn text-[13px] tracking-[0.06em] text-[#252525]",
          "shadow-none transition-colors hover:border-[#B9B1A1]",
          "focus-visible:border-[#252525] focus-visible:ring-0",
          className,
        )}
      >
        <span className="min-w-0 flex-1 truncate text-left">
          {current ? current.label : (placeholder ?? "— 未选择 —")}
        </span>
      </SelectTrigger>
      <SelectContent
        className={cn(
          "rounded-none border border-[#E4DFD3] bg-[#FCFAF5] py-1 shadow-[0_10px_28px_rgba(37,32,24,0.12)] ring-0",
          menuClassName,
        )}
      >
        {options.map((option) => (
          <SelectItem
            key={option.value}
            value={option.value}
            className={cn(
              "rounded-none px-3 py-2 font-cn text-[12px] tracking-[0.05em] text-[#5B5548]",
              // 高亮（悬浮/键盘焦点）统一黑底白字；用 important 压过 ui/select.tsx 自带的 focus:bg-accent / focus:text-accent-foreground
              "data-highlighted:bg-[#252525]! data-highlighted:text-[#F5F3EE]!",
              "focus:bg-[#252525]! focus:text-[#F5F3EE]! focus-visible:text-[#F5F3EE]!",
              "focus:**:text-[#F5F3EE]!",
            )}
          >
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
