import { ArrowRight, Loader2, Play, Printer, Type, X } from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import { ShiurArticle } from '../data/articles/types';
import { TranscriptEntry, parseTimeToSeconds } from '../data/transcriptData';
import { ShiurDefinition, StudyState } from '../types';
import { exportArticlePdf } from '../utils/articlePdf';
import { getShiurThemeColor } from '../utils/shiurTheme';

interface ArticleViewProps {
  shiur: ShiurDefinition;
  article: ShiurArticle;
  fontSize: StudyState['fontSize'];
  hasAudio: boolean;
  isPlaying: boolean;
  currentTime: number;
  activeEntryId: string | null;
  onChangeFontSize: (size: StudyState['fontSize']) => void;
  onBackToStudy: () => void;
  onPlaySeconds: (seconds: number) => void;
}

const FONT_SIZE_ORDER: StudyState['fontSize'][] = ['sm', 'base', 'lg', 'xl'];

const ARTICLE_FONT_CLASS: Record<StudyState['fontSize'], string> = {
  sm: 'text-[17px] leading-[1.9]',
  base: 'text-[19px] leading-[1.95]',
  lg: 'text-[21px] leading-[2]',
  xl: 'text-[23px] leading-[2.05]',
};

/** Safe inline **bold** parser for rhetorical repetitions without HTML injection. */
function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[#1C1917] dark:text-[#FAF7F2] print:text-black">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

/** Always returns exactly 5 consecutive verbatim transcript rows centered around the active line. */
function getFiveLineWindow(
  entries: TranscriptEntry[],
  activeEntryId: string | null
): { window: TranscriptEntry[]; activeIdx: number } {
  const total = entries.length;
  if (total === 0) return { window: [], activeIdx: -1 };
  const rawIdx = activeEntryId ? entries.findIndex((e) => e.id === activeEntryId) : 0;
  const activeIdx = rawIdx >= 0 ? rawIdx : 0;
  const size = Math.min(5, total);
  let start = activeIdx - 2;
  if (start < 0) start = 0;
  if (start + size > total) start = total - size;
  return {
    window: entries.slice(start, start + size),
    activeIdx,
  };
}

export function ArticleView({
  shiur,
  article,
  fontSize,
  hasAudio,
  isPlaying,
  currentTime,
  activeEntryId,
  onChangeFontSize,
  onBackToStudy,
  onPlaySeconds,
}: ArticleViewProps) {
  const flatParagraphStarts = useMemo(() => {
    const list: Array<{ sectionIdx: number; pIdx: number; seconds: number }> = [];
    article.sections.forEach((sec, sectionIdx) => {
      sec.paragraphs.forEach((p, pIdx) => {
        list.push({ sectionIdx, pIdx, seconds: parseTimeToSeconds(p.time) });
      });
    });
    return list;
  }, [article]);

  const activeParagraphKey = useMemo(() => {
    if (!hasAudio || flatParagraphStarts.length === 0) return null;
    let found = flatParagraphStarts[0];
    for (const item of flatParagraphStarts) {
      if (item.seconds <= currentTime + 0.5) {
        found = item;
      } else {
        break;
      }
    }
    return `${found.sectionIdx}-${found.pIdx}`;
  }, [hasAudio, flatParagraphStarts, currentTime]);

  const { window: fiveLines } = useMemo(
    () => getFiveLineWindow(shiur.transcript, activeEntryId),
    [shiur.transcript, activeEntryId]
  );

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  const handlePrintPdf = async () => {
    if (isExportingPdf) return;
    setPdfNotice(null);
    setIsExportingPdf(true);
    try {
      const accentColor = getShiurThemeColor(shiur, false);
      const result = await exportArticlePdf(article, shiur, accentColor);
      if (!result.ok) {
        setPdfNotice(result.message);
      }
    } finally {
      setIsExportingPdf(false);
    }
  };

  const sizeIdx = FONT_SIZE_ORDER.indexOf(fontSize);

  return (
    <div className="article-page-root bg-[#F8F6F1] text-[#1C1917] dark:bg-[#111317] dark:text-[#EFEBE3] print:bg-white print:text-black">
      {/* Screen-only editorial action strip */}
      <div className="print:hidden border-b border-[#D9D2C4] bg-[#F2EFE8]/90 dark:border-[#2A2E37] dark:bg-[#161920]/90">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <button
            type="button"
            onClick={onBackToStudy}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 text-sm font-medium text-[#44403C] transition-colors hover:text-[var(--accent-text)] dark:text-[#CFCBC2]"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
            <span>חזרה לתצוגת השיעור</span>
          </button>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="גודל גופן במאמר"
              className="inline-flex h-9 items-center rounded-sm border border-[#D9D2C4] bg-white dark:border-[#2E3442] dark:bg-[#181C23]"
            >
              <button
                type="button"
                onClick={() => onChangeFontSize(FONT_SIZE_ORDER[Math.max(0, sizeIdx - 1)])}
                disabled={sizeIdx <= 0}
                aria-label="הקטן גופן"
                className="inline-flex h-full w-9 cursor-pointer items-center justify-center text-xs font-medium text-[#44403C] hover:text-[var(--accent-text)] disabled:opacity-35 dark:text-[#CFCBC2]"
              >
                א-
              </button>
              <span className="h-4 w-px bg-[#D9D2C4] dark:bg-[#2E3442]" aria-hidden="true" />
              <Type className="mx-1.5 h-3.5 w-3.5 text-[#78716C]" aria-hidden="true" />
              <span className="h-4 w-px bg-[#D9D2C4] dark:bg-[#2E3442]" aria-hidden="true" />
              <button
                type="button"
                onClick={() =>
                  onChangeFontSize(
                    FONT_SIZE_ORDER[Math.min(FONT_SIZE_ORDER.length - 1, sizeIdx + 1)]
                  )
                }
                disabled={sizeIdx >= FONT_SIZE_ORDER.length - 1}
                aria-label="הגדל גופן"
                className="inline-flex h-full w-9 cursor-pointer items-center justify-center text-sm font-medium text-[#44403C] hover:text-[var(--accent-text)] disabled:opacity-35 dark:text-[#CFCBC2]"
              >
                א+
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handlePrintPdf()}
              disabled={isExportingPdf}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm bg-[var(--accent-primary)] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-wait disabled:opacity-75"
            >
              {isExportingPdf ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{isExportingPdf ? 'מכין PDF…' : 'הדפסה / שמירה כ־PDF'}</span>
            </button>
          </div>
        </div>
        {pdfNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto flex max-w-4xl items-start justify-between gap-3 border-t border-[#D9D2C4]/70 px-6 py-2.5 text-xs leading-relaxed text-[#7C2D12] dark:border-[#2A2E37] dark:text-[#FDBA74]"
          >
            <span>{pdfNotice}</span>
            <button
              type="button"
              onClick={() => setPdfNotice(null)}
              aria-label="סגור הודעה"
              className="shrink-0 cursor-pointer p-0.5 text-[#78716C] hover:text-[#1C1917] dark:text-[#9CA3AF] dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Book-ready edited article body (extra bottom padding clears the 5-line transcript + player bar) */}
      <article className="article-printable mx-auto max-w-3xl px-6 pt-12 pb-[250px] sm:px-10 lg:pt-16 print:max-w-none print:px-0 print:pt-0 print:pb-0">
        <header className="article-print-header border-b-2 border-[#1C1917] pb-7 text-center dark:border-[#EFEBE3] print:border-black print:pb-6">
          <p className="font-sans text-xs font-medium tracking-wide text-[var(--accent-text)] print:text-[#333333]">
            {article.speaker}
          </p>
          <h1 className="font-editorial mt-3 text-3xl font-bold leading-[1.2] tracking-tight text-[#1C1917] [text-wrap:balance] sm:text-4xl lg:text-[2.65rem] dark:text-[#FAF7F2] print:text-[24pt] print:text-black">
            {article.title}
          </h1>
          <p className="mt-3 text-sm font-medium text-[#57534E] dark:text-[#B4B0A8] print:text-[10.5pt] print:text-[#444444]">
            {article.subtitle}
          </p>
        </header>

        {/* Quiet table of contents — visible on screen & print */}
        <nav
          aria-label="פרקי המאמר"
          className="article-toc mt-8 border-b border-[#D9D2C4] pb-6 dark:border-[#2A2E37] print:mt-5 print:border-[#CCCCCC] print:pb-4"
        >
          <ol className="grid grid-cols-1 gap-x-8 gap-y-2 text-sm text-[#44403C] sm:grid-cols-2 dark:text-[#CFCBC2] print:text-[9.5pt] print:text-[#222222]">
            {article.sections.map((sec) => (
              <li key={sec.id} className="flex items-baseline gap-2.5">
                <span className="font-mono text-xs tabular-nums text-[var(--accent-text)] print:text-[#444444]">
                  {sec.number}
                </span>
                <a
                  href={`#${sec.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(sec.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="hover:text-[var(--accent-text)] hover:underline print:no-underline"
                >
                  {sec.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className={`mt-10 space-y-12 font-editorial ${ARTICLE_FONT_CLASS[fontSize]} print:mt-7 print:space-y-8 print:text-[12pt] print:leading-[1.82]`}>
          {article.sections.map((section, sectionIdx) => (
            <section key={section.id} id={section.id} className="article-section scroll-mt-24">
              <div className="article-heading mb-5 flex items-baseline gap-3 border-b border-[#D9D2C4]/80 pb-2 dark:border-[#2A2E37] print:mb-3 print:border-[#CCCCCC] print:pb-1.5">
                <span className="font-mono text-xs font-medium tabular-nums text-[var(--accent-text)] print:text-[9pt] print:text-[#555555]">
                  {section.number}
                </span>
                <h2 className="font-editorial text-2xl font-bold leading-snug text-[#1C1917] sm:text-[1.65rem] dark:text-[#FAF7F2] print:text-[15pt] print:text-black">
                  {section.title}
                </h2>
              </div>

              <div className="space-y-5 print:space-y-3.5">
                {section.paragraphs.map((para, pIdx) => {
                  const key = `${sectionIdx}-${pIdx}`;
                  const isActivePara = activeParagraphKey === key;
                  const paraSec = parseTimeToSeconds(para.time);

                  return (
                    <div
                      key={key}
                      className={`group relative rounded-sm transition-colors print:bg-transparent print:p-0 print:ring-0 ${
                        isActivePara
                          ? 'bg-[var(--accent-soft)] px-3 py-2 -mx-3 print:m-0'
                          : ''
                      }`}
                    >
                      <p className="text-justify text-[#1C1917] [text-wrap:pretty] dark:text-[#ECE7DD] print:text-black">
                        {renderFormattedText(para.text)}
                        {hasAudio && (
                          <button
                            type="button"
                            onClick={() => onPlaySeconds(paraSec)}
                            aria-label={`השמע מקטע זה (${para.time})`}
                            title={`קפוץ לשמע ${para.time}`}
                            className="print:hidden mr-2 inline-flex cursor-pointer items-center gap-1 rounded-sm px-1.5 py-0.5 align-baseline font-mono text-[11px] tabular-nums text-[#78716C] opacity-70 transition-opacity hover:bg-[var(--accent-soft-strong)] hover:text-[var(--accent-text)] hover:opacity-100 group-hover:opacity-100 dark:text-[#9CA3AF]"
                          >
                            <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                            <span dir="ltr">{para.time}</span>
                          </button>
                        )}
                      </p>
                    </div>
                  );
                })}
              </div>

              {section.pullQuote && (
                <blockquote className="article-keep-together my-7 border-r-3 border-[var(--accent-fill)] bg-[#F2EFE8]/75 py-4 pr-5 pl-4 text-[1.12em] font-semibold leading-relaxed text-[#1C1917] dark:bg-[#171B23] dark:text-[#FAF7F2] print:my-5 print:border-[#222222] print:bg-[#F7F7F7] print:text-[12.5pt] print:text-black">
                  ״{section.pullQuote}״
                </blockquote>
              )}

              {section.takeaway && (
                <p className="article-keep-together mt-5 border-t border-b border-[#D9D2C4] py-2.5 font-sans text-[0.82em] leading-relaxed text-[#44403C] dark:border-[#2A2E37] dark:text-[#CFCBC2] print:mt-4 print:border-[#CCCCCC] print:text-[10pt] print:text-[#222222]">
                  <span className="font-semibold text-[var(--accent-text)] print:text-black">
                    תמצית:{' '}
                  </span>
                  {section.takeaway}
                </p>
              )}
            </section>
          ))}
        </div>
      </article>

      {/* Docked 5-line exact verbatim transcript ribbon directly between the article and AudioPlayerBar (screen-only) */}
      {fiveLines.length > 0 && (
        <aside
          aria-label="חמש שורות התמליל המדויק המסונכרנות לשמע"
          className="print:hidden fixed right-0 bottom-[calc(62px+env(safe-area-inset-bottom))] left-0 z-50 border-t border-[#D9D2C4] bg-[#FCFBF8]/96 shadow-[0_-4px_16px_rgba(28,25,23,0.06)] backdrop-blur-sm dark:border-[#2A2E37] dark:bg-[#14171E]/96"
        >
          <div className="mx-auto max-w-5xl px-3 py-1.5 sm:px-6">
            <div className="flex flex-col divide-y divide-[#E9E4D9]/70 dark:divide-[#232732]">
              {fiveLines.map((entry) => {
                const isActive = entry.id === activeEntryId;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    disabled={!hasAudio}
                    onClick={() => onPlaySeconds(entry.seconds)}
                    className={`flex min-h-[28px] w-full cursor-pointer items-center gap-2.5 px-2 py-0.5 text-right transition-colors disabled:cursor-default ${
                      isActive
                        ? 'bg-[var(--accent-soft-strong)] font-semibold text-[#1C1917] dark:text-white'
                        : 'text-[#57534E] hover:bg-[#F2EFE8] hover:text-[#1C1917] dark:text-[#9CA3AF] dark:hover:bg-[#1E222B] dark:hover:text-[#ECE7DD]'
                    }`}
                  >
                    <span
                      dir="ltr"
                      className={`w-11 shrink-0 font-mono text-[10px] tabular-nums ${
                        isActive ? 'text-[var(--accent-text)] font-bold' : 'text-[#8C857B]'
                      }`}
                    >
                      {entry.time}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-sans text-xs sm:text-[13px]">
                      {isActive && isPlaying ? '◂ ' : ''}
                      {entry.text}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
