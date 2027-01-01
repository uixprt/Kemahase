import { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'menu' | 'footer';
  onAfterAction?: () => void;
}

export function PWAInstallButton({
  variant = 'footer',
  onAfterAction,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) return null;

  const canShow = isInstallable || isIOS;
  if (!canShow) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onAfterAction?.();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const buttonClass =
    variant === 'menu'
      ? 'flex min-h-[44px] w-full cursor-pointer items-center justify-between border-b border-[#D9D2C4] text-right text-sm font-medium text-[var(--accent-text)] dark:border-[#2A2E37]'
      : variant === 'header'
        ? 'inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-sm border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 text-xs font-medium text-[var(--accent-text)] transition-colors hover:bg-[var(--accent-soft-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)]'
        : 'inline-flex cursor-pointer items-center gap-1.5 rounded-sm border border-[var(--accent-border)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--accent-text)] transition-colors hover:border-[var(--accent-fill)] hover:bg-[var(--accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-fill)] dark:bg-[#181C23]';

  return (
    <>
      <button type="button" onClick={handleClick} className={buttonClass}>
        <span>{variant === 'header' ? 'התקן' : 'התקן כאפליקציה'}</span>
        <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="התקנה באייפון ובאייפד"
        >
          <div className="w-full max-w-sm border border-[#D9D2C4] bg-[#F8F6F1] p-6 text-[#1C1917] shadow-2xl dark:border-[#2A2E37] dark:bg-[#15181F] dark:text-[#F4F0E8]">
            <div className="flex items-start justify-between gap-3 border-b border-[#E5DFD3] pb-3 dark:border-[#262B35]">
              <h3 className="font-editorial text-xl font-semibold">
                התקנה על מסך הבית
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="סגור חלון הדרכה"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-[#57534E] hover:bg-[#E9E4D9] dark:text-[#A8A29E] dark:hover:bg-[#232730]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#44403C] dark:text-[#D5D0C6]">
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-[var(--accent-text)]">
                  1.
                </span>
                <span>
                  לחץ על כפתור <strong>השיתוף</strong>{' '}
                  <Share className="inline h-3.5 w-3.5 align-text-bottom text-[var(--accent-text)]" aria-hidden="true" />{' '}
                  בסרגל של Safari.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-[var(--accent-text)]">
                  2.
                </span>
                <span>
                  גלול למטה ובחר <strong>״הוסף למסך הבית״</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-semibold text-[var(--accent-text)]">
                  3.
                </span>
                <span>
                  לחץ <strong>״הוסף״</strong> — האתר ייפתח מהסמל כאפליקציה ללא שורת כתובת.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => {
                setShowIOSGuide(false);
                onAfterAction?.();
              }}
              className="mt-5 w-full cursor-pointer rounded-sm bg-[var(--accent-primary)] py-2.5 text-xs font-medium text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              הבנתי
            </button>
          </div>
        </div>
      )}
    </>
  );
}
