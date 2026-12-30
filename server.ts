import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Allowlisted Google Drive recording ID for this shiur (no arbitrary SSRF)
const SHIUR_DRIVE_FILE_ID = '1lYb1huYxtyxvO4g3OlejsRsxWitz9ajH';
const UPSTREAM_AUDIO_URL = `https://drive.usercontent.google.com/download?id=${SHIUR_DRIVE_FILE_ID}&export=download&confirm=t`;

const app = express();

// Same-origin streaming proxy for the shiur MP3 so browsers & iframes avoid
// Google Drive's `Cross-Origin-Resource-Policy: same-site` block and support
// instant HTTP 206 Range seeking to any timestamp.
app.get('/api/shiur-audio', async (req, res) => {
  const controller = new AbortController();
  req.on('close', () => {
    if (!res.writableEnded) {
      controller.abort();
    }
  });

  try {
    const upstreamHeaders: Record<string, string> = {};
    if (typeof req.headers.range === 'string' && req.headers.range.startsWith('bytes=')) {
      upstreamHeaders.Range = req.headers.range;
    }

    const upstream = await fetch(UPSTREAM_AUDIO_URL, {
      method: 'GET',
      headers: upstreamHeaders,
      redirect: 'follow',
      signal: controller.signal,
    });

    const contentType = upstream.headers.get('content-type') || 'audio/mpeg';

    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status === 403 ? 403 : 502).json({
        error: 'Unable to stream audio from Google Drive.',
      });
      return;
    }

    // Detect HTML login/warning pages instead of actual audio bytes
    if (contentType.includes('text/html')) {
      res.status(403).json({
        error: 'Google Drive file is not publicly accessible.',
      });
      return;
    }

    res.status(upstream.status);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    const contentLength = upstream.headers.get('content-length');
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }

    const contentRange = upstream.headers.get('content-range');
    if (contentRange) {
      res.setHeader('Content-Range', contentRange);
    }

    if (!upstream.body) {
      res.end();
      return;
    }

    // Node's Readable.fromWeb matches Web ReadableStream directly
    const nodeStream = Readable.fromWeb(upstream.body as unknown as import('node:stream/web').ReadableStream);
    nodeStream.on('error', () => {
      if (!res.headersSent) {
        res.status(502).end();
      } else {
        res.end();
      }
    });
    nodeStream.pipe(res);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      return;
    }
    if (!res.headersSent) {
      res.status(502).json({ error: 'Upstream audio stream failed.' });
    } else {
      res.end();
    }
  }
});

app.head('/api/shiur-audio', async (_req, res) => {
  try {
    const upstream = await fetch(UPSTREAM_AUDIO_URL, {
      method: 'HEAD',
      redirect: 'follow',
    });
    if (!upstream.ok) {
      res.status(upstream.status).end();
      return;
    }
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) {
      res.setHeader('Content-Length', contentLength);
    }
    res.status(200).end();
  } catch {
    res.status(502).end();
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
