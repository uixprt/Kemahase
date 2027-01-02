/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { ArchivePage } from './components/ArchivePage';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PolaritiesSection } from './components/PolaritiesSection';
import { ChaptersSection } from './components/ChaptersSection';
import { SourcesSection } from './components/SourcesSection';
import { TranscriptSection, TranscriptViewMode } from './components/TranscriptSection';
import { NotebookDrawer } from './components/NotebookDrawer';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { ArticleView } from './components/ArticleView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { getShiurArticle, hasShiurArticle } from './data/articles';
import { DEFAULT_SHIUR_ID, SHIURIM, getShiurById } from './data/shiurim';
import { getPublicSiteBaseUrl } from './data/shiurim/mediaUrl';
import { TranscriptEntry, parseTimeToSeconds } from './data/transcriptData';
import shareMeta from './data/shareMeta.json';
import {
  clearNativeMedia,
  isNativeMediaAvailable,
  subscribeNativeMediaActions,
  updateNativeMediaMetadata,
  updateNativeMediaPlaybackState,
} from './utils/nativeMedia';
import { buildErrorShareText, formatError, reportError } from './utils/errorReporter';
import { checkAndSyncShiurim, loadMergedLocalCatalog } from './utils/shiurStore';
import { getShiurThemeAttr, getShiurThemeColor, syncDynamicShiurThemes } from './utils/shiurTheme';
import { BookmarkItem, ShiurDefinition, StudyNote, StudyState } from './types';

interface ErrorBoundaryProps {
  onGoHome: () => void;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  errorDetail: string;
}

class ShiurErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '', errorDetail: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    const formatted = formatError(error);
    return {
      hasError: true,
      errorMessage: formatted.message,
      errorDetail: formatted.detail || '',
    };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }): void {
    const formatted = formatError(error);
    const detail = [formatted.detail, info?.componentStack].filter(Boolean).join('\n');
    this.setState({ errorMessage: formatted.message, errorDetail: detail });
    reportError('React', formatted.message, detail || undefined);
  }

  render() {
    if (this.state.hasError) {
      const shareText = buildErrorShareText({
        id: 0,
        source: 'React',
        message: this.state.errorMessage || 'Unknown React error',
        detail: this.state.errorDetail || undefined,
        timestamp: new Date().toLocaleTimeString('he-IL', { hour12: false }),
      });

      const handleCopy = () => {
        navigator.clipboard?.writeText(shareText).catch(() => {});
      };

      const handleShare = () => {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          navigator.share({ title: 'שגיאה בשיעור״ם', text: shareText }).catch(handleCopy);
        } else {
          handleCopy();
        }
      };

      return (
        <div
          dir="rtl"
          className="flex min-h-screen flex-col items-center justify-center bg-[#F8F6F1] px-6 py-10 text-center text-[#1C1917] dark:bg-[#111317] dark:text-[#EFEBE3]"
        >
          <h1 className="font-editorial text-2xl font-semibold">לא ניתן לטעון את תצוגת השיעור</h1>
          <p className="mt-2 max-w-sm text-sm text-[#57534E] dark:text-[#A8A29E]">
            אפשר להעתיק או לשתף את פרטי השגיאה כדי שנוכל לתקן אותה מיד.
          </p>
          <pre
            dir="ltr"
            className="mt-4 max-h-48 w-full max-w-lg overflow-auto whitespace-pre-wrap break-all border border-[#D9D2C4] bg-white p-3 text-left font-mono text-[11px] leading-snug text-[#7F1D1D] dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#FCA5A5]"
          >
            {this.state.errorMessage}
            {this.state.errorDetail ? `\n\n${this.state.errorDetail}` : ''}
          </pre>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleShare}
              className="rounded-sm border border-[#B91C1C] bg-[#B91C1C] px-4 py-2 text-sm font-medium text-white"
            >
              שתף שגיאה
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-sm border border-[#D9D2C4] bg-white px-4 py-2 text-sm font-medium text-[#1C1917] dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#EFEBE3]"
            >
              העתק
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '', errorDetail: '' });
                this.props.onGoHome();
              }}
              className="rounded-sm border border-[#1C1917] bg-[#1C1917] px-4 py-2 text-sm font-medium text-[#F8F6F1] dark:border-[#EFEBE3] dark:bg-[#EFEBE3] dark:text-[#111317]"
            >
              חזור לדף הבית
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function setMetaTag(selector: string, content: string) {
  document.querySelector(selector)?.setAttribute('content', content);
}

const LEGACY_STATE_KEY = 'shiur-shoresh-hageula-v1';
const LEGACY_SESSION_KEY = 'shiur-shoresh-hageula-session-v1';
const GLOBAL_PREFS_KEY = 'shiuram-prefs-v1';
const LAST_ROUTE_KEY = 'shiuram-last-route-v1';
const STATE_KEY_PREFIX = 'shiuram-state-v1:';
const SESSION_KEY_PREFIX = 'shiuram-session-v1:';
const PLAYBACK_SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2, 2.25];

const IN_SHIUR_ANCHORS = new Set(['top', 'chapters', 'polarities', 'sources', 'transcript']);

type AppRoute = { kind: 'archive' } | { kind: 'shiur'; shiurId: string; subview?: 'article' };

