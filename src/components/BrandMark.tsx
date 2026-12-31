interface BrandMarkProps {
  /** Render inside a quiet square frame matching the header aesthetic */
  className?: string;
  /** 'accent' tints dark ink to the active shiur accent; 'neutral' uses charcoal ink */
  tone?: 'accent' | 'neutral';
}

/**
 * Monochrome portrait emblem of HaGaon R' Moshe Shapira zt"l rendered on a light
 * paper ground with dark ink tinted via CSS alpha mask so it is never inverted
 * into a negative, even in dark mode.
 */
export function BrandMark({ className = 'h-9 w-9', tone = 'accent' }: BrandMarkProps) {
  const maskUrl = `${import.meta.env.BASE_URL}brand-mark-mask.png`;

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-sm border bg-[#F8F6F1] transition-colors dark:bg-[#EFEBE3] ${
        tone === 'neutral'
          ? 'border-[#D9D2C4] dark:border-[#3A4150]'
          : 'border-[var(--accent-border)]'
      } ${className}`}
    >
      <span
        className={`block h-full w-full transition-colors ${
          tone === 'neutral' ? 'bg-[#1C1917]' : 'bg-[var(--accent-primary)]'
        }`}
        style={{
          WebkitMaskImage: `url("${maskUrl}")`,
          maskImage: `url("${maskUrl}")`,
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
        }}
      />
    </span>
  );
}
