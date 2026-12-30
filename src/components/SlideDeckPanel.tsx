import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  LayoutGrid,
  Maximize2,
  Minimize2,
  NotebookPen,
  Pause,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import { SHIUR_SLIDES, findSlideForSeconds } from '../data/slidesData';
import { TRANSCRIPT_ENTRIES, TranscriptEntry } from '../data/transcriptData';
import { BookmarkItem } from '../types';
import { SlideCanvas } from './SlideCanvas';

interface SlideDeckPanelProps {
  activeSlideIndex: number;
  onSelectSlideIndex: (index: number) => void;
  currentTime: number;
  isPlaying: boolean;
  activeEntryId: string | null;
  bookmarks: BookmarkItem[];
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
  onPlayEntry: (entry: TranscriptEntry) => void;
  onPlaySeconds: (seconds: number) => void;
  onTogglePause: () => void;
  onToggleBookmark: (entry: TranscriptEntry) => void;
  onQuickNote: (time: string, defaultTitle: string, excerpt?: string) => void;
}

const FONT_SIZE_CLASSES: Record<'sm' | 'base' | 'lg' | 'xl', string> = {
  sm: 'text-[15px] leading-[1.8]',
  base: 'text-[17px] leading-[1.85]',
  lg: 'text-[19px] leading-[1.9]',
  xl: 'text-[22px] leading-[1.9]',
};