interface GlobalPrefs {
  theme: 'light' | 'dark';
  fontSize: StudyState['fontSize'];
}

interface SavedSession {
  viewMode: TranscriptViewMode;
  activeSlideIndex: number;
  syncWithAudio: boolean;
  currentTime: number;
  wasPlaying: boolean;
  playbackRate: number;
  autoScroll: boolean;
}

const DEFAULT_PREFS: GlobalPrefs = {
  theme: 'light',
  fontSize: 'base',
};

const DEFAULT_STATE: Omit<StudyState, 'theme' | 'fontSize'> = {
  completedChapters: [],
  bookmarks: [],
  notes: [],
};

const DEFAULT_SESSION: SavedSession = {
  viewMode: 'lines',
  activeSlideIndex: 0,
  syncWithAudio: true,
  currentTime: 0,
  wasPlaying: false,
  playbackRate: 1,
  autoScroll: true,
};

function loadGlobalPrefs(): GlobalPrefs {
  try {
    const raw = window.localStorage.getItem(GLOBAL_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GlobalPrefs>;
      return {
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        fontSize:
          parsed.fontSize === 'sm' ||
          parsed.fontSize === 'base' ||
          parsed.fontSize === 'lg' ||
          parsed.fontSize === 'xl'
            ? parsed.fontSize
            : 'base',
      };
    }
    // Migrate from legacy single-shiur prefs once
    const legacy = window.localStorage.getItem(LEGACY_STATE_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy) as Partial<StudyState>;
      return {
        theme: parsed.theme === 'dark' ? 'dark' : 'light',
        fontSize:
          parsed.fontSize === 'sm' ||
          parsed.fontSize === 'base' ||
          parsed.fontSize === 'lg' ||
          parsed.fontSize === 'xl'
            ? parsed.fontSize
            : 'base',
      };
    }
  } catch {
    // Ignore storage errors
  }
  return DEFAULT_PREFS;
}

