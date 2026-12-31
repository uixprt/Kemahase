import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Moon,
  NotebookPen,
  Pause,
  Play,
  Presentation,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { TRANSCRIPT_ENTRIES, TranscriptEntry } from '../data/transcriptData';
import { CHAPTERS } from '../data/shiurContent';
import { SHIUR_SLIDES, findSlideForSeconds } from '../data/slidesData';
import { BookmarkItem } from '../types';
import { SlideDeckPanel } from './SlideDeckPanel';

export type TranscriptViewMode = 'lines' | 'prose' | 'slides';

interface TranscriptSectionProps {
  bookmarks: BookmarkItem[];
  onToggleBookmark: (entry: TranscriptEntry) => void;
  onQuickNote: (time: string, defaultTitle: string, excerpt?: string) => void;
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
  onChangeFontSize: (size: 'sm' | 'base' | 'lg' | 'xl') => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  targetTime: string | null;
  onClearTargetTime: () => void;
  isPlaying: boolean;
  activeEntryId: string | null;
  autoScroll: boolean;
  onPlayEntry: (entry: TranscriptEntry) => void;
  viewMode: TranscriptViewMode;
  onChangeViewMode: (mode: TranscriptViewMode) => void;
  currentTime: number;
  isBuffering: boolean;
  duration: number;
  playbackRate: number;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onSkip: (deltaSeconds: number) => void;
  onCycleSpeed: () => void;
  onPlaySeconds: (seconds: number) => void;
  onTogglePause: () => void;
  activeSlideIndex: number;
  onSelectSlideIndex: (index: number) => void;
  syncWithAudio: boolean;
  onChangeSyncWithAudio: (next: boolean) => void;
  slideLaunchRequest?: { mode: 'fullscreen' | 'overview'; id: number } | null;
  onClearSlideLaunchRequest?: () => void;
}

const FONT_SIZE_ORDER: ('sm' | 'base' | 'lg' | 'xl')[] = ['sm', 'base', 'lg', 'xl'];

const FONT_SIZE_CLASSES: Record<'sm' | 'base' | 'lg' | 'xl', string> = {
  sm: 'text-[15px] leading-[1.8]',
  base: 'text-[17px] leading-[1.85]',
  lg: 'text-[19px] leading-[1.9]',
  xl: 'text-[22px] leading-[1.9]',
};

