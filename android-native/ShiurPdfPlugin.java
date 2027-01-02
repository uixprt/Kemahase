package io.github.uixprt.kemahase;

import android.app.Activity;
import android.content.Context;
import android.graphics.Color;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintJob;
import android.print.PrintManager;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Native Android PDF & Print plugin for Capacitor.
 *
 * Uses a dedicated, isolated offscreen Chromium WebView with PrintDocumentAdapter + PrintManager
 * so edited Hebrew Torah articles with full niqqud render as crisp, searchable A4 vector PDFs
 * without affecting the live SPA WebView or interrupting background audio playback.
 */
@CapacitorPlugin(name = "ShiurPdf")
public class ShiurPdfPlugin extends Plugin {
    private static final String BASE_URL = "https://uixprt.github.io/Kemahase/";
    private static final int A4_WIDTH_PX = 794;   // 210mm at 96dpi
    private static final int A4_HEIGHT_PX = 1123; // 297mm at 96dpi
    private static final long FONT_POLL_INTERVAL_MS = 120L;
    private static final long FONT_MAX_WAIT_AFTER_LOAD_MS = 1900L;
    private static final long HARD_TIMEOUT_MS = 3500L;
    private static final long FINAL_PAINT_SETTLE_MS = 150L;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private WebView printWebView = null;
    private int activeGeneration = 0;

