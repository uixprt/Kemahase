import { ArrowUpLeft, Check, NotebookPen } from 'lucide-react';
import { ShiurDefinition } from '../types';

interface ChaptersSectionProps {
  shiur: ShiurDefinition;
  completedChapters: number[];
  activeChapterId: number;
  onSelectChapter: (id: number) => void;
  onToggleComplete: (id: number) => void;
  onJumpToTime: (time: string) => void;
  onQuickNote: (time: string, defaultTitle: string) => void;
}

export function ChaptersSection({
  shiur,
  completedChapters,
  activeChapterId,
  onSelectChapter,
  onToggleComplete,
  onJumpToTime,
  onQuickNote,
}: ChaptersSectionProps) {
  const chapters = shiur.chapters;
  const progressPercent = Math.round((completedChapters.length / chapters.length) * 100);

  return (
    <section
      id="chapters"
      className="border-b border-[#D9D2C4] bg-[#F8F6F1] py-16 dark:border-[#2A2E37] dark:bg-[#111317] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="mb-12 max-w-2xl">
          <p className="text-xs font-medium text-[var(--accent-text)]">
            קריאה ערוכה לפי סדר הדברים
          </p>
          <h2 className="font-editorial mt-2 text-3xl font-semibold text-[#1C1917] [text-wrap:balance] sm:text-4xl dark:text-[#F4F0E8]">
            {shiur.chaptersHeading}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#57534E] sm:text-base dark:text-[#B4B0A8]">
            {shiur.chaptersDescription}
          </p>
        </div>

        {/* Asymmetric 30% sticky rail / 70% reading canvas */}
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          {/* Sticky chapter rail */}
          <aside className="lg:sticky lg:top-24 lg:col-span-4">
            <div className="border-t border-[#D9D2C4] pt-5 dark:border-[#2A2E37]">
              <div className="flex items-baseline justify-between text-xs text-[#57534E] dark:text-[#A8A29E]">
                <span>תוכן הפרקים</span>
                <span className="font-mono tabular-nums">
                  {completedChapters.length}/{chapters.length} ({progressPercent}%)
                </span>
              </div>
              <div className="mt-2.5 h-1 w-full overflow-hidden bg-[#E9E4D9] dark:bg-[#232730]">
                <div
                  className="h-full bg-[var(--accent-fill)] transition-transform duration-300"
                  style={{
                    transformOrigin: 'right center',
                    transform: `scaleX(${progressPercent / 100})`,
                  }}
                />
              </div>

              <ol className="mt-6 space-y-1">
                {chapters.map((chapter) => {
                  const isDone = completedChapters.includes(chapter.id);
                  const isActive = activeChapterId === chapter.id;
                  return (
                    <li key={chapter.id}>
                      <a
                        href={`#chapter-${chapter.id}`}
                        onClick={() => onSelectChapter(chapter.id)}
                        className={`flex items-start gap-3 border-b border-[#E9E4D9] py-3 text-right transition-colors last:border-b-0 dark:border-[#20242C] ${
                          isActive
                            ? 'text-[var(--accent-text)]'
                            : 'text-[#44403C] hover:text-[#1C1917] dark:text-[#B4B0A8] dark:hover:text-[#F4F0E8]'
                        }`}
                      >
                        <span className="mt-0.5 font-mono text-xs tabular-nums text-[#78716C] dark:text-[#8E8A82]">
                          {chapter.number}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-medium leading-snug">
                            {chapter.title}
                          </span>
                          <span className="mt-0.5 block font-mono text-[11px] tabular-nums text-[#78716C] dark:text-[#8E8A82]" dir="ltr">
                            {chapter.timeRange}
                          </span>
                        </span>
                        {isDone && (
                          <span className="mt-1 shrink-0 text-[var(--accent-text)]" aria-label="נלמד">
                            <Check className="h-4 w-4" />
                          </span>
                        )}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          </aside>

          {/* Main editorial prose column */}
          <div className="space-y-16 lg:col-span-8">
            {chapters.map((chapter) => {
              const isDone = completedChapters.includes(chapter.id);
              return (
                <article
                  key={chapter.id}
                  id={`chapter-${chapter.id}`}
                  className="scroll-mt-24 border-t border-[#D9D2C4] pt-8 first:border-t-0 first:pt-0 dark:border-[#2A2E37]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#57534E] dark:text-[#A8A29E]">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-medium tabular-nums text-[var(--accent-text)]">
                        פרק {chapter.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums" dir="ltr">
                        {chapter.timeRange}
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => onQuickNote(chapter.startTime, `הערה על פרק ${chapter.number}: ${chapter.title}`)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[#57534E] transition-colors hover:text-[var(--accent-text)] dark:text-[#A8A29E]"
                      >
                        <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>הוסף הערה</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleComplete(chapter.id)}
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                          isDone
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white'
                            : 'border-[#D9D2C4] text-[#44403C] hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] dark:border-[#2A2E37] dark:text-[#CFCBC2]'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{isDone ? 'נלמד' : 'סמן כנלמד'}</span>
                      </button>
                    </div>
                  </div>

                  <h3 className="font-editorial mt-3 text-2xl font-semibold leading-snug text-[#1C1917] sm:text-3xl dark:text-[#F4F0E8]">
                    {chapter.title}
                  </h3>

                  <p className="mt-3 max-w-2xl text-sm font-medium leading-relaxed text-[#57534E] dark:text-[#B4B0A8]">
                    {chapter.summary}
                  </p>

                  <div className="mt-6 max-w-2xl space-y-5 text-[17px] leading-[1.85] text-[#292524] dark:text-[#E5E1D8]">
                    {chapter.paragraphs.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                  </div>

                  {/* Editorial pull quote: hairline top and bottom, no thick side bar */}
                  <blockquote className="my-8 max-w-2xl border-y border-[#D9D2C4] py-5 dark:border-[#2A2E37]">
                    <p className="font-editorial text-xl leading-relaxed text-[#1C1917] dark:text-[#F4F0E8]">
                      ״{chapter.quote.text}״
                    </p>
                    <footer className="mt-3 flex items-center justify-between text-xs text-[#57534E] dark:text-[#A8A29E]">
                      <span>מתוך לשון השיעור</span>
                      <button
                        type="button"
                        onClick={() => onJumpToTime(chapter.quote.time)}
                        className="inline-flex items-center gap-1 font-mono tabular-nums text-[var(--accent-text)] underline-offset-4 hover:underline"
                      >
                        <span>מעבר לדקה</span>
                        <span dir="ltr">{chapter.quote.time}</span>
                        <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </footer>
                  </blockquote>

                  {/* Quiet unboxed metadata row */}
                  <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#57534E] dark:text-[#A8A29E]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-[#44403C] dark:text-[#CFCBC2]">מקורות:</span>
                      {chapter.sourceRefs.map((ref, idx) => (
                        <span key={ref}>
                          {ref}
                          {idx < chapter.sourceRefs.length - 1 && (
                            <span className="mx-1.5" aria-hidden="true">·</span>
                          )}
                        </span>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => onJumpToTime(chapter.startTime)}
                      className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-[var(--accent-text)] underline-offset-4 hover:underline"
                    >
                      <span>קרא את התמליל המלא לפרק</span>
                      <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
