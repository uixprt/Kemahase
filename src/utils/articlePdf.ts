import { ShiurArticle } from '../data/articles/types';
import { ShiurDefinition } from '../types';
import { formatError, reportError } from './errorReporter';

const NIQQUD_REGEX = /[\u0591-\u05C7]/g;
const SAFE_HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

interface CapacitorPdfGlobal {
  isNativePlatform?: () => boolean;
  nativePromise?: (
    pluginName: string,
    methodName: string,
    options?: Record<string, unknown>
  ) => Promise<unknown>;
  Plugins?: {
    ShiurPdf?: {
      exportPdf?: (options: { html: string; jobName: string }) => Promise<unknown>;
    };
  };
}

export type ArticlePdfExportResult =
  | { ok: true; method: 'native' | 'iframe' | 'window' }
  | { ok: false; reason: 'native-plugin-missing' | 'blocked' | 'error'; message: string };

function getCapacitor(): CapacitorPdfGlobal | null {
  if (typeof window === 'undefined') return null;
  const cap = (window as unknown as { Capacitor?: CapacitorPdfGlobal }).Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  return cap;
}

export function isNativePlatform(): boolean {
  return getCapacitor() !== null;
}

export function isNativePdfAvailable(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  return Boolean(typeof cap.Plugins?.ShiurPdf?.exportPdf === 'function');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Converts **bold** rhetorical emphasis into safe <strong> tags with full HTML escaping. */
function formatInlineBoldHtml(text: string): string {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts
    .map((part) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return `<strong>${escapeHtml(part.slice(2, -2))}</strong>`;
      }
      return escapeHtml(part);
    })
    .join('');
}

function normalizeAccentColor(rawColor: string | undefined): string {
  if (rawColor && SAFE_HEX_COLOR_REGEX.test(rawColor.trim())) {
    return rawColor.trim();
  }
  return '#1e3a8a';
}

