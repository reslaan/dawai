package com.medtracker.app;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.webkit.JavascriptInterface;
import android.app.ActivityManager;
import android.app.NotificationChannel;
import android.media.AudioManager;
import android.net.Uri;
import android.os.PowerManager;
import android.provider.Settings;
import org.json.JSONObject;

public class Bridge {
    final MainActivity a;
    Bridge(MainActivity a) { this.a = a; }

    @JavascriptInterface
    public void setSchedule(String json) {
        boolean wasEn = Store.en(a);
        Store.setSchedule(a, json);
        if (wasEn != Store.en(a)) Notifier.ensureChannel(a);
        Scheduler.scheduleNext(a);
        WidgetProvider.updateAll(a);
    }

    @JavascriptInterface
    public String takePending() { return Store.takePending(a); }

    @JavascriptInterface
    public String peekPending() { return Store.peekPending(a); }

    @JavascriptInterface
    public void ackPending(String keysJson) { Store.ackPending(a, keysJson); }

    /** "Delete all data": everything the app keeps outside the web page. */
    @JavascriptInterface
    public void wipeNative() {
        Store.clearPending(a);
        deleteTree(new java.io.File(a.getFilesDir(), "medphotos"));
        for (String d : new String[]{"shared", "open", "cam"}) deleteTree(new java.io.File(a.getCacheDir(), d));
        ErrLog.clear(a);
        WidgetProvider.updateAll(a);
    }

    static void deleteTree(java.io.File f) {
        if (f == null || !f.exists()) return;
        java.io.File[] kids = f.listFiles();
        if (kids != null) for (java.io.File k : kids) deleteTree(k);
        f.delete();
    }

    @JavascriptInterface
    public String appVersion() {
        try {
            android.content.pm.PackageInfo p = a.getPackageManager().getPackageInfo(a.getPackageName(), 0);
            return p.versionName;
        } catch (Exception e) { return ""; }
    }

    /** "unavailable" when the phone has no screen lock, otherwise "on" or "off". */
    @JavascriptInterface
    public String lockState() {
        if (!a.deviceSecure()) return "unavailable";
        return Store.prefs(a).getBoolean("lock", false) ? "on" : "off";
    }

    @JavascriptInterface
    public void setLock(final boolean on) {
        a.runOnUiThread(new Runnable() { public void run() { a.setLock(on); } });
    }

    @JavascriptInterface
    public void openSecuritySettings() {
        a.runOnUiThread(new Runnable() { public void run() {
            try { a.startActivity(new Intent(android.provider.Settings.ACTION_SECURITY_SETTINGS)); } catch (Exception e) { }
        } });
    }

    @JavascriptInterface
    public boolean notificationsEnabled() {
        NotificationManager nm = (NotificationManager) a.getSystemService(Context.NOTIFICATION_SERVICE);
        return nm != null && nm.areNotificationsEnabled();
    }

    @JavascriptInterface
    public boolean exactAlarms() {
        if (Build.VERSION.SDK_INT < 31) return true;
        AlarmManager am = (AlarmManager) a.getSystemService(Context.ALARM_SERVICE);
        return am != null && am.canScheduleExactAlarms();
    }

    @JavascriptInterface
    public void requestNotifications() {
        a.runOnUiThread(new Runnable() { public void run() { a.requestNotifications(); } });
    }

    @JavascriptInterface
    public void openAlarmSettings() {
        a.runOnUiThread(new Runnable() { public void run() { a.openAlarmSettings(); } });
    }

    @JavascriptInterface
    public void testNotification() {
        Notifier.show(a, 777001, Store.t(a, "تجربة التنبيه", "Test notification"), Store.t(a, "هكذا سيظهر تذكير الدواء في موعده.", "This is how a dose reminder will look."), null);
    }

    @JavascriptInterface
    public void notifyNow(String title, String body) {
        Notifier.show(a, 600000 + (int) (System.currentTimeMillis() % 100000), title, body, null);
    }

