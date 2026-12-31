import { LayoutGrid, Library, Maximize2, Menu, Moon, Presentation, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  notebookCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenArchive: () => void;
  onOpenNotebook: () => void;
  onOpenSlides: () => void;
  onOpenSlidesFullscreen: () => void;
  onOpenSlidesOverview: () => void;
}

const NAV_LINKS = [
  { href: '#chapters', label: 'מהלך השיעור' },
  { href: '#polarities', label: 'יסודות השיעור' },
  { href: '#sources', label: 'מראה מקומות' },
  { href: '#transcript', label: 'התמליל המלא' },
];

export function Header({
  notebookCount,
  theme,
  onToggleTheme,
  onOpenArchive,
  onOpenNotebook,
  onOpenSlides,
  onOpenSlidesFullscreen,
  onOpenSlidesOverview,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9D2C4] bg-[#F8F6F1]/95 backdrop-blur-sm dark:border-[#2A2E37] dark:bg-[#111317]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-5 sm:px-6 lg:gap-7 lg:px-10">
        {/* Zone 1: Clickable Rav portrait logo + שיעור"ם wordmark (opens Archive) */}
        <button
          type="button"
          onClick={onOpenArchive}
          aria-label="לארכיון השיעורים — שיעור״ם (שיעורי ר׳ משה זצ״ל)"
          title="לארכיון השיעורים"
          className="group inline-flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-sm py-1 text-right transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)]"
        >
          <img
            src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
            alt=""
            aria-hidden="true"
            className="h-9 w-9 shrink-0 rounded-sm border border-[#D9D2C4] bg-[#F8F6F1] object-cover grayscale contrast-110 transition-transform group-hover:scale-[1.03] dark:border-[#3A4150]"
          />
          <span className="font-editorial text-lg font-bold tracking-tight text-[#1C1917] transition-colors group-hover:text-[var(--accent-text)] sm:text-xl dark:text-[#F4F0E8]">
            שיעור״ם
          </span>
        </button>

        {/* Zone 2: 4 single-line text nav links */}
        <nav
          aria-label="ניווט ראשי"
          className="hidden items-center gap-4 text-sm font-medium text-[#57534E] md:flex lg:gap-6 dark:text-[#B4B0A8]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-[var(--accent-fill)] hover:text-[#1C1917] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-fill)] dark:hover:text-[#F4F0E8]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Slides primary split CTA (open / overview / fullscreen) + Notebook + Theme + mobile menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label="פעולות מצגת השיעור"
            className="inline-flex h-9 shrink-0 items-stretch overflow-hidden rounded-sm bg-[var(--accent-primary)] text-white"
          >
            <button
              type="button"
              onClick={onOpenSlides}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap px-2.5 text-xs font-medium transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:px-3"
            >
              <Presentation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>מצגת</span>
            </button>

            <button
              type="button"
              onClick={onOpenSlidesOverview}
              aria-label="פתח תצוגת שקופיות מרובות"
              title="כל השקפים"
              className="inline-flex w-8 cursor-pointer items-center justify-center border-r border-white/20 transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:w-9"
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenSlidesFullscreen}
              aria-label="פתח מצגת במסך מלא"
              title="מסך מלא"
              className="inline-flex w-8 cursor-pointer items-center justify-center border-r border-white/20 transition-colors hover:bg-[var(--accent-hover)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:w-9"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNotebook}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-sm border border-[#D9D2C4] bg-white px-2.5 text-xs font-medium text-[#1C1917] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] sm:px-3.5 dark:border-[#2E3442] dark:bg-[#181C23] dark:text-[#F4F0E8]"
          >
            <span className="sm:hidden">
              {notebookCount > 0 ? `מחברת (${notebookCount})` : 'מחברת'}
            </span>
            <span className="hidden sm:inline">
              {notebookCount > 0 ? `מחברת לימוד (${notebookCount})` : 'מחברת לימוד'}
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'עבור למצב קריאה כהה' : 'עבור למצב קריאה בהיר'}
            title={theme === 'light' ? 'מצב קריאה כהה' : 'מצב קריאה בהיר'}
            className="hidden h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm border border-[#D9D2C4] bg-white px-2.5 text-xs font-medium text-[#44403C] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] md:inline-flex lg:px-3 dark:border-[#2E3442] dark:bg-[#181C23] dark:text-[#D5D0C6]"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">כהה</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">בהיר</span>
              </>
            )}
          </button>

          <div className="hidden xl:flex">
            <PWAInstallButton variant="header" />
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'סגור תפריט ניווט' : 'פתח תפריט ניווט'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-[#1C1917] transition-colors hover:bg-[#E9E4D9] md:hidden dark:text-[#F4F0E8] dark:hover:bg-[#20242C]"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="ניווט נייד"
          className="border-t border-[#D9D2C4] bg-[#F8F6F1] px-6 py-4 md:hidden dark:border-[#2A2E37] dark:bg-[#111317]"
        >
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                onToggleTheme();
                setMobileMenuOpen(false);
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border-b border-[#D9D2C4] text-right text-sm font-medium text-[var(--accent-text)] dark:border-[#2A2E37]"
            >
              <span>{theme === 'light' ? 'מצב קריאה כהה' : 'מצב קריאה בהיר'}</span>
              {theme === 'light' ? (
                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                onOpenArchive();
                setMobileMenuOpen(false);
              }}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border-b border-[#D9D2C4] text-right text-sm font-medium text-[#1C1917] dark:border-[#2A2E37] dark:text-[#F4F0E8]"
            >
              <span>ארכיון השיעורים (שיעור״ם)</span>
              <Library className="h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
            </button>
            <PWAInstallButton variant="menu" onAfterAction={() => setMobileMenuOpen(false)} />
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[44px] items-center border-b border-[#E9E4D9] text-sm font-medium text-[#1C1917] last:border-b-0 dark:border-[#20242C] dark:text-[#F4F0E8]"
              >
                {link.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
