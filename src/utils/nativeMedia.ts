import { formatError, reportError } from './errorReporter';

export type NativeMediaActionPayload = {
  action: 'play' | 'pause' | 'seekbackward' | 'seekforward' | 'seekto';
  seekOffset?: number;
  seekTime?: number;
};

interface CapacitorGlobal {
  isNativePlatform?: () => boolean;
  nativePromise?: (pluginName: string, methodName: string, options?: Record<string, unknown>) => Promise<unknown>;
  Plugins?: {
    ShiurMedia?: Record<string, ((options?: Record<string, unknown>) => unknown) | undefined>;
  };
}

function getCapacitor(): CapacitorGlobal | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap;
}

export function isNativeMediaAvailable(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  return Boolean(cap.Plugins?.ShiurMedia || typeof cap.nativePromise === 'function');
}

function safeCallNative(methodName: string, options?: Record<string, unknown>): void {
  const cap = getCapacitor();
  if (!cap) return;
  try {
    const directFn = cap.Plugins?.ShiurMedia?.[methodName];
    const result =
      typeof directFn === 'function'
        ? directFn(options)
        : typeof cap.nativePromise === 'function'
          ? cap.nativePromise('ShiurMedia', methodName, options ?? {})
          : undefined;
    if (result && typeof (result as Promise<unknown>).catch === 'function') {
      (result as Promise<unknown>).catch((err: unknown) => {
        const formatted = formatError(err);
        reportError('Android', `ShiurMedia.${methodName}: ${formatted.message}`, formatted.detail);
      });
    }
  } catch (err) {
    const formatted = formatError(err);
    reportError('Android', `ShiurMedia.${methodName}: ${formatted.message}`, formatted.detail);
  }
}

export function updateNativeMediaMetadata(options: {
  title: string;
  artist: string;
  album: string;
  artworkUrl: string;
  durationMs: number;
}): void {
  safeCallNative('updateMetadata', options);
}

export function updateNativeMediaPlaybackState(options: {
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  playbackRate: number;
}): void {
  safeCallNative('updatePlaybackState', options);
}

export function clearNativeMedia(): void {
  safeCallNative('clear', {});
}

export function subscribeNativeMediaActions(
  handler: (data: NativeMediaActionPayload) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    try {
      const custom = event as CustomEvent<NativeMediaActionPayload>;
      const raw = (custom?.detail && typeof custom.detail === 'object'
        ? custom.detail
        : (event as unknown as Partial<NativeMediaActionPayload>)) as Partial<NativeMediaActionPayload>;
      if (
        raw.action === 'play' ||
        raw.action === 'pause' ||
        raw.action === 'seekbackward' ||
        raw.action === 'seekforward' ||
        raw.action === 'seekto'
      ) {
        handler({
          action: raw.action,
          seekOffset: typeof raw.seekOffset === 'number' ? raw.seekOffset : undefined,
          seekTime: typeof raw.seekTime === 'number' ? raw.seekTime : undefined,
        });
      }
    } catch {
      // ignore malformed payloads
    }
  };
  window.addEventListener('shiuramMediaAction', listener);
  return () => {
    window.removeEventListener('shiuramMediaAction', listener);
  };
}
