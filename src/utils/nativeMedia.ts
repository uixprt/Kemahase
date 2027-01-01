export type NativeMediaActionPayload = {
  action: 'play' | 'pause' | 'seekbackward' | 'seekforward' | 'seekto';
  seekOffset?: number;
  seekTime?: number;
};

interface ShiurMediaPlugin {
  updateMetadata(options: {
    title: string;
    artist: string;
    album: string;
    artworkUrl: string;
    durationMs: number;
  }): Promise<void>;
  updatePlaybackState(options: {
    isPlaying: boolean;
    positionMs: number;
    durationMs: number;
    playbackRate: number;
  }): Promise<void>;
  clear(): Promise<void>;
  addListener(
    eventName: 'mediaAction',
    listenerFunc: (data: NativeMediaActionPayload) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

export function getNativeMediaPlugin(): ShiurMediaPlugin | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: { ShiurMedia?: ShiurMediaPlugin };
    };
  }).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap.Plugins?.ShiurMedia ?? null;
}
