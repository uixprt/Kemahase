import {
  Loader2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
} from 'lucide-react';

interface AudioPlayerBarProps {
  label: string;
  hasAudio: boolean;
  missingAudioHint?: string;
  isPlaying: boolean;
  isBuffering?: boolean;
  currentTime: number;
  duration: number;
  playbackRate: number;
  autoScroll: boolean;
  activeText: string | null;
  errorMessage: string | null;
  onTogglePlay: () => void;
  onSeek: (seconds: number) => void;
  onSkip: (deltaSeconds: number) => void;
  onCycleSpeed: () => void;
  onToggleAutoScroll: () => void;
}

function formatClock(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00';
  const rounded = Math.floor(totalSeconds);
  const hours = Math.floor(rounded / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function AudioPlayerBar({
  label,
  hasAudio,
  missingAudioHint,
  isPlaying,
  isBuffering = false,
  currentTime,
  duration,
  playbackRate,
  autoScroll,
  activeText,
  errorMessage,
  onTogglePlay,
  onSeek,
  onSkip,
  onCycleSpeed,
  onToggleAutoScroll,
}: AudioPlayerBarProps) {
  const safeMax = duration > 0 ? duration : 1;

  return (
    <div
      role="region"
      aria-label="נגן שמע מסונכרן לתמליל"
      className="print:hidden fixed right-0 bottom-0 left-0 z-[60] border-t border-[#D9D2C4] bg-[#F8F6F1]/97 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(28,25,23,0.06)] backdrop-blur-sm dark:border-[#2A2E37] dark:bg-[#111317]/97 dark:shadow-[0_-4px_24px_rgba(0,0,0,0.45)]"
    >
      {/* Slim interactive streaming scrubber across top edge */}
      <div className="relative h-1.5 w-full bg-[#E9E4D9] dark:bg-[#232730]">
        <div
          className="pointer-events-none h-full bg-[var(--accent-fill)]"
          style={{
            width: `${hasAudio ? Math.min(100, Math.max(0, (currentTime / safeMax) * 100)) : 0}%`,
            marginRight: 0,
            marginLeft: 'auto',
          }}
        />
        {hasAudio && (
          <input
            type="range"
            min={0}
            max={duration > 0 ? duration : 0}
            step={0.5}
            value={Math.min(currentTime, duration > 0 ? duration : 0)}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="מיקום בהקלטה"
            className="absolute inset-0 -top-1.5 h-4 w-full cursor-pointer opacity-0"
          />
        )}
      </div>

      <div className="mx-auto flex h-[56px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
        {/* Playback controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => onSkip(-10)}
            disabled={!hasAudio}
            aria-label="חזור 10 שניות"
            title="חזור 10 שניות"
            className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-[#44403C] transition-colors hover:bg-[#E9E4D9] hover:text-[#1C1917] disabled:cursor-not-allowed disabled:opacity-35 dark:text-[#CFCBC2] dark:hover:bg-[#232833]"
          >
            <RotateCw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            disabled={!hasAudio}
            aria-label={isPlaying ? 'השהה' : 'נגן'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-[var(--accent-primary)] text-white transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isBuffering ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 translate-x-[1px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onSkip(10)}
            disabled={!hasAudio}
            aria-label="קפוץ קדימה 10 שניות"
            title="קדימה 10 שניות"
            className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-[#44403C] transition-colors hover:bg-[#E9E4D9] hover:text-[#1C1917] disabled:cursor-not-allowed disabled:opacity-35 dark:text-[#CFCBC2] dark:hover:bg-[#232833]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            dir="ltr"
            className="mr-1 font-mono text-xs tabular-nums text-[#44403C] dark:text-[#CFCBC2]"
          >
            <span>{formatClock(currentTime)}</span>
            <span className="mx-1 text-[#A8A29E]">/</span>
            <span className="text-[#78716C] dark:text-[#8E8A82]">
              {duration > 0 ? formatClock(duration) : '--:--'}
            </span>
          </div>
        </div>

        {/* Active line preview / subtle missing-audio notice */}
        <div className="hidden min-w-0 flex-1 flex-col justify-center md:flex">
          {!hasAudio ? (
            <>
              <p className="truncate text-xs font-medium text-[#57534E] dark:text-[#B4B0A8]">
                {missingAudioHint ?? 'קובץ השמע לשיעור זה טרם צורף — הלימוד בתמליל ובמצגת זמין במלואו.'}
              </p>
              <p className="truncate text-[11px] text-[#78716C] dark:text-[#8E8A82]">
                {label}
              </p>
            </>
          ) : errorMessage ? (
            <p className="truncate text-xs font-medium text-red-700 dark:text-red-400">
              {errorMessage}
            </p>
          ) : (
            <>
              <p className="truncate text-xs font-medium text-[#1C1917] dark:text-[#F4F0E8]">
                {activeText ?? label}
              </p>
              <p className="truncate text-[11px] text-[#78716C] dark:text-[#8E8A82]">
                {label}
              </p>
            </>
          )}
        </div>

        {/* Speed & Auto-scroll */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onCycleSpeed}
            disabled={!hasAudio}
            aria-label={`מהירות השמעה ${playbackRate}`}
            title="שינוי מהירות השמעה"
            className="h-8 min-w-[44px] rounded-sm border border-[#D9D2C4] px-2 font-mono text-[11px] font-medium tabular-nums text-[#44403C] transition-colors hover:border-[var(--accent-fill)] hover:text-[var(--accent-text)] disabled:opacity-40 dark:border-[#2A2E37] dark:text-[#CFCBC2]"
          >
            <span dir="ltr">{playbackRate}×</span>
          </button>

          <button
            type="button"
            onClick={onToggleAutoScroll}
            className={`hidden h-8 items-center whitespace-nowrap rounded-sm border px-2.5 text-[11px] font-medium transition-colors sm:inline-flex ${
              autoScroll
                ? 'border-[var(--accent-fill)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[#D9D2C4] text-[#57534E] hover:text-[#1C1917] dark:border-[#2A2E37] dark:text-[#A8A29E]'
            }`}
          >
            גלילה מסונכרנת
          </button>
        </div>
      </div>
    </div>
  );
}
