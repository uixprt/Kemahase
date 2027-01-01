import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import shareMeta from './src/data/shareMeta.json';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default defineConfig(() => {
  const rawBase = process.env.VITE_BASE_PATH || '/';
  const basePath = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const disablePwa = process.env.VITE_DISABLE_PWA === 'true';

  return {
    base: basePath,
    plugins: [
      react(),
      tailwindcss(),
      ...(disablePwa
        ? []
        : [
            VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'favicon.ico',
          'favicon-32x32.png',
          'apple-touch-icon.png',
          'brand-mark-mask.png',
          'og-home.jpg',
        ],
        manifest: {
          id: basePath,
          name: shareMeta.siteName,
          short_name: 'שיעור״ם',
          description: shareMeta.homeDescription,
          lang: 'he',
          dir: 'rtl',
          theme_color: '#1C1917',
          background_color: '#F8F6F1',
          display: 'standalone',
          orientation: 'any',
          start_url: basePath,
          scope: basePath,
          icons: [
            {
              src: `${basePath}pwa-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${basePath}pwa-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${basePath}pwa-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,jpg}'],
          globIgnores: ['**/audio/**', '**/assets/aistudio/**', '**/src/assets/**', '**/share/**'],
          maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
            }),
          ]),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'generate-shiur-share-pages',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error || disablePwa) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const publicOrigin = shareMeta.siteOrigin.replace(/\/$/, '');
          const siteBaseUrl = `${publicOrigin}${basePath}`;

          for (const item of shareMeta.shiurim) {
            const shareDir = path.resolve(distDir, 'share', item.id);
            fs.mkdirSync(shareDir, {recursive: true});

            const imageUrl = `${siteBaseUrl}${item.image}`;
            const pageUrl = `${siteBaseUrl}share/${encodeURIComponent(item.id)}/`;
            const targetHash = `../../#shiur/${encodeURIComponent(item.id)}`;
            const safeTitle = escapeHtml(item.title);
            const safeDesc = escapeHtml(item.description);

            const html = `<!doctype html>
<html lang="he" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <meta name="description" content="${safeDesc}" />
    <meta property="og:site_name" content="${escapeHtml(shareMeta.siteName)}" />
    <meta property="og:locale" content="he_IL" />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="${pageUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${imageUrl}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${imageUrl}" />
    <meta name="theme-color" content="${item.themeColorLight}" />
    <meta http-equiv="refresh" content="0;url=${targetHash}" />
    <script>location.replace(${JSON.stringify(targetHash)});</script>
  </head>
  <body style="font-family:system-ui,sans-serif;background:#F8F6F1;color:#1C1917;padding:2rem;text-align:center;">
    <p>מעביר אל השיעור…</p>
    <p><a href="${targetHash}" style="color:${item.themeColorLight};">לחץ כאן אם המעבר אינו אוטומטי</a></p>
  </body>
</html>
`;
            fs.writeFileSync(path.resolve(shareDir, 'index.html'), html, 'utf8');
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
