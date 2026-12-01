"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  useJournalStore,
  usePeriod,
  useViewDoc,
} from "@/store/useJournalStore";
import { PALETTES, PALETTE_LIST, TEMPLATE_META } from "@/lib/palettes";
import { Poster } from "@/components/poster/Poster";
import type { LayoutId, TemplateId } from "@/lib/types";
import { cn } from "@/lib/utils";

const TEMPLATE_IDS: TemplateId[] = ["edition", "collection", "notes"];
const SHORT_LABEL: Record<TemplateId, string> = {
  edition: "EDITION",
  collection: "COLLECTION",
  notes: "NOTES",
};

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

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#EDE8DE]">
      {/* Template & design controls */}
      <div className="border-b border-[#DDD7CB] bg-[#F5F3EE]/60 px-5 py-3 lg:px-7">
        <div className="flex flex-wrap items-center justify-between gap-y-3">
          <div className="slim-scroll -mx-1 flex max-w-full items-end gap-5 overflow-x-auto px-1 pb-[2px]">
            {TEMPLATE_IDS.map((id, i) => {
              const active = design.template === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDesign({ template: id, layout: "a" })}
                  className={cn(
                    "group relative shrink-0 whitespace-nowrap pb-2 text-left transition-colors",
                    active ? "text-[#252525]" : "text-[#9A9282] hover:text-[#5B5548]",
                  )}
                >
                  <span className="mr-1.5 text-[8px] tracking-[0.12em] text-[#8A6544]">
                    0{i + 1}
                  </span>
                  <span className="hidden text-[10px] tracking-[0.18em] sm:inline">
                    {TEMPLATE_META[id].name}
                  </span>
                  <span className="text-[9px] tracking-[0.16em] sm:hidden">
                    {SHORT_LABEL[id]}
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
