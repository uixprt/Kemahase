import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Headphones,
  Moon,
  Presentation,
  Search,
  Sun,
  X,
} from 'lucide-react';
import {
  getAllSourceTags,
  getAllTopics,
  getAllYears,
  getParashaGroups,
  getShiurParashiyot,
} from '../data/shiurim';
import { ShiurDefinition } from '../types';
import { getShiurThemeAttr } from '../utils/shiurTheme';
import { BrandMark } from './BrandMark';
import { CustomSelect } from './CustomSelect';
import { PWAInstallButton } from './PWAInstallButton';

interface ArchivePageProps {
  shiurim: ShiurDefinition[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  activeShiurId: string | null;
  onSelectShiur: (shiurId: string, jumpToTime?: string) => void;
  completedByShiur: Record<string, number[]>;
  isCheckingUpdates: boolean;
  updateMessage: string | null;
  onCheckForUpdates: () => void;
}

type SortMode = 'newest' | 'oldest' | 'duration';

interface SearchResult {
  shiur: ShiurDefinition;
  transcriptMatchCount: number;
  firstMatchTime: string | null;
  firstMatchText: string | null;
}

export function ArchivePage({
  shiurim,
  theme,
  onToggleTheme,
  activeShiurId,
  onSelectShiur,
  completedByShiur,
  isCheckingUpdates,
  updateMessage,
  onCheckForUpdates,
}: ArchivePageProps) {
  const [query, setQuery] = useState('');
  const [selectedParasha, setSelectedParasha] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const railRef = useRef<HTMLDivElement | null>(null);
  const [railScrollable, setRailScrollable] = useState(false);

  const recentShiurim = useMemo(
    () =>
      [...shiurim]
        .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
        .slice(0, 8),
    [shiurim]
  );

  useEffect(() => {
    const checkOverflow = () => {
      const el = railRef.current;
      if (!el) return;
      setRailScrollable(el.scrollWidth - el.clientWidth > 8);
    };
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [recentShiurim.length]);

  const scrollRail = (direction: 'prev' | 'next') => {
    const el = railRef.current;
    if (!el) return;
    const step = Math.max(240, Math.round(el.clientWidth * 0.65));
    // In RTL, scrolling forward (next/left) uses negative scrollLeft
    el.scrollBy({ left: direction === 'next' ? -step : step, behavior: 'smooth' });
  };

  const parashaGroups = useMemo(() => getParashaGroups(shiurim), [shiurim]);
  const years = useMemo(() => getAllYears(shiurim), [shiurim]);
  const topics = useMemo(() => getAllTopics(shiurim), [shiurim]);
  const sourceTags = useMemo(() => getAllSourceTags(shiurim), [shiurim]);

  const totalSlides = useMemo(
    () => shiurim.reduce((acc, s) => acc + s.slides.length, 0),
    [shiurim]
  );
  const totalLines = useMemo(
    () => shiurim.reduce((acc, s) => acc + s.transcript.length, 0),
    [shiurim]
  );

  const hasActiveFilters =
    query.trim() !== '' ||
    selectedParasha !== 'all' ||
    selectedYear !== 'all' ||
    selectedTopic !== 'all' ||
    selectedSource !== 'all';

  const clearAllFilters = () => {
    setQuery('');
    setSelectedParasha('all');
    setSelectedYear('all');
    setSelectedTopic('all');
    setSelectedSource('all');
  };

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();

    const filtered: SearchResult[] = [];
    for (const shiur of shiurim) {
      if (selectedParasha !== 'all' && !getShiurParashiyot(shiur).includes(selectedParasha)) continue;
      if (selectedYear !== 'all' && shiur.taxonomy.year !== selectedYear) continue;
      if (selectedTopic !== 'all' && !shiur.taxonomy.topics.includes(selectedTopic)) continue;
      if (selectedSource !== 'all' && !shiur.taxonomy.sources.includes(selectedSource)) continue;

      if (!q) {
        filtered.push({
          shiur,
          transcriptMatchCount: 0,
          firstMatchTime: null,
          firstMatchText: null,
        });
        continue;
      }

      const metaHaystack = [
        shiur.title,
        shiur.shortTitle,
        shiur.subtitleMeta,
        shiur.heroSummary,
        shiur.taxonomy.chumash,
        shiur.taxonomy.parasha,
        shiur.taxonomy.year,
        shiur.taxonomy.seriesLabel,
        ...shiur.taxonomy.topics,
        ...shiur.taxonomy.sources,
        ...shiur.taxonomy.tags,
        ...shiur.chapters.map((c) => `${c.title} ${c.summary}`),
        ...shiur.sources.map((s) => `${s.title} ${s.citation}`),
      ]
        .join(' ')
        .toLowerCase();

      const metaHit = metaHaystack.includes(q);
      let transcriptMatchCount = 0;
      let firstMatchTime: string | null = null;
      let firstMatchText: string | null = null;

      for (const entry of shiur.transcript) {
        if (entry.text.toLowerCase().includes(q)) {
          transcriptMatchCount += 1;
          if (!firstMatchTime) {
            firstMatchTime = entry.time;
            firstMatchText = entry.text;
          }
        }
      }

      if (metaHit || transcriptMatchCount > 0) {
        filtered.push({
          shiur,
          transcriptMatchCount,
          firstMatchTime,
          firstMatchText,
        });
      }
    }

    filtered.sort((a, b) => {
      if (sortMode === 'newest') return b.shiur.addedAt.localeCompare(a.shiur.addedAt);
      if (sortMode === 'oldest') return a.shiur.addedAt.localeCompare(b.shiur.addedAt);
      return b.shiur.durationSeconds - a.shiur.durationSeconds;
    });

    return filtered;
  }, [shiurim, query, selectedParasha, selectedYear, selectedTopic, selectedSource, sortMode]);

