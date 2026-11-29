package com.medtracker.app;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

public class Store {
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("meds", Context.MODE_PRIVATE); }

    /** The page's language, sent with every schedule update. */
    static boolean en(Context c) { return "en".equals(schedule(c).optString("lang", "ar")); }

    static String t(Context c, String ar, String en) { return en(c) ? en : ar; }

    /** Replaces the schedule sent by the page, keeping snoozed reminders for doses that are still open. */
    static synchronized void setSchedule(Context c, String json) {
        try {
            JSONObject fresh = new JSONObject(json);
            JSONArray items = fresh.optJSONArray("items");
            if (items == null) { items = new JSONArray(); fresh.put("items", items); }
            JSONArray open = fresh.optJSONArray("open");
            java.util.HashSet<String> openKeys = new java.util.HashSet<String>();
            if (open != null) for (int i = 0; i < open.length(); i++) openKeys.add(open.optString(i));
            JSONArray old = schedule(c).optJSONArray("items");
            long now = System.currentTimeMillis();
            if (old != null) for (int i = 0; i < old.length(); i++) {
                JSONObject it = old.optJSONObject(i);
                if (it == null || it.optLong("at") <= now) continue;
                String k = it.optString("k");
                if ((it.optBoolean("s") && openKeys.contains(k)) || k.startsWith("test|")) items.put(it);
            }
            fresh.remove("open");
            prefs(c).edit().putString("sched", fresh.toString()).commit();
        } catch (Exception e) { }
    }

    static synchronized JSONObject schedule(Context c) {
        try { return new JSONObject(prefs(c).getString("sched", "{}")); } catch (Exception e) { return new JSONObject(); }
    }

    static synchronized void saveSchedule(Context c, JSONObject o) {
        prefs(c).edit().putString("sched", o.toString()).commit();
    }

    static synchronized void addPending(Context c, String key, long at) { addPending(c, key, at, "taken"); }

    static synchronized void addPending(Context c, String key, long at, String status) {
        try {
            JSONArray arr = new JSONArray(prefs(c).getString("pending", "[]"));
            JSONObject o = new JSONObject();
            o.put("k", key);
            o.put("at", at);
            o.put("s", status);
            arr.put(o);
            prefs(c).edit().putString("pending", arr.toString()).commit();
        } catch (Exception e) { }
    }

    /** Pending taps from notifications stay here until the app confirms it saved them. */
    static synchronized String peekPending(Context c) { return prefs(c).getString("pending", "[]"); }

    static synchronized void ackPending(Context c, String keysJson) {
        try {
            JSONArray keys = new JSONArray(keysJson);
            java.util.HashSet<String> done = new java.util.HashSet<String>();
            for (int i = 0; i < keys.length(); i++) done.add(keys.optString(i));
            JSONArray arr = new JSONArray(prefs(c).getString("pending", "[]")), left = new JSONArray();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o != null && !done.contains(o.optString("k"))) left.put(o);
            }
            prefs(c).edit().putString("pending", left.toString()).commit();
        } catch (Exception e) { ErrLog.add(c, "ack-pending", e); }
    }

    static synchronized void clearPending(Context c) { prefs(c).edit().putString("pending", "[]").commit(); }

    /** full: everything; hide: no medicine or person names anywhere; secret: full details, nothing on the lock screen */
    static String priv(Context c) { return schedule(c).optString("priv", "full"); }

    static synchronized String takePending(Context c) {
        String s = prefs(c).getString("pending", "[]");
        prefs(c).edit().putString("pending", "[]").commit();
        return s;
    }
}
