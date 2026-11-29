package com.medtracker.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

public class Scheduler {
    static final String FIRE = "com.medtracker.app.FIRE";

    static PendingIntent firePi(Context c) {
        Intent i = new Intent(c, AlarmReceiver.class).setAction(FIRE);
        return PendingIntent.getBroadcast(c, 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static synchronized void scheduleNext(Context c) {
        JSONObject o = Store.schedule(c);
        JSONArray items = o.optJSONArray("items");
        long now = System.currentTimeMillis(), next = Long.MAX_VALUE;
        if (items != null) {
            for (int i = 0; i < items.length(); i++) {
                long at = items.optJSONObject(i).optLong("at");
                if (at < next) next = at;
            }
        }
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        PendingIntent pi = firePi(c);
        if (am == null) return;
        if (next == Long.MAX_VALUE) { am.cancel(pi); return; }
        if (next < now + 1000) next = now + 1000;
        try {
            if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
            } else {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
            }
        } catch (SecurityException e) {
            ErrLog.add(c, "schedule-exact", e);
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, pi);
        }
    }

    /** Shows every reminder that is due, keeps the future ones, and arms the next alarm. */
    static synchronized void fireDue(Context c) {
        try {
            JSONObject o = Store.schedule(c);
            JSONArray items = o.optJSONArray("items");
            if (items == null) items = new JSONArray();
            long now = System.currentTimeMillis();
            JSONArray keep = new JSONArray();
            int missed = 0;
            for (int i = 0; i < items.length(); i++) {
                JSONObject it = items.optJSONObject(i);
                if (it == null) continue;
                long at = it.optLong("at");
                if (at <= now + 30000) {
                    if (it.optBoolean("r")) {
                        if (at > now - 15 * 60000L) Notifier.showRing(c, it);
                    } else if (at > now - 3 * 3600000L) {
                        Notifier.showDose(c, it);
                    } else if (!"info".equals(it.optString("kind")) && at > now - 48 * 3600000L) {
                        missed++;
                    }
                } else {
                    keep.put(it);
                }
            }
            o.put("items", keep);
            Store.saveSchedule(c, o);
            if (missed > 0) {
                String n = Store.en(c) ? (missed + (missed == 1 ? " reminder" : " reminders")) : (missed == 1 ? "تذكير واحد" : missed == 2 ? "تذكيران" : missed + (missed <= 10 ? " تذكيرات" : " تذكيرًا"));
                Notifier.show(c, 990001, Store.t(c, "فاتتك تذكيرات أثناء إغلاق الجوال", "Reminders were missed while your phone was off"),
                        Store.t(c, "لم يظهر " + n + " في وقته. افتح التطبيق وسجّل ما أخذته فعلًا.", n + " didn't show on time. Open the app and log what you actually took."), null);
            }
        } catch (Exception e) { ErrLog.add(c, "schedule", e); }
        scheduleNext(c);
        WidgetProvider.updateAll(c);
    }

    static synchronized void removeKey(Context c, String key) {
        try {
            JSONObject o = Store.schedule(c);
            JSONArray items = o.optJSONArray("items");
            JSONArray keep = new JSONArray();
            if (items != null) for (int i = 0; i < items.length(); i++) {
                JSONObject it = items.optJSONObject(i);
                if (it != null && !key.equals(it.optString("k"))) keep.put(it);
            }
            o.put("items", keep);
            JSONObject w = o.optJSONObject("widget");
            JSONArray pend = w == null ? null : w.optJSONArray("pending");
            if (pend != null) {
                JSONArray left = new JSONArray();
                boolean hit = false;
                for (int i = 0; i < pend.length(); i++) {
                    JSONObject p = pend.optJSONObject(i);
                    if (p != null && key.equals(p.optString("k"))) hit = true; else if (p != null) left.put(p);
                }
                w.put("pending", left);
                if (hit) w.put("done", w.optInt("done") + 1);
            }
            Store.saveSchedule(c, o);
        } catch (Exception e) { ErrLog.add(c, "schedule-log", e); }
    }

    static void snooze(Context c, String key, String title, String body) { snooze(c, key, title, body, null, false); }

    static synchronized void testRing(Context c) {
        try {
            JSONObject o = Store.schedule(c);
            JSONArray items = o.optJSONArray("items");
            if (items == null) items = new JSONArray();
            JSONObject it = new JSONObject();
            it.put("k", "test|" + System.currentTimeMillis());
            it.put("at", System.currentTimeMillis() + 10000);
            it.put("t", Store.t(c, "تجربة: حان موعد دوائك", "Test: time for your medicine"));
            it.put("b", Store.t(c, "هكذا سيرن جوالك إذا لم تسجّل الجرعة في وقتها.", "This is how your phone rings when a dose isn't logged on time."));
            it.put("n", Store.t(c, "تجربة الرنين", "Test ringing"));
            it.put("r", true);
            items.put(it);
            o.put("items", items);
            Store.saveSchedule(c, o);
        } catch (Exception e) { ErrLog.add(c, "schedule", e); }
        scheduleNext(c);
    }

    static synchronized void snooze(Context c, String key, String title, String body, String name, boolean ring) {
        try {
            JSONObject o = Store.schedule(c);
            JSONArray items = o.optJSONArray("items");
            if (items == null) items = new JSONArray();
            int mins = o.optInt("snooze", 10);
            JSONObject it = new JSONObject();
            it.put("k", key);
            it.put("at", System.currentTimeMillis() + mins * 60000L);
            it.put("t", title);
            it.put("b", body);
            it.put("s", true);
            if (ring) { it.put("r", true); it.put("n", name == null ? "" : name); }
            items.put(it);
            o.put("items", items);
            Store.saveSchedule(c, o);
        } catch (Exception e) { ErrLog.add(c, "schedule", e); }
        scheduleNext(c);
    }
}