  return (
    <div
      data-shiur-theme="neutral"
      className="min-h-screen bg-[#F8F6F1] text-[#1C1917] transition-colors dark:bg-[#111317] dark:text-[#EFEBE3]"
    >
      {/* Top bar matching single-shiur craft */}
      <header className="sticky top-0 z-40 border-b border-[#D9D2C4] bg-[#F8F6F1]/95 backdrop-blur-sm dark:border-[#2A2E37] dark:bg-[#111317]/95">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="inline-flex shrink-0 cursor-pointer items-center gap-3 whitespace-nowrap text-right"
          >
            <BrandMark className="h-9 w-9" tone="neutral" />
            <span className="flex items-baseline gap-2">
              <span className="font-editorial text-xl font-bold tracking-tight text-[#1C1917] dark:text-[#F4F0E8]">
                שיעור״ם
              </span>
              <span className="hidden text-xs text-[#57534E] sm:inline dark:text-[#A8A29E]">
                שיעורי הגאון ר׳ משה שפירא זצ״ל
              </span>
            </span>
          </button>

          <div className="flex items-center gap-2">
            {activeShiurId && (
              <button
                type="button"
                onClick={() => onSelectShiur(activeShiurId)}
                className="hidden h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm border border-[#D9D2C4] bg-white px-3 text-xs font-medium text-[#1C1917] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] sm:inline-flex dark:border-[#2E3442] dark:bg-[#181C23] dark:text-[#F4F0E8]"
              >
                <span>המשך לשיעור האחרון</span>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'עבור למצב קריאה כהה' : 'עבור למצב קריאה בהיר'}
              title={theme === 'light' ? 'מצב קריאה כהה' : 'מצב קריאה בהיר'}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm border border-[#D9D2C4] bg-white px-2.5 text-xs font-medium text-[#44403C] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] lg:px-3 dark:border-[#2E3442] dark:bg-[#181C23] dark:text-[#D5D0C6]"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">כהה</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">בהיר</span>
                </>
              )}
            </button>

            <div className="hidden md:flex">
              <PWAInstallButton variant="header" />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
        {/* Compact Archive Intro (no duplicate header title/eyebrow) */}
        <section className="border-b border-[#D9D2C4] pb-7 dark:border-[#2A2E37]">
          <h1 className="sr-only">שיעור״ם — שיעורי הגאון ר׳ משה שפירא זצ״ל</h1>
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <p className="max-w-2xl text-base leading-[1.8] text-[#44403C] sm:text-lg dark:text-[#CFCBC2]">
              ארכיון מתעדכן לשיעורי הגאון ר׳ משה שפירא זצ״ל. עם תמלילים ומצגות מסונכרות לקבצי השמע —
              חיפוש חופשי בתוך כל התמלילים, סינון לפי פרשה, שנה, נושא ומקורות.
            </p>

            <div className="grid shrink-0 grid-cols-3 gap-6 border-t border-[#D9D2C4] pt-4 sm:gap-8 lg:border-t-0 lg:pt-0 dark:border-[#2A2E37]">
              <div>
                <p className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">
                  {shiurim.length}
                </p>
                <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">שיעורים</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">
                  {totalSlides}
                </p>
                <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">שקפים</p>
              </div>
              <div>
                <p className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">
                  {totalLines}
                </p>
                <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">שורות תמליל</p>
              </div>
            </div>
          </div>
        </section>

        {/* Scrollable multi-card Recent Shiurim strip (3 tiles across on large screens) */}
        {recentShiurim.length > 0 && (
          <section
            aria-label="שיעורים אחרונים"
            className="border-b border-[#D9D2C4] py-6 dark:border-[#2A2E37]"
          >
            <div className="relative">
              <div
                ref={railRef}
                className="flex snap-x snap-mandatory gap-3.5 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:thin] sm:gap-4"
              >
                {recentShiurim.map((shiur) => (
                  <button
                    key={shiur.id}
                    type="button"
                    data-shiur-theme={getShiurThemeAttr(shiur)}
                    onClick={() => onSelectShiur(shiur.id)}
                    aria-label={`פתח את השיעור: ${shiur.title}`}
                    className="group relative aspect-[16/10] w-[78%] shrink-0 snap-start cursor-pointer overflow-hidden border border-[#D9D2C4] bg-[#1C1917] text-right transition-colors hover:border-[var(--accent-fill)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] sm:w-[46%] lg:w-[calc((100%-2rem)/3)] dark:border-[#2A2E37]"
                  >
                    <img
                      src={shiur.heroImage}
                      alt={shiur.heroImageAlt}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent"
                    />
                    <div className="pointer-events-none absolute right-0 bottom-0 left-0 px-3.5 pb-3.5">
                      <p
                        dir="ltr"
                        className="inline-block font-mono text-[10px] font-medium tabular-nums text-[var(--accent-on-dark)]"
                      >
                        {shiur.addedDateLabel}
                      </p>
                      <h2 className="font-editorial mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-white sm:text-[15px]">
                        {shiur.title}
                      </h2>
                    </div>
                  </button>
                ))}
              </div>

              {railScrollable && (
                <>
                  <button
                    type="button"
                    onClick={() => scrollRail('prev')}
                    aria-label="גלול לשיעורים קודמים"
                    className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm bg-black/55 text-white backdrop-blur-xs transition-colors hover:bg-black/80"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollRail('next')}
                    aria-label="גלול לשיעורים הבאים"
                    className="absolute top-1/2 left-2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-sm bg-black/55 text-white backdrop-blur-xs transition-colors hover:bg-black/80"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </section>
        )}

        {/* Search & Taxonomy Filters */}
        <section aria-label="חיפוש וסינון בארכיון" className="border-b border-[#D9D2C4] py-7 dark:border-[#2A2E37]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#78716C]"
                aria-hidden="true"
              />
              <input
                type="text"
                inputMode="search"
                enterKeyHint="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="חיפוש לפי כותרת, פרשה, נושא, מקור או ביטוי בתוך התמלילים..."
                aria-label="חיפוש חופשי בארכיון השיעורים"
                className={`h-11 w-full rounded-sm border border-[#D9D2C4] bg-white pr-10 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[var(--accent-fill)] focus:outline-none dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8] ${
                  query ? 'pl-9' : 'pl-3'
                }`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="נקה חיפוש"
                  className="absolute top-1/2 left-2.5 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#1C1917] dark:hover:text-[#F4F0E8]"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:shrink-0">
              <CustomSelect
                value={selectedParasha}
                onChange={setSelectedParasha}
                ariaLabel="סינון לפי פרשה"
                options={[
                  { value: 'all', label: 'כל הפרשות' },
                  ...parashaGroups.flatMap((group) =>
                    group.parashiyot.map((parasha) => ({
                      value: parasha,
                      label: parasha,
                      group: `חומש ${group.chumash}`,
                    }))
                  ),
                ]}
              />

              <CustomSelect
                value={selectedYear}
                onChange={setSelectedYear}
                ariaLabel="סינון לפי שנה"
                options={[
                  { value: 'all', label: 'כל השנים' },
                  ...years.map((y) => ({ value: y, label: y })),
                ]}
              />

              <CustomSelect
                value={selectedTopic}
                onChange={setSelectedTopic}
                ariaLabel="סינון לפי נושא"
                options={[
                  { value: 'all', label: 'כל הנושאים' },
                  ...topics.map((t) => ({ value: t, label: t })),
                ]}
              />

              <CustomSelect
                value={selectedSource}
                onChange={setSelectedSource}
                ariaLabel="סינון לפי מקור"
                options={[
                  { value: 'all', label: 'כל המקורות' },
                  ...sourceTags.map((src) => ({ value: src, label: src })),
                ]}
              />

              <CustomSelect
                value={sortMode}
                onChange={(val) => setSortMode(val as SortMode)}
                ariaLabel="מיון תוצאות"
                className="col-span-2 sm:col-span-1"
                options={[
                  { value: 'newest', label: 'חדש ביותר' },
                  { value: 'oldest', label: 'ישן ביותר' },
                  { value: 'duration', label: 'משך השיעור' },
                ]}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#57534E] dark:text-[#A8A29E]">
            <span>
              מציג <span className="font-mono font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">{results.length}</span> מתוך {shiurim.length} שיעורים
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="cursor-pointer font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
              >
                נקה סינונים וחיפוש
              </button>
            )}
          </div>
        </section>

        {/* Archive Catalog Cards */}
        <section className="py-10">
          {results.length === 0 ? (
            <div className="border border-[#D9D2C4] bg-[#F2EFE8]/60 px-6 py-16 text-center dark:border-[#2A2E37] dark:bg-[#161920]">
              <p className="font-editorial text-2xl font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
                לא נמצאו שיעורים התואמים לחיפוש
              </p>
              <p className="mt-2 text-sm text-[#57534E] dark:text-[#A8A29E]">
                נסה מילה אחרת או הסר אחד מהסינונים הפעילים.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 cursor-pointer rounded-sm bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
              >
                הצג את כל השיעורים
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {results.map(({ shiur, transcriptMatchCount, firstMatchTime, firstMatchText }) => {
                const completedCount = (completedByShiur[shiur.id] ?? []).length;
                const isLastVisited = activeShiurId === shiur.id;

                return (
                  <article
                    key={shiur.id}
                    data-shiur-theme={getShiurThemeAttr(shiur)}
                    className="group border border-[#D9D2C4] bg-[#FCFBF8] transition-colors hover:border-[var(--accent-fill)] dark:border-[#2A2E37] dark:bg-[#15181F]"
                  >
                    <div className="grid grid-cols-1 lg:grid-cols-12">
                      {/* Visual Thumbnail Column */}
                      <button
                        type="button"
                        onClick={() => onSelectShiur(shiur.id)}
                        className="relative aspect-[16/10] w-full cursor-pointer overflow-hidden border-b border-[#D9D2C4] bg-[#E9E4D9] lg:col-span-5 lg:aspect-auto lg:min-h-[260px] lg:border-b-0 lg:border-l dark:border-[#2A2E37] dark:bg-[#191D24]"
                        aria-label={`פתח את השיעור: ${shiur.title}`}
                      >
                        <img
                          src={shiur.heroImage}
                          alt={shiur.heroImageAlt}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0 right-0 left-0 h-1 bg-[var(--accent-fill)]"
                        />
                      </button>

                      {/* Editorial Metadata & Taxonomy Column */}
                      <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
                        <div>
                          {/* Quiet unboxed metadata line */}
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
                            <span className="font-medium text-[var(--accent-text)]">
                              {shiur.taxonomy.parasha}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{shiur.taxonomy.year}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums" dir="ltr">
                              {shiur.addedDateLabel}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 font-mono tabular-nums" dir="ltr">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {shiur.durationLabel}
                            </span>
                            {isLastVisited && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-[#1C1917] dark:text-[#F4F0E8]">
                                  השיעור האחרון שפתחת
                                </span>
                              </>
                            )}
                          </div>

                          <h2 className="font-editorial mt-3 text-2xl font-semibold leading-snug text-[#1C1917] [text-wrap:balance] sm:text-3xl dark:text-[#F4F0E8]">
                            <button
                              type="button"
                              onClick={() => onSelectShiur(shiur.id)}
                              className="cursor-pointer text-right transition-colors group-hover:text-[var(--accent-text)]"
                            >
                              {shiur.title}
                            </button>
                          </h2>

                          <p className="mt-3 text-sm leading-[1.8] text-[#44403C] sm:text-[15px] dark:text-[#CFCBC2]">
                            {shiur.heroSummary}
                          </p>

                          {/* Search match excerpt inside transcript */}
                          {transcriptMatchCount > 0 && firstMatchTime && firstMatchText && (
                            <div className="mt-4 border-y border-[#E5DFD3] py-2.5 text-xs dark:border-[#252A34]">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-medium text-[var(--accent-text)]">
                                  נמצאו {transcriptMatchCount} התאמות בתמליל
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onSelectShiur(shiur.id, firstMatchTime)}
                                  className="cursor-pointer font-mono tabular-nums text-[var(--accent-text)] underline-offset-4 hover:underline"
                                >
                                  קפוץ לדקה <span dir="ltr">{firstMatchTime}</span>
                                </button>
                              </div>
                              <p className="mt-1 truncate font-editorial text-sm text-[#292524] dark:text-[#E5E1D8]">
                                ״{firstMatchText}״
                              </p>
                            </div>
                          )}

                          {/* Unboxed clickable taxonomy rows (no pill soup!) */}
                          <div className="mt-5 space-y-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                              <span className="font-medium text-[#44403C] dark:text-[#CFCBC2]">
                                נושאים:
                              </span>
                              {shiur.taxonomy.topics.map((topic, idx) => (
                                <span key={topic} className="inline-flex items-center">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedTopic(topic)}
                                    className="cursor-pointer underline-offset-4 transition-colors hover:text-[var(--accent-text)] hover:underline"
                                  >
                                    {topic}
                                  </button>
                                  {idx < shiur.taxonomy.topics.length - 1 && (
                                    <span className="mr-1.5" aria-hidden="true">·</span>
                                  )}
                                </span>
                              ))}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                              <span className="font-medium text-[#44403C] dark:text-[#CFCBC2]">
                                מקורות:
                              </span>
                              {shiur.taxonomy.sources.map((src, idx) => (
                                <span key={src} className="inline-flex items-center">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedSource(src)}
                                    className="cursor-pointer underline-offset-4 transition-colors hover:text-[var(--accent-text)] hover:underline"
                                  >
                                    {src}
                                  </button>
                                  {idx < shiur.taxonomy.sources.length - 1 && (
                                    <span className="mr-1.5" aria-hidden="true">·</span>
                                  )}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Bottom stats + CTA */}
                        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DFD3] pt-4 text-xs dark:border-[#262B35]">
                          <div className="flex flex-wrap items-center gap-3 text-[#57534E] dark:text-[#A8A29E]">
                            <span className="inline-flex items-center gap-1">
                              <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="font-mono tabular-nums">{shiur.slides.length}</span> שקפים
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1">
                              <Headphones className="h-3.5 w-3.5" aria-hidden="true" />
                              {shiur.audioUrl ? 'שמע זמין ומסונכרן' : 'תמליל ומצגת מוכנים'}
                            </span>
                            {completedCount > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums text-[var(--accent-text)]">
                                  {completedCount}/{shiur.chapters.length} נלמדו
                                </span>
                              </>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectShiur(shiur.id)}
                            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-sm bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
                          >
                            <span>כניסה לשיעור</span>
                            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-[#D9D2C4] bg-[#F2EFE8] py-10 dark:border-[#2A2E37] dark:bg-[#161920]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 text-xs text-[#57534E] sm:flex-row sm:items-center lg:px-10 dark:text-[#A8A29E]">
          <div>
            <span className="font-editorial text-sm font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
              שיעור״ם
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>שיעורי הגאון ר׳ משה שפירא זצ״ל</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums" dir="ltr">
              v{__APP_VERSION__}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <PWAInstallButton variant="footer" />
            <button
              type="button"
              onClick={onCheckForUpdates}
              disabled={isCheckingUpdates}
              className="cursor-pointer underline-offset-4 hover:text-[var(--accent-text)] hover:underline disabled:cursor-wait disabled:opacity-60"
            >
              {isCheckingUpdates ? 'בודק עדכונים…' : 'בדוק שיעורים חדשים'}
            </button>
            {updateMessage && (
              <span className="text-[var(--accent-text)]" aria-live="polite">
                {updateMessage}
              </span>
            )}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="cursor-pointer hover:text-[var(--accent-text)]"
            >
              חזרה לראש הדף
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
