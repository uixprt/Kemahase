import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  LayoutGrid,
  Loader2,
  Maximize2,
  Minimize2,
  NotebookPen,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { SHIUR_SLIDES, findSlideForSeconds } from '../data/slidesData';
import { TRANSCRIPT_ENTRIES, TranscriptEntry } from '../data/transcriptData';
import { BookmarkItem } from '../types';
import { SlideCanvas } from './SlideCanvas';

interface SlideDeckPanelProps {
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

function formatClock(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00';
  const rounded = Math.floor(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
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
  syncWithAudio,
  onChangeSyncWithAudio,
  currentTime,
  isBuffering,
  duration,
  playbackRate,
  isPlaying,
  activeEntryId,
  bookmarks,
  fontSize,
  onPlayEntry,
  onPlaySeconds,
  onTogglePlay,
  onTogglePause,
  onSeek,
  onSkip,
  onCycleSpeed,
  onToggleBookmark,
  onQuickNote,
  slideLaunchRequest,
  onClearSlideLaunchRequest,
}: SlideDeckPanelProps) {
  const [showOverview, setShowOverview] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fallbackFullscreen, setFallbackFullscreen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const overviewScrollRef = useRef<HTMLDivElement | null>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);
  const ignoreAudioSyncUntilRef = useRef<number>(0);
  const prevCurrentTimeRef = useRef<number>(currentTime);

  const safeIndex = Math.max(0, Math.min(SHIUR_SLIDES.length - 1, activeSlideIndex));
  const slide = SHIUR_SLIDES[safeIndex];
  const nextSlide = safeIndex < SHIUR_SLIDES.length - 1 ? SHIUR_SLIDES[safeIndex + 1] : null;
  const bookmarkedIds = useMemo(() => new Set(bookmarks.map((b) => b.id)), [bookmarks]);

  const currentAudioSlide = useMemo(() => findSlideForSeconds(currentTime), [currentTime]);
  const isPlayingThisSlide = isPlaying && currentAudioSlide.id === slide.id;
  const activeTranscriptWindow = useMemo(() => {
    if (!activeEntryId) return [];
    const idx = TRANSCRIPT_ENTRIES.findIndex((e) => e.id === activeEntryId);
    if (idx < 0) return [];
    const start = Math.max(0, idx - 2);
    const end = Math.min(TRANSCRIPT_ENTRIES.length, idx + 3);
    return TRANSCRIPT_ENTRIES.slice(start, end).map((entry) => ({
      entry,
      isActive: entry.id === activeEntryId,
    }));
  }, [activeEntryId]);

