import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import crypto from 'crypto';
import esbuild from 'esbuild';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {pathToFileURL} from 'url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import pkg from './package.json';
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
  const appVersion = process.env.VITE_APP_VERSION || pkg.version;

  return {
    base: basePath,
    define: {
      __APP_VERSION__: JSON.stringify(appVersion),
    },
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
          globIgnores: ['**/audio/**', '**/assets/aistudio/**', '**/src/assets/**', '**/share/**', '**/feed/**'],
          navigateFallbackDenylist: [/\/share(\/|$)/, /\/feed(\/|$)/, /\/audio(\/|$)/, /\/og(\/|$)/],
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
    <link rel="canonical" href="${pageUrl}" />
    <meta property="og:site_name" content="${escapeHtml(shareMeta.siteName)}" />
    <meta property="og:locale" content="he_IL" />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="${pageUrl}" />
    <meta property="og:title" content="${safeTitle}" />
    <meta property="og:description" content="${safeDesc}" />
    <meta property="og:image" content="${imageUrl}" />
    <meta property="og:image:secure_url" content="${imageUrl}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${safeTitle}" />
    <meta name="twitter:description" content="${safeDesc}" />
    <meta name="twitter:image" content="${imageUrl}" />
    <meta name="theme-color" content="${item.themeColorLight}" />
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
      {
        name: 'generate-shiurim-feed',
        apply: 'build',
        async closeBundle(error?: Error): Promise<void> {
          if (error || disablePwa) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const assetsDir = path.resolve(distDir, 'assets');
          const feedDir = path.resolve(distDir, 'feed');
          const shiurimDir = path.resolve(feedDir, 'shiurim');
          fs.mkdirSync(shiurimDir, {recursive: true});

          const publicOrigin = shareMeta.siteOrigin.replace(/\/$/, '');
          const siteBaseUrl = `${publicOrigin}${basePath}`;
          const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];

          const resolveImageUrl = (sourceFile: string): string => {
            const parsed = path.parse(sourceFile);
            const matched = assetFiles.find(
              (name) => name.startsWith(`${parsed.name}-`) && name.endsWith(parsed.ext)
            );
            if (matched) {
              return `${siteBaseUrl}assets/${matched}`;
            }
            return `${siteBaseUrl}assets/${parsed.base}`;
          };

          const tmpOut = path.resolve(os.tmpdir(), `shiuram-feed-${Date.now()}.mjs`);
          try {
            await esbuild.build({
              entryPoints: [path.resolve(__dirname, 'src/data/shiurim/index.ts')],
              bundle: true,
              format: 'esm',
              platform: 'node',
              outfile: tmpOut,
              define: {
                'import.meta.env.BASE_URL': JSON.stringify(basePath),
                'import.meta.env.VITE_AUDIO_BASE_URL': JSON.stringify(`${siteBaseUrl}audio/`),
              },
              plugins: [
                {
                  name: 'resolve-hashed-images',
                  setup(build) {
                    build.onLoad({filter: /\.(jpg|jpeg|png|webp)$/i}, (args) => ({
                      contents: `export default ${JSON.stringify(resolveImageUrl(args.path))};`,
                      loader: 'js',
                    }));
                  },
                },
              ],
            });

            const mod = await import(pathToFileURL(tmpOut).href);
            const shiurim = mod.SHIURIM as Array<Record<string, unknown> & {
              id: string;
              addedAt: string;
              slides: Array<{id: number}>;
              getSlideBackground: (slideId: number) => unknown;
            }>;

            const manifestItems = [];
            for (const shiur of shiurim) {
              const {getSlideBackground, ...rest} = shiur;
              const slideBackgrounds: Record<string, unknown> = {};
              for (const slide of shiur.slides) {
                slideBackgrounds[String(slide.id)] = getSlideBackground(slide.id);
              }
              const defaultSlideBackground =
                shiur.slides.length > 0 ? slideBackgrounds[String(shiur.slides[0].id)] : null;
              const serialized = {
                ...rest,
                slideBackgrounds,
                defaultSlideBackground,
              };
              const jsonText = JSON.stringify(serialized);
              const contentHash = crypto.createHash('sha256').update(jsonText).digest('hex').slice(0, 12);
              const relPath = `feed/shiurim/${encodeURIComponent(shiur.id)}.json`;
              fs.writeFileSync(path.resolve(shiurimDir, `${shiur.id}.json`), jsonText, 'utf8');
              manifestItems.push({
                id: shiur.id,
                addedAt: shiur.addedAt,
                contentHash,
                path: relPath,
              });
            }

            const manifest = {
              version: 1,
              generatedAt: new Date().toISOString(),
              items: manifestItems,
            };
            fs.writeFileSync(
              path.resolve(feedDir, 'shiurim-manifest.json'),
              JSON.stringify(manifest, null, 2),
              'utf8'
            );
          } finally {
            if (fs.existsSync(tmpOut)) {
              fs.unlinkSync(tmpOut);
            }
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
