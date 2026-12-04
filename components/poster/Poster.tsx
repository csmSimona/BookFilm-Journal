import type { JournalDesign, JournalDoc, Palette, PeriodInfo } from "@/lib/types";
import { AnnualReview } from "./templates/AnnualReview";
import { CultureGazette } from "./templates/CultureGazette";
import { FilmDiary } from "./templates/FilmDiary";
import { Moodboard } from "./templates/Moodboard";
import { MonthlyMagazine } from "./templates/MonthlyMagazine";
import { MonthlyEdition } from "./templates/MonthlyEdition";
import { MonthlyNotes } from "./templates/MonthlyNotes";
import { MuseumArchive } from "./templates/MuseumArchive";
import { PrivateLibrary } from "./templates/PrivateLibrary";
import { ReadingYear } from "./templates/ReadingYear";
import { TheCollection } from "./templates/TheCollection";
import { WatchingYear } from "./templates/WatchingYear";
import { PuzzleMonth } from "./templates/PuzzleMonth";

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
    case "puzzle":
      return <PuzzleMonth {...props} />;
    case "collection":
      return <TheCollection {...props} />;
    case "notes":
      return <MonthlyNotes {...props} />;
    case "annual_review":
      return <AnnualReview {...props} />;
    case "reading_year":
      return <ReadingYear {...props} />;
    case "watching_year":
      return <WatchingYear {...props} />;
    case "edition":
    default:
      return <MonthlyEdition {...props} />;
  }
}
