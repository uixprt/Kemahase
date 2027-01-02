import { ArrowDownLeft, Check, FileText, LayoutGrid, Maximize2, Presentation, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import shareMeta from '../data/shareMeta.json';
import { getPublicSiteBaseUrl } from '../data/shiurim/mediaUrl';
import { ShiurDefinition } from '../types';

interface HeroSectionProps {
  shiur: ShiurDefinition;
  completedCount: number;
  onJumpToTranscript: () => void;
  onOpenSlides: () => void;
  onOpenSlidesFullscreen: () => void;
  onOpenSlidesOverview: () => void;
  onOpenArticle?: () => void;
}

export function HeroSection({
  shiur,
  completedCount,
  onJumpToTranscript,
  onOpenSlides,
  onOpenSlidesFullscreen,
  onOpenSlidesOverview,
  onOpenArticle,
}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    setImgError(false);
    setCopiedShare(false);
  }, [shiur.id]);

  const handleShareShiur = async () => {
    const meta = shareMeta.shiurim.find((item) => item.id === shiur.id);
    const siteBaseUrl = getPublicSiteBaseUrl();
    const shareUrl = meta
      ? `${siteBaseUrl}share/${encodeURIComponent(shiur.id)}/`
      : window.location.href;
    const shareTitle = meta?.title ?? shiur.title;
    const shareText = meta?.description ?? shiur.heroSummary;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch {
        // Fall through to clipboard copy if user dismissed share sheet or share is blocked
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 2400);
    } catch {
      setCopiedShare(false);
    }
  };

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
                <span>{shiur.subtitleMeta}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums" dir="ltr">{shiur.durationLabel}</span>
              </p>

              <h1 className="font-editorial mt-5 max-w-2xl text-3xl font-semibold leading-[1.18] tracking-tight text-[#1C1917] [text-wrap:balance] sm:text-4xl lg:text-[3.1rem] dark:text-[#F4F0E8]">
                {shiur.title}
              </h1>

              <p className="mt-6 max-w-xl text-base leading-[1.8] text-[#44403C] sm:text-lg dark:text-[#CFCBC2]">
                {shiur.heroSummary}
              </p>
            </div>

            <div className="mt-9 flex flex-wrap items-center gap-3 sm:gap-4">
              <div
                role="group"
                aria-label="פתיחת מצגת השיעור"
                className="inline-flex min-h-[44px] max-w-full items-stretch overflow-hidden rounded-sm bg-[var(--accent-primary)] text-white"
              >
                <button
                  type="button"
                  onClick={onOpenSlides}
                  className="inline-flex min-w-0 cursor-pointer items-center gap-2 whitespace-nowrap px-3.5 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:px-5"
                >
                  <Presentation className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">פתח מצגת השיעור ({shiur.slides.length} שקפים)</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenSlidesOverview}
                  aria-label="פתח תצוגת שקופיות מרובות"
                  title="שקופיות מרובות"
                  className="inline-flex w-10 shrink-0 cursor-pointer items-center justify-center border-r border-white/20 transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:w-11"
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onOpenSlidesFullscreen}
                  aria-label="פתח מצגת במסך מלא"
                  title="מסך מלא"
                  className="inline-flex w-10 shrink-0 cursor-pointer items-center justify-center border-r border-white/20 transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:w-11"
                >
                  <Maximize2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <a
                href="#chapters"
                className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-sm border border-[#1C1917]/25 px-5 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] dark:border-[#EFEBE3]/25 dark:text-[#F4F0E8]"
              >
                <span>מהלך השיעור</span>
                <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onJumpToTranscript}
                className="inline-flex min-h-[44px] cursor-pointer items-center whitespace-nowrap px-2 py-2.5 text-sm font-medium text-[#57534E] underline decoration-[#C9C0B0] underline-offset-4 transition-colors hover:text-[var(--accent-text)] hover:decoration-[var(--accent-fill)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] dark:text-[#CFCBC2] dark:decoration-[#41495A]"
              >
                מעבר לתמליל המלא
              </button>
              {onOpenArticle && (
                <button
                  type="button"
                  onClick={onOpenArticle}
                  title="פתיחת מאמר ערוך ומנוקד להדפסה ושמירה כ־PDF"
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap px-2 py-2.5 text-sm font-medium text-[#57534E] transition-colors hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] dark:text-[#CFCBC2]"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  <span>מאמר ערוך · PDF</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleShareShiur}
                aria-label="שתף קישור לשיעור זה"
                title="שתף קישור לשיעור עם תמונת השיעור ותיאור"
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 whitespace-nowrap px-2 py-2.5 text-sm font-medium text-[#57534E] transition-colors hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] dark:text-[#CFCBC2]"
              >
                {copiedShare ? (
                  <>
                    <Check className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                    <span className="text-[var(--accent-text)]">הקישור הועתק</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>שתף</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <figure className="flex flex-col lg:col-span-5">
            <div className="relative h-full min-h-[280px] overflow-hidden border border-[#D9D2C4] bg-[#E9E4D9] dark:border-[#2A2E37] dark:bg-[#191D24]">
              {!imgError ? (
                <img
                  src={shiur.heroImage}
                  alt={shiur.heroImageAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-[#E9E4D9] p-8 text-center dark:bg-[#191D24]">
                  <p className="font-editorial text-2xl font-semibold text-[var(--accent-text)]">
                    {shiur.heroFallbackTitle}
                  </p>
                  <p className="mt-2 text-xs text-[#57534E] dark:text-[#A8A29E]">
                    {shiur.heroFallbackSubtitle}
                  </p>
                </div>
              )}
            </div>
          </figure>
        </div>

        {/* Full-width quiet typographic summary strip below hero split */}
        <div className="grid grid-cols-2 border-t border-[#D9D2C4] py-6 sm:grid-cols-4 dark:border-[#2A2E37]">
          <div className="border-l border-[#D9D2C4] pl-4 first:pr-0 sm:pl-6 dark:border-[#2A2E37]">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">
              {shiur.chapters.length}
            </p>
            <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
              פרקים מרכזיים במהלך השיעור
            </p>
          </div>
          <div className="border-l-0 pr-4 sm:border-l sm:border-[#D9D2C4] sm:px-6 dark:border-[#2A2E37]">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">
              {shiur.polarities.length}
            </p>
            <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
              {shiur.heroSummaryAxesLabel}
            </p>
          </div>
          <div className="mt-5 border-l border-[#D9D2C4] pl-4 sm:mt-0 sm:px-6 dark:border-[#2A2E37]">
            <p className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] dark:text-[#F4F0E8]">
              {shiur.sources.length}
            </p>
            <p className="mt-0.5 text-xs text-[#57534E] dark:text-[#A8A29E]">
              מראה מקומות וציטוטים מרכזיים
            </p>
          </div>
          <div className="mt-5 pr-4 sm:mt-0 sm:pr-6">
            <p className="font-mono text-2xl font-medium tabular-nums text-[var(--accent-text)]">
              {completedCount}/{shiur.chapters.length}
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
