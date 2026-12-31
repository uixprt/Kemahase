import { ShiurSlide } from '../data/slidesData';
import { SlideBackground } from '../data/slideBackgrounds';

interface SlideCanvasProps {
  slide: ShiurSlide;
  getBackground: (slideId: number) => SlideBackground;
  footerLabel: string;
  compact?: boolean;
  totalSlides?: number;
}

export function SlideCanvas({
  slide,
  getBackground,
  footerLabel,
  compact = false,
  totalSlides = 60,
}: SlideCanvasProps) {
  const bg = getBackground(slide.id);

  // Calibrated contrast scrims guaranteeing WCAG AA/AAA text contrast in both light and dark modes
  const scrimClass = bg.isBright
    ? 'bg-gradient-to-b from-[#FCFBF8]/88 via-[#FAF8F2]/80 to-[#F7F3EA]/90 dark:from-[#0B0E14]/82 dark:via-[#0F131C]/74 dark:to-[#0A0D12]/86'
    : 'bg-gradient-to-b from-[#FCFBF8]/90 via-[#FBF9F4]/83 to-[#F8F5EE]/92 dark:from-[#0B0E14]/76 dark:via-[#0F131C]/66 dark:to-[#0A0D12]/82';

  const frameClass = compact
    ? 'aspect-[16/9] overflow-hidden p-3'
    : 'min-h-[300px] sm:min-h-[380px] lg:aspect-[16/9] lg:min-h-0 p-5 sm:p-8 lg:p-11';

  const cardSurfaceClass =
    'border border-[#C8BFAF]/90 bg-[#FCFBF8]/90 backdrop-blur-[2px] dark:border-[#343C4D]/90 dark:bg-[#121722]/86';

  return (
    <article
      aria-label={`שקף ${slide.number} מתוך ${totalSlides}: ${slide.title}`}
      className={`relative flex w-full flex-col justify-between border border-[#C9C0B0] bg-gradient-to-br from-[#F3EFE6] to-[#E6DFD2] text-[#141210] dark:border-[#2E3442] dark:from-[#121620] dark:to-[#181E2B] dark:text-[#F6F2E9] ${frameClass}`}
    >
      {/* Full-bleed atmospheric background photograph */}
      <img
        src={bg.src}
        alt=""
        aria-hidden="true"
        loading={compact ? 'lazy' : 'eager'}
        decoding="async"
        referrerPolicy="no-referrer"
        className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${bg.positionClass} opacity-95 transition-opacity duration-300 dark:opacity-100`}
      />

      {/* Measured contrast scrim for accessible typography */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${scrimClass}`}
      />

      {/* Foreground Slide Content */}
      <div className="relative z-10 flex h-full min-h-0 flex-1 flex-col justify-between gap-4 sm:gap-5">
        {/* Top hairline meta row */}
        <div
          className={`flex items-center justify-between gap-3 border-b border-[#B8AE9E]/75 dark:border-[#41495A]/80 ${
            compact ? 'pb-1 text-[8px]' : 'pb-2.5 text-xs'
          }`}
        >
          <span className="truncate font-semibold text-[var(--accent-text-strong)]">
            {slide.kicker}
          </span>
          <span className="shrink-0 font-mono font-medium tabular-nums text-[#3F3A36] dark:text-[#D5D0C6]">
            {slide.number} / {totalSlides}
          </span>
        </div>

        {/* Slide Main Content by Layout */}
        <div className="my-auto min-w-0 py-1 sm:py-2">
          {slide.layout === 'cover' && (
            <div className={compact ? 'text-center' : 'mx-auto max-w-3xl text-center py-4 sm:py-6'}>
              <h3
                className={`font-editorial font-bold leading-[1.2] text-[#141210] [text-wrap:balance] dark:text-[#FAF7F0] ${
                  compact
                    ? 'line-clamp-2 text-[10px]'
                    : 'text-2xl sm:text-4xl lg:text-[2.75rem]'
                }`}
              >
                {slide.title}
              </h3>
              {slide.subtitle && !compact && (
                <>
                  <div className="mx-auto my-4 h-px w-20 bg-[var(--accent-text-strong)]/60" />
                  <p className="font-editorial text-base leading-relaxed text-[#2F2B28] sm:text-xl dark:text-[#E5E0D6]">
                    {slide.subtitle}
                  </p>
                </>
              )}
            </div>
          )}

          {slide.layout === 'quote' && (
            <div className="mx-auto max-w-3xl text-center">
              {!compact && (
                <p className="mb-3 text-xs font-semibold text-[#3F3A36] dark:text-[#D5D0C6]">
                  {slide.title}
                </p>
              )}
              <blockquote
                className={`font-editorial font-medium leading-[1.48] text-[#141210] [text-wrap:balance] dark:text-[#FAF7F0] ${
                  compact
                    ? 'line-clamp-3 text-[9px]'
                    : 'text-lg sm:text-2xl lg:text-[1.95rem]'
                }`}
              >
                ״{slide.quoteText}״
              </blockquote>
              {slide.quoteSource && !compact && (
                <p className="mt-4 font-mono text-xs font-medium text-[var(--accent-text-strong)]">
                  {slide.quoteSource}
                </p>
              )}
            </div>
          )}

          {slide.layout === 'verse' && (
            <div className="mx-auto max-w-3xl">
              <h3
                className={`font-editorial font-bold text-[#141210] [text-wrap:balance] dark:text-[#FAF7F0] ${
                  compact ? 'line-clamp-1 text-[9px]' : 'text-lg sm:text-2xl'
                }`}
              >
                {slide.title}
              </h3>
              {slide.quoteText && (
                <div
                  className={`border-y border-[#B8AE9E]/80 dark:border-[#465064]/80 ${
                    compact ? 'my-1 py-0.5' : 'my-4 py-3.5 sm:py-4'
                  }`}
                >
                  <p
                    className={`font-editorial font-semibold leading-snug text-[var(--accent-text-strong)] ${
                      compact
                        ? 'line-clamp-2 text-[8px]'
                        : 'text-lg sm:text-2xl lg:text-[1.7rem]'
                    }`}
                  >
                    ״{slide.quoteText}״
                  </p>
                  {slide.quoteSource && !compact && (
                    <p className="mt-2 text-xs font-medium text-[#3F3A36] dark:text-[#D5D0C6]">
                      {slide.quoteSource}
                    </p>
                  )}
                </div>
              )}
              {slide.points && !compact && (
                <ul className="space-y-2.5 text-sm leading-relaxed text-[#1E1B18] sm:text-[16px] dark:text-[#EFEBE2]">
                  {slide.points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-text-strong)]"
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {slide.layout === 'list' && (
            <div className="mx-auto max-w-3xl">
              <h3
                className={`font-editorial font-bold leading-snug text-[#141210] [text-wrap:balance] dark:text-[#FAF7F0] ${
                  compact ? 'line-clamp-2 text-[10px]' : 'text-lg sm:text-2xl lg:text-[1.85rem]'
                }`}
              >
                {slide.title}
              </h3>
              {slide.points && !compact && (
                <ul className="mt-5 space-y-3 text-sm leading-relaxed text-[#1E1B18] sm:mt-6 sm:space-y-3.5 sm:text-[15.5px] lg:text-[16.5px] dark:text-[#F1EDE4]">
                  {slide.points.map((pt, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3 border-b border-[#C8BFAF]/55 pb-3 last:border-b-0 last:pb-0 dark:border-[#3D4658]/65"
                    >
                      <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold tabular-nums text-[var(--accent-text-strong)]">
                        0{i + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {slide.layout === 'contrast' && (
            <div className="mx-auto max-w-4xl">
              <h3
                className={`font-editorial font-bold text-[#141210] [text-wrap:balance] dark:text-[#FAF7F0] ${
                  compact
                    ? 'mb-1 line-clamp-1 text-[9px]'
                    : 'mb-4 text-lg sm:mb-6 sm:text-2xl lg:text-[1.85rem]'
                }`}
              >
                {slide.title}
              </h3>
              <div
                className={`grid ${
                  compact ? 'grid-cols-2 gap-1.5' : 'grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5'
                }`}
              >
                <div className={`${cardSurfaceClass} ${compact ? 'p-1' : 'p-4 sm:p-5 lg:p-6'}`}>
                  <p
                    className={`font-semibold text-[#3F3A36] dark:text-[#D1CCC2] ${
                      compact ? 'truncate text-[7px]' : 'text-xs'
                    }`}
                  >
                    {slide.left?.heading}
                  </p>
                  <p
                    className={`font-editorial font-semibold leading-snug text-[#141210] dark:text-[#FAF7F0] ${
                      compact
                        ? 'mt-0.5 line-clamp-2 text-[7px]'
                        : 'mt-1.5 text-base sm:text-xl lg:text-[1.4rem]'
                    }`}
                  >
                    {slide.left?.text}
                  </p>
                  {slide.left?.sub && !compact && (
                    <p className="mt-2.5 text-xs leading-relaxed text-[#332F2B] sm:text-sm dark:text-[#DAD5CB]">
                      {slide.left.sub}
                    </p>
                  )}
                </div>

                <div
                  className={`border border-[var(--accent-border)] bg-[var(--accent-surface)] backdrop-blur-[2px] ${
                    compact ? 'p-1' : 'p-4 sm:p-5 lg:p-6'
                  }`}
                >
                  <p
                    className={`font-semibold text-[var(--accent-text-strong)] ${
                      compact ? 'truncate text-[7px]' : 'text-xs'
                    }`}
                  >
                    {slide.right?.heading}
                  </p>
                  <p
                    className={`font-editorial font-semibold leading-snug text-[#141210] dark:text-[#FAF7F0] ${
                      compact
                        ? 'mt-0.5 line-clamp-2 text-[7px]'
                        : 'mt-1.5 text-base sm:text-xl lg:text-[1.4rem]'
                    }`}
                  >
                    {slide.right?.text}
                  </p>
                  {slide.right?.sub && !compact && (
                    <p className="mt-2.5 text-xs leading-relaxed text-[#252A34] sm:text-sm dark:text-[#E2E8F0]">
                      {slide.right.sub}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {slide.layout === 'diagram-flow' && slide.steps && (
            <div>
              <h3
                className={`font-editorial font-bold text-[#141210] [text-wrap:balance] dark:text-[#FAF7F0] ${
                  compact
                    ? 'mb-1 line-clamp-1 text-[9px]'
                    : 'mb-4 text-lg sm:mb-6 sm:text-2xl lg:text-[1.85rem]'
                }`}
              >
                {slide.title}
              </h3>
              <div
                className={`grid ${
                  compact
                    ? 'grid-cols-2 gap-1'
                    : 'grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3.5 lg:grid-cols-4 lg:gap-4'
                }`}
              >
                {slide.steps.map((step, idx) => (
                  <div
                    key={idx}
                    className={`${cardSurfaceClass} ${compact ? 'p-1' : 'p-3.5 sm:p-4'}`}
                  >
                    <span
                      className={`font-mono font-semibold tabular-nums text-[var(--accent-text-strong)] ${
                        compact ? 'text-[6px]' : 'text-xs'
                      }`}
                    >
                      0{idx + 1}
                    </span>
                    <p
                      className={`font-editorial font-semibold leading-snug text-[#141210] dark:text-[#FAF7F0] ${
                        compact
                          ? 'truncate text-[7px]'
                          : 'mt-1 text-base sm:mt-1.5 sm:text-[1.08rem]'
                      }`}
                    >
                      {step.label}
                    </p>
                    {!compact && (
                      <p className="mt-1.5 text-xs leading-relaxed text-[#332F2B] sm:text-[13px] dark:text-[#DAD5CB]">
                        {step.detail}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide.layout === 'diagram-three' && slide.pillars && (
            <div>
              <h3
                className={`font-editorial font-bold text-[#141210] [text-wrap:balance] dark:text-[#FAF7F0] ${
                  compact
                    ? 'mb-1 line-clamp-1 text-[9px]'
                    : 'mb-4 text-lg sm:mb-6 sm:text-2xl lg:text-[1.85rem]'
                }`}
              >
                {slide.title}
              </h3>
              <div
                className={`grid ${
                  compact ? 'grid-cols-3 gap-1' : 'grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4 lg:gap-5'
                }`}
              >
                {slide.pillars.map((pillar, idx) => (
                  <div
                    key={idx}
                    className={`${cardSurfaceClass} ${compact ? 'p-1' : 'p-4 sm:p-5'}`}
                  >
                    <p
                      className={`font-editorial font-bold text-[var(--accent-text-strong)] ${
                        compact ? 'truncate text-[8px]' : 'text-xl sm:text-2xl'
                      }`}
                    >
                      {pillar.title}
                    </p>
                    {!compact && (
                      <>
                        <p className="mt-1 text-xs font-semibold text-[#3F3A36] dark:text-[#D1CCC2]">
                          {pillar.sub}
                        </p>
                        <div className="my-2.5 h-px w-10 bg-[#B8AE9E] dark:bg-[#465064]" />
                        <p className="text-sm leading-relaxed text-[#1E1B18] dark:text-[#ECE8DF]">
                          {pillar.detail}
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {slide.layout === 'diagram-echad' && slide.pillars && (
            <div>
              <h3
                className={`font-editorial font-bold text-[#141210] [text-wrap:balance] dark:text-[#FAF7F0] ${
                  compact
                    ? 'mb-1 line-clamp-1 text-[9px]'
                    : 'mb-4 text-lg sm:mb-6 sm:text-2xl lg:text-[1.85rem]'
                }`}
              >
                {slide.title}
              </h3>
              <div
                className={`grid grid-cols-3 ${compact ? 'gap-1' : 'gap-2.5 sm:gap-5 lg:gap-6'}`}
              >
                {slide.pillars.map((pillar, idx) => (
                  <div
                    key={idx}
                    className={`flex flex-col items-center text-center ${cardSurfaceClass} ${
                      compact ? 'p-1' : 'p-3 sm:p-5 lg:p-6'
                    }`}
                  >
                    <span
                      className={`font-editorial font-bold leading-none text-[var(--accent-text-strong)] ${
                        compact ? 'text-sm' : 'text-4xl sm:text-5xl lg:text-6xl'
                      }`}
                    >
                      {pillar.title}
                    </span>
                    {!compact && (
                      <>
                        <p className="mt-2 text-xs font-semibold text-[#141210] sm:mt-3 sm:text-sm dark:text-[#FAF7F0]">
                          {pillar.sub}
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-[#332F2B] sm:text-xs dark:text-[#DAD5CB]">
                          {pillar.detail}
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom hairline bar */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-t border-[#B8AE9E]/75 text-[#3F3A36] dark:border-[#41495A]/80 dark:text-[#D5D0C6] ${
            compact ? 'pt-0.5 text-[7px] flex-nowrap' : 'pt-2.5 text-xs'
          }`}
        >
          <span className={compact ? 'truncate' : 'font-medium'}>
            {slide.closing ?? footerLabel}
          </span>
          <span
            className="inline-flex shrink-0 items-center gap-1 font-mono font-medium tabular-nums [unicode-bidi:isolate]"
            dir="ltr"
          >
            <span>{slide.time}</span>
            <span aria-hidden="true">–</span>
            <span>{slide.endTime}</span>
          </span>
        </div>
      </div>
    </article>
  );
}
