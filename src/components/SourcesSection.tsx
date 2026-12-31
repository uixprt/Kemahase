import { useMemo, useState } from 'react';
import { ArrowUpLeft, ChevronDown, Search } from 'lucide-react';
import { SourceItem } from '../data/shiurContent';

interface SourcesSectionProps {
  sources: SourceItem[];
  onJumpToTime: (time: string) => void;
}

type CategoryFilter = 'all' | SourceItem['category'];

const FILTER_OPTIONS: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: 'הכל' },
  { value: 'tanach', label: 'תנ״ך' },
  { value: 'chazal', label: 'חז״ל ומדרש' },
  { value: 'rishonim', label: 'ראשונים ואחרונים' },
];

export function SourcesSection({ sources, onJumpToTime }: SourcesSectionProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredSources = useMemo(() => {
    const q = query.trim();
    return sources.filter((item) => {
      if (filter !== 'all' && item.category !== filter) return false;
      if (!q) return true;
      return (
        item.title.includes(q) ||
        item.citation.includes(q) ||
        item.context.includes(q) ||
        (item.excerpt ? item.excerpt.includes(q) : false)
      );
    });
  }, [sources, filter, query]);

  return (
    <section
      id="sources"
      className="border-b border-[#D9D2C4] bg-[#F2EFE8] py-16 dark:border-[#2A2E37] dark:bg-[#161920] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 border-b border-[#D9D2C4] pb-8 lg:flex-row lg:items-end dark:border-[#2A2E37]">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[var(--accent-text)]">
              אינדקס ציטוטים והפניות
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#1C1917] sm:text-4xl dark:text-[#F4F0E8]">
              מראה מקומות המוזכרים בשיעור
            </h2>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#78716C]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="חיפוש מקור או פסוק..."
                aria-label="חיפוש במראה המקומות"
                className="h-10 w-full rounded-sm border border-[#D9D2C4] bg-[#F8F6F1] pr-9 pl-3 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[var(--accent-fill)] focus:outline-none sm:w-56 dark:border-[#2A2E37] dark:bg-[#111317] dark:text-[#F4F0E8]"
              />
            </div>

            <div
              role="group"
              aria-label="סינון לפי סוג מקור"
              className="flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-sm border border-[#D9D2C4] bg-[#F8F6F1] p-1 sm:inline-flex sm:w-auto dark:border-[#2A2E37] dark:bg-[#111317]"
            >
              {FILTER_OPTIONS.map((opt) => {
                const active = filter === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFilter(opt.value)}
                    className={`whitespace-nowrap shrink-0 rounded-sm px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#B4B0A8] dark:hover:text-[#F4F0E8]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Clean catalog rows */}
        {filteredSources.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#57534E] dark:text-[#A8A29E]">
            לא נמצאו מקורות התואמים לחיפוש הנוכחי.
          </div>
        ) : (
          <div className="mt-2 divide-y divide-[#D9D2C4] dark:divide-[#2A2E37]">
            {filteredSources.map((src) => {
              const isExpanded = expandedId === src.id;
              return (
                <div
                  key={src.id}
                  className="py-5 transition-colors hover:bg-[#F8F6F1]/55 md:px-3 dark:hover:bg-[#1C2029]"
                >
                  <div className="grid grid-cols-1 items-baseline gap-3 md:grid-cols-12 md:gap-6">
                    <div className="md:col-span-4">
                      <div className="text-[11px] font-medium text-[#78716C] dark:text-[#A8A29E]">
                        <span>{src.categoryLabel}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{src.citation}</span>
                      </div>
                      <h3 className="font-editorial mt-1 text-lg font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
                        {src.title}
                      </h3>
                    </div>

                    <div className="md:col-span-6">
                      <p className="text-sm leading-relaxed text-[#44403C] dark:text-[#CFCBC2]">
                        {src.context}
                      </p>
                      {src.excerpt && (
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : src.id)}
                          aria-expanded={isExpanded}
                          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
                        >
                          <span>{isExpanded ? 'הסתר לשון המקור' : 'הצג לשון המקור'}</span>
                          <ChevronDown
                            className={`h-3.5 w-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      )}
                    </div>

                    <div className="flex md:col-span-2 md:justify-end">
                      <button
                        type="button"
                        onClick={() => onJumpToTime(src.time)}
                        className="inline-flex items-center gap-1 whitespace-nowrap font-mono text-xs tabular-nums text-[var(--accent-text)] underline-offset-4 hover:underline"
                      >
                        <span dir="ltr">{src.time}</span>
                        <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {src.excerpt && isExpanded && (
                    <blockquote className="mt-4 border-r-2 border-[var(--accent-border)] bg-[#F8F6F1]/85 px-4 py-3 font-editorial text-sm leading-relaxed text-[#292524] md:mr-4 dark:bg-[#111317]/80 dark:text-[#E7E5E4]">
                      {src.excerpt}
                    </blockquote>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