  const goToSlide = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(SHIUR_SLIDES.length - 1, idx));
      const targetSlide = SHIUR_SLIDES[clamped];
      onSelectSlideIndex(clamped);

      if (syncWithAudio) {
        ignoreAudioSyncUntilRef.current = Date.now() + 900;
        prevCurrentTimeRef.current = targetSlide.seconds;
        if (isPlaying) {
          onPlaySeconds(targetSlide.seconds);
        } else {
          onSeek(targetSlide.seconds);
        }
      }
    },
    [onSelectSlideIndex, syncWithAudio, isPlaying, onPlaySeconds, onSeek]
  );

  // Sync active slide when audio plays or moves (scrubbing/skipping from either player)
  useEffect(() => {
    const timeChanged = Math.abs(currentTime - prevCurrentTimeRef.current) > 0.05;
    prevCurrentTimeRef.current = currentTime;

    if (!syncWithAudio) return;
    if (Date.now() < ignoreAudioSyncUntilRef.current) return;
    if (!isPlaying && !timeChanged) return;

    const audioIdx = SHIUR_SLIDES.findIndex((s) => s.id === currentAudioSlide.id);
    if (audioIdx >= 0 && audioIdx !== safeIndex) {
      onSelectSlideIndex(audioIdx);
    }
  }, [syncWithAudio, isPlaying, currentTime, currentAudioSlide.id, safeIndex, onSelectSlideIndex]);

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
  }, [safeIndex, goToSlide, showOverview, fallbackFullscreen]);

  // Center the active slide thumbnail when opening the overview grid (without jumping the outer page)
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
    if (next) {
      ignoreAudioSyncUntilRef.current = 0;
      prevCurrentTimeRef.current = currentTime;
      const audioIdx = SHIUR_SLIDES.findIndex((s) => s.id === currentAudioSlide.id);
      if (audioIdx >= 0 && audioIdx !== safeIndex) {
        onSelectSlideIndex(audioIdx);
      }
    }
  };

  const handleScrub = (seconds: number) => {
    ignoreAudioSyncUntilRef.current = 0;
    prevCurrentTimeRef.current = seconds;
    onSeek(seconds);
    if (syncWithAudio) {
      const target = findSlideForSeconds(seconds);
      const idx = SHIUR_SLIDES.findIndex((s) => s.id === target.id);
      if (idx >= 0 && idx !== safeIndex) {
        onSelectSlideIndex(idx);
      }
    }
  };

  const handleSkipSynced = (delta: number) => {
    ignoreAudioSyncUntilRef.current = 0;
    onSkip(delta);
  };

  const handlePlayTranscriptEntry = (entry: TranscriptEntry) => {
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
      {/* Main Slide Viewer Container (supports native or fallback fullscreen) */}
      <div
        ref={viewerRef}
        className={
          activeFs
            ? 'fixed inset-0 z-50 flex flex-col justify-start overflow-y-auto bg-[#F8F6F1] px-4 py-5 sm:justify-center sm:p-8 dark:bg-[#0E1117]'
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
            שקף {slide.number} מתוך {SHIUR_SLIDES.length}: {slide.title}
          </div>
          {/* Slide Top Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#57534E] dark:text-[#B4B0A8]">
              <span className="font-mono font-semibold tabular-nums text-[#1E3A8A] dark:text-[#93C5FD]">
                שקף {slide.number} / {SHIUR_SLIDES.length}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className="inline-flex items-center gap-1 font-mono tabular-nums [unicode-bidi:isolate]"
                dir="ltr"
              >
                <span>{slide.time}</span>
                <span aria-hidden="true">–</span>
                <span>{slide.endTime}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {!activeFs && (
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
              )}

              <button
                type="button"
                onClick={handleToggleSync}
                aria-pressed={syncWithAudio}
                title="מעבר שקפים אוטומטי לפי התקדמות ההשמעה"
                aria-label="סנכרון אוטומטי עם השמע"
                className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:h-8 dark:focus-visible:outline-[#93C5FD] ${
                  syncWithAudio
                    ? 'border-[#1E3A8A]/70 bg-[#1E3A8A]/[0.08] text-[#1E3A8A] dark:border-[#60A5FA]/70 dark:bg-[#60A5FA]/[0.14] dark:text-[#BFDBFE]'
                    : 'border-[#D9D2C4] text-[#57534E] hover:border-[#1E3A8A] hover:text-[#1E3A8A] dark:border-[#2A2E37] dark:text-[#A8A29E]'
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className={activeFs ? 'inline' : 'hidden sm:inline'}>סנכרון</span>
              </button>

              <button
                type="button"
                onClick={() => setShowOverview((prev) => !prev)}
                aria-expanded={showOverview}
                aria-label={`תצוגת כל ${SHIUR_SLIDES.length} השקפים`}
                title={`כל השקפים (${SHIUR_SLIDES.length})`}
                className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:h-8 dark:focus-visible:outline-[#93C5FD] ${
                  showOverview
                    ? 'border-[#1E3A8A] bg-[#1E3A8A]/[0.08] text-[#1E3A8A] dark:border-[#60A5FA] dark:bg-[#60A5FA]/[0.14] dark:text-[#93C5FD]'
                    : 'border-[#D9D2C4] text-[#57534E] hover:border-[#1E3A8A] hover:text-[#1E3A8A] dark:border-[#2A2E37] dark:text-[#A8A29E]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">כל השקפים ({SHIUR_SLIDES.length})</span>
              </button>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={activeFs ? 'צא ממסך מלא' : 'הצג במסך מלא'}
                title={activeFs ? 'צא ממסך מלא' : 'מסך מלא'}
                className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#D9D2C4] px-2.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:h-8 dark:border-[#2E3442] dark:text-[#D5D0C6] dark:hover:border-[#93C5FD] dark:hover:text-[#F4F0E8] dark:focus-visible:outline-[#93C5FD]"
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
                  כל שקפי השיעור ({SHIUR_SLIDES.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setShowOverview(false)}
                  aria-label="חזרה לשקף הנוכחי"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border border-[#D9D2C4] px-2.5 text-xs font-medium text-[#44403C] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] dark:border-[#2E3442] dark:text-[#D5D0C6] dark:hover:border-[#93C5FD]"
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
                  {SHIUR_SLIDES.map((s, idx) => {
                    const isCurrent = idx === safeIndex;
                    return (
                      <button
                        key={s.id}
                        ref={isCurrent ? activeThumbRef : undefined}
                        type="button"
                        onClick={() => handlePickFromOverview(idx)}
                        className={`group flex cursor-pointer flex-col text-right transition-colors ${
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
              <SlideCanvas slide={slide} totalSlides={SHIUR_SLIDES.length} />

              {/* Active Live Transcript Window: 2 lines before + active line + 2 lines after */}
              {(isPlaying || currentTime > 0) && activeTranscriptWindow.length > 0 && (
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
                          ? 'bg-[#1E3A8A]/[0.07] py-2 dark:bg-[#60A5FA]/[0.12]'
                          : 'py-1.5 hover:bg-[#F3EFE6]/70 dark:hover:bg-[#1B202C]'
                      }`}
                    >
                      <span
                        className={`inline-flex w-[52px] shrink-0 items-center font-mono tabular-nums [unicode-bidi:isolate] ${
                          isActive
                            ? 'text-xs font-semibold text-[#1E3A8A] dark:text-[#93C5FD]'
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
                            ? 'bg-[#1E3A8A]/45 dark:bg-[#93C5FD]/45'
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

              {/* Bottom Navigation Bar + Refined Slide Timeline Rail */}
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
                    onClick={() => goToSlide(idx)}
                    title={`שקף ${s.number}: ${s.title}`}
                    aria-label={`שקף ${s.number}: ${s.title}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={`h-2 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E3A8A] sm:h-1.5 dark:focus-visible:outline-[#93C5FD] ${
                      isCurrent
                        ? 'bg-[#1E3A8A] dark:bg-[#60A5FA]'
                        : isPassed
                          ? 'bg-[#1E3A8A]/40 hover:bg-[#1E3A8A]/70 dark:bg-[#60A5FA]/35 dark:hover:bg-[#60A5FA]/65'
                          : 'bg-[#D9D2C4] hover:bg-[#A8A29E] dark:bg-[#242B38] dark:hover:bg-[#414A5E]'
                    }`}
                  />
                );
              })}
            </div>

            {activeFs ? (
              <div className="flex flex-col gap-2.5 md:grid md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:gap-3">
                {/* Inline Player (full width on phones/tablets; centered between Prev & Next on md+) */}
                <div
                  role="group"
                  aria-label="נגן שמע במסך מלא"
                  dir="ltr"
                  className="flex w-full min-w-0 flex-col gap-2 rounded-sm border border-[#D9D2C4] bg-[#FCFBF8] px-3 py-2.5 md:order-2 md:flex-row md:items-center md:gap-2.5 md:py-2 dark:border-[#282F3D] dark:bg-[#151923]"
                >
                  {/* Progress bar (full row above controls on mobile, inline flex-1 on desktop) */}
                  <div className="flex w-full min-w-0 items-center gap-2 md:order-2 md:flex-1">
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#3F3A36] dark:text-[#D5D0C6]">
                      {formatClock(currentTime)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={duration > 0 ? duration : 1}
                      step={0.5}
                      value={Math.min(currentTime, duration > 0 ? duration : 1)}
                      onChange={(e) => handleScrub(Number(e.target.value))}
                      aria-label="התקדמות השמע"
                      className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[#1E3A8A] dark:accent-[#60A5FA]"
                    />
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-[#78716C] dark:text-[#9CA3AF]">
                      {formatClock(duration)}
                    </span>
                  </div>

                  {/* Transport controls in clean LTR order: Back 10 | Play/Pause | Forward 10 | Speed */}
                  <div className="flex w-full items-center justify-between gap-2 md:order-1 md:w-auto md:justify-start md:gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSkipSynced(-10)}
                        aria-label="אחורה 10 שניות"
                        title="אחורה 10 שניות"
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[#44403C] transition-colors hover:bg-[#EFECE4] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E3A8A] md:h-8 md:w-8 dark:text-[#D5D0C6] dark:hover:bg-[#232936] dark:hover:text-[#93C5FD]"
                      >
                        <RotateCcw className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={onTogglePlay}
                        aria-label={isPlaying ? 'השהה השמעה' : 'נגן השמעה'}
                        title={isPlaying ? 'השהה' : 'נגן'}
                        className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-sm bg-[#1E3A8A] text-white transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] md:h-9 md:w-9 dark:bg-[#2B4EA2] dark:hover:bg-[#3B5FBC]"
                      >
                        {isBuffering ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : isPlaying ? (
                          <Pause className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Play className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSkipSynced(10)}
                        aria-label="קדימה 10 שניות"
                        title="קדימה 10 שניות"
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-[#44403C] transition-colors hover:bg-[#EFECE4] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E3A8A] md:h-8 md:w-8 dark:text-[#D5D0C6] dark:hover:bg-[#232936] dark:hover:text-[#93C5FD]"
                      >
                        <RotateCw className="h-4 w-4 md:h-3.5 md:w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={onCycleSpeed}
                      aria-label={`מהירות השמעה: ${playbackRate}x`}
                      title="שנה מהירות השמעה"
                      className="inline-flex h-8 min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[#D9D2C4] px-2 font-mono text-[11px] font-medium tabular-nums text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E3A8A] md:hidden dark:border-[#2E3442] dark:text-[#F4F0E8] dark:hover:border-[#93C5FD]"
                    >
                      {playbackRate}×
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onCycleSpeed}
                    aria-label={`מהירות השמעה: ${playbackRate}x`}
                    title="שנה מהירות השמעה"
                    className="hidden h-8 min-w-[42px] shrink-0 cursor-pointer items-center justify-center rounded-sm border border-[#D9D2C4] px-1.5 font-mono text-[11px] font-medium tabular-nums text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E3A8A] md:order-3 md:inline-flex dark:border-[#2E3442] dark:text-[#F4F0E8] dark:hover:border-[#93C5FD]"
                  >
                    {playbackRate}×
                  </button>
                </div>

                {/* Prev & Next buttons: opposite edges on mobile, flanking player on md+ */}
                <div className="flex w-full items-center justify-between gap-2 md:contents">
                  <button
                    type="button"
                    onClick={() => goToSlide(safeIndex - 1)}
                    disabled={safeIndex === 0}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-sm border border-[#D9D2C4] bg-white px-4 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] disabled:opacity-40 md:order-1 md:h-11 dark:border-[#2E3442] dark:bg-[#151923] dark:text-[#F4F0E8] dark:hover:border-[#93C5FD] dark:focus-visible:outline-[#93C5FD]"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    <span>השקף הקודם</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => goToSlide(safeIndex + 1)}
                    disabled={safeIndex === SHIUR_SLIDES.length - 1}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-sm border border-[#D9D2C4] bg-white px-4 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] disabled:opacity-40 md:order-3 md:h-11 dark:border-[#2E3442] dark:bg-[#151923] dark:text-[#F4F0E8] dark:hover:border-[#93C5FD] dark:focus-visible:outline-[#93C5FD]"
                  >
                    <span>השקף הבא</span>
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => goToSlide(safeIndex - 1)}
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
                  onClick={() => goToSlide(safeIndex + 1)}
                  disabled={safeIndex === SHIUR_SLIDES.length - 1}
                  className="inline-flex h-10 shrink-0 items-center gap-1 rounded-sm border border-[#D9D2C4] bg-white px-3 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] disabled:opacity-40 sm:h-9 sm:gap-1.5 sm:px-3.5 dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8] dark:hover:border-[#93C5FD] dark:focus-visible:outline-[#93C5FD]"
                >
                  <span>השקף הבא</span>
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
              </div>
            </>
          )}
        </div>
      </div>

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
                  onClick={() => handlePlayTranscriptEntry(entry)}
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
                  onClick={() => handlePlayTranscriptEntry(entry)}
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