    @JavascriptInterface
    public void share(final String text) {
        a.runOnUiThread(new Runnable() {
            public void run() {
                Intent i = new Intent(Intent.ACTION_SEND);
                i.setType("text/plain");
                i.putExtra(Intent.EXTRA_SUBJECT, Store.t(a, "نسخة احتياطية - دوائي", "Dawai backup"));
                i.putExtra(Intent.EXTRA_TEXT, text);
                try { a.startActivity(Intent.createChooser(i, Store.t(a, "حفظ النسخة الاحتياطية", "Save the backup"))); } catch (Exception e) { }
            }
        });
    }

    @JavascriptInterface
    public void pickPhoto(final String source) {
        a.runOnUiThread(new Runnable() { public void run() { a.pickPhoto(source); } });
    }

    @JavascriptInterface
    public boolean fullScreenOk() {
        if (Build.VERSION.SDK_INT < 34) return true;
        NotificationManager nm = (NotificationManager) a.getSystemService(Context.NOTIFICATION_SERVICE);
        return nm != null && nm.canUseFullScreenIntent();
    }

    @JavascriptInterface
    public void openFullScreenSettings() {
        a.runOnUiThread(new Runnable() { public void run() { a.openFullScreenSettings(); } });
    }

    @JavascriptInterface
    public void testRing() { Scheduler.testRing(a); }

    /** Small photo of a medicine, shown in its reminders and on the ringing screen. */
    @JavascriptInterface
    public void setMedPhoto(String medId, String base64) {
        try {
            java.io.File dir = new java.io.File(a.getFilesDir(), "medphotos");
            dir.mkdirs();
            java.io.File f = new java.io.File(dir, medId.replaceAll("[^A-Za-z0-9_-]", "") + ".jpg");
            if (base64 == null || base64.isEmpty()) { f.delete(); return; }
            java.io.FileOutputStream out = new java.io.FileOutputStream(f);
            out.write(android.util.Base64.decode(base64, android.util.Base64.DEFAULT));
            out.close();
        } catch (Exception e) { }
    }

    @JavascriptInterface
    public boolean hasMedPhoto(String medId) { return Notifier.medPhoto(a, medId) != null; }

    @JavascriptInterface
    public String autoBackupInfo() { return AutoBackup.info(a); }

    @JavascriptInterface
    public String writeAutoBackup(String name, String text) { return AutoBackup.write(a, name, text); }

    @JavascriptInterface
    public void pickBackupFolder() {
        a.runOnUiThread(new Runnable() { public void run() { a.pickBackupFolder(); } });
    }

    @JavascriptInterface
    public void shareFile(final String name, final String mime, final String text) {
        a.runOnUiThread(new Runnable() { public void run() { a.shareFile(name, mime, text); } });
    }

    @JavascriptInterface
    public void printReport(final String html, final String title) {
        a.runOnUiThread(new Runnable() { public void run() { a.printHtml(html, title); } });
    }

    /** Opens an attachment (photo or PDF) in another app, such as a PDF viewer. */
    @JavascriptInterface
    public void openFile(final String name, final String mime, final String base64) {
        a.runOnUiThread(new Runnable() { public void run() { a.openFile(name, mime, base64); } });
    }

    @JavascriptInterface
    public void setTheme(final String mode) {
        Store.prefs(a).edit().putString("theme", mode == null ? "auto" : mode).apply();
        a.runOnUiThread(new Runnable() { public void run() { a.applyTheme(); } });
    }

    /** Called once by legacy.html with the data the first version kept under file://. */
    @JavascriptInterface
    public void legacy(String json) {
        Store.prefs(a).edit().putString("legacy", json == null ? "" : json).putBoolean("migrated", true).commit();
        a.runOnUiThread(new Runnable() { public void run() { a.loadMain(); } });
    }

