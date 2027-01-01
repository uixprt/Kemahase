package io.github.uixprt.kemahase;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.IBinder;
import android.os.PowerManager;
import android.os.SystemClock;
import android.support.v4.media.MediaMetadataCompat;
import android.support.v4.media.session.MediaSessionCompat;
import android.support.v4.media.session.PlaybackStateCompat;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;
import androidx.core.app.ServiceCompat;
import androidx.core.content.ContextCompat;
import androidx.media.app.NotificationCompat.MediaStyle;
import androidx.media.session.MediaButtonReceiver;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class ShiurMediaService extends Service {
    private static final String TAG = "ShiurMediaService";
    private static final String CHANNEL_ID = "shiuram_playback";
    private static final int NOTIFICATION_ID = 38901;

    static final String ACTION_START_PLAY = "io.github.uixprt.kemahase.action.START_PLAY";
    static final String ACTION_UPDATE = "io.github.uixprt.kemahase.action.UPDATE";
    static final String ACTION_PLAY_PAUSE = "io.github.uixprt.kemahase.action.PLAY_PAUSE";
    static final String ACTION_REWIND = "io.github.uixprt.kemahase.action.REWIND";
    static final String ACTION_FAST_FORWARD = "io.github.uixprt.kemahase.action.FAST_FORWARD";
    static final String ACTION_STOP_SERVICE = "io.github.uixprt.kemahase.action.STOP";
    private static final String CUSTOM_ACTION_REWIND = "REWIND_10";
    private static final String CUSTOM_ACTION_FORWARD = "FORWARD_10";

    private static final String DEFAULT_TITLE = "שיעור״ם";
    private static final String DEFAULT_ARTIST = "הגאון ר׳ משה שפירא זצ״ל";

    private static volatile ShiurMediaService instance;

    // Shared snapshot so an incoming START_PLAY intent always has latest metadata immediately
    private static volatile String pendingTitle = DEFAULT_TITLE;
    private static volatile String pendingArtist = DEFAULT_ARTIST;
    private static volatile String pendingAlbum = DEFAULT_TITLE;
    private static volatile String pendingArtworkUrl = "";
    private static volatile long pendingDurationMs = 0L;
    private static volatile boolean pendingPlaying = false;
    private static volatile long pendingPositionMs = 0L;
    private static volatile float pendingPlaybackRate = 1.0f;

    private MediaSessionCompat mediaSession;
    private AudioManager audioManager;
    private AudioFocusRequest audioFocusRequest;
    private PowerManager.WakeLock wakeLock;
    private final ExecutorService artworkExecutor = Executors.newSingleThreadExecutor();

    private volatile String loadedArtworkUrl = null;
    private volatile Bitmap currentArtwork = null;
    private boolean isInForeground = false;
    private boolean hasAudioFocus = false;

    private final AudioManager.OnAudioFocusChangeListener focusListener = focusChange -> {
        if (focusChange == AudioManager.AUDIOFOCUS_LOSS
                || focusChange == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) {
            hasAudioFocus = false;
            pendingPlaying = false;
            releaseWakeLock();
            updatePlaybackStateAndNotification();
            ShiurMediaPlugin.dispatchMediaAction("pause", null, null);
        } else if (focusChange == AudioManager.AUDIOFOCUS_GAIN) {
            hasAudioFocus = true;
        }
    };

    static void updateMetadata(
            Context context,
            String title,
            String artist,
            String album,
            String artworkUrl,
            long durationMs
    ) {
        pendingTitle = (title != null && !title.isEmpty()) ? title : DEFAULT_TITLE;
        pendingArtist = (artist != null && !artist.isEmpty()) ? artist : DEFAULT_ARTIST;
        pendingAlbum = (album != null && !album.isEmpty()) ? album : DEFAULT_TITLE;
        pendingArtworkUrl = artworkUrl != null ? artworkUrl : "";
        if (durationMs >= 0L) {
            pendingDurationMs = durationMs;
        }

        ShiurMediaService svc = instance;
        if (svc != null) {
            svc.applyMetadataAndArtwork();
            svc.updatePlaybackStateAndNotification();
        }
    }

    static void updatePlaybackState(
            Context context,
            boolean isPlaying,
            long positionMs,
            long durationMs,
            float playbackRate
    ) {
        pendingPlaying = isPlaying;
        pendingPositionMs = Math.max(0L, positionMs);
        if (durationMs > 0L) {
            pendingDurationMs = durationMs;
        }
        pendingPlaybackRate = playbackRate > 0f ? playbackRate : 1.0f;

        ShiurMediaService svc = instance;
        if (svc != null) {
            if (isPlaying) {
                svc.acquireAudioFocus();
                svc.acquireWakeLock();
                svc.promoteOrNotify(true);
            } else {
                svc.releaseWakeLock();
                svc.promoteOrNotify(false);
            }
            return;
        }

        if (isPlaying) {
            Intent intent = new Intent(context, ShiurMediaService.class);
            intent.setAction(ACTION_START_PLAY);
            try {
                ContextCompat.startForegroundService(context, intent);
            } catch (Exception e) {
                Log.w(TAG, "Unable to start foreground media service", e);
                ShiurMediaPlugin.dispatchNativeError("startForegroundService", e.getClass().getSimpleName() + ": " + e.getMessage(), Log.getStackTraceString(e));
            }
        }
    }

    static void refreshNotificationIfRunning() {
        ShiurMediaService svc = instance;
        if (svc != null) {
            svc.notifyOnly();
        }
    }

    static void clear(Context context) {
        pendingPlaying = false;
        pendingPositionMs = 0L;
        pendingDurationMs = 0L;

        ShiurMediaService svc = instance;
        if (svc != null) {
            svc.stopPlaybackAndSelf();
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;
        audioManager = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
        createNotificationChannel();
        initMediaSession();
        applyMetadataAndArtwork();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_STOP_SERVICE.equals(action)) {
            ShiurMediaPlugin.dispatchMediaAction("pause", null, null);
            stopPlaybackAndSelf();
            return START_NOT_STICKY;
        }
        if (ACTION_PLAY_PAUSE.equals(action)) {
            ShiurMediaPlugin.dispatchMediaAction(pendingPlaying ? "pause" : "play", null, null);
            return START_NOT_STICKY;
        }
        if (ACTION_REWIND.equals(action)) {
            ShiurMediaPlugin.dispatchMediaAction("seekbackward", 10.0, null);
            return START_NOT_STICKY;
        }
        if (ACTION_FAST_FORWARD.equals(action)) {
            ShiurMediaPlugin.dispatchMediaAction("seekforward", 10.0, null);
            return START_NOT_STICKY;
        }
        if (intent != null) {
            MediaButtonReceiver.handleIntent(mediaSession, intent);
        }

        applyMetadataAndArtwork();
        if (pendingPlaying || ACTION_START_PLAY.equals(action)) {
            acquireAudioFocus();
            acquireWakeLock();
            promoteOrNotify(true);
        } else {
            promoteOrNotify(false);
        }

        return START_NOT_STICKY;
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        super.onTaskRemoved(rootIntent);
        ShiurMediaPlugin.dispatchMediaAction("pause", null, null);
        stopPlaybackAndSelf();
    }

    @Override
    public void onDestroy() {
        releaseWakeLock();
        abandonAudioFocus();
        if (mediaSession != null) {
            mediaSession.setActive(false);
            mediaSession.release();
            mediaSession = null;
        }
        artworkExecutor.shutdownNow();
        instance = null;
        super.onDestroy();
    }

    private void initMediaSession() {
        mediaSession = new MediaSessionCompat(this, "ShiuramMediaSession");
        mediaSession.setSessionActivity(buildContentIntent());
        mediaSession.setCallback(new MediaSessionCompat.Callback() {
            @Override
            public void onPlay() {
                ShiurMediaPlugin.dispatchMediaAction("play", null, null);
            }

            @Override
            public void onPause() {
                ShiurMediaPlugin.dispatchMediaAction("pause", null, null);
            }

            @Override
            public void onRewind() {
                ShiurMediaPlugin.dispatchMediaAction("seekbackward", 10.0, null);
            }

            @Override
            public void onFastForward() {
                ShiurMediaPlugin.dispatchMediaAction("seekforward", 10.0, null);
            }

            @Override
            public void onSeekTo(long pos) {
                ShiurMediaPlugin.dispatchMediaAction("seekto", null, Math.max(0L, pos) / 1000.0);
            }

            @Override
            public void onStop() {
                ShiurMediaPlugin.dispatchMediaAction("pause", null, null);
                stopPlaybackAndSelf();
            }

            @Override
            public void onCustomAction(String action, Bundle extras) {
                if (CUSTOM_ACTION_REWIND.equals(action)) {
                    ShiurMediaPlugin.dispatchMediaAction("seekbackward", 10.0, null);
                } else if (CUSTOM_ACTION_FORWARD.equals(action)) {
                    ShiurMediaPlugin.dispatchMediaAction("seekforward", 10.0, null);
                }
            }
        });
        mediaSession.setActive(true);
    }

    private void applyMetadataAndArtwork() {
        if (mediaSession == null) return;

        MediaMetadataCompat.Builder meta = new MediaMetadataCompat.Builder()
                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, pendingTitle)
                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, pendingArtist)
                .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, pendingAlbum);

        if (pendingDurationMs > 0L) {
            meta.putLong(MediaMetadataCompat.METADATA_KEY_DURATION, pendingDurationMs);
        }

        if (currentArtwork != null) {
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, currentArtwork);
            meta.putBitmap(MediaMetadataCompat.METADATA_KEY_ART, currentArtwork);
        }

        mediaSession.setMetadata(meta.build());

        String targetUrl = pendingArtworkUrl != null ? pendingArtworkUrl : "";
        if (!targetUrl.isEmpty() && !targetUrl.equals(loadedArtworkUrl)) {
            loadedArtworkUrl = targetUrl;
            artworkExecutor.execute(() -> {
                Bitmap bmp = loadArtworkBitmap(targetUrl);
                if (bmp != null) {
                    currentArtwork = bmp;
                    if (instance == this && mediaSession != null) {
                        MediaMetadataCompat.Builder updated = new MediaMetadataCompat.Builder()
                                .putString(MediaMetadataCompat.METADATA_KEY_TITLE, pendingTitle)
                                .putString(MediaMetadataCompat.METADATA_KEY_ARTIST, pendingArtist)
                                .putString(MediaMetadataCompat.METADATA_KEY_ALBUM, pendingAlbum)
                                .putBitmap(MediaMetadataCompat.METADATA_KEY_ALBUM_ART, bmp)
                                .putBitmap(MediaMetadataCompat.METADATA_KEY_ART, bmp);
                        if (pendingDurationMs > 0L) {
                            updated.putLong(MediaMetadataCompat.METADATA_KEY_DURATION, pendingDurationMs);
                        }
                        mediaSession.setMetadata(updated.build());
                        notifyOnly();
                    }
                }
            });
        }
    }

    private Bitmap loadArtworkBitmap(String artworkUrl) {
        try {
            // Capacitor serves bundled local files under https://localhost/ or ./ from APK assets/public/
            String assetPath = null;
            if (artworkUrl.startsWith("https://localhost/")) {
                assetPath = artworkUrl.substring("https://localhost/".length());
            } else if (artworkUrl.startsWith("http://localhost/")) {
                assetPath = artworkUrl.substring("http://localhost/".length());
            } else if (artworkUrl.startsWith("./")) {
                assetPath = artworkUrl.substring(2);
            } else if (!artworkUrl.startsWith("http://") && !artworkUrl.startsWith("https://")) {
                assetPath = artworkUrl.startsWith("/") ? artworkUrl.substring(1) : artworkUrl;
            }

            if (assetPath != null) {
                int queryIdx = assetPath.indexOf('?');
                if (queryIdx >= 0) assetPath = assetPath.substring(0, queryIdx);
                int hashIdx = assetPath.indexOf('#');
                if (hashIdx >= 0) assetPath = assetPath.substring(0, hashIdx);
                try (InputStream is = getAssets().open("public/" + assetPath)) {
                    return BitmapFactory.decodeStream(is);
                }
            }

            HttpURLConnection conn = (HttpURLConnection) new URL(artworkUrl).openConnection();
            conn.setConnectTimeout(5000);
            conn.setReadTimeout(5000);
            conn.setDoInput(true);
            conn.connect();
            try (InputStream is = conn.getInputStream()) {
                return BitmapFactory.decodeStream(is);
            } finally {
                conn.disconnect();
            }
        } catch (Exception e) {
            Log.w(TAG, "Failed to load artwork: " + artworkUrl, e);
            ShiurMediaPlugin.dispatchNativeError("loadArtwork", e.getClass().getSimpleName() + ": " + e.getMessage(), artworkUrl);
            return null;
        }
    }

    private void updatePlaybackStateAndNotification() {
        updateMediaSessionState();
        notifyOnly();
    }

    private void promoteOrNotify(boolean needForeground) {
        updateMediaSessionState();
        Notification notification = buildNotification();

        if (needForeground) {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    startForeground(
                            NOTIFICATION_ID,
                            notification,
                            ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK
                    );
                } else {
                    startForeground(NOTIFICATION_ID, notification);
                }
                isInForeground = true;
            } catch (Exception e) {
                Log.w(TAG, "startForeground failed; posting notification directly", e);
                ShiurMediaPlugin.dispatchNativeError("startForeground", e.getClass().getSimpleName() + ": " + e.getMessage(), Log.getStackTraceString(e));
                notifyManager(notification);
            }
        } else {
            if (isInForeground) {
                ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_DETACH);
                isInForeground = false;
            }
            notifyManager(notification);
        }
    }

    private void notifyOnly() {
        if (mediaSession == null) return;
        notifyManager(buildNotification());
    }

    private void notifyManager(Notification notification) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.notify(NOTIFICATION_ID, notification);
        }
    }

    private void updateMediaSessionState() {
        if (mediaSession == null) return;

        int state = pendingPlaying
                ? PlaybackStateCompat.STATE_PLAYING
                : PlaybackStateCompat.STATE_PAUSED;

        long actions = PlaybackStateCompat.ACTION_PLAY
                | PlaybackStateCompat.ACTION_PAUSE
                | PlaybackStateCompat.ACTION_PLAY_PAUSE
                | PlaybackStateCompat.ACTION_REWIND
                | PlaybackStateCompat.ACTION_FAST_FORWARD
                | PlaybackStateCompat.ACTION_SEEK_TO
                | PlaybackStateCompat.ACTION_STOP;

        PlaybackStateCompat.Builder builder = new PlaybackStateCompat.Builder()
                .setActions(actions)
                .setState(
                        state,
                        Math.max(0L, pendingPositionMs),
                        pendingPlaying ? pendingPlaybackRate : 0f,
                        SystemClock.elapsedRealtime()
                )
                .addCustomAction(
                        new PlaybackStateCompat.CustomAction.Builder(
                                CUSTOM_ACTION_REWIND,
                                "אחורה 10 שניות",
                                R.drawable.ic_media_rewind_10
                        ).build()
                )
                .addCustomAction(
                        new PlaybackStateCompat.CustomAction.Builder(
                                CUSTOM_ACTION_FORWARD,
                                "קדימה 10 שניות",
                                R.drawable.ic_media_forward_10
                        ).build()
                );

        mediaSession.setPlaybackState(builder.build());
    }

    private PendingIntent buildServiceActionIntent(String action, int requestCode) {
        Intent actionIntent = new Intent(this, ShiurMediaService.class);
        actionIntent.setAction(action);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getService(this, requestCode, actionIntent, flags);
    }

    private Notification buildNotification() {
        PendingIntent rewindIntent = buildServiceActionIntent(ACTION_REWIND, 1);
        PendingIntent playPauseIntent = buildServiceActionIntent(ACTION_PLAY_PAUSE, 2);
        PendingIntent forwardIntent = buildServiceActionIntent(ACTION_FAST_FORWARD, 3);
        PendingIntent deleteIntent = buildServiceActionIntent(ACTION_STOP_SERVICE, 4);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_shiuram)
                .setContentTitle(pendingTitle)
                .setContentText(pendingArtist)
                .setSubText(pendingAlbum)
                .setContentIntent(buildContentIntent())
                .setDeleteIntent(deleteIntent)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setOngoing(pendingPlaying)
                .addAction(
                        new NotificationCompat.Action(
                                R.drawable.ic_media_rewind_10,
                                "אחורה 10 שניות",
                                rewindIntent
                        )
                )
                .addAction(
                        new NotificationCompat.Action(
                                pendingPlaying ? R.drawable.ic_media_pause : R.drawable.ic_media_play,
                                pendingPlaying ? "השהה" : "נגן",
                                playPauseIntent
                        )
                )
                .addAction(
                        new NotificationCompat.Action(
                                R.drawable.ic_media_forward_10,
                                "קדימה 10 שניות",
                                forwardIntent
                        )
                )
                .setStyle(
                        new MediaStyle()
                                .setMediaSession(mediaSession.getSessionToken())
                                .setShowActionsInCompactView(0, 1, 2)
                );

        if (currentArtwork != null) {
            builder.setLargeIcon(currentArtwork);
        }

        return builder.build();
    }

    private PendingIntent buildContentIntent() {
        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        return PendingIntent.getActivity(this, 0, openIntent, flags);
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "ניגון שיעורים",
                NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription("פקדי ניגון לשיעור הפעיל באזור ההתראות ובמסך הנעילה");
        channel.setShowBadge(false);
        channel.setSound(null, null);
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) {
            nm.createNotificationChannel(channel);
        }
    }

    private void acquireAudioFocus() {
        if (audioManager == null || hasAudioFocus) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                    .build();
            audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                    .setAudioAttributes(attrs)
                    .setOnAudioFocusChangeListener(focusListener)
                    .build();
            int res = audioManager.requestAudioFocus(audioFocusRequest);
            hasAudioFocus = (res == AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
        } else {
            @SuppressWarnings("deprecation")
            int res = audioManager.requestAudioFocus(
                    focusListener,
                    AudioManager.STREAM_MUSIC,
                    AudioManager.AUDIOFOCUS_GAIN
            );
            hasAudioFocus = (res == AudioManager.AUDIOFOCUS_REQUEST_GRANTED);
        }
    }

    private void abandonAudioFocus() {
        if (audioManager == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && audioFocusRequest != null) {
            audioManager.abandonAudioFocusRequest(audioFocusRequest);
            audioFocusRequest = null;
        } else {
            @SuppressWarnings("deprecation")
            int ignored = audioManager.abandonAudioFocus(focusListener);
        }
        hasAudioFocus = false;
    }

    private void acquireWakeLock() {
        if (wakeLock == null) {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "Shiuram::AudioPlayback");
                wakeLock.setReferenceCounted(false);
            }
        }
        if (wakeLock != null && !wakeLock.isHeld()) {
            // Up to 4 hours safety timeout so WakeLock can never leak indefinitely
            wakeLock.acquire(4L * 60L * 60L * 1000L);
        }
    }

    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            try {
                wakeLock.release();
            } catch (Exception ignored) {
            }
        }
    }

    private void stopPlaybackAndSelf() {
        releaseWakeLock();
        abandonAudioFocus();
        if (mediaSession != null) {
            mediaSession.setActive(false);
        }
        if (isInForeground) {
            ServiceCompat.stopForeground(this, ServiceCompat.STOP_FOREGROUND_REMOVE);
            isInForeground = false;
        } else {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.cancel(NOTIFICATION_ID);
            }
        }
        stopSelf();
    }
}
