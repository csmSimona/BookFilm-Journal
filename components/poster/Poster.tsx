import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { CultureGazette } from "./templates/CultureGazette";
import { CultureReport } from "./templates/CultureReport";
import { FilmDiary } from "./templates/FilmDiary";
import { Moodboard } from "./templates/Moodboard";
import { MonthlyMagazine } from "./templates/MonthlyMagazine";
import { MonthlyEdition } from "./templates/MonthlyEdition";
import { MonthlyNotes } from "./templates/MonthlyNotes";
import { MuseumArchive } from "./templates/MuseumArchive";
import { PersonalNotes } from "./templates/PersonalNotes";
import { PrivateLibrary } from "./templates/PrivateLibrary";
import { TheCollection } from "./templates/TheCollection";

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
  const props = { doc, design, palette, period };

  switch (design.template) {
    case "museum":
      return <MuseumArchive {...props} />;
    case "library":
      return <PrivateLibrary {...props} />;
    case "monthly":
      return <MonthlyMagazine {...props} />;
    case "gazette":
      return <CultureGazette {...props} />;
    case "filmroll":
      return <FilmDiary {...props} />;
    case "moodboard":
      return <Moodboard {...props} />;
    case "personal":
      return <PersonalNotes {...props} />;
    case "report":
      return <CultureReport {...props} />;
    case "collection":
      return <TheCollection {...props} />;
    case "notes":
      return <MonthlyNotes {...props} />;
    case "edition":
    default:
      return <MonthlyEdition {...props} />;
  }
}
