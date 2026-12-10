"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { useReadingJournalStore } from "@/store/useReadingJournalStore";
import { useJournalStore } from "@/store/useJournalStore";
import { parseExcel } from "@/lib/reading-journal/import/parse-excel";
import { parseJson } from "@/lib/reading-journal/import/parse-json";
import { normalizeBooks, type RawInput } from "@/lib/reading-journal/import/normalize";
import { downloadExcelTemplate, downloadJsonTemplate } from "@/lib/reading-journal/import/template";
import { buildBackfillItems, type BackfillItem } from "@/lib/reading-journal/merge";
import type { DuplicateStrategy, ImportPreview, ImportStats } from "@/lib/reading-journal/types";

/**
 * 导入向导：选择方式 → 上传文件 → 数据预览 → 确认导入 → 结果。
 * 预览阶段展示校验错误明细与重复数据，用户确认策略后才写库。
 */
export function ImportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<"choose" | "upload" | "preview" | "result">("choose");
  const [fileName, setFileName] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [strategy, setStrategy] = useState<DuplicateStrategy>("merge");
  const [stats, setStats] = useState<ImportStats | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [kind, setKind] = useState<"excel" | "json">("excel");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const commitImport = useReadingJournalStore((s) => s.commitImport);
  const books = useReadingJournalStore((s) => s.books);
  /** 月度记录 docs（回填目标；该页已由 ReadingJournalApp 触发水合） */
  const docs = useJournalStore((s) => s.docs);
  /** 是否回填月度记录（预览区确认，默认开启） */
  const [backfillOn, setBackfillOn] = useState(true);
  /** 回填执行结果（展示在完成页） */
  const [backfillResult, setBackfillResult] = useState<string | null>(null);

  /** 可回填月度记录的候选书：有读完日期、且月度记录中尚无同书 */
  const backfillItems = useMemo<BackfillItem[]>(
    () => (preview ? buildBackfillItems(preview.valid, docs) : []),
    [preview, docs],
  );

  const reset = useCallback(() => {
    setStep("choose");
    setFileName("");
    setError("");
    setPreview(null);
    setStats(null);
    setStrategy("skip");
    setKind("excel");
    setBackfillOn(true);
    setBackfillResult(null);
  }, []);

  const handleClose = useCallback(() => {
    onClose();
    // 关闭时延迟重置，避免收起动画闪烁
    setTimeout(reset, 200);
  }, [onClose, reset]);

  const handleFile = useCallback(
    async (file: File, kind: "excel" | "json") => {
      setError("");
      const okExt = kind === "excel" ? /\.(xlsx|xls)$/i.test(file.name) : /\.json$/i.test(file.name);
      if (!okExt) {
        setError(kind === "excel" ? "请选择 .xlsx / .xls 文件" : "请选择 .json 文件");
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        setError("文件超过 10MB 上限");
        return;
      }
      setFileName(file.name);
      try {
        let raw: RawInput;
        if (kind === "excel") {
          raw = parseExcel(await file.arrayBuffer());
        } else {
          raw = parseJson(await file.text());
        }
        if (raw.books.length === 0) {
          setError("文件中没有识别到任何书籍行");
          return;
        }
        setPreview(normalizeBooks(raw, books));
        setStrategy("merge");
        setStep("preview");
      } catch (err) {
        setError(err instanceof Error ? err.message : "文件解析失败");
      }
    },
    [books],
  );

  const confirmImport = useCallback(async () => {
    if (!preview) return;
    const result = await commitImport(preview, strategy);
    setStats(result);
    // 回填月度记录：用户已在预览区确认（backfillOn），按读完日期归档到对应月份
    if (backfillOn && backfillItems.length > 0) {
      try {
        const r = useJournalStore.getState().backfillBooks(backfillItems);
        setBackfillResult(
          r.added > 0
            ? `已回填月度记录 ${r.added} 本（覆盖 ${r.months} 个月份）。`
            : "月度记录中没有需要回填的书（相关月份已有同书）。",
        );
      } catch (err) {
        console.warn("回填月度记录失败", err);
        setBackfillResult("回填月度记录失败，请到月度工作台手动导入。");
      }
    }
    setStep("result");
  }, [preview, strategy, commitImport, backfillOn, backfillItems]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        background: "rgba(37,42,43,.28)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        style={{
          width: 620,
          maxHeight: "86vh",
          overflowY: "auto",
          background: "#FFFFFF",
          color: "#252A2B",
          boxShadow: "0 24px 60px rgba(37,42,43,.18)",
          fontFamily: "var(--font-noto-serif-sc), serif",
        }}
      >
        {/* 头部 */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "16px 24px",
            borderBottom: "1px solid #E8EAE8",
          }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: ".08em" }}>导入读书数据</div>
            <div style={{ fontSize: 9, letterSpacing: ".24em", color: "#3E5F55", fontFamily: "var(--font-inter), sans-serif", marginTop: 3 }}>
              IMPORT · {step === "choose" ? "选择方式" : step === "upload" ? "上传文件" : step === "preview" ? "数据预览" : "导入完成"}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            style={{ background: "none", border: "none", fontSize: 16, color: "#858B8C", cursor: "pointer" }}
            aria-label="关闭"
          >
            ✕
          </button>
        </div>

        <div style={{ padding: "20px 24px 26px" }}>
          {step === "choose" && (
            <ChooseStep onPick={(k) => { setError(""); setKind(k); setStep("upload"); }} />
          )}

          {step === "upload" && (
            <UploadStep
              dragOver={dragOver}
              setDragOver={setDragOver}
              fileName={fileName}
              error={error}
              kind={kind}
              onPickFiles={() => fileInputRef.current?.click()}
              onFile={(f) => void handleFile(f, kind)}
              onBack={() => { reset(); }}
            />
          )}

          {step === "preview" && preview && (
            <PreviewStep
              preview={preview}
              strategy={strategy}
              setStrategy={setStrategy}
              backfillItems={backfillItems}
              backfillOn={backfillOn}
              setBackfillOn={setBackfillOn}
              onConfirm={() => void confirmImport()}
              onCancel={reset}
            />
          )}

          {step === "result" && stats && (
            <ResultStep
              stats={stats}
              errors={preview?.errors ?? []}
              backfillResult={backfillResult}
              onClose={handleClose}
            />
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept={kind === "excel" ? ".xlsx,.xls" : ".json"}
            style={{ display: "none" }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f, kind);
              e.target.value = "";
            }}
          />
        </div>
      </div>
    </div>
  );
}

