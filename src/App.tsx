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
import { PWAInstallButton } from './components/PWAInstallButton';
import { CHAPTERS, SOURCES } from './data/shiurContent';
import {
  TRANSCRIPT_ENTRIES,
  TranscriptEntry,
  parseTimeToSeconds,
} from './data/transcriptData';
import { SHIUR_SLIDES } from './data/slidesData';
import { BookmarkItem, StudyNote, StudyState } from './types';

const STORAGE_KEY = 'shiur-shoresh-hageula-v1';
const SESSION_STORAGE_KEY = 'shiur-shoresh-hageula-session-v1';
const SHIUR_AUDIO_URL = `${import.meta.env.BASE_URL}audio/shiur.mp3`;
const SHIUR_AUDIO_LABEL = '389 שמות תשנ״ה — כמעשה ארץ מצרים אשר ישבתם בה';
const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2, 2.25];

interface SavedSession {
  viewMode: TranscriptViewMode;
  activeSlideIndex: number;
  syncWithAudio: boolean;
  currentTime: number;
  wasPlaying: boolean;
  playbackRate: number;
  autoScroll: boolean;
}

const DEFAULT_SESSION: SavedSession = {
  viewMode: 'lines',
  activeSlideIndex: 0,
  syncWithAudio: true,
  currentTime: 0,
  wasPlaying: false,
  playbackRate: 1,
  autoScroll: true,
};

function loadInitialSession(): SavedSession {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return DEFAULT_SESSION;
    const parsed = JSON.parse(raw) as Partial<SavedSession>;
    const viewMode: TranscriptViewMode =
      parsed.viewMode === 'lines' || parsed.viewMode === 'prose' || parsed.viewMode === 'slides'
        ? parsed.viewMode
        : 'lines';
    const rawSlideIdx =
      typeof parsed.activeSlideIndex === 'number' && Number.isFinite(parsed.activeSlideIndex)
        ? Math.floor(parsed.activeSlideIndex)
        : 0;
    const activeSlideIndex = Math.max(0, Math.min(SHIUR_SLIDES.length - 1, rawSlideIdx));
    const currentTime =
      typeof parsed.currentTime === 'number' &&
      Number.isFinite(parsed.currentTime) &&
      parsed.currentTime >= 0
        ? parsed.currentTime
        : 0;
    const playbackRate =
      typeof parsed.playbackRate === 'number' && PLAYBACK_SPEEDS.includes(parsed.playbackRate)
        ? parsed.playbackRate
        : 1;
    return {
      viewMode,
      activeSlideIndex,
      syncWithAudio: typeof parsed.syncWithAudio === 'boolean' ? parsed.syncWithAudio : true,
      currentTime,
      wasPlaying: parsed.wasPlaying === true,
      playbackRate,
      autoScroll: typeof parsed.autoScroll === 'boolean' ? parsed.autoScroll : true,
    };
  } catch {
    return DEFAULT_SESSION;
  }
}

