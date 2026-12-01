"use client";

import { cn } from "@/lib/utils";

export function RatingInput({
  value,
  onChange,
}: {
  value?: number;
  onChange: (value: number | undefined) => void;
}) {
  return (
    <div className="mt-2 flex items-center gap-2">
      <span className="text-[9px] tracking-[0.16em] text-[#AAA295]">评分</span>
      <div className="flex items-center gap-1">
        {Array.from({ length: 10 }).map((_, i) => {
          const active = value !== undefined && value >= (i + 1) * 0.5;
          return (
            <button
              key={i}
              type="button"
              aria-label={`${(i + 1) * 0.5} 分`}
              className={cn(
                "h-[6px] w-[5px] border transition-colors",
                active
                  ? "border-[#8A6544] bg-[#8A6544]"
                  : "border-[#D8D1C2] bg-transparent hover:border-[#8A6544]",
              )}
              onClick={() => onChange(value === (i + 1) * 0.5 ? undefined : (i + 1) * 0.5)}
            />
          );
        })}
      </div>
      <span className="font-serif text-[11px] tabular-nums text-[#6F675A]">
        {value ? (Number.isInteger(value) ? value.toFixed(0) : value.toFixed(1)) : "—"}
      </span>
    </div>
  );
}