function loadShiurState(shiurId: string): Omit<StudyState, 'theme' | 'fontSize'> {
  try {
    const key = `${STATE_KEY_PREFIX}${shiurId}`;
    let raw = window.localStorage.getItem(key);
    if (!raw && shiurId === DEFAULT_SHIUR_ID) {
      raw = window.localStorage.getItem(LEGACY_STATE_KEY);
    }
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<StudyState>;
    return {
      completedChapters: Array.isArray(parsed.completedChapters) ? parsed.completedChapters : [],
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function writeShiurState(shiurId: string, state: Omit<StudyState, 'theme' | 'fontSize'>): void {
  try {
    window.localStorage.setItem(`${STATE_KEY_PREFIX}${shiurId}`, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

function loadShiurSession(shiur: ShiurDefinition): SavedSession {
  try {
    const key = `${SESSION_KEY_PREFIX}${shiur.id}`;
    let raw = window.localStorage.getItem(key);
    if (!raw && shiur.id === DEFAULT_SHIUR_ID) {
      raw = window.localStorage.getItem(LEGACY_SESSION_KEY);
    }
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
    const activeSlideIndex = Math.max(0, Math.min(shiur.slides.length - 1, rawSlideIdx));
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

function writeShiurSession(shiurId: string, session: SavedSession): void {
  try {
    window.localStorage.setItem(`${SESSION_KEY_PREFIX}${shiurId}`, JSON.stringify(session));
  } catch {
    // Ignore quota errors
  }
}

function parseRouteFromSharePath(catalog: ShiurDefinition[] = SHIURIM): AppRoute | null {
  const match = window.location.pathname.match(/^(.*)\/share\/([^/]+)\/?$/);
  if (!match) return null;
  let id: string;
  try {
    id = decodeURIComponent(match[2]);
  } catch {
    return null;
  }
  if (!catalog.some((s) => s.id === id)) return null;
  return { kind: 'shiur', shiurId: id };
}

function parseRouteFromHash(catalog: ShiurDefinition[] = SHIURIM): AppRoute | null {
  const hash = window.location.hash.replace(/^#/, '').trim();
  if (!hash) {
    const fromSharePath = parseRouteFromSharePath(catalog);
    if (fromSharePath) return fromSharePath;
    return { kind: 'archive' };
  }
  if (hash === 'home' || hash === 'archive') {
    return { kind: 'archive' };
  }
  if (hash.startsWith('shiur/')) {
    const rawRest = hash.slice('shiur/'.length).split('?')[0];
    const [rawId, sub] = rawRest.split('/');
    let id = '';
    try {
      id = decodeURIComponent(rawId);
    } catch {
      return null;
    }
    if (catalog.some((s) => s.id === id)) {
      if (sub === 'article') {
        return { kind: 'shiur', shiurId: id, subview: 'article' };
      }
      return { kind: 'shiur', shiurId: id };
    }
  }
  if (IN_SHIUR_ANCHORS.has(hash)) {
    return { kind: 'shiur', shiurId: getLastShiurId(catalog) };
  }
  return null;
}

function getLastShiurId(catalog: ShiurDefinition[] = SHIURIM): string {
  try {
    const saved = window.localStorage.getItem(LAST_ROUTE_KEY);
    if (saved && saved.startsWith('shiur:')) {
      const id = saved.slice('shiur:'.length);
      if (catalog.some((s) => s.id === id)) return id;
    }
  } catch {
    // ignore
  }
  return DEFAULT_SHIUR_ID;
}

function resolveInitialRoute(): AppRoute {
  const fromHash = parseRouteFromHash();
  if (fromHash) return fromHash;
  return { kind: 'archive' };
}

function findActiveEntryId(entries: TranscriptEntry[], seconds: number): string | null {
  if (entries.length === 0) return null;
  let lo = 0;
  let hi = entries.length - 1;
  let candidate = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (entries[mid].seconds <= seconds + 0.25) {
      candidate = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return candidate >= 0 ? entries[candidate].id : entries[0].id;
}

export default function App() {
  const [catalog, setCatalog] = useState<ShiurDefinition[]>(SHIURIM);
  const [isCheckingUpdates, setIsCheckingUpdates] = useState(false);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [prefs, setPrefs] = useState<GlobalPrefs>(loadGlobalPrefs);
  const [route, setRoute] = useState<AppRoute>(resolveInitialRoute);
  const [lastShiurId, setLastShiurId] = useState<string>(() => {
    const init = resolveInitialRoute();
    return init.kind === 'shiur' ? init.shiurId : getLastShiurId();
  });
  const [pendingArchiveJumpTime, setPendingArchiveJumpTime] = useState<string | null>(null);
  const [completedSnapshot, setCompletedSnapshot] = useState<Record<string, number[]>>(() => {
    const map: Record<string, number[]> = {};
    for (const s of SHIURIM) {
      map[s.id] = loadShiurState(s.id).completedChapters;
    }
    return map;
  });

  // Hydrate previously fetched remote shiurim from IndexedDB only (ZERO background network calls)
  useEffect(() => {
    let cancelled = false;
    loadMergedLocalCatalog(SHIURIM)
      .then((merged) => {
        if (cancelled) return;
        setCatalog(merged);
        const map: Record<string, number[]> = {};
        for (const s of merged) {
          map[s.id] = loadShiurState(s.id).completedChapters;
        }
        setCompletedSnapshot(map);
        const fromHash = parseRouteFromHash(merged);
        if (fromHash && fromHash.kind === 'shiur') {
          setRoute(fromHash);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCheckForUpdates = useCallback(async () => {
    if (isCheckingUpdates) return;
    setIsCheckingUpdates(true);
    setUpdateMessage(null);
    try {
      const result = await checkAndSyncShiurim(SHIURIM);
      if (result.addedCount > 0 || result.updatedCount > 0) {
        syncDynamicShiurThemes(result.catalog);
      }
      setCatalog(result.catalog);
      const map: Record<string, number[]> = {};
      for (const s of result.catalog) {
        map[s.id] = loadShiurState(s.id).completedChapters;
      }
      setCompletedSnapshot(map);

      if (result.addedCount > 0 && result.updatedCount > 0) {
        setUpdateMessage(`נוספו ${result.addedCount} ועודכנו ${result.updatedCount} שיעורים`);
      } else if (result.addedCount > 0) {
        setUpdateMessage(
          result.addedCount === 1
            ? 'נוסף שיעור חדש אחד'
            : `נוספו ${result.addedCount} שיעורים חדשים`
        );
      } else if (result.updatedCount > 0) {
        setUpdateMessage(
          result.updatedCount === 1 ? 'עודכן שיעור אחד' : `עודכנו ${result.updatedCount} שיעורים`
        );
      } else {
        setUpdateMessage('הארכיון מעודכן');
      }
    } catch {
      setUpdateMessage('אין חיבור לבדיקת עדכונים');
    } finally {
      setIsCheckingUpdates(false);
    }
  }, [isCheckingUpdates]);

  // Persist global prefs
  useEffect(() => {
    try {
      window.localStorage.setItem(GLOBAL_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  // Sync dynamic CSS accent themes for any feed-supplied or overridden shiur colors
  useEffect(() => {
    syncDynamicShiurThemes(catalog);
  }, [catalog]);

  // Sync Tailwind v4 `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [prefs.theme]);

  // Normalize /share/<id>/ URLs back to the base #shiur/<id> URL if an older SW served index.html there
  useEffect(() => {
    if (route.kind !== 'shiur') return;
    const match = window.location.pathname.match(/^(.*)\/share\/([^/]+)\/?$/);
    if (!match) return;
    const basePrefix = match[1] ? `${match[1]}/` : '/';
    window.history.replaceState(
      null,
      '',
      `${basePrefix}#shiur/${encodeURIComponent(route.shiurId)}`
    );
  }, [route]);

  // Remember the last studied shiur for the homepage "המשך לשיעור האחרון" action
  useEffect(() => {
    if (route.kind !== 'shiur') return;
    try {
      window.localStorage.setItem(LAST_ROUTE_KEY, `shiur:${route.shiurId}`);
    } catch {
      // ignore
    }
    setLastShiurId(route.shiurId);
  }, [route]);

  // Listen for browser back/forward navigation and native Android deep links
  useEffect(() => {
    const syncFromLocation = () => {
      const next = parseRouteFromHash(catalog);
      if (!next) return;
      const rawHash = window.location.hash.replace(/^#/, '');
      if (IN_SHIUR_ANCHORS.has(rawHash) && route.kind === 'shiur' && !route.subview) {
        return;
      }
      // Keep in-article table-of-contents hash anchors without leaving article sub-page
      if (route.kind === 'shiur' && route.subview === 'article' && rawHash.startsWith('art-')) {
        return;
      }
      setRoute(next);
    };
    const handleNativeDeepLink = (ev: Event) => {
      const detail = (ev as CustomEvent<{ hash?: string }>).detail;
      const incoming = typeof detail?.hash === 'string' ? detail.hash.replace(/^#/, '').trim() : '';
      if (!incoming || incoming === 'home' || incoming === 'archive') {
        setRoute({ kind: 'archive' });
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
      if (incoming.startsWith('shiur/')) {
        const [rawId, sub] = incoming.slice('shiur/'.length).split('?')[0].split('/');
        let id = '';
        try {
          id = decodeURIComponent(rawId);
        } catch {
          return;
        }
        if (catalog.some((s) => s.id === id)) {
          setPendingArchiveJumpTime(null);
          setRoute(
            sub === 'article'
              ? { kind: 'shiur', shiurId: id, subview: 'article' }
              : { kind: 'shiur', shiurId: id }
          );
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }
    };
    (window as Window & { __SHIURAM_READY__?: boolean }).__SHIURAM_READY__ = true;
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('shiuram:deeplink', handleNativeDeepLink);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('shiuram:deeplink', handleNativeDeepLink);
    };
  }, [route, catalog]);

  // Update document title, browser/PWA theme-color, status bar, and social meta tags
  useEffect(() => {
    const isDark = prefs.theme === 'dark';
    const siteBaseUrl = getPublicSiteBaseUrl();

    setMetaTag('meta[name="apple-mobile-web-app-status-bar-style"]', isDark ? 'black' : 'default');

    if (route.kind === 'archive') {
      const homeImageUrl = `${siteBaseUrl}${shareMeta.homeImage}`;
      document.title = shareMeta.homeTitle;
      setMetaTag('meta[name="theme-color"]', isDark ? '#111317' : '#F8F6F1');
      setMetaTag('meta[name="description"]', shareMeta.homeDescription);
      setMetaTag('meta[property="og:title"]', shareMeta.homeTitle);
      setMetaTag('meta[property="og:description"]', shareMeta.homeDescription);
      setMetaTag('meta[property="og:image"]', homeImageUrl);
      setMetaTag('meta[name="twitter:title"]', shareMeta.homeTitle);
      setMetaTag('meta[name="twitter:description"]', shareMeta.homeDescription);
      setMetaTag('meta[name="twitter:image"]', homeImageUrl);
      return;
    }

    const shiur = catalog.find((s) => s.id === route.shiurId) ?? getShiurById(route.shiurId);
    if (shiur) {
      const shiurShare = shareMeta.shiurim.find((item) => item.id === shiur.id);
      const title = shiurShare?.title ?? `${shiur.shortTitle} | שיעור״ם — שיעורי הגאון ר׳ משה שפירא זצ״ל`;
      const description = shiurShare?.description ?? shiur.heroSummary;
      const imageUrl = shiurShare
        ? `${siteBaseUrl}${shiurShare.image}`
        : `${siteBaseUrl}${shareMeta.homeImage}`;
      const themeColor = getShiurThemeColor(
        shiur,
        isDark,
        isDark ? shiurShare?.themeColorDark : shiurShare?.themeColorLight
      );

      document.title = title;
      setMetaTag('meta[name="theme-color"]', themeColor);
      setMetaTag('meta[name="description"]', description);
      setMetaTag('meta[property="og:title"]', title);
      setMetaTag('meta[property="og:description"]', description);
      setMetaTag('meta[property="og:image"]', imageUrl);
      setMetaTag('meta[name="twitter:title"]', title);
      setMetaTag('meta[name="twitter:description"]', description);
      setMetaTag('meta[name="twitter:image"]', imageUrl);
    }
  }, [route, prefs.theme, catalog]);

  const handleToggleTheme = useCallback(() => {
    setPrefs((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  }, []);

  const handleChangeFontSize = useCallback((fontSize: StudyState['fontSize']) => {
    setPrefs((prev) => ({ ...prev, fontSize }));
  }, []);

  const handleOpenArchive = useCallback(() => {
    // Refresh completion counts before displaying archive
    const map: Record<string, number[]> = {};
    for (const s of catalog) {
      map[s.id] = loadShiurState(s.id).completedChapters;
    }
    setCompletedSnapshot(map);
    setRoute({ kind: 'archive' });
    if (window.location.hash) {
      window.history.pushState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [catalog]);

  const handleSelectShiur = useCallback((shiurId: string, jumpToTime?: string) => {
    setPendingArchiveJumpTime(jumpToTime ?? null);
    setRoute({ kind: 'shiur', shiurId });
    window.location.hash = `#shiur/${encodeURIComponent(shiurId)}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenArticle = useCallback((shiurId: string) => {
    setRoute({ kind: 'shiur', shiurId, subview: 'article' });
    window.location.hash = `#shiur/${encodeURIComponent(shiurId)}/article`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleBackToStudy = useCallback((shiurId: string, anchor?: string) => {
    setRoute({ kind: 'shiur', shiurId });
    window.location.hash = `#shiur/${encodeURIComponent(shiurId)}`;
    if (anchor) {
      window.setTimeout(() => {
        document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  if (route.kind === 'archive') {
    return (
      <ArchivePage
        shiurim={catalog}
        theme={prefs.theme}
        onToggleTheme={handleToggleTheme}
        activeShiurId={lastShiurId}
        onSelectShiur={handleSelectShiur}
        completedByShiur={completedSnapshot}
        isCheckingUpdates={isCheckingUpdates}
        updateMessage={updateMessage}
        onCheckForUpdates={handleCheckForUpdates}
      />
    );
  }

  const activeShiur =
    catalog.find((s) => s.id === route.shiurId) ??
    getShiurById(DEFAULT_SHIUR_ID) ??
    catalog[0];

  return (
    <ShiurErrorBoundary key={`eb-${activeShiur.id}`} onGoHome={handleOpenArchive}>
      <ShiurStudyView
        key={activeShiur.id}
        shiur={activeShiur}
        subview={route.subview}
        theme={prefs.theme}
        fontSize={prefs.fontSize}
        onToggleTheme={handleToggleTheme}
        onChangeFontSize={handleChangeFontSize}
        onOpenArchive={handleOpenArchive}
        onOpenArticle={() => handleOpenArticle(activeShiur.id)}
        onBackToStudy={(anchor) => handleBackToStudy(activeShiur.id, anchor)}
        initialJumpTime={pendingArchiveJumpTime}
        onClearInitialJumpTime={() => setPendingArchiveJumpTime(null)}
      />
    </ShiurErrorBoundary>
  );
}

interface ShiurStudyViewProps {
  shiur: ShiurDefinition;
  subview?: 'article';
  theme: 'light' | 'dark';
  fontSize: StudyState['fontSize'];
  onToggleTheme: () => void;
  onChangeFontSize: (size: StudyState['fontSize']) => void;
  onOpenArchive: () => void;
  onOpenArticle: () => void;
  onBackToStudy: (anchor?: string) => void;
  initialJumpTime: string | null;
  onClearInitialJumpTime: () => void;
}

function ShiurStudyView({
  shiur,
  subview,
  theme,
  fontSize,
  onToggleTheme,
  onChangeFontSize,
  onOpenArchive,
  onOpenArticle,
  onBackToStudy,
  initialJumpTime,
  onClearInitialJumpTime,
}: ShiurStudyViewProps) {
  const hasAudio = Boolean(shiur.audioUrl);

  const initialSessionRef = useRef<SavedSession | null>(null);
  if (!initialSessionRef.current) {
    initialSessionRef.current = loadShiurSession(shiur);
  }
  const initialSession = initialSessionRef.current;

  const [state, setState] = useState<Omit<StudyState, 'theme' | 'fontSize'>>(() =>
    loadShiurState(shiur.id)
  );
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

  // Synced audio streaming state
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(hasAudio ? initialSession.currentTime : 0);
  const [duration, setDuration] = useState(hasAudio ? 0 : shiur.durationSeconds);
  const [playbackRate, setPlaybackRate] = useState(initialSession.playbackRate);
  const [autoScroll, setAutoScroll] = useState(initialSession.autoScroll);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioRefEl, setAudioRefEl] = useState<HTMLAudioElement | null>(null);
  const [pendingSeek, setPendingSeek] = useState<number | null>(
    hasAudio && initialSession.currentTime > 0 ? initialSession.currentTime : null
  );
  const pendingSeekShouldPlayRef = useRef(hasAudio && initialSession.wasPlaying);
  const latestSessionRef = useRef<SavedSession>(initialSession);
  const lastSavedTimeRef = useRef<number>(initialSession.currentTime);

  const persistSession = useCallback(
    (patch: Partial<SavedSession>) => {
      const next: SavedSession = { ...latestSessionRef.current, ...patch };
      latestSessionRef.current = next;
      if (typeof patch.currentTime === 'number') {
        lastSavedTimeRef.current = patch.currentTime;
      }
      writeShiurSession(shiur.id, next);
    },
    [shiur.id]
  );

  // Persist per-shiur study state
  useEffect(() => {
    writeShiurState(shiur.id, state);
  }, [shiur.id, state]);

  // Persist session UI settings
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
    if (!hasAudio) return;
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
  }, [hasAudio, audioRefEl, pendingSeek, persistSession]);

  // Sync playback rate
  useEffect(() => {
    if (audioRefEl) {
      audioRefEl.playbackRate = playbackRate;
    }
  }, [audioRefEl, playbackRate]);

  // Apply queued seek once audio metadata finishes loading
  useEffect(() => {
    if (!hasAudio || !audioRefEl || pendingSeek === null) return;
    if (audioRefEl.readyState >= 1) {
      const maxDur =
        Number.isFinite(audioRefEl.duration) && audioRefEl.duration > 0
          ? audioRefEl.duration
          : pendingSeek;
      const clamped = Math.max(0, Math.min(maxDur, pendingSeek));
      audioRefEl.currentTime = clamped;
      setCurrentTime(clamped);
      if (pendingSeekShouldPlayRef.current) {
        audioRefEl.play().catch(() => {});
      }
      setPendingSeek(null);
    }
  }, [hasAudio, audioRefEl, pendingSeek, duration]);

  // Jump straight to matching transcript timestamp if coming from Archive search hit
  useEffect(() => {
    if (!initialJumpTime) return;
    setTranscriptViewMode('lines');
    setTargetTime(initialJumpTime);
    const timer = window.setTimeout(() => {
      document.getElementById('transcript')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      onClearInitialJumpTime();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [initialJumpTime, onClearInitialJumpTime]);

  // Track active chapter while scrolling
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY + 200;
      for (let i = shiur.chapters.length - 1; i >= 0; i--) {
        const el = document.getElementById(`chapter-${shiur.chapters[i].id}`);
        if (el && el.offsetTop <= scrollY) {
          setActiveChapterId(shiur.chapters[i].id);
          return;
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [shiur.chapters]);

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
      if (!hasAudio || !audioRefEl) return;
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
    [hasAudio, audioRefEl, persistSession]
  );

  const handleTogglePlay = useCallback(() => {
    if (!hasAudio || !audioRefEl) return;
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
  }, [hasAudio, audioRefEl, pendingSeek]);

  const handleSeek = useCallback(
    (seconds: number) => {
      if (!hasAudio || !audioRefEl) return;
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
    [hasAudio, audioRefEl, duration, persistSession]
  );

  const handleSkip = useCallback(
    (delta: number) => {
      if (!hasAudio || !audioRefEl) return;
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
    [hasAudio, audioRefEl, duration, currentTime, pendingSeek, persistSession]
  );

  const handleCycleSpeed = useCallback(() => {
    setPlaybackRate((prev) => {
      const idx = PLAYBACK_SPEEDS.indexOf(prev);
      return PLAYBACK_SPEEDS[(idx + 1) % PLAYBACK_SPEEDS.length];
    });
  }, []);

  // Keep latest callbacks in a ref so Media Session action handlers register once per shiur
  const mediaHandlersRef = useRef({
    play: () => {},
    pause: () => {},
    seekBackward: (_offset: number) => {},
    seekForward: (_offset: number) => {},
    seekTo: (_seconds: number) => {},
  });
  mediaHandlersRef.current = {
    play: () => {
      if (!hasAudio || !audioRefEl) return;
      if (audioRefEl.paused) handleTogglePlay();
    },
    pause: () => {
      if (!hasAudio || !audioRefEl) return;
      pendingSeekShouldPlayRef.current = false;
      audioRefEl.pause();
    },
    seekBackward: (offset) => handleSkip(-offset),
    seekForward: (offset) => handleSkip(offset),
    seekTo: (seconds) => handleSeek(seconds),
  };

  const nativeSyncRef = useRef<{
    isPlaying: boolean;
    duration: number;
    playbackRate: number;
    lastSentPosition: number;
    lastSentAtMs: number;
    hasStartedOnce: boolean;
  }>({
    isPlaying: false,
    duration: 0,
    playbackRate: 1,
    lastSentPosition: 0,
    lastSentAtMs: 0,
    hasStartedOnce: false,
  });

  // Send shiur title, speaker, and page hero artwork to native Android service or browser MediaSession
  useEffect(() => {
    if (!hasAudio) return;
    const artworkUrl = new URL(shiur.heroImage, window.location.href).href;
    const album = shiur.subtitleMeta ? `שיעור״ם · ${shiur.subtitleMeta}` : 'שיעור״ם';
    const artist = 'הגאון ר׳ משה שפירא זצ״ל';

    if (isNativeMediaAvailable()) {
      const unsubscribe = subscribeNativeMediaActions((data) => {
        if (data.action === 'play') {
          mediaHandlersRef.current.play();
        } else if (data.action === 'pause') {
          mediaHandlersRef.current.pause();
        } else if (data.action === 'seekbackward') {
          mediaHandlersRef.current.seekBackward(data.seekOffset ?? 10);
        } else if (data.action === 'seekforward') {
          mediaHandlersRef.current.seekForward(data.seekOffset ?? 10);
        } else if (
          data.action === 'seekto' &&
          typeof data.seekTime === 'number' &&
          Number.isFinite(data.seekTime)
        ) {
          mediaHandlersRef.current.seekTo(data.seekTime);
        }
      });

      updateNativeMediaMetadata({
        title: shiur.title,
        artist,
        album,
        artworkUrl,
        durationMs: shiur.durationSeconds > 0 ? Math.round(shiur.durationSeconds * 1000) : 0,
      });

      return () => {
        nativeSyncRef.current.hasStartedOnce = false;
        unsubscribe();
        clearNativeMedia();
      };
    }

    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;

    try {
      ms.metadata = new MediaMetadata({
        title: shiur.title,
        artist,
        album,
        artwork: [{ src: artworkUrl, type: 'image/jpeg' }],
      });
    } catch {
      // Ignore MediaMetadata errors on unsupported platforms
    }

    const actions: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', () => mediaHandlersRef.current.play()],
      ['pause', () => mediaHandlersRef.current.pause()],
      ['seekbackward', (details) => mediaHandlersRef.current.seekBackward(details.seekOffset ?? 10)],
      ['seekforward', (details) => mediaHandlersRef.current.seekForward(details.seekOffset ?? 10)],
      [
        'seekto',
        (details) => {
          if (typeof details.seekTime === 'number' && Number.isFinite(details.seekTime)) {
            mediaHandlersRef.current.seekTo(details.seekTime);
          }
        },
      ],
    ];

    for (const [action, handler] of actions) {
      try {
        ms.setActionHandler(action, handler);
      } catch {
        // Unsupported action on this browser
      }
    }

    return () => {
      try {
        ms.metadata = null;
        ms.playbackState = 'none';
      } catch {
        // ignore
      }
      for (const [action] of actions) {
        try {
          ms.setActionHandler(action, null);
        } catch {
          // ignore
        }
      }
    };
  }, [hasAudio, shiur.id, shiur.title, shiur.subtitleMeta, shiur.heroImage, shiur.durationSeconds]);

  // Sync playback state and scrubber position with native Android service or browser MediaSession
  useEffect(() => {
    if (!hasAudio) return;
    const effectiveRate = playbackRate > 0 ? playbackRate : 1;
    const effectiveDuration = duration > 0 && Number.isFinite(duration) ? duration : shiur.durationSeconds;
    const clampedPos =
      effectiveDuration > 0 ? Math.max(0, Math.min(effectiveDuration, currentTime)) : Math.max(0, currentTime);

    if (isNativeMediaAvailable()) {
      if (!isPlaying && !nativeSyncRef.current.hasStartedOnce) {
        return;
      }
      const prev = nativeSyncRef.current;
      const now = Date.now();
      const predictedPos = prev.isPlaying
        ? prev.lastSentPosition + ((now - prev.lastSentAtMs) / 1000) * prev.playbackRate
        : prev.lastSentPosition;
      const shouldPush =
        !prev.hasStartedOnce ||
        prev.isPlaying !== isPlaying ||
        Math.abs(prev.duration - effectiveDuration) > 0.5 ||
        Math.abs(prev.playbackRate - effectiveRate) > 0.01 ||
        Math.abs(predictedPos - clampedPos) > 1.5;

      if (!shouldPush) return;

      nativeSyncRef.current = {
        isPlaying,
        duration: effectiveDuration,
        playbackRate: effectiveRate,
        lastSentPosition: clampedPos,
        lastSentAtMs: now,
        hasStartedOnce: true,
      };

      updateNativeMediaPlaybackState({
        isPlaying,
        positionMs: Math.round(clampedPos * 1000),
        durationMs: effectiveDuration > 0 ? Math.round(effectiveDuration * 1000) : 0,
        playbackRate: effectiveRate,
      });
      return;
    }

    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    try {
      ms.playbackState = isPlaying ? 'playing' : 'paused';
      if (effectiveDuration > 0 && typeof ms.setPositionState === 'function') {
        ms.setPositionState({
          duration: effectiveDuration,
          playbackRate: effectiveRate,
          position: clampedPos,
        });
      }
    } catch {
      // Ignore out-of-range position state updates
    }
  }, [hasAudio, isPlaying, currentTime, duration, playbackRate, shiur.durationSeconds]);

  const handlePlayEntry = useCallback(
    (entry: TranscriptEntry) => {
      if (!hasAudio) return;
      const isSameActive = findActiveEntryId(shiur.transcript, currentTime) === entry.id;
      if (isSameActive && isPlaying) {
        audioRefEl?.pause();
      } else {
        seekAndPlay(entry.seconds);
      }
    },
    [hasAudio, shiur.transcript, currentTime, isPlaying, audioRefEl, seekAndPlay]
  );

  const article = getShiurArticle(shiur.id);
  const isArticleView = subview === 'article' && Boolean(article);

  const handleJumpToTime = useCallback(
    (time: string) => {
      if (isArticleView) {
        if (hasAudio) {
          seekAndPlay(parseTimeToSeconds(time));
        }
        return;
      }
      setTargetTime(time);
      const section = document.getElementById('transcript');
      if (section && !section.contains(document.activeElement)) {
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (hasAudio) {
        seekAndPlay(parseTimeToSeconds(time));
      }
    },
    [isArticleView, hasAudio, seekAndPlay]
  );

  const handleOpenSlides = useCallback(() => {
    setSlideLaunchRequest(null);
    setTranscriptViewMode('slides');
    if (isArticleView) {
      onBackToStudy('transcript');
      return;
    }
    document.getElementById('transcript')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [isArticleView, onBackToStudy]);

  const handleOpenSlidesFullscreen = useCallback(() => {
    setTranscriptViewMode('slides');
    setSlideLaunchRequest({ mode: 'fullscreen', id: Date.now() });
    if (isArticleView) {
      onBackToStudy('transcript');
    }
  }, [isArticleView, onBackToStudy]);

  const handleOpenSlidesOverview = useCallback(() => {
    setTranscriptViewMode('slides');
    setSlideLaunchRequest({ mode: 'overview', id: Date.now() });
    if (isArticleView) {
      onBackToStudy('transcript');
      return;
    }
    document.getElementById('transcript')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [isArticleView, onBackToStudy]);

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

  const handleClearTargetTime = useCallback(() => setTargetTime(null), []);
  const handleClearDraft = useCallback(() => setDraftNote(null), []);

  const notebookCount = state.bookmarks.length + state.notes.length;
  const activeEntryId = hasAudio ? findActiveEntryId(shiur.transcript, currentTime) : null;
  const activeEntryText = activeEntryId
    ? shiur.transcript.find((e) => e.id === activeEntryId)?.text ?? null
    : null;

  return (
    <div
      data-shiur-theme={getShiurThemeAttr(shiur)}
      className="min-h-screen bg-[#F8F6F1] pb-[calc(64px+env(safe-area-inset-bottom))] text-[#1C1917] transition-colors dark:bg-[#111317] dark:text-[#EFEBE3] print:min-h-0 print:bg-white print:pb-0 print:text-black"
    >
      <Header
        notebookCount={notebookCount}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onOpenArchive={onOpenArchive}
        onOpenNotebook={() => setNotebookOpen(true)}
        onOpenSlides={handleOpenSlides}
        onOpenSlidesFullscreen={handleOpenSlidesFullscreen}
        onOpenSlidesOverview={handleOpenSlidesOverview}
        isArticleView={isArticleView}
        onNavigateAnchor={(anchor) => onBackToStudy(anchor)}
      />

      <main>
        {isArticleView && article ? (
          <ArticleView
            shiur={shiur}
            article={article}
            fontSize={fontSize}
            hasAudio={hasAudio}
            isPlaying={isPlaying}
            currentTime={currentTime}
            activeEntryId={activeEntryId}
            onChangeFontSize={onChangeFontSize}
            onBackToStudy={() => onBackToStudy()}
            onPlaySeconds={seekAndPlay}
          />
        ) : (
          <>
            <HeroSection
              shiur={shiur}
              completedCount={state.completedChapters.length}
              onJumpToTranscript={() => {
                document.getElementById('transcript')?.scrollIntoView({ behavior: 'smooth' });
              }}
              onOpenSlides={handleOpenSlides}
              onOpenSlidesFullscreen={handleOpenSlidesFullscreen}
              onOpenSlidesOverview={handleOpenSlidesOverview}
              onOpenArticle={hasShiurArticle(shiur.id) ? onOpenArticle : undefined}
            />

            <PolaritiesSection shiur={shiur} onJumpToTime={handleJumpToTime} />

            <ChaptersSection
              shiur={shiur}
              completedChapters={state.completedChapters}
              activeChapterId={activeChapterId}
              onSelectChapter={setActiveChapterId}
              onToggleComplete={handleToggleChapterComplete}
              onJumpToTime={handleJumpToTime}
              onQuickNote={handleQuickNote}
            />

            <SourcesSection sources={shiur.sources} onJumpToTime={handleJumpToTime} />

            <TranscriptSection
              shiur={shiur}
              hasAudio={hasAudio}
              bookmarks={state.bookmarks}
              onToggleBookmark={handleToggleBookmark}
              onQuickNote={handleQuickNote}
              fontSize={fontSize}
              onChangeFontSize={onChangeFontSize}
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
          </>
        )}
      </main>

      {/* Hidden HTML5 streaming audio element (mounted only when audio exists) */}
      {hasAudio && shiur.audioUrl && (
        <audio
          ref={setAudioRefEl}
          src={shiur.audioUrl}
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
            persistSession({
              wasPlaying: false,
              currentTime: Math.max(0, e.currentTarget.currentTime),
            });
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
          onError={(e) => {
            setIsPlaying(false);
            setIsBuffering(false);
            const mediaErr = e.currentTarget.error;
            const isOpus = /\.opus(\?|$)/i.test(shiur.audioUrl ?? '');
            if (
              mediaErr?.code === MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED &&
              isOpus
            ) {
              setAudioError(
                'הדפדפן אינו תומך בניגון קובץ OPUS זה. נסה לפתוח ב-Chrome / Firefox / Edge או להמיר ל-MP3.'
              );
            } else {
              setAudioError('שגיאה בטעינת קובץ השמע. נסה לרענן את העמוד.');
            }
          }}
        />
      )}

      {!isArticleView && (
      <footer className="print:hidden border-t border-[#D9D2C4] bg-[#F2EFE8] py-10 dark:border-[#2A2E37] dark:bg-[#161920]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 text-xs text-[#57534E] sm:flex-row sm:items-center lg:px-10 dark:text-[#A8A29E]">
          <div>
            <span className="font-editorial text-sm font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
              שיעור״ם
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>שיעורי הגאון ר׳ משה שפירא זצ״ל</span>
          </div>
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <PWAInstallButton variant="footer" />
            <button
              type="button"
              onClick={onOpenArchive}
              className="cursor-pointer hover:text-[var(--accent-text)]"
            >
              דף הבית
            </button>
            <a href="#top" className="hover:text-[var(--accent-text)]">
              חזרה לראש הדף
            </a>
            <button
              type="button"
              onClick={() => setNotebookOpen(true)}
              className="cursor-pointer hover:text-[var(--accent-text)]"
            >
              מחברת לימוד
            </button>
          </div>
        </div>
      </footer>
      )}

      <NotebookDrawer
        shiur={shiur}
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
        label={shiur.audioLabel}
        hasAudio={hasAudio}
        missingAudioHint={shiur.missingAudioHint}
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
