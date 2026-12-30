import { ArrowDownLeft, LayoutGrid, Maximize2, Presentation } from 'lucide-react';
import { IMAGES } from '../data/shiurContent';
import { SHIUR_SLIDES } from '../data/slidesData';
import { useState } from 'react';

interface HeroSectionProps {
  completedCount: number;
  totalChapters: number;
  totalSources: number;
  onJumpToTranscript: () => void;
  onOpenSlides: () => void;
  onOpenSlidesFullscreen: () => void;
  onOpenSlidesOverview: () => void;
}

export function HeroSection({
  completedCount,
  totalChapters,
  totalSources,
  onJumpToTranscript,
  onOpenSlides,
  onOpenSlidesFullscreen,
  onOpenSlidesOverview,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="top"
      className="border-b border-[#D9D2C4] bg-[#F8F6F1] pt-10 pb-0 dark:border-[#2A2E37] dark:bg-[#111317] lg:pt-14"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        {/* Asymmetric 2-column broadsheet hero */}
        <div className="grid grid-cols-1 items-stretch gap-10 pb-12 lg:grid-cols-12 lg:gap-12 lg:pb-14">
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                <span>שיעור מאת הגאון ר׳ משה שפירא זצ״ל</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>פרשת אחרי מות ויציאת מצרים</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums" dir="ltr">1:10:37</span>
              </p>

              <h1 className="font-editorial mt-5 max-w-2xl text-4xl font-semibold leading-[1.15] tracking-tight text-[#1C1917] [text-wrap:balance] sm:text-5xl lg:text-[3.5rem] dark:text-[#F4F0E8]">
                כמעשה ארץ מצרים אשר ישבתם בה לא תעשו
              </h1>

              <p className="mt-6 max-w-xl text-base leading-[1.8] text-[#44403C] sm:text-lg dark:text-[#CFCBC2]">
                עיון יסודי בדברי תורת כהנים ובביאור המהר״ל בספר גבורות השם: מדוע
                דווקא ישיבתם של ישראל במצרים חידדה את שיא הקלקול שבה, וכיצד נולד
                כלל ישראל מתוך שלושה קוטבי ניגוד — תפילה, אמונה וצורה מול חומר.
              </p>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-3 sm:gap-4">
              <div
                role="group"
                aria-label="פתיחת מצגת השיעור"
                className="inline-flex min-h-[44px] items-stretch overflow-hidden rounded-sm bg-[#1E3A8A] text-white dark:bg-[#2B4EA2]"
              >
                <button
                  type="button"
                  onClick={onOpenSlides}
                  className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:px-5 dark:hover:bg-[#3B5FBC]"
                >
                  <Presentation className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>פתח מצגת השיעור ({SHIUR_SLIDES.length} שקפים)</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenSlidesOverview}
                  aria-label="פתח תצוגת שקופיות מרובות"
                  title="שקופיות מרובות"
                  className="inline-flex w-10 cursor-pointer items-center justify-center border-r border-white/20 transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:w-11 dark:hover:bg-[#3B5FBC]"
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onOpenSlidesFullscreen}
                  aria-label="פתח מצגת במסך מלא"
                  title="מסך מלא"
                  className="inline-flex w-10 cursor-pointer items-center justify-center border-r border-white/20 transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:w-11 dark:hover:bg-[#3B5FBC]"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <a
                href="#chapters"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-sm border border-[#1C1917]/25 px-5 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:border-[#EFEBE3]/25 dark:text-[#F4F0E8] dark:hover:border-[#93C5FD] dark:hover:text-[#93C5FD]"
              >
                <span>מהלך השיעור</span>
                <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onJumpToTranscript}
                className="inline-flex min-h-[44px] cursor-pointer items-center whitespace-nowrap px-2 py-2.5 text-sm font-medium text-[#57534E] underline decoration-[#C9C0B0] underline-offset-4 transition-colors hover:text-[#1E3A8A] hover:decoration-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:text-[#CFCBC2] dark:decoration-[#41495A] dark:hover:text-[#93C5FD] dark:hover:decoration-[#93C5FD]"
              >
                מעבר לתמליל המלא
              </button>
            </div>
          </div>

          <figure className="flex flex-col lg:col-span-5">
            <div className="relative h-full min-h-[280px] overflow-hidden border border-[#D9D2C4] bg-[#E9E4D9] dark:border-[#2A2E37] dark:bg-[#191D24]">
              {!imgError ? (
                <img
                  src={IMAGES.heroStudy}
                  alt="שולחן לימוד מאבן ירושלמית לצד חלון מקושת עם ספרים עתיקים ודפי לימוד"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#E9E4D9] p-8 text-center dark:bg-[#191D24]">
                  <p className="font-editorial text-2xl font-semibold text-[#1E3A8A] dark:text-[#93C5FD]">
                    מולדתך ביום הולדת אותך
                  </p>
                  <p className="mt-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                    מהדורת לימוד מתוך שיעור הגר״מ שפירא זצ״ל
                  </p>
                </div>
              )}
            </div>
            <figcaption className="mt-2.5 flex items-center justify-between text-xs text-[#57534E] dark:text-[#A8A29E]">
              <span>לוח א׳ — מהדורת עיון ערוכה על פי ההקלטה המקורית</span>
              <span className="font-mono tabular-nums" dir="ltr">00:12 – 1:10:37</span>
            </figcaption>
          </figure>
        </div>

        {/* Full-width quiet typographic summary strip below hero split */}
        <div className="grid grid-cols-2 border-t border-[#D9D2C4] py-6 sm:grid-cols-4 dark:border-[#2A2E37]">
          <div className="border-l border-[#D9D2C4] pl-4 first:pr-0 sm:pl-6 dark:border-[#2A2E37]">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">
              {totalChapters}
            </p>
            <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
              פרקים מרכזיים במהלך השיעור
            </p>
          </div>
          <div className="border-l-0 pr-4 sm:border-l sm:border-[#D9D2C4] sm:px-6 dark:border-[#2A2E37]">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">
              3
            </p>
            <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
              קוטבי ניגוד מול ארץ מצרים
            </p>
          </div>
          <div className="mt-5 border-l border-[#D9D2C4] pl-4 sm:mt-0 sm:px-6 dark:border-[#2A2E37]">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">
              {totalSources}
            </p>
            <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
              מראה מקומות וציטוטים מרכזיים
            </p>
          </div>
          <div className="mt-5 pr-4 sm:mt-0 sm:pr-6">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#1E3A8A] dark:text-[#93C5FD]">
              {completedCount}/{totalChapters}
            </p>
            <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
              פרקים שסומנו כנלמדים
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
