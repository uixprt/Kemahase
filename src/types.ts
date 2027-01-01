import { ChapterItem, PolarityAxis, SourceItem } from './data/shiurContent';
import { TranscriptEntry } from './data/transcriptData';
import { ShiurSlide } from './data/slidesData';
import { SlideBackground } from './data/slideBackgrounds';

export type ShiurThemeKey = 'lapis' | 'cypress' | 'burgundy' | 'ochre' | (string & {});

export interface ShiurAccentTokens {
  primary: string;
  hover: string;
  text: string;
  textStrong: string;
  fill: string;
  border: string;
  soft: string;
  softStrong: string;
  surface: string;
  markBg: string;
  flashBg: string;
  onDark?: string;
}

export interface ShiurAccentPalette {
  light: Partial<ShiurAccentTokens>;
  dark: Partial<ShiurAccentTokens>;
}

export interface BookmarkItem {
  id: string;
  time: string;
  text: string;
  chapterId: number;
  createdAt: number;
}

export interface StudyNote {
  id: string;
  title: string;
  body: string;
  timeRef?: string;
  createdAt: number;
  updatedAt: number;
}

export interface StudyState {
  completedChapters: number[];
  bookmarks: BookmarkItem[];
  notes: StudyNote[];
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
  theme: 'light' | 'dark';
}

export interface ShiurTaxonomy {
  chumash: string;
  parasha: string;
  year: string;
  seriesLabel: string;
  topics: string[];
  sources: string[];
  tags: string[];
}

export interface ShiurDefinition {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  subtitleMeta: string;
  heroSummary: string;
  heroCaption: string;
  heroImage: string;
  heroImageAlt: string;
  heroFallbackTitle: string;
  heroFallbackSubtitle: string;
  durationLabel: string;
  durationSeconds: number;
  timeRangeLabel: string;
  addedAt: string; // YYYY-MM-DD for sorting
  addedDateLabel: string; // DD.MM.YYYY for display
  audioUrl: string | null;
  audioLabel: string;
  missingAudioHint?: string;
  themeKey: ShiurThemeKey;
  accentSwatch: string;
  accentLabel: string;
  accentPalette?: ShiurAccentPalette;
  slideFooterLabel: string;
  polaritiesEyebrow: string;
  polaritiesHeading: string;
  polaritiesDescription: string;
  polaritiesTableCol1: string;
  polaritiesTableCol2: string;
  polaritiesTableCol3: string;
  polaritiesTableCol4: string;
  polaritiesTableCol5: string;
  polaritiesAxisPrefix: string;
  heroSummaryAxesLabel: string;
  chaptersHeading: string;
  chaptersDescription: string;
  taxonomy: ShiurTaxonomy;
  chapters: ChapterItem[];
  polarities: PolarityAxis[];
  sources: SourceItem[];
  transcript: TranscriptEntry[];
  slides: ShiurSlide[];
  getSlideBackground: (slideId: number) => SlideBackground;
}