function ChooseStep({ onPick }: { onPick: (k: "excel" | "json") => void }) {
  return (
    <div>
      <div style={{ display: "flex", gap: 14 }}>
        {(["excel", "json"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => onPick(k)}
            style={{
              flex: 1,
              padding: "22px 18px",
              textAlign: "left",
              background: "#F7F8F6",
              border: "1px solid rgba(62,95,85,.35)",
              cursor: "pointer",
              color: "#252A2B",
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 600, letterSpacing: ".04em" }}>
              {k === "excel" ? "导入 Excel" : "导入 JSON"}
            </div>
            <div style={{ marginTop: 6, fontSize: 11, color: "#858B8C", lineHeight: 1.8 }}>
              {k === "excel" ? ".xlsx 文件，包含 Books 与 Notes 两个工作表" : ".json 文件，books 数组内嵌 highlights"}
            </div>
          </button>
        ))}
      </div>
      <div style={{ marginTop: 16, display: "flex", gap: 18, fontSize: 11, color: "#858B8C" }}>
        <button type="button" onClick={downloadExcelTemplate} style={linkBtn}>
          ↓ 下载 Excel 模板
        </button>
        <button type="button" onClick={downloadJsonTemplate} style={linkBtn}>
          ↓ 下载 JSON 示例
        </button>
      </div>
      <details style={{ marginTop: 16, fontSize: 11, color: "#858B8C", lineHeight: 1.9 }}>
        <summary style={{ cursor: "pointer", letterSpacing: ".06em" }}>字段说明</summary>
        <div style={{ marginTop: 8, paddingLeft: 4 }}>
          <b style={{ color: "#3D4446" }}>JSON</b>：books[] 每项为 book_id、title（必填）、author、publisher、read_status、finished_local_date，book_info.summary 为简介、book_info.score 为评分（5 星制 ×10，如 50 = 5 星）；书摘在 highlights[]：content 为书摘原文、idea 为阅读想法、created_at 为时间
          <br />
          非必需字段均可留空；错误行会跳过并在预览中提示原因，不影响其余数据导入。
        </div>
      </details>
    </div>
  );
}

