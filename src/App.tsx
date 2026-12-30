/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PolaritiesSection } from './components/PolaritiesSection';
import { ChaptersSection } from './components/ChaptersSection';
import { SourcesSection } from './components/SourcesSection';
import { TranscriptSection, TranscriptViewMode } from './components/TranscriptSection';
import { NotebookDrawer } from './components/NotebookDrawer';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { CHAPTERS, SOURCES } from './data/shiurContent';
import {
  TRANSCRIPT_ENTRIES,
  TranscriptEntry,
  parseTimeToSeconds,
} from './data/transcriptData';
import { BookmarkItem, StudyNote, StudyState } from './types';

const STORAGE_KEY = 'shiur-shoresh-hageula-v1';
const SHIUR_AUDIO_URL = `${import.meta.env.BASE_URL}audio/shiur.mp3`;
const SHIUR_AUDIO_LABEL = '389 שמות תשנ״ה — כמעשה ארץ מצרים אשר ישבתם בה';
const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 2];

function findActiveEntryId(seconds: number): string | null {
  if (TRANSCRIPT_ENTRIES.length === 0) return null;
  let lo = 0;
  let hi = TRANSCRIPT_ENTRIES.length - 1;
  let candidate = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (TRANSCRIPT_ENTRIES[mid].seconds <= seconds + 0.25) {
      candidate = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return candidate >= 0 ? TRANSCRIPT_ENTRIES[candidate].id : TRANSCRIPT_ENTRIES[0].id;
}

const DEFAULT_STATE: StudyState = {
  completedChapters: [],
  bookmarks: [],
  notes: [],
  fontSize: 'base',
  theme: 'light',
};

function loadInitialState(): StudyState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    return {
      completedChapters: Array.isArray(parsed.completedChapters) ? parsed.completedChapters : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      fontSize:
        parsed.fontSize === 'sm' ||
        parsed.fontSize === 'base' ||
        parsed.fontSize === 'lg' ||
        parsed.fontSize === 'xl'
          ? parsed.fontSize
          : 'base',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<StudyState>(loadInitialState);
  const [activeChapterId, setActiveChapterId] = useState<number>(1);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [targetTime, setTargetTime] = useState<string | null>(null);
  const [transcriptViewMode, setTranscriptViewMode] = useState<TranscriptViewMode>('lines');
  const [slideLaunchRequest, setSlideLaunchRequest] = useState<{
    mode: 'fullscreen' | 'overview';
    id: number;
  } | null>(null);
  const [draftNote, setDraftNote] = useState<{
    title: string;
    body: string;
    timeRef?: string;
  } | null>(null);

  // Synced audio streaming state (same-origin Range streaming from Google Drive)
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [autoScroll, setAutoScroll] = useState(true);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioRefEl, setAudioRefEl] = useState<HTMLAudioElement | null>(null);
  const [pendingSeek, setPendingSeek] = useState<number | null>(null);
  const pendingSeekShouldPlayRef = useRef(true);

  // Persist study state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Sync playback rate
  useEffect(() => {
    if (audioRefEl) {
      audioRefEl.playbackRate = playbackRate;
    }
  }, [audioRefEl, playbackRate]);

  // Apply queued seek once audio metadata finishes loading
  useEffect(() => {
    if (!audioRefEl || pendingSeek === null) return;
    if (audioRefEl.readyState >= 1) {
      audioRefEl.currentTime = pendingSeek;
      setCurrentTime(pendingSeek);
      if (pendingSeekShouldPlayRef.current) {
        audioRefEl.play().catch(() => {});
      }
      setPendingSeek(null);
    }
  }, [audioRefEl, pendingSeek, duration]);

  // Track active chapter while scrolling
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY + 200;
      for (let i = CHAPTERS.length - 1; i >= 0; i--) {
        const el = document.getElementById(`chapter-${CHAPTERS[i].id}`);
        if (el && el.offsetTop <= scrollY) {
          setActiveChapterId(CHAPTERS[i].id);
          return;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleToggleChapterComplete = useCallback((chapterId: number) => {
    setState((prev) => {
      const exists = prev.completedChapters.includes(chapterId);
      return {
        ...prev,
        completedChapters: exists
          ? prev.completedChapters.filter((id) => id !== chapterId)
          : [...prev.completedChapters, chapterId],
      };
    });
  }, []);

  const handleToggleBookmark = useCallback((entry: TranscriptEntry) => {
    setState((prev) => {
      const exists = prev.bookmarks.some((b) => b.id === entry.id);
      if (exists) {
        return {
          ...prev,
          bookmarks: prev.bookmarks.filter((b) => b.id !== entry.id),
        };
      }
      const nextBookmark: BookmarkItem = {
        id: entry.id,
        time: entry.time,
        text: entry.text,
        chapterId: entry.chapterId,
        createdAt: Date.now(),
      };
      return {
        ...prev,
        bookmarks: [nextBookmark, ...prev.bookmarks],
      };
    });
  }, []);

  const handleRemoveBookmark = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.filter((b) => b.id !== id),
    }));
  }, []);

  const handleSaveNote = useCallback(
    (noteInput: { id?: string; title: string; body: string; timeRef?: string }) => {
      const now = Date.now();
      setState((prev) => {
        if (noteInput.id) {
          return {
            ...prev,
            notes: prev.notes.map((n) =>
              n.id === noteInput.id
                ? {
                    ...n,
                    title: noteInput.title,
                    body: noteInput.body,
                    timeRef: noteInput.timeRef,
                    updatedAt: now,
                  }
                : n
            ),
          };
        }
        const nextNote: StudyNote = {
          id: `note-${now}-${Math.random().toString(36).slice(2, 7)}`,
          title: noteInput.title,
          body: noteInput.body,
          timeRef: noteInput.timeRef,
          createdAt: now,
          updatedAt: now,
        };
        return {
          ...prev,
          notes: [nextNote, ...prev.notes],
        };
      });
    },
    []
  );

  const handleDeleteNote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      notes: prev.notes.filter((n) => n.id !== id),
    }));
  }, []);

  const seekAndPlay = useCallback(
    (seconds: number) => {
      if (!audioRefEl) return;
      setAudioError(null);
      const clamped = Math.max(0, seconds);
      if (audioRefEl.readyState >= 1) {
        audioRefEl.currentTime = clamped;
        setCurrentTime(clamped);
        audioRefEl.play().catch(() => {
          setAudioError('לא ניתן להתחיל השמעה אוטומטית — לחץ על כפתור הניגון.');
        });
      } else {
        pendingSeekShouldPlayRef.current = true;
        setPendingSeek(clamped);
        setIsBuffering(true);
        audioRefEl.load();
      }
    },
    [audioRefEl]
  );

  const handleTogglePlay = useCallback(() => {
    if (!audioRefEl) return;
    setAudioError(null);
    if (audioRefEl.paused) {
      audioRefEl.play().catch(() => {
        setAudioError('לא ניתן להפעיל את ההקלטה כרגע. נסה לרענן את העמוד.');
      });
    } else {
      audioRefEl.pause();
    }
  }, [audioRefEl]);

  const handleSeek = useCallback(
    (seconds: number) => {
      if (!audioRefEl) return;
      const clamped = Math.max(0, Math.min(duration > 0 ? duration : seconds, seconds));
      if (audioRefEl.readyState >= 1) {
        audioRefEl.currentTime = clamped;
        setCurrentTime(clamped);
      } else {
        pendingSeekShouldPlayRef.current = false;
        setPendingSeek(clamped);
        setCurrentTime(clamped);
        audioRefEl.load();
      }
    },
    [audioRefEl, duration]
  );

  const handleSkip = useCallback(
    (delta: number) => {
      if (!audioRefEl) return;
      const next = Math.max(0, Math.min(duration || Infinity, audioRefEl.currentTime + delta));
      audioRefEl.currentTime = next;
      setCurrentTime(next);
    },
    [audioRefEl, duration]
  );

  const handleCycleSpeed = useCallback(() => {
    setPlaybackRate((prev) => {
      const idx = PLAYBACK_SPEEDS.indexOf(prev);
      return PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
    });
  }, []);

  const handlePlayEntry = useCallback(
    (entry: TranscriptEntry) => {
      const isSameActive = findActiveEntryId(currentTime) === entry.id;
      if (isSameActive && isPlaying) {
        audioRefEl?.pause();
      } else {
        seekAndPlay(entry.seconds);
      }
    },
    [currentTime, isPlaying, audioRefEl, seekAndPlay]
  );

  const handleJumpToTime = useCallback(
    (time: string) => {
      setTargetTime(time);
      const section = document.getElementById('transcript');
      if (section && !section.contains(document.activeElement)) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      seekAndPlay(parseTimeToSeconds(time));
    },
    [seekAndPlay]
  );

  const handleOpenSlides = useCallback(() => {
    setSlideLaunchRequest(null);
    setTranscriptViewMode('slides');
    document.getElementById('transcript')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleOpenSlidesFullscreen = useCallback(() => {
    setTranscriptViewMode('slides');
    setSlideLaunchRequest({ mode: 'fullscreen', id: Date.now() });
  }, []);

  const handleOpenSlidesOverview = useCallback(() => {
    setTranscriptViewMode('slides');
    setSlideLaunchRequest({ mode: 'overview', id: Date.now() });
    document.getElementById('transcript')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleClearSlideLaunchRequest = useCallback(() => {
    setSlideLaunchRequest(null);
  }, []);

  const handleQuickNote = useCallback(
    (time: string, defaultTitle: string, excerpt?: string) => {
      setDraftNote({
        title: defaultTitle,
        body: excerpt ? `״${excerpt}״\n\n` : '',
        timeRef: time,
      });
      setNotebookOpen(true);
    },
    []
  );

  const handleToggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const handleChangeFontSize = useCallback((fontSize: StudyState['fontSize']) => {
    setState((prev) => ({ ...prev, fontSize }));
  }, []);

  const handleClearTargetTime = useCallback(() => setTargetTime(null), []);
  const handleClearDraft = useCallback(() => setDraftNote(null), []);

  const notebookCount = state.bookmarks.length + state.notes.length;
  const activeEntryId = findActiveEntryId(currentTime);
  const activeEntryText = activeEntryId
    ? TRANSCRIPT_ENTRIES.find((e) => e.id === activeEntryId)?.text ?? null
    : null;

  return (
    <div className="min-h-screen bg-[#F8F6F1] pb-[64px] text-[#1C1917] transition-colors dark:bg-[#111317] dark:text-[#EFEBE3]">
      <Header
        notebookCount={notebookCount}
        onOpenNotebook={() => setNotebookOpen(true)}
        onOpenSlides={handleOpenSlides}
        onOpenSlidesFullscreen={handleOpenSlidesFullscreen}
        onOpenSlidesOverview={handleOpenSlidesOverview}
      />

      <main>
        <HeroSection
          completedCount={state.completedChapters.length}
          totalChapters={CHAPTERS.length}
          totalSources={SOURCES.length}
          onJumpToTranscript={() => {
            document.getElementById('transcript')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onOpenSlides={handleOpenSlides}
          onOpenSlidesFullscreen={handleOpenSlidesFullscreen}
          onOpenSlidesOverview={handleOpenSlidesOverview}
        />

        <PolaritiesSection onJumpToTime={handleJumpToTime} />

        <ChaptersSection
          completedChapters={state.completedChapters}
          activeChapterId={activeChapterId}
          onSelectChapter={setActiveChapterId}
          onToggleComplete={handleToggleChapterComplete}
          onJumpToTime={handleJumpToTime}
          onQuickNote={handleQuickNote}
        />

        <SourcesSection onJumpToTime={handleJumpToTime} />

        <TranscriptSection
          bookmarks={state.bookmarks}
          onToggleBookmark={handleToggleBookmark}
          onQuickNote={handleQuickNote}
          fontSize={state.fontSize}
          onChangeFontSize={handleChangeFontSize}
          theme={state.theme}
          onToggleTheme={handleToggleTheme}
          targetTime={targetTime}
          onClearTargetTime={handleClearTargetTime}
          isPlaying={isPlaying}
          activeEntryId={activeEntryId}
          autoScroll={autoScroll}
          onPlayEntry={handlePlayEntry}
          viewMode={transcriptViewMode}
          onChangeViewMode={setTranscriptViewMode}
          currentTime={currentTime}
          isBuffering={isBuffering}
          duration={duration}
          playbackRate={playbackRate}
          onTogglePlay={handleTogglePlay}
          onSeek={handleSeek}
          onSkip={handleSkip}
          onCycleSpeed={handleCycleSpeed}
          onPlaySeconds={seekAndPlay}
          onTogglePause={() => audioRefEl?.pause()}
          slideLaunchRequest={slideLaunchRequest}
          onClearSlideLaunchRequest={handleClearSlideLaunchRequest}
        />
      </main>

      {/* Hidden HTML5 streaming audio element */}
      <audio
        ref={setAudioRefEl}
        src={SHIUR_AUDIO_URL}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPlaying={() => {
          setIsPlaying(true);
          setIsBuffering(false);
          setAudioError(null);
        }}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onPause={() => {
          setIsPlaying(false);
          setIsBuffering(false);
        }}
        onEnded={() => {
          setIsPlaying(false);
          setIsBuffering(false);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          setIsBuffering(false);
          e.currentTarget.playbackRate = playbackRate;
        }}
        onError={() => {
          setIsPlaying(false);
          setIsBuffering(false);
          setAudioError('שגיאה בטעינת קובץ השמע. נסה לרענן את העמוד.');
        }}
      />

      <footer className="border-t border-[#D9D2C4] bg-[#F2EFE8] py-10 dark:border-[#2A2E37] dark:bg-[#161920]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 text-xs text-[#57534E] sm:flex-row sm:items-center lg:px-10 dark:text-[#A8A29E]">
          <div>
            <span className="font-editorial text-sm font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
              שורש הגאולה
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>מהדורת לימוד לשיעורו של הגאון ר׳ משה שפירא זצ״ל</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#top" className="hover:text-[#1E3A8A] dark:hover:text-[#93C5FD]">
              חזרה לראש הדף
            </a>
            <button
              type="button"
              onClick={() => setNotebookOpen(true)}
              className="hover:text-[#1E3A8A] dark:hover:text-[#93C5FD]"
            >
              מחברת לימוד
            </button>
          </div>
        </div>
      </footer>

      <NotebookDrawer
        isOpen={notebookOpen}
        onClose={() => setNotebookOpen(false)}
        completedChapters={state.completedChapters}
        bookmarks={state.bookmarks}
        notes={state.notes}
        theme={state.theme}
        onToggleTheme={handleToggleTheme}
        onRemoveBookmark={handleRemoveBookmark}
        onSaveNote={handleSaveNote}
        onDeleteNote={handleDeleteNote}
        onJumpToTime={handleJumpToTime}
        draftNote={draftNote}
        onClearDraft={handleClearDraft}
      />

      <AudioPlayerBar
        label={SHIUR_AUDIO_LABEL}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        currentTime={currentTime}
        duration={duration}
        playbackRate={playbackRate}
        autoScroll={autoScroll}
        activeText={activeEntryText}
        errorMessage={audioError}
        onTogglePlay={handleTogglePlay}
        onSeek={handleSeek}
        onSkip={handleSkip}
        onCycleSpeed={handleCycleSpeed}
        onToggleAutoScroll={() => setAutoScroll((prev) => !prev)}
      />
    </div>
  );
}
