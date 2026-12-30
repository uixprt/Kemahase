import { useState } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import { POLARITY_AXES, PolarityAxis } from '../data/shiurContent';

interface PolaritiesSectionProps {
  onJumpToTime: (time: string) => void;
}

export function PolaritiesSection({ onJumpToTime }: PolaritiesSectionProps) {
  const [selectedId, setSelectedId] = useState<string>(POLARITY_AXES[0].id);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const activeAxis: PolarityAxis =
    POLARITY_AXES.find((axis) => axis.id === selectedId) ?? POLARITY_AXES[0];

  return (
    <section
      id="polarities"
      className="border-b border-[#D9D2C4] bg-[#F2EFE8] py-16 dark:border-[#2A2E37] dark:bg-[#161920] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 border-b border-[#D9D2C4] pb-8 md:flex-row md:items-end dark:border-[#2A2E37]">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#1E3A8A] dark:text-[#93C5FD]">
              עמודי התווך של השיעור
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold leading-tight text-[#1C1917] [text-wrap:balance] sm:text-4xl dark:text-[#F4F0E8]">
              שלושת קוטבי הניגוד בין מצרים לכלל ישראל
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#57534E] sm:text-base dark:text-[#B4B0A8]">
              מתוך השהות במצרים נבררו שלושה יסודות המגדירים את זהותנו כבני אברהם,
              יצחק ויעקב לעומת ההיפוך המוחלט שבא לידי ביטוי בארץ מצרים.
            </p>
          </div>

          {/* Interactive segmented filter control */}
          <div
            role="tablist"
            aria-label="בחירת יסוד לעיון"
            className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-[#D9D2C4] bg-[#F8F6F1] p-1 dark:border-[#2A2E37] dark:bg-[#111317]"
          >
            {POLARITY_AXES.map((axis) => {
              const isSelected = axis.id === activeAxis.id;
              return (
                <button
                  key={axis.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(axis.id)}
                  className={`whitespace-nowrap shrink-0 rounded-sm px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:text-sm ${
                    isSelected
                      ? 'bg-[#1E3A8A] text-white dark:bg-[#2B4EA2]'
                      : 'text-[#57534E] hover:text-[#1C1917] dark:text-[#B4B0A8] dark:hover:text-[#F4F0E8]'
                  }`}
                >
                  {axis.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Comparison Matrix Table (clean hairlines, zero pill clutter) */}
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-right">
            <thead>
              <tr className="border-b border-[#1C1917]/20 text-xs font-semibold text-[#57534E] dark:border-[#EFEBE3]/20 dark:text-[#A8A29E]">
                <th className="py-3.5 pl-4 font-medium">היסוד</th>
                <th className="py-3.5 px-4 font-medium">האב המייסד</th>
                <th className="py-3.5 px-4 font-medium">כלל ישראל</th>
                <th className="py-3.5 px-4 font-medium">ארץ מצרים (ההפך)</th>
                <th className="py-3.5 pr-4 font-medium">הופעת הגאולה</th>
              </tr>
            </thead>
            <tbody>
              {POLARITY_AXES.map((axis) => {
                const isActive = axis.id === activeAxis.id;
                return (
                  <tr
                    key={axis.id}
                    onClick={() => setSelectedId(axis.id)}
                    className={`cursor-pointer border-b border-[#D9D2C4] transition-colors dark:border-[#2A2E37] ${
                      isActive
                        ? 'bg-[#F8F6F1] dark:bg-[#1D222B]'
                        : 'hover:bg-[#F8F6F1]/60 dark:hover:bg-[#191D24]'
                    }`}
                  >
                    <td className="py-5 pl-4 align-top">
                      <span
                        className={`font-editorial text-lg font-semibold ${
                          isActive
                            ? 'text-[#1E3A8A] dark:text-[#93C5FD]'
                            : 'text-[#1C1917] dark:text-[#F4F0E8]'
                        }`}
                      >
                        {axis.title}
                      </span>
                      <div className="mt-1 font-mono text-xs tabular-nums text-[#57534E] dark:text-[#A8A29E]" dir="ltr">
                        {axis.timeRange}
                      </div>
                    </td>
                    <td className="py-5 px-4 align-top text-sm">
                      <div className="font-medium text-[#1C1917] dark:text-[#F4F0E8]">
                        {axis.patriarch}
                      </div>
                      <div className="mt-1 text-xs text-[#57534E] dark:text-[#A8A29E]">
                        {axis.patriarchRole}
                      </div>
                    </td>
                    <td className="py-5 px-4 align-top text-sm">
                      <div className="text-[#1C1917] dark:text-[#F4F0E8]">{axis.israelPole}</div>
                      <div className="mt-1 font-editorial text-xs italic text-[#1E3A8A] dark:text-[#93C5FD]">
                        ״{axis.israelVerse}״
                      </div>
                    </td>
                    <td className="py-5 px-4 align-top text-sm">
                      <div className="text-[#1C1917] dark:text-[#F4F0E8]">{axis.egyptPole}</div>
                      <div className="mt-1 font-editorial text-xs italic text-[#57534E] dark:text-[#A8A29E]">
                        ״{axis.egyptVerse}״
                      </div>
                    </td>
                    <td className="py-5 pr-4 align-top text-sm">
                      <div className="font-editorial text-[#1C1917] dark:text-[#F4F0E8]">
                        {axis.redemptionMoment}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onJumpToTime(axis.redemptionTime);
                        }}
                        className="mt-1.5 inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[#1E3A8A] underline-offset-4 hover:underline dark:text-[#93C5FD]"
                      >
                        <span dir="ltr">{axis.redemptionTime}</span>
                        <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Focused Reading Panel for Active Polarity */}
        <div
          role="tabpanel"
          className="mt-10 grid grid-cols-1 items-start gap-10 border-t border-[#D9D2C4] pt-10 lg:grid-cols-12 dark:border-[#2A2E37]"
        >
          <div className={activeAxis.image ? 'lg:col-span-7' : 'lg:col-span-12 max-w-4xl'}>
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h3 className="font-editorial text-2xl font-semibold text-[#1C1917] sm:text-3xl dark:text-[#F4F0E8]">
                ביאור יסוד ה{activeAxis.title}
              </h3>
              <button
                type="button"
                onClick={() => onJumpToTime(activeAxis.startTime)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[#1E3A8A] transition-colors hover:underline underline-offset-4 dark:text-[#93C5FD]"
              >
                <span>מעבר לתמליל מדקה</span>
                <span className="font-mono tabular-nums" dir="ltr">{activeAxis.startTime}</span>
                <ArrowUpLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-base leading-[1.85] text-[#292524] dark:text-[#DDD9D0]">
              {activeAxis.deepExplanation.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {/* Pull quote with subtle top/bottom hairline rules */}
            <blockquote className="mt-8 border-y border-[#D9D2C4] py-6 dark:border-[#2A2E37]">
              <p className="font-editorial text-xl font-normal leading-relaxed text-[#1C1917] sm:text-2xl dark:text-[#F4F0E8]">
                ״{activeAxis.quote.text}״
              </p>
              <footer className="mt-3 flex items-center justify-between text-xs text-[#57534E] dark:text-[#A8A29E]">
                <span>מתוך דברי השיעור</span>
                <button
                  type="button"
                  onClick={() => onJumpToTime(activeAxis.quote.time)}
                  className="font-mono tabular-nums text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
                >
                  <span dir="ltr">{activeAxis.quote.time}</span>
                </button>
              </footer>
            </blockquote>
          </div>

          {activeAxis.image && (
            <figure className="lg:col-span-5">
              <div className="aspect-[16/10] overflow-hidden border border-[#D9D2C4] bg-[#E9E4D9] dark:border-[#2A2E37] dark:bg-[#191D24]">
                {!imgFailed[activeAxis.id] ? (
                  <img
                    src={activeAxis.image}
                    alt={activeAxis.imageCaption ?? activeAxis.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setImgFailed((prev) => ({ ...prev, [activeAxis.id]: true }))
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center p-6 text-center font-editorial text-xl text-[#1E3A8A] dark:text-[#93C5FD]">
                    ״{activeAxis.israelVerse}״
                  </div>
                )}
              </div>
              {activeAxis.imageCaption && (
                <figcaption className="mt-2.5 text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
                  {activeAxis.imageCaption}
                </figcaption>
              )}
            </figure>
          )}
        </div>
      </div>
    </section>
  );
}