/** Produces a clean, filesystem-safe Hebrew PDF job/file name without niqqud. */
export function getArticlePdfJobName(article: ShiurArticle, shiur?: ShiurDefinition): string {
  const rawTitle = (shiur?.shortTitle || article.title || 'מאמר-תורני')
    .replace(NIQQUD_REGEX, '')
    .replace(/[״׳"'«»/\\:*?<>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const base = rawTitle ? `${rawTitle} - שיעורם` : 'מאמר - שיעורם';
  return base.slice(0, 80).trim();
}

/**
 * Generates a self-contained, book-ready A4 RTL HTML document for vector PDF printing.
 * Strips all player controls, timestamps, dark mode overrides, and interactive chrome.
 */
export function buildArticlePdfHtml(
  article: ShiurArticle,
  shiur: ShiurDefinition,
  rawAccentColor?: string
): string {
  const accent = normalizeAccentColor(rawAccentColor);
  const plainTitle = article.title.replace(NIQQUD_REGEX, '').trim();
  const docTitle = escapeHtml(`${plainTitle} — שיעור״ם`);
  const runningTitle = plainTitle.replace(/["\\\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 72);
  const occasionLine = article.occasion ? `<p class="occasion">${escapeHtml(article.occasion)}</p>` : '';

  const tocItems = article.sections
    .map(
      (sec) => `
        <li>
          <span class="toc-num">${escapeHtml(sec.number)}</span>
          <a href="#${escapeHtml(sec.id)}">${escapeHtml(sec.title)}</a>
        </li>`
    )
    .join('\n');

  const sectionsHtml = article.sections
    .map((section) => {
      const paragraphsHtml = section.paragraphs
        .map((p) => `<p class="body-para">${formatInlineBoldHtml(p.text)}</p>`)
        .join('\n');

      const pullQuoteHtml = section.pullQuote
        ? `<blockquote class="pull-quote">״${escapeHtml(section.pullQuote)}״</blockquote>`
        : '';

      const takeawayHtml = section.takeaway
        ? `<p class="takeaway"><span class="takeaway-label">תמצית: </span>${escapeHtml(
            section.takeaway.replace(/^תַּמְצִית:\s*/u, '').replace(/^תמצית:\s*/u, '')
          )}</p>`
        : '';

      return `
      <section class="chapter" id="${escapeHtml(section.id)}">
        <div class="chapter-head">
          <span class="chapter-num">${escapeHtml(section.number)}</span>
          <h2>${escapeHtml(section.title)}</h2>
        </div>
        <div class="chapter-body">
          ${paragraphsHtml}
        </div>
        ${pullQuoteHtml}
        ${takeawayHtml}
      </section>`;
    })
    .join('\n');

  const footerMeta = escapeHtml(
    [shiur.subtitleMeta, 'שיעור״ם — שיעורי הגאון ר׳ משה שפירא זצ״ל']
      .filter(Boolean)
      .join(' · ')
  );

  return `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="color-scheme" content="light" />
  <meta
    http-equiv="Content-Security-Policy"
    content="default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src data:;"
  />
  <title>${docTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link
    href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@400;500;600;700&family=Heebo:wght@400;500;600;700&display=swap"
    rel="stylesheet"
  />
  <style>
    @page {
      size: A4 portrait;
      margin: 19mm 17mm 20mm 17mm;
      @top-center {
        content: "${runningTitle}";
        font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
        font-size: 7.5pt;
        color: #78716c;
        letter-spacing: 0.02em;
        padding-bottom: 3mm;
        border-bottom: 0.4pt solid #e2dcd0;
        width: 100%;
        direction: rtl;
      }
      @bottom-center {
        content: "עמוד " counter(page) " מתוך " counter(pages);
        font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
        font-size: 8pt;
        color: #6b655e;
        padding-top: 3mm;
        direction: rtl;
      }
    }

    @page :first {
      margin-top: 22mm;
      @top-center {
        content: none;
        border-bottom: none;
      }
    }

    :root,
    html,
    body {
      color-scheme: light !important;
      margin: 0;
      padding: 0;
      background: #ffffff !important;
      color: #141210 !important;
      direction: rtl;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    * {
      box-sizing: border-box;
    }

    body {
      font-family: "Frank Ruhl Libre", "David Libre", "Noto Serif Hebrew", Georgia, "Times New Roman", serif;
      font-size: 11.4pt;
      line-height: 1.92;
      text-rendering: optimizeLegibility;
      font-feature-settings: "kern" 1, "liga" 1, "mark" 1, "mkmk" 1;
    }

    .book {
      width: 100%;
      margin: 0 auto;
    }

    .title-block {
      text-align: center;
      padding: 2mm 0 7mm;
      margin-bottom: 6mm;
      border-top: 2pt solid #1c1917;
      border-bottom: 1pt solid ${accent};
      position: relative;
      break-after: avoid;
      page-break-after: avoid;
    }

    .title-block::after {
      content: "";
      display: block;
      height: 0.5pt;
      background: #d6cfc2;
      margin-top: 6mm;
      margin-bottom: -7mm;
    }

    .speaker {
      margin: 5mm 0 0;
      font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
      font-size: 9pt;
      font-weight: 600;
      color: ${accent};
      letter-spacing: 0.04em;
    }

    .title-block h1 {
      margin: 3.5mm 0 3mm;
      font-family: "Frank Ruhl Libre", "David Libre", "Noto Serif Hebrew", Georgia, serif;
      font-size: 22.5pt;
      font-weight: 700;
      line-height: 1.28;
      color: #0e0d0b;
    }

    .subtitle {
      margin: 0 auto;
      max-width: 92%;
      font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
      font-size: 9.8pt;
      font-weight: 400;
      line-height: 1.55;
      color: #44403c;
    }

    .occasion {
      margin: 2.5mm 0 0;
      font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
      font-size: 8.5pt;
      color: #6b655e;
    }

    .toc {
      margin: 7mm 0 8mm;
      padding: 4.5mm 5mm 4mm;
      border: 0.6pt solid #ddd6c9;
      background: #faf9f6;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .toc-title {
      margin: 0 0 3mm;
      font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
      font-size: 8.5pt;
      font-weight: 600;
      color: ${accent};
      letter-spacing: 0.05em;
    }

    .toc ol {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      grid-template-columns: 1fr 1fr;
      column-gap: 7mm;
      row-gap: 1.8mm;
    }

    .toc li {
      display: flex;
      align-items: baseline;
      gap: 2.2mm;
      font-family: "Frank Ruhl Libre", "David Libre", "Noto Serif Hebrew", Georgia, serif;
      font-size: 9.8pt;
      line-height: 1.42;
      color: #26231f;
    }

    .toc-num {
      font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
      font-size: 8.2pt;
      font-weight: 600;
      color: ${accent};
      flex-shrink: 0;
      min-width: 5mm;
    }

    .toc a {
      color: inherit;
      text-decoration: none;
    }

    .chapter {
      margin-top: 8.5mm;
    }

    .chapter:first-of-type {
      margin-top: 2mm;
    }

    .chapter-head {
      display: flex;
      align-items: baseline;
      gap: 3mm;
      margin: 0 0 4mm;
      padding-bottom: 1.8mm;
      border-bottom: 0.8pt solid #d4cdc0;
      break-after: avoid;
      page-break-after: avoid;
    }

    .chapter-num {
      font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
      font-size: 9.5pt;
      font-weight: 700;
      color: ${accent};
      flex-shrink: 0;
    }

    .chapter-head h2 {
      margin: 0;
      font-family: "Frank Ruhl Libre", "David Libre", "Noto Serif Hebrew", Georgia, serif;
      font-size: 14.8pt;
      font-weight: 700;
      line-height: 1.32;
      color: #11100e;
    }

    .body-para {
      margin: 0 0 3.6mm;
      text-align: justify;
      text-justify: inter-word;
      orphans: 3;
      widows: 3;
      color: #141210;
    }

    .body-para strong {
      font-weight: 700;
      color: #000000;
    }

    .pull-quote {
      margin: 5.5mm 2mm;
      padding: 3.5mm 5mm 3.5mm 4mm;
      border-right: 2.8pt solid ${accent};
      background: #f6f4ef;
      font-family: "Frank Ruhl Libre", "David Libre", "Noto Serif Hebrew", Georgia, serif;
      font-size: 12.2pt;
      font-weight: 600;
      line-height: 1.65;
      color: #1c1917;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .takeaway {
      margin: 4.5mm 0 2mm;
      padding: 2.8mm 0;
      border-top: 0.6pt solid #cfc8ba;
      border-bottom: 0.6pt solid #cfc8ba;
      font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
      font-size: 9.2pt;
      line-height: 1.65;
      color: #2c2825;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .takeaway-label {
      font-weight: 700;
      color: ${accent};
    }

    .colophon {
      margin-top: 11mm;
      padding-top: 3.5mm;
      border-top: 0.8pt solid #d4cdc0;
      text-align: center;
      font-family: "Heebo", "Noto Sans Hebrew", Arial, sans-serif;
      font-size: 8.2pt;
      color: #6b655e;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    @media screen {
      body {
        padding: 18mm 17mm 20mm;
        max-width: 210mm;
        margin: 0 auto;
      }
    }
  </style>
</head>
<body>
  <main class="book">
    <header class="title-block">
      <p class="speaker">${escapeHtml(article.speaker)}</p>
      <h1>${escapeHtml(article.title)}</h1>
      <p class="subtitle">${escapeHtml(article.subtitle)}</p>
      ${occasionLine}
    </header>

    <nav class="toc" aria-label="תוכן הפרקים">
      <p class="toc-title">תוכן העניינים</p>
      <ol>
        ${tocItems}
      </ol>
    </nav>

    ${sectionsHtml}

    <footer class="colophon">
      ${footerMeta}
    </footer>
  </main>
</body>
</html>`;
}

async function waitForIframeReady(iframe: HTMLIFrameElement, maxWaitMs = 2400): Promise<void> {
  await new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(finish, maxWaitMs);

    iframe.addEventListener(
      'load',
      () => {
        try {
          const doc = iframe.contentDocument;
          const fonts = (doc as Document & { fonts?: { ready?: Promise<unknown> } })?.fonts;
          if (fonts?.ready && typeof fonts.ready.then === 'function') {
            fonts.ready
              .then(() => window.setTimeout(finish, 120))
              .catch(() => window.setTimeout(finish, 120));
            return;
          }
        } catch {
          // ignore font check errors
        }
        window.setTimeout(finish, 180);
      },
      { once: true }
    );
  });
}

async function printViaHiddenIframe(html: string, jobName: string): Promise<boolean> {
  if (typeof document === 'undefined' || !document.body) return false;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.srcdoc = html;

  document.body.appendChild(iframe);

  const prevTitle = document.title;
  const cleanup = () => {
    document.title = prevTitle;
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  try {
    await waitForIframeReady(iframe);
    const frameWin = iframe.contentWindow;
    if (!frameWin || typeof frameWin.print !== 'function') {
      cleanup();
      return false;
    }

    document.title = jobName;
    let cleaned = false;
    const safeCleanup = () => {
      if (cleaned) return;
      cleaned = true;
      window.setTimeout(cleanup, 400);
    };

    try {
      frameWin.addEventListener('afterprint', safeCleanup, { once: true });
    } catch {
      // ignore if unsupported
    }
    window.addEventListener('afterprint', safeCleanup, { once: true });
    window.setTimeout(safeCleanup, 60_000);

    frameWin.focus();
    frameWin.print();
    return true;
  } catch {
    cleanup();
    return false;
  }
}

/**
 * Exports a book-ready A4 vector PDF for the edited Torah article.
 * - On Capacitor Android APK: invokes native ShiurPdfPlugin (Chromium PrintDocumentAdapter + PrintManager).
 * - On Web / PWA: prints a clean isolated A4 RTL HTML document via a hidden iframe (falling back to window.print).
 */
export async function exportArticlePdf(
  article: ShiurArticle,
  shiur: ShiurDefinition,
  accentColor?: string
): Promise<ArticlePdfExportResult> {
  const html = buildArticlePdfHtml(article, shiur, accentColor);
  const jobName = getArticlePdfJobName(article, shiur);

  const cap = getCapacitor();
  if (cap) {
    const directFn = cap.Plugins?.ShiurPdf?.exportPdf;
    if (typeof directFn === 'function') {
      try {
        await directFn({ html, jobName });
        return { ok: true, method: 'native' };
      } catch (err) {
        const formatted = formatError(err);
        reportError('Android', `ShiurPdf.exportPdf: ${formatted.message}`, formatted.detail);
        return {
          ok: false,
          reason: 'error',
          message: 'אירעה שגיאה בפתיחת מחולל ה־PDF במכשיר. נסה שוב.',
        };
      }
    }

    // Native APK without the updated ShiurPdfPlugin registered yet
    return {
      ok: false,
      reason: 'native-plugin-missing',
      message:
        'כדי ליצור ולשמור PDF מעוצב מתוך אפליקציית ה־APK נדרש להתקין גרסת APK מעודכנת הכוללת את רכיב ה־PDF המובנה.',
    };
  }

  // Web / PWA: isolated hidden iframe guarantees clean A4 RTL light layout with zero player/dark-mode bleed
  const printedViaIframe = await printViaHiddenIframe(html, jobName);
  if (printedViaIframe) {
    return { ok: true, method: 'iframe' };
  }

  // Fallback to direct window.print()
  const prevTitle = document.title;
  try {
    document.title = jobName;
    window.print();
    window.setTimeout(() => {
      document.title = prevTitle;
    }, 500);
    return { ok: true, method: 'window' };
  } catch (err) {
    document.title = prevTitle;
    const formatted = formatError(err);
    reportError('JS', `ArticlePDF print: ${formatted.message}`, formatted.detail);
    return {
      ok: false,
      reason: 'blocked',
      message: 'הדפדפן חסם את חלון השמירה כ־PDF. פתח את הדף בדפדפן מלא ולחץ שוב.',
    };
  }
}
