package io.github.uixprt.kemahase;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

import org.json.JSONObject;

public class MainActivity extends BridgeActivity {
    private static final String ALLOWED_HOST = "uixprt.github.io";
    private static final String BASE_PATH = "/Kemahase";
    private static final int MAX_DISPATCH_ATTEMPTS = 50;
    private static final long DISPATCH_RETRY_MS = 150L;

    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private String pendingDeepLinkHash = null;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ShiurMediaPlugin.class);
        registerPlugin(ShiurPdfPlugin.class);
        super.onCreate(savedInstanceState);
        handleIncomingIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
    }

    @Override
    public void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }

    private void handleIncomingIntent(Intent intent) {
        String targetHash = extractTargetHash(intent);
        if (targetHash == null) {
            return;
        }
        pendingDeepLinkHash = targetHash;
        dispatchPendingDeepLink(MAX_DISPATCH_ATTEMPTS);
    }

    private String extractTargetHash(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) {
            return null;
        }
        Uri uri = intent.getData();
        if (uri == null) {
            return null;
        }
        String scheme = uri.getScheme();
        String host = uri.getHost();
        if (scheme == null || host == null) {
            return null;
        }
        if (!"https".equalsIgnoreCase(scheme) || !ALLOWED_HOST.equalsIgnoreCase(host)) {
            return null;
        }

        String path = uri.getPath();
        if (path == null) {
            return null;
        }
        if (!path.equals(BASE_PATH) && !path.startsWith(BASE_PATH + "/")) {
            return null;
        }

        String fragment = uri.getEncodedFragment();
        if (fragment != null && !fragment.isEmpty()) {
            return "#" + fragment;
        }

        String relative = path.length() > BASE_PATH.length()
                ? path.substring(BASE_PATH.length())
                : "/";
        if (relative.startsWith("/share/")) {
            String rest = relative.substring("/share/".length());
            int slash = rest.indexOf('/');
            String id = slash >= 0 ? rest.substring(0, slash) : rest;
            if (!id.isEmpty()) {
                return "#shiur/" + Uri.encode(Uri.decode(id));
            }
        }

        return "#home";
    }

    private void dispatchPendingDeepLink(final int attemptsLeft) {
        final String targetHash = pendingDeepLinkHash;
        if (targetHash == null || attemptsLeft <= 0) {
            return;
        }

        mainHandler.post(() -> {
            if (isFinishing() || isDestroyed() || getBridge() == null) {
                return;
            }
            WebView webView = getBridge().getWebView();
            if (webView == null) {
                mainHandler.postDelayed(() -> dispatchPendingDeepLink(attemptsLeft - 1), DISPATCH_RETRY_MS);
                return;
            }

            final String quotedHash = JSONObject.quote(targetHash);
            webView.evaluateJavascript(
                    "(function(){return Boolean(window.__SHIURAM_READY__);})()",
                    value -> {
                        if ("true".equals(value)) {
                            if (targetHash.equals(pendingDeepLinkHash)) {
                                pendingDeepLinkHash = null;
                            }
                            String js = "(function(){"
                                    + "var h=" + quotedHash + ";"
                                    + "if(h==='#home'){if(window.location.hash){window.location.hash='';}}"
                                    + "else if(window.location.hash!==h){window.location.hash=h;}"
                                    + "window.dispatchEvent(new CustomEvent('shiuram:deeplink',{detail:{hash:h}}));"
                                    + "})();";
                            webView.evaluateJavascript(js, null);
                        } else {
                            mainHandler.postDelayed(
                                    () -> dispatchPendingDeepLink(attemptsLeft - 1),
                                    DISPATCH_RETRY_MS
                            );
                        }
                    }
            );
        });
    }
}
