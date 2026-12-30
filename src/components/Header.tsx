import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  notebookCount: number;
  onOpenNotebook: () => void;
}

const NAV_LINKS = [
  { href: '#chapters', label: 'מהלך השיעור' },
  { href: '#polarities', label: 'שלושת היסודות' },
  { href: '#sources', label: 'מראה מקומות' },
  { href: '#transcript', label: 'התמליל המלא' },
];

export function Header({ notebookCount, onOpenNotebook }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#D9D2C4] bg-[#F8F6F1]/95 backdrop-blur-sm dark:border-[#2A2E37] dark:bg-[#111317]/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-6 lg:px-10">
        {/* Zone 1: Single-element display wordmark */}
        <a
          href="#top"
          className="font-editorial whitespace-nowrap shrink-0 text-xl font-bold tracking-tight text-[#1C1917] transition-colors hover:text-[#1E3A8A] dark:text-[#F4F0E8] dark:hover:text-[#93C5FD]"
        >
          שורש הגאולה
        </a>

        {/* Zone 2: 4 single-line text nav links */}
        <nav
          aria-label="ניווט ראשי"
          className="hidden items-center gap-7 text-sm font-medium text-[#57534E] md:flex dark:text-[#B4B0A8]"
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

        {/* Zone 3: Single primary action button */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenNotebook}
            className="whitespace-nowrap shrink-0 rounded-sm bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] dark:bg-[#2B4EA2] dark:hover:bg-[#3B5FBC]"
          >
            {notebookCount > 0 ? `מחברת לימוד (${notebookCount})` : 'מחברת לימוד'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'סגור תפריט ניווט' : 'פתח תפריט ניווט'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm text-[#1C1917] transition-colors hover:bg-[#E9E4D9] md:hidden dark:text-[#F4F0E8] dark:hover:bg-[#20242C]"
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
