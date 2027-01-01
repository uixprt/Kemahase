export type ReportedErrorSource = 'JS' | 'Promise' | 'React' | 'Android' | 'Audio';

export interface ReportedError {
  id: number;
  source: ReportedErrorSource;
  message: string;
  detail?: string;
  timestamp: string;
}

type Listener = (errors: ReportedError[]) => void;

const MAX_ERRORS = 12;
let nextId = 1;
let installed = false;
let errorList: ReportedError[] = [];
const listeners = new Set<Listener>();

function emit(): void {
  const snapshot = [...errorList];
  for (const listener of listeners) {
    listener(snapshot);
  }
}

export function formatError(err: unknown): { message: string; detail?: string } {
  if (err instanceof Error) {
    return {
      message: `${err.name}: ${err.message}`,
      detail: err.stack || undefined,
    };
  }
  if (typeof err === 'string') {
    return { message: err };
  }
  try {
    return { message: JSON.stringify(err) };
  } catch {
    return { message: String(err) };
  }
}

export function reportError(source: ReportedErrorSource, message: string, detail?: string): void {
  const cleanMsg = (message || 'Unknown error').trim();
  const cleanDetail = detail?.trim() || undefined;
  const latest = errorList[0];
  // Deduplicate identical consecutive errors
  if (latest && latest.source === source && latest.message === cleanMsg) {
    return;
  }

  const entry: ReportedError = {
    id: nextId++,
    source,
    message: cleanMsg,
    detail: cleanDetail,
    timestamp: new Date().toLocaleTimeString('he-IL', { hour12: false }),
  };
  errorList = [entry, ...errorList].slice(0, MAX_ERRORS);
  emit();
}

export function dismissReportedError(id: number): void {
  errorList = errorList.filter((e) => e.id !== id);
  emit();
}

export function clearReportedErrors(): void {
  errorList = [];
  emit();
}

export function getReportedErrors(): ReportedError[] {
  return [...errorList];
}

export function subscribeReportedErrors(listener: Listener): () => void {
  listeners.add(listener);
  listener([...errorList]);
  return () => {
    listeners.delete(listener);
  };
}

export function buildErrorShareText(err: ReportedError): string {
  const lines = [
    `[${err.source}] ${err.timestamp}`,
    err.message,
    err.detail ? `\n${err.detail}` : '',
    `\nURL: ${typeof window !== 'undefined' ? window.location.href : ''}`,
    `UA: ${typeof navigator !== 'undefined' ? navigator.userAgent : ''}`,
  ];
  return lines.filter(Boolean).join('\n');
}

export function installGlobalErrorListeners(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  window.addEventListener('error', (event) => {
    if (event.error) {
      const formatted = formatError(event.error);
      const loc =
        event.filename || event.lineno
          ? `\n@ ${event.filename || 'unknown'}:${event.lineno || 0}:${event.colno || 0}`
          : '';
      reportError('JS', formatted.message, `${formatted.detail || ''}${loc}`.trim() || undefined);
      return;
    }
    const loc =
      event.filename || event.lineno
        ? `${event.filename || 'unknown'}:${event.lineno || 0}:${event.colno || 0}`
        : undefined;
    reportError('JS', event.message || 'Uncaught window error', loc);
  });

  window.addEventListener('unhandledrejection', (event) => {
    const formatted = formatError(event.reason);
    reportError('Promise', formatted.message, formatted.detail);
  });

  window.addEventListener('shiuramNativeError', (event) => {
    try {
      const custom = event as CustomEvent<{ source?: string; message?: string; detail?: string }>;
      const data =
        custom?.detail && typeof custom.detail === 'object'
          ? custom.detail
          : (event as unknown as { source?: string; message?: string; detail?: string });
      const msg = data?.message || 'Native Android error';
      const detail = [data?.source ? `Stage: ${data.source}` : '', data?.detail || '']
        .filter(Boolean)
        .join('\n');
      reportError('Android', msg, detail || undefined);
    } catch {
      reportError('Android', 'Native Android error (unreadable payload)');
    }
  });
}
