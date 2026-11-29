package com.medtracker.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Home screen widget. Its size picks the layout: small shows the next dose, medium adds today's progress,
 * large lists the rest of today's doses. Each dose has a button that logs it without opening the app.
 */
public class WidgetProvider extends AppWidgetProvider {
    static final long LATE = 30 * 60000L;

    static class Dose { String k, n, tm, b; long at; }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        ErrLog.install(c);
        for (int id : ids) update(c, m, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        update(c, m, id);
    }

    static void updateAll(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int[] ids = m.getAppWidgetIds(new ComponentName(c, WidgetProvider.class));
            if (ids == null) return;
            for (int id : ids) update(c, m, id);
        } catch (Exception e) { }
    }

    static void update(Context c, AppWidgetManager m, int id) {
        try { m.updateAppWidget(id, build(c, kind(m, id))); } catch (Exception e) { ErrLog.add(c, "widget", e); }
    }

    /** s: small (2 cells wide), l: large (3 or more rows tall), m: everything else. */
    static char kind(AppWidgetManager m, int id) {
        Bundle o = m.getAppWidgetOptions(id);
        int w = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int h = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        if (w == 0) return 'm';
        if (w < 200) return 's';
        if (h >= 230) return 'l';
        return 'm';
    }

    static String t(boolean en, String ar, String eng) { return en ? eng : ar; }

    static String leftText(boolean en, int left) {
        if (en) return left == 0 ? "All doses done" : left + (left == 1 ? " dose" : " doses") + " left today";
        if (left == 0) return "تمّت كل الجرعات";
        if (left == 1) return "بقيت جرعة واحدة اليوم";
        if (left == 2) return "بقيت جرعتان اليوم";
        return "بقيت " + left + (left <= 10 ? " جرعات اليوم" : " جرعة اليوم");
    }

    static String lateText(boolean en, long mins) {
        if (mins < 60) return en ? "Late " + mins + " min" : "متأخرة " + mins + " د";
        long h = mins / 60;
        return en ? "Late " + h + " h" : "متأخرة " + h + " س";
    }

    /** Doses logged from a notification or this widget that the app hasn't picked up yet. */
    static Set<String> loggedKeys(Context c) {
        Set<String> s = new HashSet<String>();
        try {
            JSONArray a = new JSONArray(Store.prefs(c).getString("pending", "[]"));
            for (int i = 0; i < a.length(); i++) { JSONObject o = a.optJSONObject(i); if (o != null) s.add(o.optString("k")); }
        } catch (Exception e) { }
        return s;
    }

    static PendingIntent takenIntent(Context c, String key, int slot) {
        Intent i = new Intent(c, AlarmReceiver.class).setAction(AlarmReceiver.TAKEN)
                .setData(Uri.parse("dawai://taken/" + Uri.encode(key))).putExtra("k", key);
        return PendingIntent.getBroadcast(c, 910 + slot, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** The progress ring: how many of today's doses are taken. */
    static Bitmap ring(Context c, int done, int total, int sizeDp, boolean label) {
        float d = c.getResources().getDisplayMetrics().density;
        int px = Math.max(1, Math.round(sizeDp * d));
        Bitmap b = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(4.5f * d);
        p.setStrokeCap(Paint.Cap.ROUND);
        float in = 2.5f * d + 1;
        RectF r = new RectF(in, in, px - in, px - in);
        p.setColor(c.getColor(R.color.w_line));
        cv.drawArc(r, 0, 360, false, p);
        if (total > 0 && done > 0) {
            p.setColor(c.getColor(R.color.w_acc));
            cv.drawArc(r, -90, done >= total ? 360 : 360f * done / total, false, p);
        }
        if (label) {
            Paint tp = new Paint(Paint.ANTI_ALIAS_FLAG);
            tp.setColor(c.getColor(R.color.w_ink));
            tp.setTextSize((done >= 10 || total >= 10 ? 11 : 13) * d);
            tp.setTypeface(Typeface.DEFAULT_BOLD);
            tp.setTextAlign(Paint.Align.CENTER);
            String s = done + "/" + total;
            cv.drawText(s, px / 2f, px / 2f - (tp.descent() + tp.ascent()) / 2, tp);
        }
        return b;
    }

    static RemoteViews build(Context c, char kind) {
        JSONObject sched = Store.schedule(c);
        boolean en = "en".equals(sched.optString("lang", "ar"));
        int layout = kind == 's' ? (en ? R.layout.widget_small_en : R.layout.widget_small)
                : kind == 'l' ? (en ? R.layout.widget_large_en : R.layout.widget_large)
                : (en ? R.layout.widget_medium_en : R.layout.widget_medium);
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(c, 900, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        String app = t(en, "دوائي", "Dawai");

        JSONObject w = sched.optJSONObject("widget");
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        long now = System.currentTimeMillis();
        if (w == null || !today.equals(w.optString("day"))) return fallback(c, v, kind, en, sched, now, app);

        Set<String> logged = loggedKeys(c);
        List<Dose> pend = new ArrayList<Dose>();
        int extra = 0;
        JSONArray pa = w.optJSONArray("pending");
        if (pa != null) for (int i = 0; i < pa.length(); i++) {
            JSONObject o = pa.optJSONObject(i);
            if (o == null) continue;
            if (logged.contains(o.optString("k"))) { extra++; continue; }
            Dose d = new Dose();
            d.k = o.optString("k"); d.n = o.optString("n"); d.tm = o.optString("tm"); d.b = o.optString("b"); d.at = o.optLong("at");
            pend.add(d);
        }
        int total = w.optInt("total"), done = Math.min(total, w.optInt("done") + extra), left = Math.max(0, total - done);
        String date = w.optString("date", "");
        JSONObject tom = w.optJSONObject("tom");
        String doneTitle = total == 0 ? t(en, "لا توجد جرعات اليوم", "No doses today") : t(en, "أنهيت جرعات اليوم", "All of today's doses are done");
        String tomText = tom == null ? "" : t(en, "أول جرعة غدًا: ", "First dose tomorrow: ") + tom.optString("n") + " · " + tom.optString("tm");
        int acc = c.getColor(R.color.w_acc), warn = c.getColor(R.color.w_warn), muted = c.getColor(R.color.w_muted);

        if (kind == 's') {
            if (pend.isEmpty()) {
                v.setViewVisibility(R.id.w_ring, View.GONE);
                v.setTextViewText(R.id.w_time, app);
                v.setTextColor(R.id.w_time, acc);
                v.setViewVisibility(R.id.w_done_ic, View.VISIBLE);
                v.setTextViewText(R.id.w_name, doneTitle);
                v.setTextViewText(R.id.w_sub, tom == null ? "" : t(en, "غدًا ", "Tomorrow ") + tom.optString("tm"));
                v.setViewVisibility(R.id.w_check, View.GONE);
                return v;
            }
            Dose p = pend.get(0);
            boolean late = p.at < now - LATE;
            v.setImageViewBitmap(R.id.w_ring, ring(c, done, total, 44, true));
            v.setTextViewText(R.id.w_time, late ? lateText(en, (now - p.at) / 60000) : p.tm);
            v.setTextColor(R.id.w_time, late ? warn : acc);
            v.setTextViewText(R.id.w_name, p.n);
            v.setTextViewText(R.id.w_sub, late ? p.tm + " · " + p.b : p.b);
            v.setInt(R.id.w_check, "setBackgroundResource", late ? R.drawable.w_circle_warn : R.drawable.w_circle);
            v.setImageViewResource(R.id.w_check_ic, late ? R.drawable.ic_wcheck_warn : R.drawable.ic_wcheck_btn);
            v.setOnClickPendingIntent(R.id.w_check, takenIntent(c, p.k, 0));
            return v;
        }

        v.setImageViewBitmap(R.id.w_ring, ring(c, done, total, 44, true));
        v.setTextViewText(R.id.w_app, app);
        if (kind == 'l') {
            v.setTextViewText(R.id.w_left, t(en, "جرعات اليوم", "Today's doses"));
            v.setTextViewText(R.id.w_date, date + (total > 0 ? " · " + t(en, "أخذت " + done + " من " + total, done + " of " + total + " taken") : ""));
            if (pend.isEmpty()) {
                v.setViewVisibility(R.id.w_rows, View.GONE);
                v.setViewVisibility(R.id.w_done, View.VISIBLE);
                v.setTextViewText(R.id.w_done_t, doneTitle);
                v.setTextViewText(R.id.w_done_s, tomText);
                v.setTextViewText(R.id.w_more, "");
                return v;
            }
            int[] rows = {R.id.w_r0, R.id.w_r1, R.id.w_r2, R.id.w_r3};
            int[] divs = {0, R.id.w_d1, R.id.w_d2, R.id.w_d3};
            int[] tms = {R.id.w_r0_t, R.id.w_r1_t, R.id.w_r2_t, R.id.w_r3_t};
            int[] nms = {R.id.w_r0_n, R.id.w_r1_n, R.id.w_r2_n, R.id.w_r3_n};
            int[] sbs = {R.id.w_r0_s, R.id.w_r1_s, R.id.w_r2_s, R.id.w_r3_s};
            int[] cks = {R.id.w_r0_c, R.id.w_r1_c, R.id.w_r2_c, R.id.w_r3_c};
            int[] cis = {R.id.w_r0_ci, R.id.w_r1_ci, R.id.w_r2_ci, R.id.w_r3_ci};
            for (int i = 0; i < 4; i++) {
                boolean on = i < pend.size();
                v.setViewVisibility(rows[i], on ? View.VISIBLE : View.GONE);
                if (divs[i] != 0) v.setViewVisibility(divs[i], on ? View.VISIBLE : View.GONE);
                if (!on) continue;
                Dose p = pend.get(i);
                boolean late = p.at < now - LATE;
                v.setTextViewText(tms[i], p.tm);
                v.setTextColor(tms[i], late ? warn : muted);
                v.setTextViewText(nms[i], p.n);
                v.setTextViewText(sbs[i], late ? lateText(en, (now - p.at) / 60000) + " · " + p.b : p.b);
                v.setTextColor(sbs[i], late ? warn : muted);
                v.setInt(cks[i], "setBackgroundResource", late ? R.drawable.w_circle_warn : R.drawable.w_circle_line);
                v.setImageViewResource(cis[i], late ? R.drawable.ic_wcheck_warn : R.drawable.ic_wcheck_acc);
                v.setOnClickPendingIntent(cks[i], takenIntent(c, p.k, i));
            }
            int more = left - Math.min(4, pend.size());
            v.setTextViewText(R.id.w_more, more > 0 ? t(en, "و" + more + " غيرها اليوم", "+" + more + " more today")
                    : t(en, "اضغط ✓ لتسجيل الجرعة", "Tap ✓ to log a dose"));
            return v;
        }

        // medium
        v.setTextViewText(R.id.w_date, date);
        v.setTextViewText(R.id.w_left, leftText(en, left));
        if (pend.isEmpty()) {
            v.setViewVisibility(R.id.w_div, View.GONE);
            v.setViewVisibility(R.id.w_body, View.GONE);
            v.setViewVisibility(R.id.w_done, View.VISIBLE);
            v.setTextViewText(R.id.w_done_t, doneTitle);
            v.setTextViewText(R.id.w_done_s, tomText);
            return v;
        }
        Dose p = pend.get(0);
        boolean late = p.at < now - LATE, due = p.at <= now;
        v.setTextViewText(R.id.w_label, late ? lateText(en, (now - p.at) / 60000) + " · " + p.tm
                : (due ? t(en, "حان وقتها · ", "Due now · ") : t(en, "التالية · ", "Next · ")) + p.tm);
        v.setTextColor(R.id.w_label, late ? warn : acc);
        v.setTextViewText(R.id.w_name, p.n);
        v.setTextViewText(R.id.w_sub, p.b);
        v.setTextViewText(R.id.w_btn_t, t(en, "أخذتها", "Taken"));
        v.setInt(R.id.w_btn, "setBackgroundResource", late ? R.drawable.w_btn_warn : R.drawable.w_btn);
        v.setImageViewResource(R.id.w_btn_ic, late ? R.drawable.ic_wcheck_warn : R.drawable.ic_wcheck_btn);
        v.setTextColor(R.id.w_btn_t, c.getColor(late ? R.color.w_warnink : R.color.w_btnink));
        v.setOnClickPendingIntent(R.id.w_btn, takenIntent(c, p.k, 0));
        return v;
    }

    /** The app hasn't sent today's list yet (first run, or a new day): show the next reminder it knows about. */
    static RemoteViews fallback(Context c, RemoteViews v, char kind, boolean en, JSONObject sched, long now, String app) {
        JSONArray items = sched.optJSONArray("items");
        JSONObject next = null;
        if (items != null) for (int i = 0; i < items.length(); i++) {
            JSONObject it = items.optJSONObject(i);
            if (it == null || it.optBoolean("r") || "info".equals(it.optString("kind")) || it.optLong("at") <= now) continue;
            if (next == null || it.optLong("at") < next.optLong("at")) next = it;
        }
        String name = next != null ? next.optString("t") : t(en, "افتح التطبيق", "Open the app");
        String when = next != null ? new SimpleDateFormat(en ? "EEE h:mm a" : "EEEE h:mm a", en ? Locale.US : Locale.forLanguageTag("ar-SA-u-nu-latn")).format(new Date(next.optLong("at"))) : "";
        if (kind == 's') {
            v.setViewVisibility(R.id.w_ring, View.GONE);
            v.setTextViewText(R.id.w_time, app);
            v.setTextViewText(R.id.w_name, name);
            v.setTextViewText(R.id.w_sub, when);
            v.setViewVisibility(R.id.w_check, View.GONE);
            return v;
        }
        v.setViewVisibility(R.id.w_ring, View.GONE);
        v.setTextViewText(R.id.w_app, app);
        if (kind == 'l') {
            v.setTextViewText(R.id.w_left, t(en, "جرعات اليوم", "Today's doses"));
            v.setTextViewText(R.id.w_date, t(en, "افتح التطبيق لتحديثها", "Open the app to refresh"));
            v.setViewVisibility(R.id.w_rows, View.GONE);
            v.setViewVisibility(R.id.w_done, View.VISIBLE);
            v.setTextViewText(R.id.w_done_t, name);
            v.setTextViewText(R.id.w_done_s, when);
            v.setTextViewText(R.id.w_more, "");
            return v;
        }
        v.setTextViewText(R.id.w_date, t(en, "افتح التطبيق لتحديثها", "Open the app to refresh"));
        v.setTextViewText(R.id.w_left, t(en, "الجرعة التالية", "Next dose"));
        v.setTextViewText(R.id.w_label, when);
        v.setTextViewText(R.id.w_name, name);
        v.setTextViewText(R.id.w_sub, "");
        v.setViewVisibility(R.id.w_btn, View.GONE);
        return v;
    }
}
