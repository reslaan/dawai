package com.medtracker.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import org.json.JSONObject;

public class Notifier {
    static final String CH = "doses";
    static final String CH_RING = "ring_v1";
    static final long[] RING_VIBRATION = new long[]{0, 1000, 800, 1000, 800, 1000, 800};

    static Uri ringtone() {
        Uri u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
        if (u == null) u = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        return u;
    }

    /* The sounds bundled in res/raw (n_* for reminders, r_* for ringing); "sys" means the phone's own sound. */
    static String sound(Context c, String kind) {
        String v = Store.prefs(c).getString("r".equals(kind) ? "snd_r" : "snd_n", "sys");
        return rawId(c, v) != 0 ? v : "sys";
    }
    static int rawId(Context c, String name) {
        if (name == null || !name.matches("[nr]_[a-z0-9_]+")) return 0;
        return c.getResources().getIdentifier(name, "raw", c.getPackageName());
    }
    static Uri soundUri(Context c, String kind) {
        String v = sound(c, kind);
        if ("sys".equals(v)) return "r".equals(kind) ? ringtone() : RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        return Uri.parse("android.resource://" + c.getPackageName() + "/raw/" + v);
    }
    /* A channel's sound can't change once created, so each sound has its own channel id. */
    // a fresh id on every change: Android restores a deleted channel's old settings if the same id comes back
    static String chDose(Context c) { String v = sound(c, "n"); return "sys".equals(v) ? CH : CH + "_" + v + "_" + Store.prefs(c).getInt("snd_gen", 0); }
    static String chRing(Context c) { String v = sound(c, "r"); return "sys".equals(v) ? CH_RING : "ring_" + v + "_" + Store.prefs(c).getInt("snd_gen", 0); }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        String cd = chDose(c), cr = chRing(c);
        try {
            for (NotificationChannel old : nm.getNotificationChannels()) {
                String id = old.getId();
                if ((id.equals(CH) || id.startsWith(CH + "_") || id.equals(CH_RING) || id.startsWith("ring_")) && !id.equals(cd) && !id.equals(cr))
                    nm.deleteNotificationChannel(id);
            }
        } catch (Throwable e) { ErrLog.add(c, "channels", e); }
        {
            NotificationChannel ch = new NotificationChannel(cd, Store.t(c, "تذكير الأدوية", "Dose reminders"), NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription(Store.t(c, "تنبيه في موعد كل جرعة", "A notification at each dose time"));
            ch.enableVibration(true);
            ch.setVibrationPattern(new long[]{0, 400, 200, 400});
            if (!"sys".equals(sound(c, "n"))) ch.setSound(soundUri(c, "n"), new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            nm.createNotificationChannel(ch);
        }
        {
            NotificationChannel r = new NotificationChannel(cr, Store.t(c, "رنين الجرعات المتأخرة", "Late dose ringing"), NotificationManager.IMPORTANCE_HIGH);
            r.setDescription(Store.t(c, "يرن مثل المكالمة إذا لم تُسجَّل الجرعة بعد المدة المحددة", "Rings like a call when a dose isn't logged in time"));
            r.enableVibration(true);
            r.setVibrationPattern(RING_VIBRATION);
            r.setSound(soundUri(c, "r"), new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
            r.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(r);
        }
    }

    static java.io.File medPhoto(Context c, String medId) {
        if (medId == null || medId.isEmpty()) return null;
        java.io.File f = new java.io.File(new java.io.File(c.getFilesDir(), "medphotos"), medId.replaceAll("[^A-Za-z0-9_-]", "") + ".jpg");
        return f.exists() ? f : null;
    }

    static android.graphics.Bitmap medBitmap(Context c, String medId) {
        java.io.File f = medPhoto(c, medId);
        if (f == null) return null;
        try { return android.graphics.BitmapFactory.decodeFile(f.getAbsolutePath()); } catch (Throwable e) { return null; }
    }

    static String medOf(JSONObject it) {
        String p = it.optString("p", "");
        if (!p.isEmpty()) return p;
        String[] parts = it.optString("k").split("\\|");
        return parts.length >= 3 ? parts[1] : "";
    }

    static int idFor(String key) { return (key.hashCode() & 0x0fffffff) + 1000; }
    static int ringIdFor(String key) { return idFor(key) + 0x10000000; }

    static String genericTitle(Context c) { return Store.t(c, "حان موعد أحد أدويتك", "Time for one of your medicines"); }
    static String genericBody(Context c) { return Store.t(c, "افتح التطبيق لعرض التفاصيل", "Open the app to see the details"); }
    static boolean hideNames(Context c) { return "hide".equals(Store.priv(c)); }
    static int lockVisibility(Context c) {
        String p = Store.priv(c);
        return "secret".equals(p) ? Notification.VISIBILITY_SECRET : Notification.VISIBILITY_PUBLIC;
    }

    static void showRing(Context c, JSONObject it) {
        ensureChannel(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        String key = it.optString("k"), title = it.optString("t"), body = it.optString("b");
        String name = it.optString("n", title);
        boolean hide = hideNames(c);
        if (hide) { title = genericTitle(c); body = genericBody(c); name = title; }
        int id = ringIdFor(key);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

        Intent call = new Intent(c, CallActivity.class)
                .putExtra("k", key).putExtra("t", title).putExtra("b", body).putExtra("n", name).putExtra("p", hide ? "" : medOf(it))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_NO_USER_ACTION);
        PendingIntent pCall = PendingIntent.getActivity(c, id * 4 + 3, call, flags);
        Intent taken = new Intent(c, AlarmReceiver.class).setAction(AlarmReceiver.TAKEN).putExtra("k", key);
        Intent snooze = new Intent(c, AlarmReceiver.class).setAction(AlarmReceiver.SNOOZE)
                .putExtra("k", key).putExtra("t", title).putExtra("b", body).putExtra("n", name).putExtra("ring", true);
        PendingIntent pTaken = PendingIntent.getBroadcast(c, id * 4 + 1, taken, flags);
        PendingIntent pSnooze = PendingIntent.getBroadcast(c, id * 4 + 2, snooze, flags);

        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, chRing(c)) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_stat)
                .setContentTitle(title)
                .setContentText(Store.t(c, "لم تسجّل هذه الجرعة بعد", "This dose isn't logged yet") + " · " + body)
                .setStyle(new Notification.BigTextStyle().bigText(Store.t(c, "لم تسجّل هذه الجرعة بعد", "This dose isn't logged yet") + "\n" + body))
                .setColor(0xFF0B6B63)
                .setCategory(Notification.CATEGORY_ALARM)
                .setVisibility(lockVisibility(c))
                .setFullScreenIntent(pCall, true)
                .setLargeIcon(hide ? null : medBitmap(c, medOf(it)))
                .setContentIntent(pCall)
                .setOngoing(true)
                .setAutoCancel(false)
                .setShowWhen(true)
                .setWhen(System.currentTimeMillis())
                .addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat), Store.t(c, "أخذتها", "Taken"), pTaken).build())
                .addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat), Store.t(c, "أجّل", "Snooze"), pSnooze).build());
        if (Build.VERSION.SDK_INT >= 26) {
            b.setTimeoutAfter(120000);
        } else {
            b.setPriority(Notification.PRIORITY_MAX)
                    .setSound(soundUri(c, "r"), AudioManager.STREAM_ALARM)
                    .setVibrate(RING_VIBRATION);
        }
        Notification n = b.build();
        n.flags |= Notification.FLAG_INSISTENT;
        try { nm.notify(id, n); } catch (SecurityException e) { ErrLog.add(c, "notify-ring", e); }
    }

    static void showDose(Context c, JSONObject it) {
        String key = it.optString("k");
        String title = it.optString("t");
        String body = it.optString("b");
        int id = idFor(key);
        boolean hide = hideNames(c);
        if ("info".equals(it.optString("kind"))) {
            if (hide && !key.startsWith("renew")) { title = Store.t(c, "تذكير من دوائي", "A reminder from Dawai"); body = genericBody(c); }
            show(c, id, title, body, null); return;
        }
        if (hide) { title = genericTitle(c); body = genericBody(c); }
        android.graphics.Bitmap photo = hide ? null : medBitmap(c, medOf(it));

        Intent taken = new Intent(c, AlarmReceiver.class).setAction(AlarmReceiver.TAKEN)
                .putExtra("k", key).putExtra("id", id);
        Intent snooze = new Intent(c, AlarmReceiver.class).setAction(AlarmReceiver.SNOOZE)
                .putExtra("k", key).putExtra("id", id).putExtra("t", title).putExtra("b", body);
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
        PendingIntent pTaken = PendingIntent.getBroadcast(c, id * 4 + 1, taken, flags);
        PendingIntent pSnooze = PendingIntent.getBroadcast(c, id * 4 + 2, snooze, flags);

        Notification.Action[] actions = new Notification.Action[]{
                new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat), Store.t(c, "أخذتها", "Taken"), pTaken).build(),
                new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat), Store.t(c, "ذكّرني لاحقًا", "Remind me later"), pSnooze).build()
        };
        showWith(c, id, title, body, actions, photo);
    }

    static void show(Context c, int id, String title, String body, Notification.Action[] actions) {
        showWith(c, id, title, body, actions, null);
    }

    static void showWith(Context c, int id, String title, String body, Notification.Action[] actions, android.graphics.Bitmap photo) {
        ensureChannel(c);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pOpen = PendingIntent.getActivity(c, id * 4 + 3, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, chDose(c)) : new Notification.Builder(c);
        b.setSmallIcon(R.drawable.ic_stat)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(photo != null ? new Notification.BigPictureStyle().bigPicture(photo).setSummaryText(body) : new Notification.BigTextStyle().bigText(body))
                .setColor(0xFF0B6B63)
                .setCategory(Notification.CATEGORY_REMINDER)
                .setVisibility(lockVisibility(c))
                .setContentIntent(pOpen)
                .setAutoCancel(true)
                .setShowWhen(true)
                .setWhen(System.currentTimeMillis());
        if (Build.VERSION.SDK_INT < 26) {
            b.setPriority(Notification.PRIORITY_HIGH);
            if ("sys".equals(sound(c, "n"))) b.setDefaults(Notification.DEFAULT_ALL); else { b.setDefaults(Notification.DEFAULT_VIBRATE | Notification.DEFAULT_LIGHTS); b.setSound(soundUri(c, "n")); }
        }
        if (photo != null) b.setLargeIcon(photo);
        if (actions != null) for (Notification.Action a : actions) b.addAction(a);
        try { nm.notify(id, b.build()); } catch (SecurityException e) { ErrLog.add(c, "notify", e); }
    }

    static void cancel(Context c, int id) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm != null) nm.cancel(id);
    }
}