function writeSession(session: SavedSession): void {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota errors
  }
}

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
  const initialSessionRef = useRef<SavedSession | null>(null);
  if (!initialSessionRef.current) {
    initialSessionRef.current = loadInitialSession();
  }
  const initialSession = initialSessionRef.current;

  const [state, setState] = useState<StudyState>(loadInitialState);
  const [activeChapterId, setActiveChapterId] = useState<number>(1);
  const [notebookOpen, setNotebookOpen] = useState(false);
  const [targetTime, setTargetTime] = useState<string | null>(null);
  const [transcriptViewMode, setTranscriptViewMode] = useState<TranscriptViewMode>(
    initialSession.viewMode
  );
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(initialSession.activeSlideIndex);
  const [syncWithAudio, setSyncWithAudio] = useState<boolean>(initialSession.syncWithAudio);
  const [slideLaunchRequest, setSlideLaunchRequest] = useState<{
    mode: 'fullscreen' | 'overview';
    id: number;
  } | null>(null);
  const [draftNote, setDraftNote] = useState<{
    title: string;
    body: string;
    timeRef?: string;
  } | null>(null);

  // Synced audio streaming state (restored from localStorage)
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialSession.currentTime);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(initialSession.playbackRate);
  const [autoScroll, setAutoScroll] = useState(initialSession.autoScroll);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioRefEl, setAudioRefEl] = useState<HTMLAudioElement | null>(null);
  const [pendingSeek, setPendingSeek] = useState<number | null>(
    initialSession.currentTime > 0 ? initialSession.currentTime : null
  );
  const pendingSeekShouldPlayRef = useRef(initialSession.wasPlaying);
  const latestSessionRef = useRef<SavedSession>(initialSession);
  const lastSavedTimeRef = useRef<number>(initialSession.currentTime);

  const persistSession = useCallback((patch: Partial<SavedSession>) => {
    const next: SavedSession = { ...latestSessionRef.current, ...patch };
    latestSessionRef.current = next;
    if (typeof patch.currentTime === 'number') {
      lastSavedTimeRef.current = patch.currentTime;
    }
    writeSession(next);
  }, []);

  // Persist study state to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [state]);

  // Persist view mode, slide index, sync toggle, playback speed, and auto-scroll immediately
  useEffect(() => {
    persistSession({
      viewMode: transcriptViewMode,
      activeSlideIndex,
      syncWithAudio,
      playbackRate,
      autoScroll,
    });
  }, [transcriptViewMode, activeSlideIndex, syncWithAudio, playbackRate, autoScroll, persistSession]);

  // Flush exact audio timestamp before page unload or backgrounding
  useEffect(() => {
    const flushSession = () => {
      const exactTime =
        pendingSeek !== null
          ? pendingSeek
          : audioRefEl && audioRefEl.readyState >= 1
            ? audioRefEl.currentTime
            : latestSessionRef.current.currentTime;
      persistSession({ currentTime: Math.max(0, exactTime) });
    };
    window.addEventListener('pagehide', flushSession);
    window.addEventListener('beforeunload', flushSession);
    return () => {
      window.removeEventListener('pagehide', flushSession);
      window.removeEventListener('beforeunload', flushSession);
    };
  }, [audioRefEl, pendingSeek, persistSession]);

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

  // Apply queued seek (and silent resume if previously playing) once audio metadata finishes loading
  useEffect(() => {
    if (!audioRefEl || pendingSeek === null) return;
    if (audioRefEl.readyState >= 1) {
      const maxDur = Number.isFinite(audioRefEl.duration) && audioRefEl.duration > 0 ? audioRefEl.duration : pendingSeek;
      const clamped = Math.max(0, Math.min(maxDur, pendingSeek));
      audioRefEl.currentTime = clamped;
      setCurrentTime(clamped);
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
      persistSession({ currentTime: clamped, wasPlaying: true });
      if (audioRefEl.readyState >= 1) {
        audioRefEl.currentTime = clamped;
        setCurrentTime(clamped);
        setPendingSeek(null);
        audioRefEl.play().catch(() => {
          setAudioError('לא ניתן להתחיל השמעה אוטומטית — לחץ על כפתור הניגון.');
        });
      } else {
        pendingSeekShouldPlayRef.current = true;
        setPendingSeek(clamped);
        setCurrentTime(clamped);
        setIsBuffering(true);
        audioRefEl.load();
      }
    },
    [audioRefEl, persistSession]
  );

  const handleTogglePlay = useCallback(() => {
    if (!audioRefEl) return;
    setAudioError(null);
    if (audioRefEl.paused) {
      if (pendingSeek !== null) {
        pendingSeekShouldPlayRef.current = true;
        if (audioRefEl.readyState >= 1) {
          audioRefEl.currentTime = pendingSeek;
          setCurrentTime(pendingSeek);
          setPendingSeek(null);
        }
      }
      audioRefEl.play().catch(() => {
        setAudioError('לא ניתן להפעיל את ההקלטה כרגע. נסה לרענן את העמוד.');
      });
    } else {
      pendingSeekShouldPlayRef.current = false;
      audioRefEl.pause();
    }
  }, [audioRefEl, pendingSeek]);

  const handleSeek = useCallback(
    (seconds: number) => {
      if (!audioRefEl) return;
      const clamped = Math.max(0, Math.min(duration > 0 ? duration : seconds, seconds));
      persistSession({ currentTime: clamped });
      if (audioRefEl.readyState >= 1) {
        audioRefEl.currentTime = clamped;
        setCurrentTime(clamped);
        setPendingSeek(null);
      } else {
        pendingSeekShouldPlayRef.current = false;
        setPendingSeek(clamped);
        setCurrentTime(clamped);
        audioRefEl.load();
      }
    },
    [audioRefEl, duration, persistSession]
  );

  const handleSkip = useCallback(
    (delta: number) => {
      if (!audioRefEl) return;
      const baseTime =
        pendingSeek !== null
          ? pendingSeek
          : audioRefEl.readyState >= 1
            ? audioRefEl.currentTime
            : currentTime;
      const next = Math.max(0, Math.min(duration > 0 ? duration : Infinity, baseTime + delta));
      persistSession({ currentTime: next });
      if (audioRefEl.readyState >= 1) {
        audioRefEl.currentTime = next;
        setCurrentTime(next);
        setPendingSeek(null);
      } else {
        pendingSeekShouldPlayRef.current = false;
        setPendingSeek(next);
        setCurrentTime(next);
        audioRefEl.load();
      }
    },
    [audioRefEl, duration, currentTime, pendingSeek, persistSession]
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
        theme={state.theme}
        onToggleTheme={handleToggleTheme}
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
          onTogglePause={() => {
            pendingSeekShouldPlayRef.current = false;
            audioRefEl?.pause();
          }}
          activeSlideIndex={activeSlideIndex}
          onSelectSlideIndex={setActiveSlideIndex}
          syncWithAudio={syncWithAudio}
          onChangeSyncWithAudio={setSyncWithAudio}
          slideLaunchRequest={slideLaunchRequest}
          onClearSlideLaunchRequest={handleClearSlideLaunchRequest}
        />
      </main>

      {/* Hidden HTML5 streaming audio element */}
      <audio
        ref={setAudioRefEl}
        src={SHIUR_AUDIO_URL}
        preload="metadata"
        onPlay={(e) => {
          setIsPlaying(true);
          const t = pendingSeek !== null ? pendingSeek : e.currentTarget.currentTime;
          persistSession({ wasPlaying: true, currentTime: Math.max(0, t) });
        }}
        onPlaying={() => {
          setIsPlaying(true);
          setIsBuffering(false);
          setAudioError(null);
        }}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onPause={(e) => {
          setIsPlaying(false);
          setIsBuffering(false);
          const t = pendingSeek !== null ? pendingSeek : e.currentTarget.currentTime;
          persistSession({ wasPlaying: false, currentTime: Math.max(0, t) });
        }}
        onEnded={(e) => {
          setIsPlaying(false);
          setIsBuffering(false);
          persistSession({ wasPlaying: false, currentTime: Math.max(0, e.currentTarget.currentTime) });
        }}
        onTimeUpdate={(e) => {
          if (pendingSeek !== null) return;
          const t = e.currentTarget.currentTime;
          setCurrentTime(t);
          if (Math.abs(t - lastSavedTimeRef.current) >= 1.5) {
            persistSession({ currentTime: t });
          }
        }}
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
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <PWAInstallButton variant="footer" />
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
