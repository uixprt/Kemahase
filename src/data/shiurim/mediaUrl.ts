import shareMeta from '../shareMeta.json';

/** Resolves an audio asset URL (streams from remote HTTPS base in native APK builds). */
export function getAudioUrl(filename: string): string {
  const customBase = import.meta.env.VITE_AUDIO_BASE_URL;
  if (customBase) {
    const normalized = customBase.endsWith('/') ? customBase : `${customBase}/`;
    return `${normalized}${filename}`;
  }
  return `${import.meta.env.BASE_URL}audio/${filename}`;
}

/** Resolves the public HTTPS site base URL for share links and social metadata. */
export function getPublicSiteBaseUrl(): string {
  const publicOrigin = shareMeta.siteOrigin.replace(/\/$/, '');
  const basePath = import.meta.env.BASE_URL;
  if (!basePath || basePath.startsWith('.')) {
    return `${publicOrigin}/Kemahase/`;
  }
  return `${publicOrigin}${basePath.endsWith('/') ? basePath : `${basePath}/`}`;
}