export function SlideDeckPanel({
  activeSlideIndex,
  onSelectSlideIndex,
  currentTime,
  isPlaying,
  activeEntryId,
  bookmarks,
  fontSize,
  onPlayEntry,
  onPlaySeconds,
  onTogglePause,
  onToggleBookmark,
  onQuickNote,
}: SlideDeckPanelProps) {
  const [syncWithAudio, setSyncWithAudio] = useState(true);
  const [showOverview, setShowOverview] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const lastAutoSlideId = useRef<number | null>(null);

  const safeIndex = Math.max(0, Math.min(SHIUR_SLIDES.length - 1, activeSlideIndex));
  const slide = SHIUR_SLIDES[safeIndex];
  const nextSlide = safeIndex < SHIUR_SLIDES.length - 1 ? SHIUR_SLIDES[safeIndex + 1] : null;
  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const currentAudioSlide = useMemo(() => findSlideForSeconds(currentTime), [currentTime]);
  const isPlayingThisSlide = isPlaying && currentAudioSlide.id === slide.id;
  const activeTranscriptEntry = useMemo(
    () => (activeEntryId ? TRANSCRIPT_ENTRIES.find((e) => e.id === activeEntryId) ?? null : null),
    [activeEntryId]
  );

  // Auto-advance active slide while audio is playing and sync is enabled
  useEffect(() => {
    if (!syncWithAudio || !isPlaying) return;
    if (lastAutoSlideId.current === currentAudioSlide.id) return;
    lastAutoSlideId.current = currentAudioSlide.id;
    const idx = SHIUR_SLIDES.findIndex((s) => s.id === currentAudioSlide.id);
    if (idx >= 0 && idx !== safeIndex) {
      onSelectSlideIndex(idx);
    }
  }, [syncWithAudio, isPlaying, currentAudioSlide.id, safeIndex, onSelectSlideIndex]);

  // Listen to native fullscreen state
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(document.fullscreenElement === viewerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // RTL Keyboard navigation (ArrowLeft = next, ArrowRight = prev)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        if (safeIndex < SHIUR_SLIDES.length - 1) {
          e.preventDefault();
          onSelectSlideIndex(safeIndex + 1);
        }
      } else if (e.key === 'ArrowRight') {
        if (safeIndex > 0) {
          e.preventDefault();
          onSelectSlideIndex(safeIndex - 1);
        }
      } else if (e.key === 'Escape') {
        if (showOverview) setShowOverview(false);
        if (fallbackFullscreen) setFallbackFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [safeIndex, onSelectSlideIndex, showOverview, fallbackFullscreen]);

  // Exact verbatim transcript lines belonging to this slide
  const slideEntries = useMemo(() => {
    const matched = TRANSCRIPT_ENTRIES.filter((entry) => {
      if (entry.seconds < slide.seconds) return false;
      if (nextSlide && entry.seconds >= nextSlide.seconds) return false;
      return true;
    });
    if (matched.length > 0) return matched;
    // Fallback to nearest line at or before slide start
    let nearest = TRANSCRIPT_ENTRIES[0];
    for (const entry of TRANSCRIPT_ENTRIES) {
      if (entry.seconds <= slide.seconds) nearest = entry;
      else break;
    }
    return nearest ? [nearest] : [];
  }, [slide.seconds, nextSlide]);

  const handleToggleFullscreen = async () => {
    if (fallbackFullscreen) {
      setFallbackFullscreen(false);
      return;
    }
    const el = viewerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        setFallbackFullscreen(true);
      }
    } catch {
      setFallbackFullscreen(true);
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

  const handlePlaySlide = () => {
    if (isPlayingThisSlide) {
      onTogglePause();
    } else {
      onPlaySeconds(slide.seconds);
    }
  };

  const handlePickFromOverview = (idx: number) => {
    onSelectSlideIndex(idx);
    setShowOverview(false);
  };

  const activeFs = isFullscreen || fallbackFullscreen;

  return (
    <div className="mt-6">
      {/* Main Slide Viewer Container (supports native or fallback fullscreen) */}
      <div
        ref={viewerRef}
        className={
          activeFs
            ? 'fixed inset-0 z-50 flex flex-col justify-start overflow-y-auto bg-[#F8F6F1] p-4 sm:justify-center sm:p-8 dark:bg-[#111317]'
            : 'border border-[#D9D2C4] bg-[#F5F2EB]/60 p-3 sm:p-5 dark:border-[#2A2E37] dark:bg-[#14171D]'
        }
      >
        <div className={activeFs ? 'mx-auto my-auto flex w-full max-w-6xl flex-col gap-3' : 'flex flex-col gap-3'}>
          <div className="sr-only" aria-live="polite">
            שקף {slide.number} מתוך {SHIUR_SLIDES.length}: {slide.title}
          </div>
          {/* Slide Top Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#57534E] dark:text-[#A8A29E]">
              <span className="font-mono font-semibold tabular-nums text-[#1E3A8A] dark:text-[#93C5FD]">
                שקף {slide.number} / {SHIUR_SLIDES.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums" dir="ltr">
                {slide.time} – {slide.endTime}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handlePlaySlide}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#1E3A8A] px-3 text-xs font-medium text-white transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:h-8 dark:bg-[#2B4EA2] dark:hover:bg-[#3B5FBC] dark:focus-visible:outline-[#93C5FD]"
              >
                {isPlayingThisSlide ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>השהה שקף</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>נגן משקף זה</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSyncWithAudio((prev) => !prev)}
                aria-pressed={syncWithAudio}
                title="מעבר שקפים אוטומטי לפי התקדמות ההשמעה"
                aria-label="סנכרון אוטומטי עם השמע"
                className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:h-8 dark:focus-visible:outline-[#93C5FD] ${
                  syncWithAudio
                    ? 'border-[#1E3A8A] bg-[#1E3A8A]/[0.08] text-[#1E3A8A] dark:border-[#60A5FA] dark:bg-[#60A5FA]/[0.14] dark:text-[#93C5FD]'
                    : 'border-[#D9D2C4] text-[#57534E] hover:border-[#1E3A8A] hover:text-[#1E3A8A] dark:border-[#2A2E37] dark:text-[#A8A29E]'
                }`}
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">סנכרון עם השמע</span>
              </button>

              {!activeFs && (
                <button
                  type="button"
                  onClick={() => setShowOverview((prev) => !prev)}
                  aria-expanded={showOverview}
                  aria-label={`תצוגת כל ${SHIUR_SLIDES.length} השקפים`}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:h-8 dark:focus-visible:outline-[#93C5FD] ${
                    showOverview
                      ? 'border-[#1E3A8A] bg-[#1E3A8A]/[0.08] text-[#1E3A8A] dark:border-[#60A5FA] dark:bg-[#60A5FA]/[0.14] dark:text-[#93C5FD]'
                      : 'border-[#D9D2C4] text-[#57534E] hover:border-[#1E3A8A] hover:text-[#1E3A8A] dark:border-[#2A2E37] dark:text-[#A8A29E]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">כל השקפים ({SHIUR_SLIDES.length})</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={activeFs ? 'צא ממסך מלא' : 'הצג במסך מלא'}
                title={activeFs ? 'צא ממסך מלא' : 'מסך מלא'}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#D9D2C4] px-2.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:h-8 dark:border-[#2A2E37] dark:text-[#A8A29E] dark:focus-visible:outline-[#93C5FD]"
              >
                {activeFs ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">צא ממסך מלא</span>
                  </>
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* 16:9 Slide Canvas */}
          <SlideCanvas slide={slide} totalSlides={SHIUR_SLIDES.length} />

          {/* Active Live Transcript Line (shown during playback between slide and slide rail) */}
          {isPlaying && activeTranscriptEntry && (
            <div
              role="region"
              aria-label="שורת התמליל המושמעת כעת"
              aria-live="polite"
              className="flex items-start gap-3 border border-[#D9D2C4] bg-[#FCFBF8] px-3.5 py-2.5 sm:items-center sm:px-4 dark:border-[#2A2E37] dark:bg-[#191D26]"
            >
              <button
                type="button"
                onClick={onTogglePause}
                aria-label="השהה השמעה"
                title="השהה השמעה"
                className="mt-0.5 inline-flex shrink-0 cursor-pointer items-center gap-1.5 font-mono text-xs font-medium tabular-nums text-[#1E3A8A] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:mt-0 dark:text-[#93C5FD] dark:focus-visible:outline-[#93C5FD]"
              >
                <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span dir="ltr">{activeTranscriptEntry.time}</span>
              </button>
              <p className="min-w-0 flex-1 text-sm leading-relaxed text-[#1C1917] sm:text-[15px] dark:text-[#F4F0E8]">
                {activeTranscriptEntry.text}
              </p>
            </div>
          )}

          {/* Bottom Navigation Bar + Responsive Slide Hairline Rail */}
          <div className="flex flex-col gap-3">
            <div
              role="group"
              aria-label={`ניווט מהיר בין ${SHIUR_SLIDES.length} השקפים`}
              className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-[2px] lg:grid-cols-[repeat(60,minmax(0,1fr))]"
            >
              {SHIUR_SLIDES.map((s, idx) => {
                const isCurrent = idx === safeIndex;
                const isPassed = idx < safeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSelectSlideIndex(idx)}
                    title={`שקף ${s.number}: ${s.title}`}
                    aria-label={`שקף ${s.number}: ${s.title}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`h-3 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E3A8A] sm:h-2 dark:focus-visible:outline-[#93C5FD] ${
                      isCurrent
                        ? 'bg-[#1E3A8A] dark:bg-[#60A5FA]'
                        : isPassed
                          ? 'bg-[#1E3A8A]/35 hover:bg-[#1E3A8A]/65 dark:bg-[#60A5FA]/35 dark:hover:bg-[#60A5FA]/65'
                          : 'bg-[#D9D2C4] hover:bg-[#A8A29E] dark:bg-[#2A2E37] dark:hover:bg-[#4B515E]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => onSelectSlideIndex(Math.max(0, safeIndex - 1))}
                disabled={safeIndex === 0}
                className="inline-flex h-10 shrink-0 items-center gap-1 rounded-sm border border-[#D9D2C4] bg-white px-3 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] disabled:opacity-40 sm:h-9 sm:gap-1.5 sm:px-3.5 dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8] dark:hover:border-[#93C5FD] dark:focus-visible:outline-[#93C5FD]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                <span>השקף הקודם</span>
              </button>

              <p className="hidden min-w-0 truncate text-center text-xs text-[#57534E] sm:block dark:text-[#A8A29E]">
                {slide.title}
                <span className="mx-2 text-[#A8A29E]" aria-hidden="true">·</span>
                <span>אפשר לדפדף גם בחצי המקלדת</span>
              </p>

              <button
                type="button"
                onClick={() => onSelectSlideIndex(Math.min(SHIUR_SLIDES.length - 1, safeIndex + 1))}
                disabled={safeIndex === SHIUR_SLIDES.length - 1}
                className="inline-flex h-10 shrink-0 items-center gap-1 rounded-sm border border-[#D9D2C4] bg-white px-3 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] disabled:opacity-40 sm:h-9 sm:gap-1.5 sm:px-3.5 dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8] dark:hover:border-[#93C5FD] dark:focus-visible:outline-[#93C5FD]"
              >
                <span>השקף הבא</span>
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Slide Overview Grid */}
      {showOverview && !activeFs && (
        <div className="mt-6 border border-[#D9D2C4] bg-[#FCFBF8] p-4 sm:p-6 dark:border-[#2A2E37] dark:bg-[#15181F]">
          <div className="mb-4 flex items-center justify-between border-b border-[#E5DFD3] pb-3 dark:border-[#262B35]">
            <h3 className="font-editorial text-lg font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
              כל שקפי השיעור ({SHIUR_SLIDES.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowOverview(false)}
              aria-label="סגור תצוגת כל השקפים"
              className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-[#57534E] hover:bg-[#EFECE4] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:bg-[#232730]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {SHIUR_SLIDES.map((s, idx) => {
              const isCurrent = idx === safeIndex;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handlePickFromOverview(idx)}
                  className={`group flex flex-col text-right transition-colors ${
                    isCurrent
                      ? 'ring-2 ring-[#1E3A8A] ring-offset-2 ring-offset-[#FCFBF8] dark:ring-[#60A5FA] dark:ring-offset-[#15181F]'
                      : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  <SlideCanvas slide={s} compact totalSlides={SHIUR_SLIDES.length} />
                  <div className="mt-1.5 flex items-baseline justify-between gap-2 px-0.5 text-[11px]">
                    <span className="truncate font-medium text-[#1C1917] group-hover:text-[#1E3A8A] dark:text-[#E7E3DC] dark:group-hover:text-[#93C5FD]">
                      {s.number}. {s.title}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] tabular-nums text-[#78716C]" dir="ltr">
                      {s.time}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Matching Verbatim Transcript Lines Beneath the Active Slide */}
      <div className="mt-8 border-t border-[#D9D2C4] pt-6 dark:border-[#2A2E37]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5DFD3] pb-3 dark:border-[#232730]">
          <div>
            <p className="text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD]">
              הדברים המלאים מתוך התמליל
            </p>
            <h3 className="font-editorial mt-1 text-xl font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
              שקף {slide.number} · {slide.title}
            </h3>
          </div>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            <span className="font-mono tabular-nums" dir="ltr">
              {slide.time} – {slide.endTime}
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{slideEntries.length} שורות תמליל</span>
          </p>
        </div>

        <div className="divide-y divide-[#E9E4D9] dark:divide-[#1F232B]">
          {slideEntries.map((entry) => {
            const isBookmarked = bookmarkedIds.has(entry.id);
            const isActiveLine = activeEntryId === entry.id;
            return (
              <div
                key={entry.id}
                className={`group flex items-start gap-4 px-2 py-2.5 transition-colors ${
                  isActiveLine
                    ? 'bg-[#1E3A8A]/[0.08] dark:bg-[#60A5FA]/[0.12]'
                    : 'hover:bg-[#EFECE4]/70 dark:hover:bg-[#191D24]'
                }`}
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
                    <Pause
                      className="h-3 w-3 shrink-0 text-[#1E3A8A] dark:text-[#93C5FD]"
                      aria-hidden="true"
                    />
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
                  {entry.text}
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
                      onQuickNote(entry.time, `הערה לשקף ${slide.number} (${entry.time})`, entry.text)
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
            );
          })}
        </div>
      </div>
    </div>
  );
}