function highlightMatch(text: string, query: string) {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  const lowerQuery = trimmed.toLowerCase();
  return parts.map((part, i) =>
    part.toLowerCase() === lowerQuery ? (
      <mark key={i} className="shiur-mark">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

export function TranscriptSection({
  bookmarks,
  onToggleBookmark,
  onQuickNote,
  fontSize,
  onChangeFontSize,
  theme,
  onToggleTheme,
  targetTime,
  onClearTargetTime,
  isPlaying,
  activeEntryId,
  autoScroll,
  onPlayEntry,
  viewMode,
  onChangeViewMode,
  currentTime,
  isBuffering,
  duration,
  playbackRate,
  onTogglePlay,
  onSeek,
  onSkip,
  onCycleSpeed,
  onPlaySeconds,
  onTogglePause,
  activeSlideIndex,
  onSelectSlideIndex,
  syncWithAudio,
  onChangeSyncWithAudio,
  slideLaunchRequest,
  onClearSlideLaunchRequest,
}: TranscriptSectionProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [chapterFilter, setChapterFilter] = useState<number | 'all'>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);
  const [flashedId, setFlashedId] = useState<string | null>(null);
  const rowRefs = useRef<Record<string, HTMLElement | null>>({});

  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const filteredEntries = useMemo(() => {
    return TRANSCRIPT_ENTRIES.filter((entry) => {
      if (chapterFilter !== 'all' && entry.chapterId !== chapterFilter) return false;
      return true;
    });
  }, [chapterFilter]);

  // Map the first transcript entry of each slide so inline markers appear cleanly in lines view
  const slideMarkerByEntryId = useMemo(() => {
    const map = new Map<string, { slideIndex: number; number: string; title: string; time: string }>();
    if (filteredEntries.length === 0) return map;
    for (let i = 0; i < SHIUR_SLIDES.length; i++) {
      const s = SHIUR_SLIDES[i];
      const match = filteredEntries.find((entry) => entry.seconds >= s.seconds);
      if (match && !map.has(match.id)) {
        map.set(match.id, {
          slideIndex: i,
          number: s.number,
          title: s.title,
          time: s.time,
        });
      }
    }
    return map;
  }, [filteredEntries]);

  const matchIds = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return [];
    return filteredEntries.filter((e) => e.text.includes(q)).map((e) => e.id);
  }, [filteredEntries, searchQuery]);

  useEffect(() => {
    setActiveMatchIdx(0);
  }, [searchQuery, chapterFilter]);

  // Jump to requested timestamp from any section
  useEffect(() => {
    if (!targetTime) return;
    // Reset chapter filter if needed so target is visible
    setChapterFilter('all');
    const found =
      TRANSCRIPT_ENTRIES.find((e) => e.time === targetTime) ??
      TRANSCRIPT_ENTRIES.find((e) => e.time.startsWith(targetTime.slice(0, 4)));
    if (!found) {
      onClearTargetTime();
      return;
    }

    if (viewMode === 'slides') {
      const targetSlide = findSlideForSeconds(found.seconds);
      const idx = SHIUR_SLIDES.findIndex((s) => s.id === targetSlide.id);
      if (idx >= 0) onSelectSlideIndex(idx);
      onClearTargetTime();
      return;
    }

    const timer = window.setTimeout(() => {
      const el = rowRefs.current[found.id];
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setFlashedId(found.id);
        window.setTimeout(() => setFlashedId(null), 1900);
      }
      onClearTargetTime();
    }, 120);

    return () => window.clearTimeout(timer);
  }, [targetTime, onClearTargetTime, viewMode, onSelectSlideIndex]);

  // Smoothly auto-scroll transcript to keep active playing line visible
  useEffect(() => {
    if (!isPlaying || !autoScroll || !activeEntryId || viewMode === 'slides') return;
    const el = rowRefs.current[activeEntryId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeEntryId, autoScroll, isPlaying, viewMode]);

  const jumpToMatch = (direction: 'next' | 'prev') => {
    if (matchIds.length === 0) return;
    const nextIdx =
      direction === 'next'
        ? (activeMatchIdx + 1) % matchIds.length
        : (activeMatchIdx - 1 + matchIds.length) % matchIds.length;
    setActiveMatchIdx(nextIdx);
    const id = matchIds[nextIdx];
    const el = rowRefs.current[id];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFlashedId(id);
      window.setTimeout(() => setFlashedId(null), 1600);
    }
  };

  const handleCopy = (entry: TranscriptEntry) => {
    const formatted = `״${entry.text}״ (הגר״מ שפירא זצ״ל, דקה ${entry.time})`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(formatted).catch(() => {});
    }
    setCopiedId(entry.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const adjustFontSize = (delta: -1 | 1) => {
    const idx = FONT_SIZE_ORDER.indexOf(fontSize);
    const next = FONT_SIZE_ORDER[Math.min(FONT_SIZE_ORDER.length - 1, Math.max(0, idx + delta))];
    onChangeFontSize(next);
  };

  // Group entries by chapter for continuous prose mode
  const groupedByChapter = useMemo(() => {
    const map = new Map<number, TranscriptEntry[]>();
    for (const entry of filteredEntries) {
      const arr = map.get(entry.chapterId) ?? [];
      arr.push(entry);
      map.set(entry.chapterId, arr);
    }
    return Array.from(map.entries());
  }, [filteredEntries]);

  return (
    <section
      id="transcript"
      className="bg-[#F8F6F1] py-16 dark:bg-[#111317] lg:py-24"
    >
      <div className="mx-auto max-w-5xl px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-4 border-b border-[#D9D2C4] pb-6 sm:flex-row sm:items-end dark:border-[#2A2E37]">
          <div>
            <p className="text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD]">
              התמליל המקורי המלא
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#1C1917] sm:text-4xl dark:text-[#F4F0E8]">
              תמליל השיעור עם חותמות זמן
            </h2>
            <p className="mt-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
              <span className="font-mono tabular-nums">{TRANSCRIPT_ENTRIES.length}</span> שורות מתועדות
              <span className="mx-2" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{SHIUR_SLIDES.length}</span> שקפים בלשון השיעור
              <span className="mx-2" aria-hidden="true">·</span>
              <span>הגאון ר׳ משה שפירא זצ״ל</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-10 shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-sm border border-[#D9D2C4] px-3.5 text-xs font-medium text-[#44403C] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] sm:self-auto dark:border-[#2A2E37] dark:text-[#CFCBC2] dark:hover:border-[#93C5FD] dark:hover:text-[#93C5FD]"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>מצב קריאה כהה</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>מצב קריאה בהיר</span>
              </>
            )}
          </button>
        </div>

        {/* Reading & Search Toolbar */}
        <div className="sticky top-16 z-30 -mx-6 border-b border-[#D9D2C4] bg-[#F8F6F1]/95 px-6 py-3 backdrop-blur-sm sm:mx-0 sm:px-0 dark:border-[#2A2E37] dark:bg-[#111317]/95">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Search input with hit stepper (shown in lines and prose modes) */}
            {viewMode !== 'slides' ? (
              <div className="flex flex-1 items-center gap-2 min-w-[220px]">
                <div className="relative flex-1 max-w-sm">
                  <Search
                    className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#78716C]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="חיפוש מילה או ביטוי בתמליל..."
                    aria-label="חיפוש בתמליל השיעור"
                    className="h-10 w-full rounded-sm border border-[#D9D2C4] bg-white pr-9 pl-8 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#1E3A8A] focus:outline-none dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8] dark:focus:border-[#60A5FA]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="נקה חיפוש"
                      className="absolute top-1/2 left-2 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F4F0E8]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {searchQuery.trim() && (
                  <div className="flex items-center gap-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      {matchIds.length > 0 ? `${activeMatchIdx + 1}/${matchIds.length}` : '0'}
                    </span>
                    <button
                      type="button"
                      onClick={() => jumpToMatch('prev')}
                      disabled={matchIds.length === 0}
                      aria-label="תוצאה קודמת"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-[#D9D2C4] hover:border-[#1E3A8A] disabled:opacity-40 dark:border-[#2A2E37]"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => jumpToMatch('next')}
                      disabled={matchIds.length === 0}
                      aria-label="תוצאה הבאה"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-[#D9D2C4] hover:border-[#1E3A8A] disabled:opacity-40 dark:border-[#2A2E37]"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                מצגת של {SHIUR_SLIDES.length} שקפים מלשון השיעור · מסונכרנת לשמע ולתמליל
              </p>
            )}

            {/* Chapter select, mode toggle, and font size */}
            <div className="flex flex-wrap items-center gap-2">
              {viewMode !== 'slides' && (
                <select
                  value={chapterFilter}
                  onChange={(e) =>
                    setChapterFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  aria-label="סינון לפי פרק"
                  className="h-10 rounded-sm border border-[#D9D2C4] bg-white px-3 text-xs font-medium text-[#1C1917] focus:border-[#1E3A8A] focus:outline-none dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8]"
                >
                  <option value="all">כל הפרקים</option>
                  {CHAPTERS.map((ch) => (
                    <option key={ch.id} value={ch.id}>
                      {ch.number}. {ch.title}
                    </option>
                  ))}
                </select>
              )}

              <div
                role="group"
                aria-label="אופן תצוגת התמליל"
                className="inline-flex h-10 items-center gap-0.5 rounded-sm border border-[#D9D2C4] bg-[#EFECE4] p-0.5 dark:border-[#2A2E37] dark:bg-[#181C23]"
              >
                <button
                  type="button"
                  onClick={() => onChangeViewMode('lines')}
                  className={`whitespace-nowrap rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === 'lines'
                      ? 'bg-white text-[#1C1917] dark:bg-[#2A303C] dark:text-[#F4F0E8]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E]'
                  }`}
                >
                  שורות
                </button>
                <button
                  type="button"
                  onClick={() => onChangeViewMode('prose')}
                  className={`whitespace-nowrap rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === 'prose'
                      ? 'bg-white text-[#1C1917] dark:bg-[#2A303C] dark:text-[#F4F0E8]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E]'
                  }`}
                >
                  רציף
                </button>
                <button
                  type="button"
                  onClick={() => onChangeViewMode('slides')}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    viewMode === 'slides'
                      ? 'bg-white text-[#1E3A8A] dark:bg-[#2A303C] dark:text-[#93C5FD]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E]'
                  }`}
                >
                  <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>מצגת ({SHIUR_SLIDES.length})</span>
                </button>
              </div>

              <div className="inline-flex h-10 items-center rounded-sm border border-[#D9D2C4] bg-white dark:border-[#2A2E37] dark:bg-[#181C23]">
                <button
                  type="button"
                  onClick={() => adjustFontSize(-1)}
                  disabled={fontSize === 'sm'}
                  aria-label="הקטן גופן"
                  className="h-full px-2.5 text-xs font-medium text-[#44403C] hover:text-[#1E3A8A] disabled:opacity-35 dark:text-[#CFCBC2]"
                >
                  א-
                </button>
                <span className="h-4 w-px bg-[#D9D2C4] dark:bg-[#2A2E37]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => adjustFontSize(1)}
                  disabled={fontSize === 'xl'}
                  aria-label="הגדל גופן"
                  className="h-full px-2.5 text-sm font-medium text-[#44403C] hover:text-[#1E3A8A] disabled:opacity-35 dark:text-[#CFCBC2]"
                >
                  א+
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Transcript Body */}
        {viewMode === 'slides' ? (
          <SlideDeckPanel
            activeSlideIndex={activeSlideIndex}
            onSelectSlideIndex={onSelectSlideIndex}
            syncWithAudio={syncWithAudio}
            onChangeSyncWithAudio={onChangeSyncWithAudio}
            currentTime={currentTime}
            isBuffering={isBuffering}
            duration={duration}
            playbackRate={playbackRate}
            isPlaying={isPlaying}
            activeEntryId={activeEntryId}
            bookmarks={bookmarks}
            fontSize={fontSize}
            onPlayEntry={onPlayEntry}
            onPlaySeconds={onPlaySeconds}
            onTogglePlay={onTogglePlay}
            onTogglePause={onTogglePause}
            onSeek={onSeek}
            onSkip={onSkip}
            onCycleSpeed={onCycleSpeed}
            onToggleBookmark={onToggleBookmark}
            onQuickNote={onQuickNote}
            slideLaunchRequest={slideLaunchRequest}
            onClearSlideLaunchRequest={onClearSlideLaunchRequest}
          />
        ) : viewMode === 'lines' ? (
          <div className="mt-4 divide-y divide-[#E9E4D9] dark:divide-[#1F232B]">
            {filteredEntries.map((entry, idx) => {
              const prevChapter = idx > 0 ? filteredEntries[idx - 1].chapterId : null;
              const showChapterHeading = entry.chapterId !== prevChapter;
              const chapter = showChapterHeading
                ? CHAPTERS.find((c) => c.id === entry.chapterId)
                : null;
              const slideMarker = slideMarkerByEntryId.get(entry.id) ?? null;
              const isBookmarked = bookmarkedIds.has(entry.id);
              const isFlashed = flashedId === entry.id;
              const isActiveLine = activeEntryId === entry.id;

              return (
                <div key={entry.id}>
                  {chapter && (
                    <div className="mt-10 mb-2 border-b border-[#1C1917]/20 pb-2 pt-4 first:mt-4 dark:border-[#EFEBE3]/20">
                      <p className="text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD]">
                        פרק {chapter.number} ·{' '}
                        <span className="font-mono tabular-nums" dir="ltr">
                          {chapter.timeRange}
                        </span>
                      </p>
                      <h3 className="font-editorial mt-1 text-xl font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
                        {chapter.title}
                      </h3>
                    </div>
                  )}

                  {slideMarker && (
                    <div className="flex items-center justify-between gap-3 border-t border-[#E5DFD3] bg-[#F4F0E8]/60 px-2 py-1.5 text-[11px] dark:border-[#242934] dark:bg-[#161921]">
                      <div className="flex min-w-0 items-center gap-2 text-[#57534E] dark:text-[#A8A29E]">
                        <Presentation
                          className="h-3 w-3 shrink-0 text-[#1E3A8A] dark:text-[#93C5FD]"
                          aria-hidden="true"
                        />
                        <span className="shrink-0 font-mono font-medium tabular-nums text-[#1E3A8A] dark:text-[#93C5FD]">
                          שקף {slideMarker.number}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate font-medium text-[#292524] dark:text-[#DCD7CD]">
                          {slideMarker.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const target = SHIUR_SLIDES[slideMarker.slideIndex];
                          onSelectSlideIndex(slideMarker.slideIndex);
                          if (target) {
                            if (isPlaying) {
                              onPlaySeconds(target.seconds);
                            } else {
                              onSeek(target.seconds);
                            }
                          }
                          onChangeViewMode('slides');
                          document
                            .getElementById('transcript')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className="shrink-0 cursor-pointer whitespace-nowrap font-medium text-[#1E3A8A] transition-colors hover:underline dark:text-[#93C5FD]"
                      >
                        הצג שקף
                      </button>
                    </div>
                  )}

                  <div
                    ref={(el) => {
                      rowRefs.current[entry.id] = el;
                    }}
                    className={`group flex items-start gap-4 px-2 py-2.5 transition-colors ${
                      isActiveLine
                        ? 'bg-[#1E3A8A]/[0.08] dark:bg-[#60A5FA]/[0.12]'
                        : 'hover:bg-[#EFECE4]/70 dark:hover:bg-[#191D24]'
                    } ${isFlashed ? 'flash-target' : ''}`}
                  >
                    <button
                      type="button"
                      onClick={() => onPlayEntry(entry)}
                      aria-label={`נגן מדקה ${entry.time}`}
                      title={`נגן מדקה ${entry.time}`}
                      className={`mt-1 inline-flex w-[68px] shrink-0 cursor-pointer items-center gap-1.5 rounded-sm py-0.5 font-mono text-xs tabular-nums transition-colors ${
                        isActiveLine
                          ? 'font-medium text-[#1E3A8A] dark:text-[#93C5FD]'
                          : 'text-[#57534E] group-hover:text-[#1E3A8A] dark:text-[#A8A29E] dark:group-hover:text-[#93C5FD]'
                      }`}
                    >
                      {isActiveLine && isPlaying ? (
                        <Pause className="h-3 w-3 shrink-0 text-[#1E3A8A] dark:text-[#93C5FD]" aria-hidden="true" />
                      ) : (
                        <Play
                          className={`h-3 w-3 shrink-0 transition-opacity ${
                            isActiveLine
                              ? 'text-[#1E3A8A] opacity-100 dark:text-[#93C5FD]'
                              : 'opacity-45 group-hover:text-[#1E3A8A] group-hover:opacity-100 dark:group-hover:text-[#93C5FD]'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span dir="ltr">{entry.time}</span>
                    </button>

                    <p
                      onClick={() => onPlayEntry(entry)}
                      title={`לחץ להשמעה מדקה ${entry.time}`}
                      className={`min-w-0 flex-1 cursor-pointer text-[#1C1917] dark:text-[#ECE8DF] ${FONT_SIZE_CLASSES[fontSize]}`}
                    >
                      {highlightMatch(entry.text, searchQuery)}
                    </p>

                    <div className="mt-0.5 flex shrink-0 items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100 sm:opacity-35 sm:focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(entry)}
                        aria-label={isBookmarked ? 'הסר סימניה' : 'שמור סימניה'}
                        title={isBookmarked ? 'הסר סימניה' : 'שמור סימניה'}
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-sm transition-colors hover:bg-[#E9E4D9] dark:hover:bg-[#252A34] ${
                          isBookmarked
                            ? 'text-[#1E3A8A] opacity-100 dark:text-[#93C5FD]'
                            : 'text-[#57534E] dark:text-[#A8A29E]'
                        }`}
                      >
                        <Bookmark
                          className="h-3.5 w-3.5"
                          fill={isBookmarked ? 'currentColor' : 'none'}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onQuickNote(entry.time, `הערה לדקה ${entry.time}`, entry.text)
                        }
                        aria-label="הוסף הערה לשורה זו"
                        title="הוסף הערה"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-[#57534E] transition-colors hover:bg-[#E9E4D9] hover:text-[#1E3A8A] dark:text-[#A8A29E] dark:hover:bg-[#252A34] dark:hover:text-[#93C5FD]"
                      >
                        <NotebookPen className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy(entry)}
                        aria-label="העתק ציטוט"
                        title="העתק ציטוט"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-[#57534E] transition-colors hover:bg-[#E9E4D9] hover:text-[#1E3A8A] dark:text-[#A8A29E] dark:hover:bg-[#252A34] dark:hover:text-[#93C5FD]"
                      >
                        {copiedId === entry.id ? (
                          <Check className="h-3.5 w-3.5 text-[#1E3A8A] dark:text-[#93C5FD]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Continuous broadsheet reading mode */
          <div className="mt-8 space-y-12">
            {groupedByChapter.map(([chapterId, entries]) => {
              const chapter = CHAPTERS.find((c) => c.id === chapterId);
              return (
                <div key={chapterId}>
                  {chapter && (
                    <div className="mb-4 border-b border-[#1C1917]/20 pb-2 dark:border-[#EFEBE3]/20">
                      <p className="text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD]">
                        פרק {chapter.number} ·{' '}
                        <span className="font-mono tabular-nums" dir="ltr">
                          {chapter.timeRange}
                        </span>
                      </p>
                      <h3 className="font-editorial mt-1 text-2xl font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
                        {chapter.title}
                      </h3>
                    </div>
                  )}
                  <p
                    className={`font-editorial text-[#1C1917] dark:text-[#ECE8DF] ${FONT_SIZE_CLASSES[fontSize]}`}
                  >
                    {entries.map((entry, idx) => {
                      const isActiveLine = activeEntryId === entry.id;
                      return (
                        <span key={entry.id}>
                          <span
                            ref={(el) => {
                              rowRefs.current[entry.id] = el;
                            }}
                            onClick={() => onPlayEntry(entry)}
                            title={`לחץ להשמעה מדקה ${entry.time}`}
                            className={`inline cursor-pointer rounded-sm px-0.5 transition-colors hover:bg-[#1E3A8A]/[0.1] hover:text-[#1E3A8A] dark:hover:bg-[#60A5FA]/[0.16] dark:hover:text-[#BFDBFE] ${
                              isActiveLine
                                ? 'bg-[#1E3A8A]/[0.12] text-[#172554] dark:bg-[#60A5FA]/[0.2] dark:text-[#F8FAFC]'
                                : ''
                            } ${flashedId === entry.id ? 'flash-target' : ''}`}
                          >
                            {highlightMatch(entry.text, searchQuery)}
                          </span>
                          {idx < entries.length - 1 && (
                            <span
                              aria-hidden="true"
                              className="mx-1.5 select-none text-[10px] text-[#B8B1A3] dark:text-[#4B515E]"
                            >
                              ·
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
