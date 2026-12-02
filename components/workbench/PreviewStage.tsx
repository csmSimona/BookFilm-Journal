"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  useJournalStore,
  usePeriod,
  useViewDoc,
} from "@/store/useJournalStore";
import { PALETTES, PALETTE_LIST, TEMPLATE_GROUPS, TEMPLATE_META } from "@/lib/palettes";
import { Poster } from "@/components/poster/Poster";
import type { LayoutId } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PreviewStage() {
  const doc = useViewDoc();
  const period = usePeriod();
  const design = useJournalStore((s) => s.design);
  const setDesign = useJournalStore((s) => s.setDesign);
  const palette = PALETTES[design.palette];
  const stageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const compute = () => {
      const isMobile = window.innerWidth < 640;
      const pad = isMobile ? 34 : 76;
      const w = el.clientWidth - pad;
      const h = el.clientHeight - pad;
      setScale(Math.max(0.16, Math.min(w / 1242, h / 1660)));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layoutOptions = TEMPLATE_META[design.template].layouts;
  const activeGroup =
    TEMPLATE_GROUPS.find((group) => group.ids.includes(design.template)) ?? TEMPLATE_GROUPS[0];

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#EDE8DE]">
      {/* Template & design controls */}
      <div className="border-b border-[#DDD7CB] bg-[#F5F3EE]/60 px-5 pb-2.5 pt-2 lg:px-7">
        {/* Row 1 — series tabs + vertical rule */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {TEMPLATE_GROUPS.map((group) => {
            const active = group.id === activeGroup.id;
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setDesign({ template: group.ids[0], layout: "a" })}
                className={cn(
                  "shrink-0 whitespace-nowrap border-b-[1.5px] pb-1.5 text-[9px] tracking-[0.18em] transition-colors",
                  active
                    ? "border-[#252525] text-[#252525]"
                    : "border-transparent text-[#9A9282] hover:text-[#5B5548]",
                )}
              >
                {group.name}
                <span className="ml-1 text-[7px] tracking-[0.08em] text-[#B3AA9A]">
                  {group.cn}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2 — template buttons, wrap freely on their own line */}
        <div className="mt-1.5 flex flex-wrap items-end gap-4 border-t border-[#DDD7CB]/70 pt-2">
          {activeGroup.ids.map((id) => {
            const active = design.template === id;
            const meta = TEMPLATE_META[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setDesign({ template: id, layout: "a" })}
                title={`${meta.name} · ${meta.cn}`}
                className={cn(
                  "group relative shrink-0 whitespace-nowrap pb-1.5 text-left transition-colors",
                  active ? "text-[#252525]" : "text-[#9A9282] hover:text-[#5B5548]",
                )}
              >
                <span className="mr-1.5 text-[8px] tracking-[0.12em] text-[#8A6544]">
                  {meta.code}
                </span>
                <span className="text-[10px] tracking-[0.18em]">{meta.name}</span>
                <span className="ml-1 text-[7px] tracking-[0.08em] text-[#B3AA9A]">
                  {meta.cn}
                </span>
                <span
                  className={cn(
                    "absolute bottom-0 left-0 h-[1.5px] w-full origin-left transition-transform",
                    active ? "scale-x-100 bg-[#252525]" : "scale-x-0 bg-transparent",
                  )}
                />
              </button>
            );
          })}
        </div>

        {/* Row 3 — palette + layout + hint */}
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3 pt-1.5">
          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2.5">
              <span className="u-label text-[7px]!">配色</span>
              <div className="flex items-center gap-2">
                {PALETTE_LIST.map((item) => {
                  const active = design.palette === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={`${item.name} · ${item.latinName}`}
                      onClick={() => setDesign({ palette: item.id })}
                      className={cn(
                        "relative h-[15px] w-[15px] border transition-all",
                        active
                          ? "border-[#252525] after:absolute after:-inset-[4px] after:border after:border-[#252525]/25"
                          : "border-[#CFC7B8] hover:border-[#8C8577]",
                      )}
                      style={{ background: item.bg }}
                      aria-label={item.name}
                    />
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="u-label text-[7px]!">布局</span>
              <div className="flex items-center">
                {layoutOptions.map((option, index) => {
                  const active = design.layout === (option.id as LayoutId);
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setDesign({ layout: option.id as LayoutId })}
                      className={cn(
                        "border px-2 py-[3px] text-[9px] tracking-[0.1em] transition-colors",
                        active
                          ? "border-[#252525] bg-[#252525] text-[#F5F3EE]"
                          : "border-[#D8D1C2] text-[#8C8577] hover:border-[#B9AC94] hover:text-[#252525]",
                        index > 0 && "border-l-0",
                      )}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <span className="hidden shrink-0 text-[7.5px] tracking-[0.14em] text-[#B3AA9A] sm:block">
            {TEMPLATE_META[design.template].hint}
          </span>
        </div>
      </div>

      {/* Stage */}
      <div ref={stageRef} className="relative min-h-0 flex-1 overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(37,37,37,0.055) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="relative"
            style={{ width: Math.round(1242 * scale), height: Math.round(1660 * scale) }}
          >
            <div
              className="absolute left-0 top-0 overflow-hidden bg-white shadow-[0_26px_60px_-30px_rgba(37,37,37,0.45)] ring-1 ring-black/5"
              style={{
                width: 1242,
                height: 1660,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              <Poster doc={doc} design={design} palette={palette} period={period} />
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-6 pb-3 pt-1">
        <span className="u-label text-[7.5px]!">
          PREVIEW — {TEMPLATE_META[design.template].cn}
        </span>
        <span className="u-label text-[7.5px]!">1242 × 1660 PX · 3 : 4</span>
      </div>
    </div>
  );
}
