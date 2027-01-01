package io.github.uixprt.kemahase;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.lang.ref.WeakReference;

@CapacitorPlugin(
        name = "ShiurMedia",
        permissions = {
                @Permission(
                        alias = "notifications",
                        strings = {Manifest.permission.POST_NOTIFICATIONS}
                )
        }
)
public class ShiurMediaPlugin extends Plugin {
    private static WeakReference<ShiurMediaPlugin> activePlugin = new WeakReference<>(null);
    private boolean askedNotificationPermission = false;

    @Override
    public void load() {
        super.load();
        activePlugin = new WeakReference<>(this);
    }

    @Override
    protected void handleOnDestroy() {
        if (activePlugin.get() == this) {
            activePlugin.clear();
        }
        super.handleOnDestroy();
    }

    static void dispatchMediaAction(String action, Double seekOffset, Double seekTime) {
        ShiurMediaPlugin plugin = activePlugin.get();
        if (plugin == null) return;
        JSObject payload = new JSObject();
        payload.put("action", action);
        if (seekOffset != null) {
            payload.put("seekOffset", seekOffset);
        }
        if (seekTime != null) {
            payload.put("seekTime", seekTime);
        }
        try {
            if (plugin.getBridge() != null) {
                plugin.getBridge().triggerWindowJSEvent("shiuramMediaAction", payload.toString());
            }
        } catch (Exception ignored) {
            // Never crash the service if WebView is being destroyed
        }
    }

    static void dispatchNativeError(String source, String message, String detail) {
        ShiurMediaPlugin plugin = activePlugin.get();
        if (plugin == null) return;
        JSObject payload = new JSObject();
        payload.put("source", source != null ? source : "ShiurMedia");
        payload.put("message", message != null ? message : "Native Android error");
        if (detail != null && !detail.isEmpty()) {
            payload.put("detail", detail);
        }
        try {
            if (plugin.getBridge() != null) {
                plugin.getBridge().triggerWindowJSEvent("shiuramNativeError", payload.toString());
            }
        } catch (Exception ignored) {
            // ignore
        }
    }

    @PluginMethod
    public void updateMetadata(PluginCall call) {
        String title = call.getString("title", "שיעור״ם");
        String artist = call.getString("artist", "הגאון ר׳ משה שפירא זצ״ל");
        String album = call.getString("album", "שיעור״ם");
        String artworkUrl = call.getString("artworkUrl", "");
        Double durationMsVal = call.getDouble("durationMs", 0.0);
        long durationMs = durationMsVal != null ? durationMsVal.longValue() : 0L;

        ShiurMediaService.updateMetadata(
                getContext().getApplicationContext(),
                title,
                artist,
                album,
                artworkUrl,
                durationMs
        );
        call.resolve();
    }

    @PluginMethod
    public void updatePlaybackState(PluginCall call) {
        boolean isPlaying = Boolean.TRUE.equals(call.getBoolean("isPlaying", false));
        Double positionMsVal = call.getDouble("positionMs", 0.0);
        Double durationMsVal = call.getDouble("durationMs", 0.0);
        Double playbackRateVal = call.getDouble("playbackRate", 1.0);
        long positionMs = positionMsVal != null ? positionMsVal.longValue() : 0L;
        long durationMs = durationMsVal != null ? durationMsVal.longValue() : 0L;
        float playbackRate = playbackRateVal != null ? playbackRateVal.floatValue() : 1.0f;

        if (isPlaying && !askedNotificationPermission && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(
                    getContext(),
                    Manifest.permission.POST_NOTIFICATIONS
            ) != PackageManager.PERMISSION_GRANTED) {
                askedNotificationPermission = true;
                requestPermissionForAlias("notifications", call, "notificationsCallback");
                // Still start the foreground media service immediately so playback works even before user answers
                ShiurMediaService.updatePlaybackState(
                        getContext().getApplicationContext(),
                        true,
                        positionMs,
                        durationMs,
                        playbackRate
                );
                return;
            }
        }

        ShiurMediaService.updatePlaybackState(
                getContext().getApplicationContext(),
                isPlaying,
                positionMs,
                durationMs,
                playbackRate
        );
        call.resolve();
    }

    @PermissionCallback
    private void notificationsCallback(PluginCall call) {
        ShiurMediaService.refreshNotificationIfRunning();
        if (call != null) {
            call.resolve();
        }
    }

    @PluginMethod
    public void clear(PluginCall call) {
        ShiurMediaService.clear(getContext().getApplicationContext());
        call.resolve();
    }
}