function UploadStep({
  dragOver,
  setDragOver,
  fileName,
  error,
  kind,
  onPickFiles,
  onFile,
  onBack,
}: {
  dragOver: boolean;
  setDragOver: (v: boolean) => void;
  fileName: string;
  error: string;
  kind: "excel" | "json";
  onPickFiles: () => void;
  onFile: (f: File) => void;
  onBack: () => void;
}) {
  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onFile(f);
        }}
        onClick={onPickFiles}
        style={{
          padding: "42px 20px",
          textAlign: "center",
          border: `1.5px dashed ${dragOver ? "#3E5F55" : "rgba(133,139,140,.5)"}`,
          background: dragOver ? "rgba(62,95,85,.06)" : "#F7F8F6",
          cursor: "pointer",
          fontSize: 12,
          color: "#3D4446",
          letterSpacing: ".04em",
          lineHeight: 2,
        }}
      >
        <div style={{ fontSize: 22, color: "#B4BAB9" }}>⇪</div>
        拖拽文件到这里，或点击选择文件
        <div style={{ fontSize: 10, color: "#858B8C", marginTop: 4 }}>
          {kind === "excel" ? "支持 .xlsx / .xls，≤ 10MB" : "支持 .json，≤ 10MB"}
        </div>
      </div>
      {fileName && <div style={{ marginTop: 10, fontSize: 11, color: "#3D4446" }}>已选择：{fileName}</div>}
      {error && <div style={{ marginTop: 10, fontSize: 12, color: "#B04A3A" }}>⚠ {error}</div>}
      <div style={{ marginTop: 18, textAlign: "right" }}>
        <button type="button" onClick={onBack} style={linkBtn}>← 重选导入方式</button>
      </div>
    </div>
  );
}

function PreviewStep({
  preview,
  strategy,
  setStrategy,
  backfillItems,
  backfillOn,
  setBackfillOn,
  onConfirm,
  onCancel,
}: {
  preview: ImportPreview;
  strategy: DuplicateStrategy;
  setStrategy: (s: DuplicateStrategy) => void;
  /** 可回填月度记录的候选书（有读完日期、月度记录中无同书） */
  backfillItems: BackfillItem[];
  backfillOn: boolean;
  setBackfillOn: (v: boolean) => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const notesTotal = preview.valid.reduce((s, b) => s + b.notes.length, 0);
  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <Stat label="识别书籍" value={preview.valid.length} />
        <Stat label="识别书摘" value={notesTotal} />
        <Stat label="格式错误" value={preview.errors.length} warn={preview.errors.length > 0} />
        <Stat label="与库重复" value={preview.duplicates.length} warn={preview.duplicates.length > 0} />
      </div>

      {preview.errors.length > 0 && (
        <Section title={`错误明细（${preview.errors.length}）`}>
          <div style={{ maxHeight: 140, overflowY: "auto", fontSize: 11, color: "#B04A3A", lineHeight: 1.8 }}>
            {preview.errors.map((e, i) => (
              <div key={i}>
                ⚠ [{e.sheet}{e.row > 0 ? ` 第 ${e.row} 行` : ""}] {e.message}
              </div>
            ))}
          </div>
        </Section>
      )}

      {preview.duplicates.length > 0 && (
        <Section title={`重复数据（${preview.duplicates.length}）—— 请选择处理方式`}>
          <div style={{ fontSize: 11, color: "#3D4446", lineHeight: 1.8 }}>
            {preview.duplicates.map((d, i) => (
              <div key={i}>· 《{d.incoming.title}》{d.incoming.author}（已有：《{d.existing.title}》）</div>
            ))}
          </div>
          <div style={{ marginTop: 10, display: "flex", gap: 14, fontSize: 12 }}>
            {(["merge", "skip", "update"] as const).map((s) => (
              <label key={s} style={{ display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
                <input type="radio" checked={strategy === s} onChange={() => setStrategy(s)} />
                {s === "merge"
                  ? "合并重复记录（补齐缺失信息、书摘去重并入）"
                  : s === "skip"
                    ? "跳过重复记录"
                    : "更新已有记录（连同书摘整体替换）"}
              </label>
            ))}
          </div>
        </Section>
      )}

      {backfillItems.length > 0 && (
        <Section title={`回填月度记录（${backfillItems.length} 本）—— 请确认`}>
          <div style={{ fontSize: 11, color: "#3D4446", lineHeight: 1.8, maxHeight: 130, overflowY: "auto" }}>
            {backfillItems.map((item, i) => (
              <div key={i}>
                · 《{item.title}》→ {item.year} 年 {item.month} 月
              </div>
            ))}
          </div>
          <div style={{ fontSize: 10, color: "#858B8C", marginTop: 6 }}>
            按读完日期归入对应月份；月度记录中已有同书（含其他月份）自动跳过；评分自动换算为 5 分制。
          </div>
          <label style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 6, cursor: "pointer", fontSize: 12, color: "#3D4446" }}>
            <input type="checkbox" checked={backfillOn} onChange={(e) => setBackfillOn(e.target.checked)} />
            {backfillOn ? "确认回填到月度记录" : "不回填，仅导入阅读手账"}
          </label>
        </Section>
      )}

      <Section title={`书籍预览（前 8 本）`}>
        <div style={{ maxHeight: 170, overflowY: "auto", display: "grid", gap: 8 }}>
          {preview.valid.slice(0, 8).map((b) => (
            <div key={b.id} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 12 }}>
              <div style={{ width: 26, height: 36, flexShrink: 0, background: "#EEF0EF", overflow: "hidden" }}>
                {b.coverUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={b.coverUrl} alt="" referrerPolicy="no-referrer" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                )}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, letterSpacing: ".03em" }}>{b.title || "（无书名）"}</div>
                <div style={{ fontSize: 10, color: "#858B8C" }}>
                  {b.author || "佚名"} · {b.notes.length} 条书摘{b.finishDate ? ` · ${b.finishDate}` : ""}
                </div>
              </div>
            </div>
          ))}
          {preview.valid.length > 8 && (
            <div style={{ fontSize: 10, color: "#858B8C" }}>…… 其余 {preview.valid.length - 8} 本略</div>
          )}
        </div>
      </Section>

      <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end", gap: 12 }}>
        <button type="button" onClick={onCancel} style={ghostBtn}>取消导入</button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={preview.valid.length === 0}
          style={{
            ...primaryBtn,
            opacity: preview.valid.length === 0 ? 0.4 : 1,
            cursor: preview.valid.length === 0 ? "not-allowed" : "pointer",
          }}
        >
          确认导入
        </button>
      </div>
    </div>
  );
}

