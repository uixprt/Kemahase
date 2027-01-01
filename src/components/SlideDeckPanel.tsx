import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { ShiurSlide } from '../data/slidesData';
import { TranscriptEntry } from '../data/transcriptData';
import { BookmarkItem, ShiurDefinition } from '../types';
import { SlideCanvas } from './SlideCanvas';

interface SlideDeckPanelProps {
  shiur: ShiurDefinition;
  hasAudio: boolean;
  activeSlideIndex: number;
  onSelectSlideIndex: (index: number) => void;
  syncWithAudio: boolean;
  onChangeSyncWithAudio: (next: boolean) => void;
  currentTime: number;
  isBuffering: boolean;
  duration: number;
  playbackRate: number;
  isPlaying: boolean;
  activeEntryId: string | null;
  bookmarks: BookmarkItem[];
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
  onPlayEntry: (entry: TranscriptEntry) => void;
  onPlaySeconds: (seconds: number) => void;
  onTogglePlay: () => void;
  onTogglePause: () => void;
  onSeek: (seconds: number) => void;
  onSkip: (deltaSeconds: number) => void;
  onCycleSpeed: () => void;
  onToggleBookmark: (entry: TranscriptEntry) => void;
  onQuickNote: (time: string, defaultTitle: string, excerpt?: string) => void;
  slideLaunchRequest?: { mode: 'fullscreen' | 'overview'; id: number } | null;
  onClearSlideLaunchRequest?: () => void;
}

