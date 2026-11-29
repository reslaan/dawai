package com.medtracker.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AlarmReceiver extends BroadcastReceiver {
    static final String TAKEN = "com.medtracker.app.TAKEN";
    static final String SNOOZE = "com.medtracker.app.SNOOZE";

    @Override
    public void onReceive(Context c, Intent intent) {
        ErrLog.install(c);
        String action = intent.getAction();
        String key = intent.getStringExtra("k");
        if (TAKEN.equals(action)) {
            taken(c, key);
        } else if (SNOOZE.equals(action)) {
            snooze(c, key, intent.getStringExtra("t"), intent.getStringExtra("b"), intent.getStringExtra("n"),
                    intent.getBooleanExtra("ring", false));
        } else {
            Scheduler.fireDue(c);
        }
    }

    static void taken(Context c, String key) { record(c, key, "taken"); }

    static void skipped(Context c, String key) { record(c, key, "skipped"); }

    static void record(Context c, String key, String status) {
        if (key == null) return;
        if (!key.startsWith("test|")) Store.addPending(c, key, System.currentTimeMillis(), status);
        Scheduler.removeKey(c, key);
        Scheduler.scheduleNext(c);
        Notifier.cancel(c, Notifier.idFor(key));
        Notifier.cancel(c, Notifier.ringIdFor(key));
        WidgetProvider.updateAll(c);
    }

    static void snooze(Context c, String key, String title, String body, String name, boolean ring) {
        if (key == null) return;
        Scheduler.snooze(c, key, title, body, name, ring);
        Notifier.cancel(c, Notifier.idFor(key));
        Notifier.cancel(c, Notifier.ringIdFor(key));
    }
}