    @JavascriptInterface
    public String takeLegacy() {
        String s = Store.prefs(a).getString("legacy", "");
        Store.prefs(a).edit().remove("legacy").commit();
        return s;
    }

    @JavascriptInterface
    public void copy(String text) {
        ClipboardManager cm = (ClipboardManager) a.getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("دوائي", text));
    }

    @JavascriptInterface
    public String takeShared() { return a.takeShared(); }

    /** Everything that decides whether a reminder actually reaches the user. */
    @JavascriptInterface
    public String health() {
        JSONObject o = new JSONObject();
        try {
            NotificationManager nm = (NotificationManager) a.getSystemService(Context.NOTIFICATION_SERVICE);
            o.put("notif", nm != null && nm.areNotificationsEnabled());
            boolean dose = true, ring = true;
            if (nm != null && Build.VERSION.SDK_INT >= 26) {
                Notifier.ensureChannel(a);
                NotificationChannel c1 = nm.getNotificationChannel(Notifier.chDose(a));
                NotificationChannel c2 = nm.getNotificationChannel(Notifier.chRing(a));
                dose = c1 == null || c1.getImportance() != NotificationManager.IMPORTANCE_NONE;
                ring = c2 == null || c2.getImportance() != NotificationManager.IMPORTANCE_NONE;
            }
            o.put("chDose", dose);
            o.put("chRing", ring);
            o.put("dnd", nm != null && Build.VERSION.SDK_INT >= 23 && nm.getCurrentInterruptionFilter() > NotificationManager.INTERRUPTION_FILTER_ALL);
            o.put("exact", exactAlarms());
            o.put("fullScreen", fullScreenOk());
            PowerManager pm = (PowerManager) a.getSystemService(Context.POWER_SERVICE);
            o.put("battery", pm == null || pm.isIgnoringBatteryOptimizations(a.getPackageName()));
            ActivityManager am = (ActivityManager) a.getSystemService(Context.ACTIVITY_SERVICE);
            o.put("bgRestricted", am != null && Build.VERSION.SDK_INT >= 28 && am.isBackgroundRestricted());
            AudioManager au = (AudioManager) a.getSystemService(Context.AUDIO_SERVICE);
            if (au != null) {
                o.put("alarmVol", au.getStreamVolume(AudioManager.STREAM_ALARM));
                o.put("alarmMax", au.getStreamMaxVolume(AudioManager.STREAM_ALARM));
                o.put("ringer", au.getRingerMode());
                o.put("notifVol", au.getStreamVolume(AudioManager.STREAM_NOTIFICATION));
            }
            o.put("sdk", Build.VERSION.SDK_INT);
        } catch (Throwable e) { ErrLog.add(a, "health", e); }
        return o.toString();
    }

    @JavascriptInterface
    public void openBatterySettings() {
        a.runOnUiThread(new Runnable() { public void run() {
            try {
                // the list of apps and their battery setting; no special permission is needed for it
                a.startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
            } catch (Exception e) {
                try { a.startActivity(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)); } catch (Exception e2) { ErrLog.add(a, "battery-settings", e2); }
            }
        } });
    }

    @JavascriptInterface
    public void openAppDetails() {
        a.runOnUiThread(new Runnable() { public void run() {
            try { a.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + a.getPackageName()))); }
            catch (Exception e) { ErrLog.add(a, "app-details", e); }
        } });
    }

    @JavascriptInterface
    public void openChannelSettings(final String ch) {
        a.runOnUiThread(new Runnable() { public void run() {
            try {
                Intent i;
                if (Build.VERSION.SDK_INT >= 26 && ch != null && !ch.isEmpty()) {
                    i = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS);
                    i.putExtra(Settings.EXTRA_CHANNEL_ID, "ring_v1".equals(ch) ? Notifier.chRing(a) : ("doses".equals(ch) ? Notifier.chDose(a) : ch));
                } else i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                i.putExtra(Settings.EXTRA_APP_PACKAGE, a.getPackageName());
                a.startActivity(i);
            } catch (Exception e) { ErrLog.add(a, "channel-settings", e); }
        } });
    }

    /** The chosen reminder and ringing sounds; the channels are rebuilt when they change. */
    @JavascriptInterface
    public void setSounds(String n, String r) {
        try {
            android.content.SharedPreferences p = Store.prefs(a);
            String on = p.getString("snd_n", "sys"), or = p.getString("snd_r", "sys");
            String nn = n == null || n.isEmpty() ? "sys" : n, nr = r == null || r.isEmpty() ? "sys" : r;
            if (nn.equals(on) && nr.equals(or)) return;
            p.edit().putString("snd_n", nn).putString("snd_r", nr).putInt("snd_gen", p.getInt("snd_gen", 0) + 1).commit();
            Notifier.ensureChannel(a);
        } catch (Throwable e) { ErrLog.add(a, "set-sounds", e); }
    }

    private android.media.MediaPlayer preview;
    /** Plays a sound once, through the same stream the reminder or the ringing will use. */
    @JavascriptInterface
    public void previewSound(final String id, final String kind) {
        a.runOnUiThread(new Runnable() { public void run() {
            stopPreviewNow();
            try {
                boolean ring = "r".equals(kind);
                Uri u;
                if ("sys".equals(id)) u = ring ? Notifier.ringtone() : android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_NOTIFICATION);
                else { if (Notifier.rawId(a, id) == 0) return; u = Uri.parse("android.resource://" + a.getPackageName() + "/raw/" + id); }
                if (u == null) return;
                android.media.MediaPlayer mp = new android.media.MediaPlayer();
                mp.setAudioAttributes(new android.media.AudioAttributes.Builder()
                        .setUsage(ring ? android.media.AudioAttributes.USAGE_ALARM : android.media.AudioAttributes.USAGE_NOTIFICATION)
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                mp.setDataSource(a, u);
                mp.setOnCompletionListener(new android.media.MediaPlayer.OnCompletionListener() { public void onCompletion(android.media.MediaPlayer m) {
                    stopPreviewNow(); a.runOnUiThread(new Runnable() { public void run() { if (a.web != null) a.web.evaluateJavascript("window.onPreviewEnd&&window.onPreviewEnd()", null); } });
                } });
                mp.prepare(); mp.start(); preview = mp;
            } catch (Throwable e) { ErrLog.add(a, "preview-sound", e); }
        } });
    }
    @JavascriptInterface
    public void stopPreview() { a.runOnUiThread(new Runnable() { public void run() { stopPreviewNow(); } }); }
    void stopPreviewNow() {
        if (preview != null) { try { preview.stop(); } catch (Throwable e) {} try { preview.release(); } catch (Throwable e) {} preview = null; }
    }

    /** Raises the alarm volume to about 70% so the ringing is audible. */
    @JavascriptInterface
    public boolean raiseAlarmVolume() {
        try {
            AudioManager au = (AudioManager) a.getSystemService(Context.AUDIO_SERVICE);
            int max = au.getStreamMaxVolume(AudioManager.STREAM_ALARM);
            au.setStreamVolume(AudioManager.STREAM_ALARM, Math.max(1, Math.round(max * 0.7f)), AudioManager.FLAG_SHOW_UI);
            return au.getStreamVolume(AudioManager.STREAM_ALARM) > 0;
        } catch (Throwable e) { ErrLog.add(a, "alarm-volume", e); return false; }
    }

    @JavascriptInterface
    public String deviceInfo() {
        return Build.MANUFACTURER + " " + Build.MODEL + " · Android " + Build.VERSION.RELEASE + " (" + Build.VERSION.SDK_INT + ")";
    }

    @JavascriptInterface
    public String nativeErrors() { return ErrLog.read(a); }

    @JavascriptInterface
    public void clearNativeErrors() { ErrLog.clear(a); }
}
