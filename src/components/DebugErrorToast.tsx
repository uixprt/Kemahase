import { useEffect, useState } from 'react';
import { AlertTriangle, Check, ChevronDown, ChevronUp, Copy, Share2, X } from 'lucide-react';
import {
  ReportedError,
  buildErrorShareText,
  clearReportedErrors,
  dismissReportedError,
  subscribeReportedErrors,
} from '../utils/errorReporter';

export function DebugErrorToast() {
  const [errors, setErrors] = useState<ReportedError[]>([]);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    return subscribeReportedErrors(setErrors);
  }, []);

  if (errors.length === 0) return null;

  const latest = errors[0];
  const isExpanded = expandedId === latest.id;
  const shareText =
    errors.length > 1
      ? errors.map(buildErrorShareText).join('\n\n---\n\n')
      : buildErrorShareText(latest);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopiedId(latest.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback for older WebViews without clipboard API
      try {
        const ta = document.createElement('textarea');
        ta.value = shareText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopiedId(latest.id);
        window.setTimeout(() => setCopiedId(null), 2000);
      } catch {
        // ignore
      }
    }
  };

  const handleShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `שגיאה בשיעור״ם (${latest.source})`,
          text: shareText,
        });
        return;
      } catch {
        // Fall back to copy if share sheet dismissed or unavailable
      }
    }
    await handleCopy();
  };

  return (
    <div
      dir="rtl"
      role="alert"
      aria-live="assertive"
      className="fixed inset-x-3 top-[calc(0.75rem+env(safe-area-inset-top))] z-[80] mx-auto max-w-lg border border-red-400/70 bg-[#FFF8F6] text-[#450A0A] shadow-2xl dark:border-red-500/60 dark:bg-[#231012] dark:text-[#FEE2E2]"
    >
      <div className="flex items-start gap-2.5 p-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-hidden="true" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="border border-red-300 bg-red-100 px-1.5 py-0.5 text-red-800 dark:border-red-700 dark:bg-red-950 dark:text-red-200">
              {latest.source}
            </span>
            <span className="font-mono text-red-700/80 dark:text-red-300/80" dir="ltr">
              {latest.timestamp}
            </span>
            {errors.length > 1 && (
              <span className="text-red-700/80 dark:text-red-300/80">
                (+{errors.length - 1} נוספות)
              </span>
            )}
          </div>

          <p className="mt-1 break-words font-mono text-xs leading-relaxed" dir="ltr">
            {latest.message}
          </p>

          {isExpanded && (
            <pre
              dir="ltr"
              className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all border border-red-200 bg-white/80 p-2 font-mono text-[10px] leading-snug text-[#450A0A] dark:border-red-900 dark:bg-black/40 dark:text-red-100"
            >
              {shareText}
            </pre>
          )}

          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 border border-red-300 bg-white px-2.5 py-1 text-xs font-medium text-red-900 active:opacity-80 dark:border-red-700 dark:bg-[#32171A] dark:text-red-100"
            >
              {copiedId === latest.id ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>הועתק</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>העתק</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1 border border-red-600 bg-red-600 px-2.5 py-1 text-xs font-medium text-white active:opacity-80 dark:border-red-500 dark:bg-red-500 dark:text-white"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>שתף</span>
            </button>

            <button
              type="button"
              onClick={() => setExpandedId(isExpanded ? null : latest.id)}
              className="inline-flex items-center gap-0.5 px-1.5 py-1 text-xs text-red-800 underline-offset-2 hover:underline dark:text-red-200"
            >
              <span>{isExpanded ? 'הסתר פרטים' : 'פרטים'}</span>
              {isExpanded ? (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            {errors.length > 1 && (
              <button
                type="button"
                onClick={clearReportedErrors}
                className="mr-auto text-xs text-red-700 underline-offset-2 hover:underline dark:text-red-300"
              >
                נקה הכל
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => dismissReportedError(latest.id)}
          aria-label="סגור הודעת שגיאה"
          className="shrink-0 p-1 text-red-700 hover:bg-red-100 dark:text-red-300 dark:hover:bg-red-900/50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
