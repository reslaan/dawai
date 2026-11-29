package com.medtracker.app;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Full-screen "incoming call" style screen for a dose that has not been logged. */
public class CallActivity extends Activity {
    String key, title, body, name, photoId;
    boolean en;
    final Handler handler = new Handler();

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 27) {
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED
                    | WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON);
        }
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        read();
        build();
        handler.postDelayed(new Runnable() { public void run() { finish(); } }, 120000);
    }

    @Override
    protected void onNewIntent(android.content.Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        read();
        build();
    }

    void read() {
        key = getIntent().getStringExtra("k");
        title = getIntent().getStringExtra("t");
        body = getIntent().getStringExtra("b");
        name = getIntent().getStringExtra("n");
        photoId = getIntent().getStringExtra("p");
        try {
            android.app.KeyguardManager km = (android.app.KeyguardManager) getSystemService(KEYGUARD_SERVICE);
            boolean locked = km != null && km.isKeyguardLocked();
            String pv = Store.priv(this);
            if ("hide".equals(pv) || ("secret".equals(pv) && locked)) {
                title = Notifier.genericTitle(this); body = Notifier.genericBody(this); name = title; photoId = "";
            }
        } catch (Throwable ignored) { }
        if (name == null || name.isEmpty()) name = title;
        if (body == null) body = "";
    }

    int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    TextView text(String s, float sp, int color, boolean bold) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(color);
        t.setGravity(Gravity.CENTER);
        if (bold) t.setTypeface(Typeface.DEFAULT_BOLD);
        return t;
    }

    View roundButton(String label, int bg, int fg, View.OnClickListener click) {
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER_HORIZONTAL);
        ImageView circle = new ImageView(this);
        GradientDrawable d = new GradientDrawable();
        d.setShape(GradientDrawable.OVAL);
        d.setColor(bg);
        circle.setBackground(d);
        circle.setImageResource(R.drawable.ic_stat);
        circle.setColorFilter(fg);
        int pad = dp(22);
        circle.setPadding(pad, pad, pad, pad);
        circle.setContentDescription(label);
        circle.setOnClickListener(click);
        col.addView(circle, new LinearLayout.LayoutParams(dp(76), dp(76)));
        TextView t = text(label, 15, Color.WHITE, false);
        t.setPadding(0, dp(10), 0, 0);
        col.addView(t);
        return col;
    }

    String clock() {
        Date d = new Date();
        if (en) return new SimpleDateFormat("h:mm a", Locale.US).format(d);
        String t = new SimpleDateFormat("h:mm", Locale.US).format(d);
        return t + (new SimpleDateFormat("a", Locale.US).format(d).equals("AM") ? " ص" : " م");
    }

    void build() {
        en = Store.en(this);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[]{0xFF0B6B63, 0xFF06322E, 0xFF031A18}));
        root.setPadding(dp(24), dp(56), dp(24), dp(48));

        root.setLayoutDirection(en ? View.LAYOUT_DIRECTION_LTR : View.LAYOUT_DIRECTION_RTL);
        root.addView(text(Store.t(this, "تذكير الدواء", "Medicine reminder"), 16, 0xCCFFFFFF, false));
        TextView time = text(clock(), 15, 0x99FFFFFF, false);
        time.setPadding(0, dp(4), 0, dp(36));
        root.addView(time);

        ImageView icon = new ImageView(this);
        android.graphics.Bitmap photo = Notifier.medBitmap(this, photoId);
        if (photo != null) {
            icon.setImageBitmap(photo);
            icon.setScaleType(ImageView.ScaleType.CENTER_CROP);
            GradientDrawable d = new GradientDrawable();
            d.setCornerRadius(dp(28));
            d.setColor(0xFF0B6B63);
            icon.setBackground(d);
            icon.setClipToOutline(true);
            root.addView(icon, new LinearLayout.LayoutParams(dp(160), dp(160)));
        } else {
            GradientDrawable d = new GradientDrawable();
            d.setShape(GradientDrawable.OVAL);
            d.setColor(0xFF0B6B63);
            icon.setBackground(d);
            icon.setImageResource(R.drawable.ic_stat);
            int pad = dp(30);
            icon.setPadding(pad, pad, pad, pad);
            root.addView(icon, new LinearLayout.LayoutParams(dp(120), dp(120)));
        }

        TextView n = text(name, 30, Color.WHITE, true);
        n.setPadding(0, dp(28), 0, dp(8));
        root.addView(n);
        root.addView(text(body, 17, 0xDDFFFFFF, false));
        TextView late = text(Store.t(this, "لم تسجّل هذه الجرعة بعد", "This dose isn't logged yet"), 15, 0xFFF0B35F, false);
        late.setPadding(0, dp(12), 0, 0);
        root.addView(late);

        View spacer = new View(this);
        root.addView(spacer, new LinearLayout.LayoutParams(1, 0, 1f));

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams cell = new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f);
        row.addView(roundButton(Store.t(this, "أجّل", "Snooze"), 0x33FFFFFF, Color.WHITE, new View.OnClickListener() {
            public void onClick(View v) {
                AlarmReceiver.snooze(CallActivity.this, key, title, body, name, true);
                finish();
            }
        }), cell);
        row.addView(roundButton(Store.t(this, "أخذتها", "Taken"), 0xFF4FC3B5, 0xFF06211E, new View.OnClickListener() {
            public void onClick(View v) {
                AlarmReceiver.taken(CallActivity.this, key);
                finish();
            }
        }), cell);
        root.addView(row);

        TextView skip = text(Store.t(this, "تخطّي هذه الجرعة", "Skip this dose"), 15, 0xCCFFFFFF, false);
        skip.setPadding(dp(16), dp(26), dp(16), dp(2));
        skip.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                AlarmReceiver.skipped(CallActivity.this, key);
                finish();
            }
        });
        root.addView(skip);

        TextView mute = text(Store.t(this, "إسكات الرنين", "Silence"), 15, 0xAAFFFFFF, false);
        mute.setPadding(dp(16), dp(12), dp(16), dp(8));
        mute.setOnClickListener(new View.OnClickListener() {
            public void onClick(View v) {
                if (key != null) Notifier.cancel(CallActivity.this, Notifier.ringIdFor(key));
                finish();
            }
        });
        root.addView(mute);
        root.setFitsSystemWindows(true);
        setContentView(root);
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        super.onDestroy();
    }
}
