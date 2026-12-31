import { LayoutGrid, Maximize2, Menu, Moon, Presentation, Sun, X } from 'lucide-react';
import { useState } from 'react';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  notebookCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenNotebook: () => void;
  onOpenSlides: () => void;
  onOpenSlidesFullscreen: () => void;
  onOpenSlidesOverview: () => void;
}

const NAV_LINKS = [
  { href: '#chapters', label: 'מהלך השיעור' },
  { href: '#polarities', label: 'שלושת היסודות' },
  { href: '#sources', label: 'מראה מקומות' },
  { href: '#transcript', label: 'התמליל המלא' },
];

export function Header({
  notebookCount,
  theme,
  onToggleTheme,
  onOpenNotebook,
  onOpenSlides,
  onOpenSlidesFullscreen,
  onOpenSlidesOverview,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9D2C4] bg-[#F8F6F1]/95 backdrop-blur-sm dark:border-[#2A2E37] dark:bg-[#111317]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-6 sm:px-6 lg:gap-8 lg:px-10">
        {/* Zone 1: Single-element display wordmark */}
        <a
          href="#top"
          className="font-editorial whitespace-nowrap shrink-0 text-lg font-bold tracking-tight text-[#1C1917] transition-colors hover:text-[#1E3A8A] sm:text-xl dark:text-[#F4F0E8] dark:hover:text-[#93C5FD]"
        >
          שורש הגאולה
        </a>

        {/* Zone 2: 4 single-line text nav links */}
        <nav
          aria-label="ניווט ראשי"
          className="hidden items-center gap-4 text-sm font-medium text-[#57534E] md:flex lg:gap-6 dark:text-[#B4B0A8]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 border-b border-transparent py-1 transition-colors hover:border-[#1E3A8A] hover:text-[#1C1917] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] dark:hover:border-[#93C5FD] dark:hover:text-[#F4F0E8]"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Slides primary split CTA (open / overview / fullscreen) + Notebook button + mobile menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label="פעולות מצגת השיעור"
            className="inline-flex h-9 shrink-0 items-stretch overflow-hidden rounded-sm bg-[#1E3A8A] text-white dark:bg-[#2B4EA2]"
          >
            <button
              type="button"
              onClick={onOpenSlides}
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap px-2.5 text-xs font-medium transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:px-3 dark:hover:bg-[#3B5FBC]"
            >
              <Presentation className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>מצגת</span>
            </button>

            <button
              type="button"
              onClick={onOpenSlidesOverview}
              aria-label="פתח תצוגת שקופיות מרובות"
              title="כל השקפים"
              className="inline-flex w-8 cursor-pointer items-center justify-center border-r border-white/20 transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:w-9 dark:hover:bg-[#3B5FBC]"
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenSlidesFullscreen}
              aria-label="פתח מצגת במסך מלא"
              title="מסך מלא"
              className="inline-flex w-8 cursor-pointer items-center justify-center border-r border-white/20 transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:w-9 dark:hover:bg-[#3B5FBC]"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenNotebook}
            className="inline-flex h-9 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-sm border border-[#D9D2C4] bg-white px-2.5 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] sm:px-3.5 dark:border-[#2E3442] dark:bg-[#181C23] dark:text-[#F4F0E8] dark:hover:border-[#93C5FD] dark:hover:text-[#93C5FD]"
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
            className="hidden h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm border border-[#D9D2C4] bg-white px-2.5 text-xs font-medium text-[#44403C] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] md:inline-flex lg:px-3 dark:border-[#2E3442] dark:bg-[#181C23] dark:text-[#D5D0C6] dark:hover:border-[#93C5FD] dark:hover:text-[#F4F0E8]"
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
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border-b border-[#D9D2C4] text-right text-sm font-medium text-[#1E3A8A] dark:border-[#2A2E37] dark:text-[#93C5FD]"
            >
              <span>{theme === 'light' ? 'מצב קריאה כהה' : 'מצב קריאה בהיר'}</span>
              {theme === 'light' ? (
                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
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