export function findSlideIndexForSeconds(slides: ShiurSlide[], seconds: number): number {
  if (slides.length === 0) return 0;
  let lo = 0;
  let hi = slides.length - 1;
  let candidate = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (slides[mid].seconds <= seconds + 0.25) {
      candidate = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return candidate;
}

const FONT_SIZE_CLASSES: Record<'sm' | 'base' | 'lg' | 'xl', string> = {
  sm: 'text-[15px] leading-[1.8]',
  base: 'text-[17px] leading-[1.85]',
  lg: 'text-[19px] leading-[1.9]',
  xl: 'text-[22px] leading-[1.9]',
};

export function SlideDeckPanel({
  shiur,
  hasAudio,
  activeSlideIndex,
  onSelectSlideIndex,
  syncWithAudio,
  onChangeSyncWithAudio,
  currentTime,
  isPlaying,
  activeEntryId,
  bookmarks,
  fontSize,
  onPlayEntry,
  onPlaySeconds,
  onTogglePause,
  onSeek,
  onToggleBookmark,
  onQuickNote,
  slideLaunchRequest,
  onClearSlideLaunchRequest,
}: SlideDeckPanelProps) {
  const slides = shiur.slides;
  const entries = shiur.transcript;

  const [showOverview, setShowOverview] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const overviewScrollRef = useRef<HTMLDivElement | null>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);
  const ignoreAudioSyncUntilRef = useRef<number>(0);
  const prevCurrentTimeRef = useRef<number>(currentTime);

  const safeIndex = Math.max(0, Math.min(slides.length - 1, activeSlideIndex));
  const slide = slides[safeIndex];
  const nextSlide = safeIndex < slides.length - 1 ? slides[safeIndex + 1] : null;
  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const currentAudioSlideIdx = useMemo(
    () => findSlideIndexForSeconds(slides, currentTime),
    [slides, currentTime]
  );
  const currentAudioSlide = slides[currentAudioSlideIdx];
  const isPlayingThisSlide = hasAudio && isPlaying && currentAudioSlide?.id === slide.id;

  const activeTranscriptWindow = useMemo(() => {
    if (!activeEntryId) return [];
    const idx = entries.findIndex((e) => e.id === activeEntryId);
    if (idx < 0) return [];
    const start = Math.max(0, idx - 2);
    const end = Math.min(entries.length, idx + 3);
    return entries.slice(start, end).map((entry) => ({
      entry,
      isActive: entry.id === activeEntryId,
    }));
  }, [entries, activeEntryId]);

  const goToSlide = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(slides.length - 1, idx));
      const targetSlide = slides[clamped];
      onSelectSlideIndex(clamped);

      if (hasAudio && syncWithAudio) {
        ignoreAudioSyncUntilRef.current = Date.now() + 900;
        prevCurrentTimeRef.current = targetSlide.seconds;
        if (isPlaying) {
          onPlaySeconds(targetSlide.seconds);
        } else {
          onSeek(targetSlide.seconds);
        }
      }
    },
    [slides, hasAudio, onSelectSlideIndex, syncWithAudio, isPlaying, onPlaySeconds, onSeek]
  );

  // Sync active slide when audio plays or moves
  useEffect(() => {
    const timeChanged = Math.abs(currentTime - prevCurrentTimeRef.current) > 0.05;
    prevCurrentTimeRef.current = currentTime;

    if (!hasAudio || !syncWithAudio) return;
    if (Date.now() < ignoreAudioSyncUntilRef.current) return;
    if (!isPlaying && !timeChanged) return;

    if (currentAudioSlideIdx >= 0 && currentAudioSlideIdx !== safeIndex) {
      onSelectSlideIndex(currentAudioSlideIdx);
    }
  }, [hasAudio, syncWithAudio, isPlaying, currentTime, currentAudioSlideIdx, safeIndex, onSelectSlideIndex]);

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
        if (safeIndex < slides.length - 1) {
          e.preventDefault();
          goToSlide(safeIndex + 1);
        }
      } else if (e.key === 'ArrowRight') {
        if (safeIndex > 0) {
          e.preventDefault();
          goToSlide(safeIndex - 1);
        }
      } else if (e.key === 'Escape') {
        if (showOverview) setShowOverview(false);
        if (fallbackFullscreen) setFallbackFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [safeIndex, slides.length, goToSlide, showOverview, fallbackFullscreen]);

  // Center active thumbnail when opening overview grid
  useEffect(() => {
    if (!showOverview) return;
    const container = overviewScrollRef.current;
    const thumb = activeThumbRef.current;
    if (!container || !thumb) return;
    const containerRect = container.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    const nextTop =
      container.scrollTop +
      (thumbRect.top - containerRect.top) -
      container.clientHeight / 2 +
      thumbRect.height / 2;
    container.scrollTop = Math.max(0, nextTop);
  }, [showOverview]);

  // Honor direct launch requests from Header/Hero quick-action icons
  useEffect(() => {
    if (!slideLaunchRequest) return;
    if (slideLaunchRequest.mode === 'fullscreen') {
      setShowOverview(false);
      setFallbackFullscreen(true);
    } else if (slideLaunchRequest.mode === 'overview') {
      setFallbackFullscreen(false);
      setShowOverview(true);
    }
    onClearSlideLaunchRequest?.();
  }, [slideLaunchRequest, onClearSlideLaunchRequest]);

  // Lock background page scroll while in overlay fullscreen mode
  useEffect(() => {
    if (!fallbackFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [fallbackFullscreen]);

  // Exact verbatim transcript lines belonging to this slide
  const slideEntries = useMemo(() => {
    const matched = entries.filter((entry) => {
      if (entry.seconds < slide.seconds) return false;
      if (nextSlide && entry.seconds >= nextSlide.seconds) return false;
      return true;
    });
    if (matched.length > 0) return matched;
    let nearest = entries[0];
    for (const entry of entries) {
      if (entry.seconds <= slide.seconds) nearest = entry;
      else break;
    }
    return nearest ? [nearest] : [];
  }, [entries, slide.seconds, nextSlide]);

  const handleToggleFullscreen = () => {
    if (isFullscreen && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
    setFallbackFullscreen((prev) => !prev);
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
    if (!hasAudio) return;
    ignoreAudioSyncUntilRef.current = 0;
    if (isPlayingThisSlide) {
      onTogglePause();
    } else {
      onPlaySeconds(slide.seconds);
    }
  };

  const handleToggleSync = () => {
    const next = !syncWithAudio;
    onChangeSyncWithAudio(next);
    if (next && hasAudio) {
      ignoreAudioSyncUntilRef.current = 0;
      prevCurrentTimeRef.current = currentTime;
      if (currentAudioSlideIdx >= 0 && currentAudioSlideIdx !== safeIndex) {
        onSelectSlideIndex(currentAudioSlideIdx);
      }
    }
  };

  const handlePlayTranscriptEntry = (entry: TranscriptEntry) => {
    if (!hasAudio) return;
    ignoreAudioSyncUntilRef.current = 0;
    onPlayEntry(entry);
  };

  const handlePickFromOverview = (idx: number) => {
    goToSlide(idx);
    setShowOverview(false);
  };

  const activeFs = isFullscreen || fallbackFullscreen;

  return (
    <div className="mt-6">
      {/* Main Slide Viewer Container */}
      <div
        ref={viewerRef}
        className={
          activeFs
            ? 'fixed top-0 right-0 left-0 bottom-[calc(63px+env(safe-area-inset-bottom))] z-50 flex flex-col justify-start overflow-y-auto overscroll-contain bg-[#F8F6F1] px-4 py-4 sm:justify-center sm:p-8 dark:bg-[#0E1117]'
            : 'border border-[#D9D2C4] bg-[#F5F2EB]/60 p-3 sm:p-5 dark:border-[#2A2E37] dark:bg-[#14171D]'
        }
      >
        <div
          className={
            activeFs
              ? 'mx-auto my-auto flex w-full max-w-5xl flex-col gap-3.5 sm:gap-4'
              : 'flex flex-col gap-3'
          }
        >
          <div className="sr-only" aria-live="polite">
            שקף {slide.number} מתוך {slides.length}: {slide.title}
          </div>
          {/* Slide Top Action Row — in mobile fullscreen, only Exit stays beside counter/time */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 items-center gap-2 text-[#57534E] dark:text-[#B4B0A8]">
              <span className="shrink-0 font-mono font-semibold tabular-nums text-[var(--accent-text)]">
                שקף {slide.number} / {slides.length}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className="inline-flex shrink-0 items-center gap-1 font-mono tabular-nums [unicode-bidi:isolate]"
                dir="ltr"
              >
                <span>{slide.time}</span>
                <span aria-hidden="true">–</span>
                <span>{slide.endTime}</span>
              </span>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              {!activeFs && hasAudio && (
                <button
                  type="button"
                  onClick={handlePlaySlide}
                  className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[var(--accent-primary)] px-3 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] sm:h-8"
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
              )}

              {hasAudio && (
                <button
                  type="button"
                  onClick={handleToggleSync}
                  aria-pressed={syncWithAudio}
                  title="מעבר שקפים אוטומטי לפי התקדמות ההשמעה"
                  aria-label="סנכרון אוטומטי עם השמע"
                  className={`${
                    activeFs ? 'hidden sm:inline-flex' : 'inline-flex'
                  } h-9 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] sm:h-8 ${
                    syncWithAudio
                      ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                      : 'border-[#D9D2C4] text-[#57534E] hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] dark:border-[#2A2E37] dark:text-[#A8A29E]'
                  }`}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className={activeFs ? 'inline' : 'hidden sm:inline'}>סנכרון</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowOverview((prev) => !prev)}
                aria-expanded={showOverview}
                aria-label={`תצוגת כל ${slides.length} השקפים`}
                title={`כל השקפים (${slides.length})`}
                className={`${
                  activeFs ? 'hidden sm:inline-flex' : 'inline-flex'
                } h-9 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] sm:h-8 ${
                  showOverview
                    ? 'border-[var(--accent-fill)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[#D9D2C4] text-[#57534E] hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] dark:border-[#2A2E37] dark:text-[#A8A29E]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">כל השקפים ({slides.length})</span>
              </button>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={activeFs ? 'צא ממסך מלא' : 'הצג במסך מלא'}
                title={activeFs ? 'צא ממסך מלא' : 'מסך מלא'}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#D9D2C4] px-2.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] sm:h-8 dark:border-[#2E3442] dark:text-[#D5D0C6]"
              >
                {activeFs ? (
                  <>
                    <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>יציאה</span>
                  </>
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Main Viewer Body: Inline Slide Overview Grid OR Active 16:9 Slide Canvas */}
          {showOverview ? (
            <div className="border border-[#D9D2C4] bg-[#FCFBF8] dark:border-[#2A2E37] dark:bg-[#15181F]">
              <div className="flex items-center justify-between border-b border-[#E5DFD3] px-4 py-3 dark:border-[#262B35]">
                <h3 className="font-editorial text-base font-semibold text-[#1C1917] sm:text-lg dark:text-[#F4F0E8]">
                  כל שקפי השיעור ({slides.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowOverview(false)}
                  aria-label="חזרה לשקף הנוכחי"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border border-[#D9D2C4] px-2.5 text-xs font-medium text-[#44403C] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] dark:border-[#2E3442] dark:text-[#D5D0C6]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>חזרה לשקף</span>
                </button>
              </div>
              <div
                ref={overviewScrollRef}
                className={`overflow-y-auto p-3 sm:p-4 ${
                  activeFs ? 'max-h-[72vh]' : 'max-h-[60vh] sm:max-h-[64vh]'
                }`}
              >
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  {slides.map((s, idx) => {
                    const isCurrent = idx === safeIndex;
                    return (
                      <button
                        key={s.id}
                        ref={isCurrent ? activeThumbRef : undefined}
                        type="button"
                        onClick={() => handlePickFromOverview(idx)}
                        className={`group flex cursor-pointer flex-col text-right transition-colors ${
                          isCurrent
                            ? 'ring-2 ring-[var(--accent-fill)] ring-offset-2 ring-offset-[#FCFBF8] dark:ring-offset-[#15181F]'
                            : 'opacity-90 hover:opacity-100'
                        }`}
                      >
                        <SlideCanvas
                          slide={s}
                          getBackground={shiur.getSlideBackground}
                          footerLabel={shiur.slideFooterLabel}
                          compact
                          totalSlides={slides.length}
                        />
                        <div className="mt-1.5 flex items-baseline justify-between gap-2 px-0.5 text-[11px]">
                          <span className="truncate font-medium text-[#1C1917] group-hover:text-[var(--accent-text)] dark:text-[#E7E3DC]">
                            {s.number}. {s.title}
                          </span>
                          <span
                            className="shrink-0 font-mono text-[10px] tabular-nums text-[#78716C] dark:text-[#9CA3AF]"
                            dir="ltr"
                          >
                            {s.time}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* 16:9 Slide Canvas */}
              <SlideCanvas
                slide={slide}
                getBackground={shiur.getSlideBackground}
                footerLabel={shiur.slideFooterLabel}
                totalSlides={slides.length}
              />

              {/* Active Live Transcript Window: 2 lines before + active line + 2 lines after */}
              {hasAudio && (isPlaying || currentTime > 0) && activeTranscriptWindow.length > 0 && (
                <div
                  role="region"
                  aria-label="שורות התמליל סביב הנקודה המושמעת"
                  aria-live="polite"
                  className="divide-y divide-[#ECE7DC]/80 border border-[#D9D2C4] bg-[#FCFBF8] dark:divide-[#202633] dark:border-[#282F3D] dark:bg-[#151923]"
                >
                  {activeTranscriptWindow.map(({ entry, isActive }) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handlePlayTranscriptEntry(entry)}
                      className={`flex w-full cursor-pointer items-baseline gap-2.5 px-3 text-right transition-colors sm:gap-3 sm:px-5 ${
                        isActive
                          ? 'bg-[var(--accent-soft)] py-2'
                          : 'py-1.5 hover:bg-[#F3EFE6]/70 dark:hover:bg-[#1B202C]'
                      }`}
                    >
                      <span
                        className={`inline-flex w-[52px] shrink-0 items-center font-mono tabular-nums [unicode-bidi:isolate] ${
                          isActive
                            ? 'text-xs font-semibold text-[var(--accent-text)]'
                            : 'text-[11px] text-[#9A948B] dark:text-[#6B7280]'
                        }`}
                        dir="ltr"
                      >
                        {entry.time}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`h-3 w-px shrink-0 self-center ${
                          isActive
                            ? 'bg-[var(--accent-fill)]/55'
                            : 'bg-[#E2DCD0] dark:bg-[#272D3B]'
                        }`}
                      />
                      <span
                        className={`font-editorial min-w-0 flex-1 leading-snug ${
                          isActive
                            ? 'text-[15px] font-medium text-[#1C1917] sm:text-base dark:text-[#F4F0E8]'
                            : 'text-[13px] text-[#78716C] sm:text-[14px] dark:text-[#8B929E]'
                        }`}
                      >
                        {entry.text}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Bottom Navigation Bar + Flexible Slide Timeline Rail */}
              <div className="flex flex-col gap-3">
                <div
                  role="group"
                  aria-label={`ניווט מהיר בין ${slides.length} השקפים`}
                  className="grid grid-cols-[repeat(25,minmax(0,1fr))] gap-[2px] sm:flex sm:items-stretch"
                >
                  {slides.map((s, idx) => {
                    const isCurrent = idx === safeIndex;
                    const isPassed = idx < safeIndex;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goToSlide(idx)}
                        title={`שקף ${s.number}: ${s.title}`}
                        aria-label={`שקף ${s.number}: ${s.title}`}
                        aria-current={isCurrent ? 'step' : undefined}
                        className={`h-2 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--accent-fill)] sm:h-1.5 sm:flex-1 ${
                          isCurrent
                            ? 'bg-[var(--accent-fill)]'
                            : isPassed
                              ? 'bg-[var(--accent-fill)]/40 hover:bg-[var(--accent-fill)]/70'
                              : 'bg-[#D9D2C4] hover:bg-[#A8A29E] dark:bg-[#242B38] dark:hover:bg-[#414A5E]'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => goToSlide(safeIndex - 1)}
                    disabled={safeIndex === 0}
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-[#D9D2C4] bg-white px-3 text-xs font-medium text-[#1C1917] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-40 sm:h-9 sm:gap-1.5 sm:px-3.5 dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    <span className={activeFs ? 'sm:hidden' : 'hidden'}>הקודם</span>
                    <span className={activeFs ? 'hidden sm:inline' : 'inline'}>השקף הקודם</span>
                  </button>

                  {activeFs && (
                    <div className="flex shrink-0 items-center gap-1.5 sm:hidden">
                      {hasAudio && (
                        <button
                          type="button"
                          onClick={handleToggleSync}
                          aria-pressed={syncWithAudio}
                          title="סנכרון אוטומטי עם השמע"
                          aria-label="סנכרון אוטומטי עם השמע"
                          className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-sm border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] ${
                            syncWithAudio
                              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                              : 'border-[#D9D2C4] bg-white text-[#57534E] hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] dark:border-[#2E3442] dark:bg-[#181C23] dark:text-[#A8A29E]'
                          }`}
                        >
                          <RefreshCw className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setShowOverview((prev) => !prev)}
                        aria-expanded={showOverview}
                        aria-label={`תצוגת כל ${slides.length} השקפים`}
                        title={`כל השקפים (${slides.length})`}
                        className={`inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-sm border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] ${
                          showOverview
                            ? 'border-[var(--accent-fill)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                            : 'border-[#D9D2C4] bg-white text-[#57534E] hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] dark:border-[#2E3442] dark:bg-[#181C23] dark:text-[#A8A29E]'
                        }`}
                      >
                        <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  <p className="hidden min-w-0 truncate text-center text-xs text-[#57534E] sm:block dark:text-[#A8A29E]">
                    {slide.title}
                    <span className="mx-2 text-[#A8A29E]" aria-hidden="true">·</span>
                    <span>אפשר לדפדף גם בחצי המקלדת</span>
                  </p>

                  <button
                    type="button"
                    onClick={() => goToSlide(safeIndex + 1)}
                    disabled={safeIndex === slides.length - 1}
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-sm border border-[#D9D2C4] bg-white px-3 text-xs font-medium text-[#1C1917] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] disabled:opacity-40 sm:h-9 sm:gap-1.5 sm:px-3.5 dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8]"
                  >
                    <span className={activeFs ? 'sm:hidden' : 'hidden'}>הבא</span>
                    <span className={activeFs ? 'hidden sm:inline' : 'inline'}>השקף הבא</span>
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Matching Verbatim Transcript Lines Beneath the Active Slide */}
      <div className="mt-8 border-t border-[#D9D2C4] pt-6 dark:border-[#2A2E37]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E5DFD3] pb-3 dark:border-[#232730]">
          <div>
            <p className="text-xs font-medium text-[var(--accent-text)]">
              הדברים המלאים מתוך התמליל
            </p>
            <h3 className="font-editorial mt-1 text-xl font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
              שקף {slide.number} · {slide.title}
            </h3>
          </div>
          <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
            <span
              className="inline-flex items-center gap-1 font-mono tabular-nums [unicode-bidi:isolate]"
              dir="ltr"
            >
              <span>{slide.time}</span>
              <span aria-hidden="true">–</span>
              <span>{slide.endTime}</span>
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{slideEntries.length} שורות תמליל</span>
          </p>
        </div>

        <div className="divide-y divide-[#E9E4D9] dark:divide-[#1F232B]">
          {slideEntries.map((entry) => {
            const isBookmarked = bookmarkedIds.has(entry.id);
            const isActiveLine = hasAudio && activeEntryId === entry.id;
            return (
              <div
                key={entry.id}
                className={`group flex items-start gap-4 px-2 py-2.5 transition-colors ${
                  isActiveLine
                    ? 'bg-[var(--accent-soft)]'
                    : 'hover:bg-[#EFECE4]/70 dark:hover:bg-[#191D24]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handlePlayTranscriptEntry(entry)}
                  disabled={!hasAudio}
                  aria-label={`נגן מדקה ${entry.time}`}
                  title={hasAudio ? `נגן מדקה ${entry.time}` : entry.time}
                  className={`mt-1 inline-flex w-[68px] shrink-0 items-center gap-1.5 rounded-sm py-0.5 font-mono text-xs tabular-nums transition-colors ${
                    hasAudio ? 'cursor-pointer' : 'cursor-default'
                  } ${
                    isActiveLine
                      ? 'font-medium text-[var(--accent-text)]'
                      : 'text-[#57534E] group-hover:text-[var(--accent-text)] dark:text-[#A8A29E]'
                  }`}
                >
                  {hasAudio &&
                    (isActiveLine && isPlaying ? (
                      <Pause
                        className="h-3 w-3 shrink-0 text-[var(--accent-text)]"
                        aria-hidden="true"
                      />
                    ) : (
                      <Play
                        className={`h-3 w-3 shrink-0 transition-opacity ${
                          isActiveLine
                            ? 'text-[var(--accent-text)] opacity-100'
                            : 'opacity-45 group-hover:text-[var(--accent-text)] group-hover:opacity-100'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  <span dir="ltr">{entry.time}</span>
                </button>

                <p
                  onClick={() => handlePlayTranscriptEntry(entry)}
                  title={hasAudio ? `לחץ להשמעה מדקה ${entry.time}` : undefined}
                  className={`min-w-0 flex-1 text-[#1C1917] dark:text-[#ECE8DF] ${
                    hasAudio ? 'cursor-pointer' : ''
                  } ${FONT_SIZE_CLASSES[fontSize]}`}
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
                        ? 'text-[var(--accent-text)] opacity-100'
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
                    className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-[#57534E] transition-colors hover:bg-[#E9E4D9] hover:text-[var(--accent-text)] dark:text-[#A8A29E] dark:hover:bg-[#252A34]"
                  >
                    <NotebookPen className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(entry)}
                    aria-label="העתק ציטוט"
                    title="העתק ציטוט"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-[#57534E] transition-colors hover:bg-[#E9E4D9] hover:text-[var(--accent-text)] dark:text-[#A8A29E] dark:hover:bg-[#252A34]"
                  >
                    {copiedId === entry.id ? (
                      <Check className="h-3.5 w-3.5 text-[var(--accent-text)]" />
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