function ResultStep({
  stats,
  errors,
  backfillResult,
  onClose,
}: {
  stats: ImportStats;
  errors: ImportPreview["errors"];
  /** 月度回填执行结果描述；null 表示未执行回填 */
  backfillResult: string | null;
  onClose: () => void;
}) {
  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <Stat label="成功导入书籍" value={stats.books} />
        <Stat label="成功导入书摘" value={stats.notes} />
        <Stat label="跳过" value={stats.skipped} />
        <Stat label="失败" value={stats.failed} warn={stats.failed > 0} />
      </div>
      {stats.failed > 0 && (
        <Section title="失败 / 跳过原因">
          <div style={{ maxHeight: 160, overflowY: "auto", fontSize: 11, color: "#B04A3A", lineHeight: 1.8 }}>
            {errors.map((e, i) => (
              <div key={i}>⚠ [{e.sheet}{e.row > 0 ? ` 第 ${e.row} 行` : ""}] {e.message}</div>
            ))}
          </div>
        </Section>
      )}
      <div style={{ fontSize: 12, color: "#3D4446", lineHeight: 2 }}>
        {stats.books > 0 ? "数据已写入本地 IndexedDB，目录已刷新，可以开始阅读了。" : "本次没有书籍写入。"}
        {backfillResult && (
          <div style={{ marginTop: 4, color: "#3E5F55" }}>✓ {backfillResult}</div>
        )}
      </div>
      <div style={{ marginTop: 20, textAlign: "right" }}>
        <button type="button" onClick={onClose} style={primaryBtn}>进入手账</button>
      </div>
    </div>
  );
}

function Stat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div style={{ flex: 1, background: "#F7F8F6", border: "1px solid #E8EAE8", padding: "10px 12px" }}>
      <div style={{ fontSize: 18, fontWeight: 700, color: warn ? "#B04A3A" : "#252A2B", fontFamily: "var(--font-inter), sans-serif" }}>
        {value}
      </div>
      <div style={{ fontSize: 9, letterSpacing: ".14em", color: "#858B8C", marginTop: 2 }}>{label}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: ".08em", color: "#3D4446", marginBottom: 6 }}>{title}</div>
      <div style={{ border: "1px solid #E8EAE8", background: "#F7F8F6", padding: "10px 12px" }}>{children}</div>
    </div>
  );
}

const linkBtn: React.CSSProperties = {
  background: "none",
  border: "none",
  color: "#3E5F55",
  cursor: "pointer",
  fontSize: 11,
  letterSpacing: ".05em",
  padding: 0,
  textDecoration: "underline",
  textUnderlineOffset: 3,
};
const ghostBtn: React.CSSProperties = {
  background: "none",
  border: "1px solid #E8EAE8",
  color: "#3D4446",
  cursor: "pointer",
  fontSize: 12,
  letterSpacing: ".08em",
  padding: "8px 18px",
};
const primaryBtn: React.CSSProperties = {
  background: "#3E5F55",
  border: "none",
  color: "#FFFFFF",
  cursor: "pointer",
  fontSize: 12,
  letterSpacing: ".08em",
  padding: "8px 20px",
};
