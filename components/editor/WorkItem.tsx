"use client";

import { useRef, useState } from "react";
import { GripVertical, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { compressImage } from "@/lib/image";
import { useJournalStore } from "@/store/useJournalStore";
import { CATEGORY_META } from "@/lib/types";
import type { Category, Work } from "@/lib/types";
import { RatingInput } from "./RatingInput";

interface Props {
  category: Category;
  work: Work;
  index: number;
  /** 目标月份（多月份汇总视图下编辑指定月份），默认当前月份。 */
  docKey?: string;
  dragging: boolean;
  dragOver: boolean;
  onDragStart: (index: number) => void;
  onDragOver: (index: number) => void;
  onDrop: (index: number) => void;
  onDragEnd: () => void;
}

export function WorkItem({
  category,
  work,
  index,
  docKey,
  dragging,
  dragOver,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}: Props) {
  const updateWork = useJournalStore((s) => s.updateWork);
  const removeWork = useJournalStore((s) => s.removeWork);
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const meta = CATEGORY_META[category];

  async function handleFile(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressImage(file);
      updateWork(category, work.id, { cover: dataUrl }, docKey);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className={cn(
        "group relative border-b border-[#EFEBE2] px-7 py-[18px] transition-colors",
        dragging && "opacity-40",
        dragOver && "bg-[#FAF7F0]",
      )}
      onDragOver={(e) => {
        e.preventDefault();
        onDragOver(index);
      }}
      onDrop={(e) => {
        e.preventDefault();
        onDrop(index);
      }}
    >
      <div className="flex gap-3">
        <button
          type="button"
          draggable
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", work.id);
            onDragStart(index);
          }}
          onDragEnd={onDragEnd}
          className="mt-[22px] ml-[-12px] h-6 w-5 shrink-0 cursor-grab text-[#CFC7B8] opacity-0 transition-opacity group-hover:opacity-100 active:cursor-grabbing"
          aria-label="拖拽排序"
        >
          <GripVertical size={14} strokeWidth={1.4} />
        </button>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative block h-[76px] w-[56px] overflow-hidden border border-[#DCD6C9] bg-[#F7F4EC]"
            aria-label="上传封面"
          >
            {work.cover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={work.cover}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full flex-col items-center justify-center gap-1">
                <span className="font-cn text-[18px] text-[#B7AC97]">
                  {(work.title || "书").slice(0, 1)}
                </span>
                <span className="text-[7px] tracking-[0.16em] text-[#C2B9A7]">UPLOAD</span>
              </span>
            )}
            <span className="absolute inset-0 flex items-center justify-center bg-[#252525]/55 text-[8px] tracking-[0.18em] text-[#F5F3EE] opacity-0 transition-opacity group-hover:opacity-100">
              {uploading ? "处理中" : "更换封面"}
            </span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <input
              value={work.title}
              onChange={(e) => updateWork(category, work.id, { title: e.target.value }, docKey)}
              placeholder="作品名称"
              className="field-line field-serif text-[15px]!"
            />
            <button
              type="button"
              onClick={() => removeWork(category, work.id, docKey)}
              className="mt-1 shrink-0 text-[#C0B7A6] opacity-100 transition-all hover:text-[#9C4A3C] lg:opacity-0 lg:group-hover:opacity-100"
              aria-label="删除"
            >
              <X size={14} strokeWidth={1.4} />
            </button>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <span className="shrink-0 text-[9px] tracking-[0.12em] text-[#B3AA9A]">
              {meta.creatorLabel}
            </span>
            <input
              value={work.creator}
              onChange={(e) => updateWork(category, work.id, { creator: e.target.value }, docKey)}
              placeholder="—"
              className="field-line min-w-0 flex-1 text-[11.5px]!"
            />
            <input
              value={work.year ?? ""}
              onChange={(e) => updateWork(category, work.id, { year: e.target.value }, docKey)}
              placeholder="年份"
              className="field-line w-[48px] shrink-0 text-[11px]! text-right"
            />
          </div>

          <RatingInput
            value={work.rating}
            onChange={(rating) => updateWork(category, work.id, { rating }, docKey)}
          />

          <textarea
            value={work.note}
            onChange={(e) => updateWork(category, work.id, { note: e.target.value }, docKey)}
            placeholder="写一点感受…"
            rows={2}
            className="field-line mt-1.5 text-[11.5px]! leading-relaxed"
          />
        </div>
      </div>
    </div>
  );
}
