import { useEffect, useRef, useState } from 'react';
import { ArrowUpLeft } from 'lucide-react';
import { PolarityAxis } from '../data/shiurContent';
import { ShiurDefinition } from '../types';

interface PolaritiesSectionProps {
  shiur: ShiurDefinition;
  onJumpToTime: (time: string) => void;
}

export function PolaritiesSection({ shiur, onJumpToTime }: PolaritiesSectionProps) {
  const axes = shiur.polarities;
  const [selectedId, setSelectedId] = useState<string>(axes[0].id);
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});
  const tablistRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    setSelectedId(axes[0].id);
  }, [shiur.id, axes]);

  const activeAxis: PolarityAxis =
    axes.find((axis) => axis.id === selectedId) ?? axes[0];

  // Smoothly pull the active tab to the horizontal center of the scrollable tablist (RTL-safe, no page scroll)
  useEffect(() => {
    const tablist = tablistRef.current;
    const tab = tabRefs.current[activeAxis.id];
    if (!tablist || !tab) return;
    if (tablist.scrollWidth <= tablist.clientWidth + 1) return;

    const listRect = tablist.getBoundingClientRect();
    const tabRect = tab.getBoundingClientRect();
    const delta = tabRect.left + tabRect.width / 2 - (listRect.left + listRect.width / 2);
    if (Math.abs(delta) < 1) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    tablist.scrollBy({
      left: delta,
      behavior: prefersReduced ? 'auto' : 'smooth',
    });
  }, [activeAxis.id, shiur.id]);

  return (
    <section
      id="polarities"
      className="border-b border-[#D9D2C4] bg-[#F2EFE8] py-16 dark:border-[#2A2E37] dark:bg-[#161920] lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col justify-between gap-6 border-b border-[#D9D2C4] pb-8 lg:flex-row lg:items-end dark:border-[#2A2E37]">
          <div className="min-w-0 max-w-2xl">
            <p className="text-xs font-medium text-[var(--accent-text)]">
              {shiur.polaritiesEyebrow}
            </p>
            <h2 className="font-editorial mt-2 text-3xl font-semibold leading-tight text-[#1C1917] [text-wrap:balance] sm:text-4xl dark:text-[#F4F0E8]">
              {shiur.polaritiesHeading}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#57534E] sm:text-base dark:text-[#B4B0A8]">
              {shiur.polaritiesDescription}
            </p>
          </div>

          {/* Interactive segmented filter control — single-row scrollable strip on mobile/tablet, compact on desktop */}
          <div
            ref={tablistRef}
            role="tablist"
            aria-label="בחירת יסוד לעיון"
            className="flex w-full max-w-full flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain rounded-sm border border-[#D9D2C4] bg-[#F8F6F1] p-1 lg:inline-flex lg:w-auto lg:shrink-0 dark:border-[#2A2E37] dark:bg-[#111317]"
          >
            {axes.map((axis) => {
              const isSelected = axis.id === activeAxis.id;
              return (
                <button
                  key={axis.id}
                  ref={(el) => {
                    tabRefs.current[axis.id] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(axis.id)}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-sm px-4 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] sm:text-sm ${
                    isSelected
                      ? 'bg-[var(--accent-primary)] text-white'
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
        <div className="mt-8 w-full max-w-full overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-right">
            <thead>
              <tr className="border-b border-[#1C1917]/20 text-xs font-semibold text-[#57534E] dark:border-[#EFEBE3]/20 dark:text-[#A8A29E]">
                <th className="py-3.5 pl-4 font-medium">{shiur.polaritiesTableCol1}</th>
                <th className="py-3.5 px-4 font-medium">{shiur.polaritiesTableCol2}</th>
                <th className="py-3.5 px-4 font-medium">{shiur.polaritiesTableCol3}</th>
                <th className="py-3.5 px-4 font-medium">{shiur.polaritiesTableCol4}</th>
                <th className="py-3.5 pr-4 font-medium">{shiur.polaritiesTableCol5}</th>
              </tr>
            </thead>
            <tbody>
              {axes.map((axis) => {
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
                            ? 'text-[var(--accent-text)]'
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
                      <div className="mt-1 font-editorial text-xs italic text-[var(--accent-text)]">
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
                        className="mt-1.5 inline-flex items-center gap-1 font-mono text-xs tabular-nums text-[var(--accent-text)] underline-offset-4 hover:underline"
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
                {shiur.polaritiesAxisPrefix}{activeAxis.title}
              </h3>
              <button
                type="button"
                onClick={() => onJumpToTime(activeAxis.startTime)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-[var(--accent-text)] transition-colors hover:underline underline-offset-4"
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
                  className="font-mono tabular-nums text-[var(--accent-text)] hover:underline"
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
                  <div className="flex h-full w-full items-center justify-center p-6 text-center font-editorial text-xl text-[var(--accent-text)]">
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