    @Override
    protected void handleOnDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        Activity activity = getActivity();
        if (activity != null) {
            activity.runOnUiThread(this::destroyPrintWebView);
        } else {
            destroyPrintWebView();
        }
        super.handleOnDestroy();
    }

    @PluginMethod
    public void exportPdf(final PluginCall call) {
        final String html = call.getString("html", "");
        final String rawJobName = call.getString("jobName", "shiuram-article");

        if (html == null || html.trim().isEmpty()) {
            call.reject("Missing HTML content for PDF export.");
            return;
        }

        final String safeJobName = sanitizeJobName(rawJobName);
        final Activity activity = getActivity();
        if (activity == null || activity.isFinishing() || activity.isDestroyed()) {
            call.reject("Activity is not available for PDF export.");
            return;
        }

        activity.runOnUiThread(() -> startOffscreenPrint(activity, html, safeJobName, call));
    }

    @SuppressWarnings("deprecation")
    private void startOffscreenPrint(
            final Activity activity,
            final String html,
            final String safeJobName,
            final PluginCall call
    ) {
        try {
            mainHandler.removeCallbacksAndMessages(null);
            destroyPrintWebView();

            final int generation = ++activeGeneration;
            final AtomicBoolean printTriggered = new AtomicBoolean(false);

            final WebView webView = new WebView(activity);
            webView.setBackgroundColor(Color.WHITE);
            webView.setAlpha(0f);
            webView.setFocusable(false);
            webView.setFocusableInTouchMode(false);
            webView.setClickable(false);
            webView.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO_HIDE_DESCENDANTS);

            WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(false);
            settings.setAllowFileAccess(false);
            settings.setAllowContentAccess(false);
            settings.setDefaultTextEncodingName("UTF-8");
            settings.setBuiltInZoomControls(false);
            settings.setDisplayZoomControls(false);
            settings.setUseWideViewPort(false);
            settings.setLoadWithOverviewMode(false);
            settings.setSupportZoom(false);
            settings.setTextZoom(100);
            settings.setCacheMode(WebSettings.LOAD_DEFAULT);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
                settings.setForceDark(WebSettings.FORCE_DARK_OFF);
            }

            // Attach invisibly so Chromium executes full layout, font loading, and paint pipeline
            ViewGroup contentRoot = activity.findViewById(android.R.id.content);
            if (contentRoot != null) {
                FrameLayout.LayoutParams params = new FrameLayout.LayoutParams(A4_WIDTH_PX, A4_HEIGHT_PX);
                contentRoot.addView(webView, params);
            } else {
                webView.measure(
                        View.MeasureSpec.makeMeasureSpec(A4_WIDTH_PX, View.MeasureSpec.EXACTLY),
                        View.MeasureSpec.makeMeasureSpec(A4_HEIGHT_PX, View.MeasureSpec.EXACTLY)
                );
                webView.layout(0, 0, A4_WIDTH_PX, A4_HEIGHT_PX);
            }

            printWebView = webView;

            final Runnable launchPrint = () -> {
                if (generation != activeGeneration || !printTriggered.compareAndSet(false, true)) {
                    return;
                }
                if (activity.isFinishing() || activity.isDestroyed() || printWebView != webView) {
                    call.reject("PDF preview cancelled because the screen was closed.");
                    return;
                }
                triggerSystemPrint(activity, webView, safeJobName, call);
            };

            webView.setWebViewClient(new WebViewClient() {
                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    return true;
                }

                @Override
                public void onPageFinished(WebView view, String url) {
                    super.onPageFinished(view, url);
                    if (generation != activeGeneration || printTriggered.get()) {
                        return;
                    }
                    final long deadlineMs = System.currentTimeMillis() + FONT_MAX_WAIT_AFTER_LOAD_MS;
                    pollFontsThenPrint(view, generation, printTriggered, deadlineMs, launchPrint);
                }
            });

            // Hard deadline ensures printing starts promptly even offline or when fonts CDN stalls
            mainHandler.postDelayed(launchPrint, HARD_TIMEOUT_MS);

            webView.loadDataWithBaseURL(BASE_URL, html, "text/html", "UTF-8", null);
        } catch (Exception ex) {
            destroyPrintWebView();
            call.reject("Failed to prepare PDF view: " + ex.getMessage(), ex);
        }
    }

    private void pollFontsThenPrint(
            final WebView webView,
            final int generation,
            final AtomicBoolean printTriggered,
            final long deadlineMs,
            final Runnable launchPrint
    ) {
        if (generation != activeGeneration || printTriggered.get() || printWebView != webView) {
            return;
        }

        if (System.currentTimeMillis() >= deadlineMs) {
            mainHandler.postDelayed(launchPrint, FINAL_PAINT_SETTLE_MS);
            return;
        }

        try {
            webView.evaluateJavascript(
                    "(function(){try{return (document.fonts && document.fonts.status==='loaded')?'loaded':'wait';}catch(e){return 'loaded';}})()",
                    value -> {
                        if (generation != activeGeneration || printTriggered.get() || printWebView != webView) {
                            return;
                        }
                        if ("\"loaded\"".equals(value) || "loaded".equals(value)) {
                            mainHandler.postDelayed(launchPrint, FINAL_PAINT_SETTLE_MS);
                        } else {
                            mainHandler.postDelayed(
                                    () -> pollFontsThenPrint(webView, generation, printTriggered, deadlineMs, launchPrint),
                                    FONT_POLL_INTERVAL_MS
                            );
                        }
                    }
            );
        } catch (Exception ignored) {
            mainHandler.postDelayed(launchPrint, FINAL_PAINT_SETTLE_MS);
        }
    }

    private void triggerSystemPrint(
            final Activity activity,
            final WebView webView,
            final String safeJobName,
            final PluginCall call
    ) {
        try {
            PrintManager printManager = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
            if (printManager == null) {
                call.reject("Android PrintManager is not available on this device.");
                return;
            }

            PrintDocumentAdapter adapter = webView.createPrintDocumentAdapter(safeJobName);
            PrintAttributes attributes = new PrintAttributes.Builder()
                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                    .setResolution(new PrintAttributes.Resolution("pdf", "PDF", 300, 300))
                    // CSS @page defines exact A4 margins, running headers, and page counters
                    .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                    .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                    .build();

            PrintJob printJob = printManager.print(safeJobName, adapter, attributes);
            if (printJob == null) {
                call.reject("Android could not start the PDF print job.");
                return;
            }

            JSObject result = new JSObject();
            result.put("started", true);
            result.put("jobName", safeJobName);
            call.resolve(result);
        } catch (Exception ex) {
            call.reject("Failed to open PDF preview: " + ex.getMessage(), ex);
        }
    }

    private void destroyPrintWebView() {
        WebView old = printWebView;
        printWebView = null;
        if (old == null) {
            return;
        }
        try {
            old.stopLoading();
            if (old.getParent() instanceof ViewGroup) {
                ((ViewGroup) old.getParent()).removeView(old);
            }
            old.destroy();
        } catch (Exception ignored) {
            // ignore teardown errors
        }
    }

    private static String sanitizeJobName(String raw) {
        if (raw == null) {
            return "shiuram-article";
        }
        String cleaned = raw
                .replaceAll("[\\u0591-\\u05C7]", "")
                .replaceAll("[\\\\/:*?\"<>|]+", " ")
                .replaceAll("\\s+", " ")
                .trim();
        if (cleaned.isEmpty()) {
            return "shiuram-article";
        }
        return cleaned.length() > 80 ? cleaned.substring(0, 80).trim() : cleaned;
    }
}
