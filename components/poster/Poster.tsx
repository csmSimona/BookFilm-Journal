import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { MonthlyEdition } from "./templates/MonthlyEdition";
import { TheCollection } from "./templates/TheCollection";
import { MonthlyNotes } from "./templates/MonthlyNotes";

export function Poster({
  doc,
  design,
  palette,
  period,
}: {
  doc: JournalDoc;
  design: JournalDesign;
  palette: Palette;
  period: PeriodInfo;
}) {
  if (design.template === "collection") {
    return <TheCollection doc={doc} design={design} palette={palette} period={period} />;
  }
  if (design.template === "notes") {
    return <MonthlyNotes doc={doc} design={design} palette={palette} period={period} />;
  }
  return <MonthlyEdition doc={doc} design={design} palette={palette} period={period} />;
}
