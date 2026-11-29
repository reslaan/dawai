package com.medtracker.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.app.KeyguardManager;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.CancellationSignal;
import android.os.SystemClock;
import android.util.TypedValue;
import android.view.Gravity;
import android.widget.FrameLayout;
import android.view.WindowInsets;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.view.View;
import android.view.Window;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.media.ExifInterface;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.widget.Toast;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    static final String HOST = "appassets.androidplatform.net";
    static final String MAIN_URL = "https://" + HOST + "/index.html";
    static final int REQ_CAMERA = 11, REQ_GALLERY = 12, REQ_FILE = 13, REQ_FILE_CAM = 14, REQ_TREE = 15, REQ_UNLOCK = 16;
    /** Leaving the app for less than this keeps it open; longer asks again. */
    static final long LOCK_GRACE = 60000L;
    FrameLayout root;
    LinearLayout cover;
    View coverBtn;
    boolean authBusy = false, ownResult = false;
    long stoppedAt = 0;
    int authPurpose = 0;
    ValueCallback<Uri[]> fileCb;
    Uri fileCamUri;
    WebView printView;

    WebView web;
    Bridge bridge;
    boolean loaded = false;
    Uri cameraUri;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        ErrLog.install(this);
        Notifier.ensureChannel(this);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        // Follow the phone's font size setting, within limits the layout can handle.
        float fs = getResources().getConfiguration().fontScale;
        s.setTextZoom(Math.max(85, Math.min(130, Math.round(fs * 100))));
        web.setBackgroundColor(0x00000000);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                return asset(u.getPath());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost()) || "file".equals(u.getScheme())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                if (url != null && url.startsWith("https://" + HOST)) loaded = true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                return showChooser(cb, p);
            }
        });
        bridge = new Bridge(this);
        web.addJavascriptInterface(bridge, "AndroidBridge");
        root = new FrameLayout(this);
        root.addView(web, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(root);
        fitBars();
        if (Build.VERSION.SDK_INT >= 33) {
            // Android 13+ (and always from Android 16): the system back gesture goes through this callback
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                new android.window.OnBackInvokedCallback() { public void onBackInvoked() { goBack(); } });
        }
        applyTheme();
        if (lockOn()) showCover(false);

        // Version 1 kept its data under file://. Read it once, then move to the app origin.
        if (!Store.prefs(this).getBoolean("migrated", false)) web.loadUrl("file:///android_asset/legacy.html");
        else loadMain();
        handleShare(getIntent());
        askNotificationPermission();
    }

    void loadMain() { web.loadUrl(MAIN_URL); }

    /** Matches the status and navigation bars to the theme chosen in the app. */
    @SuppressWarnings("deprecation")
    void applyTheme() {
        String mode = Store.prefs(this).getString("theme", "auto");
        boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        boolean dark = "dark".equals(mode) || ("auto".equals(mode) && night);
        Window w = getWindow();
        w.setStatusBarColor(dark ? 0xFF0D1716 : 0xFFEEF3F2);
        w.setNavigationBarColor(dark ? 0xFF15221F : 0xFFFFFFFF);
        if (web != null) web.setBackgroundColor(dark ? 0xFF0D1716 : 0xFFEEF3F2);
        if (root != null) root.setBackgroundColor(dark ? 0xFF0D1716 : 0xFFEEF3F2);
        if (Build.VERSION.SDK_INT >= 30 && w.getInsetsController() != null) {
            int light = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            w.getInsetsController().setSystemBarsAppearance(dark ? 0 : light, light);
        }
        View decor = w.getDecorView();
        int f = decor.getSystemUiVisibility();
        f = dark ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        if (Build.VERSION.SDK_INT >= 26) {
            f = dark ? (f & ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR) : (f | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        }
        decor.setSystemUiVisibility(f);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        applyTheme();
    }

    WebResourceResponse asset(String path) {
        if (path == null || path.equals("/") || path.isEmpty()) path = "/index.html";
        String p = path.substring(1);
        if (p.startsWith("shared/") && p.indexOf("..") < 0) {
            Map<String, String> hd = new HashMap<String, String>();
            hd.put("Cache-Control", "no-store");
            try {
                return new WebResourceResponse(p.endsWith(".pdf") ? "application/pdf" : "image/*", null, 200, "OK", hd,
                        new java.io.FileInputStream(new java.io.File(getCacheDir(), p)));
            } catch (Exception e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", hd, null);
            }
        }
        String mime = "application/octet-stream";
        if (p.endsWith(".html")) mime = "text/html";
        else if (p.endsWith(".js")) mime = "application/javascript";
        else if (p.endsWith(".wasm")) mime = "application/wasm";
        else if (p.endsWith(".woff2")) mime = "font/woff2";
        else if (p.endsWith(".json")) mime = "application/json";
        else if (p.endsWith(".gz")) mime = "application/gzip";
        Map<String, String> headers = new HashMap<String, String>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "no-cache");
        try {
            InputStream in = getAssets().open(p);
            boolean text = mime.startsWith("text/") || mime.endsWith("javascript") || mime.endsWith("json");
            return new WebResourceResponse(mime, text ? "utf-8" : null, 200, "OK", headers, in);
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers, null);
        }
    }

    void askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    void requestNotifications() {
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
                && shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
            return;
        }
        Intent i;
        if (Build.VERSION.SDK_INT >= 26) {
            i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
            i.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
        } else {
            i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
        }
        try { startActivity(i); } catch (Exception e) { }
    }

    void openAlarmSettings() {
        if (Build.VERSION.SDK_INT >= 31) {
            try {
                startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + getPackageName())));
            } catch (Exception e) { }
        }
    }

    void openFullScreenSettings() {
        if (Build.VERSION.SDK_INT >= 34) {
            try {
                startActivity(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, Uri.parse("package:" + getPackageName())));
                return;
            } catch (Exception e) { }
        }
        requestNotifications();
    }

    /* ---------- photos for scanning the box ---------- */
    void pickPhoto(String source) {
        if ("camera".equals(source)) {
            try {
                new File(getCacheDir(), PhotoProvider.FILE).delete();
                cameraUri = Uri.parse("content://" + PhotoProvider.authority(this) + "/" + PhotoProvider.FILE);
                Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                i.putExtra(MediaStore.EXTRA_OUTPUT, cameraUri);
                i.setClipData(ClipData.newRawUri("", cameraUri));
                i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivityForResult(i, REQ_CAMERA);
                return;
            } catch (ActivityNotFoundException e) {
                // no camera app: fall through to the gallery
            } catch (Exception e) { }
        }
        try {
            Intent g = new Intent(Intent.ACTION_GET_CONTENT);
            g.setType("image/*");
            g.addCategory(Intent.CATEGORY_OPENABLE);
            startActivityForResult(Intent.createChooser(g, Store.t(this, "اختر صورة العلبة", "Choose a photo of the box")), REQ_GALLERY);
        } catch (Exception e) {
            sendPhoto(null);
        }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_UNLOCK) { authDone(res == RESULT_OK); return; }
        ownResult = true;
        if (req == REQ_CAMERA) {
            if (res == RESULT_OK) processPhoto(cameraUri); else sendPhoto(null);
        } else if (req == REQ_TREE) {
            if (res == RESULT_OK && data != null && data.getData() != null) {
                Uri t = data.getData();
                try {
                    getContentResolver().takePersistableUriPermission(t,
                            Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
                    Store.prefs(this).edit().putString("bkTree", t.toString()).apply();
                } catch (Exception e) { }
            }
            if (web != null) web.evaluateJavascript("window.onNativeFolder&&window.onNativeFolder()", null);
        } else if (req == REQ_FILE || req == REQ_FILE_CAM) {
            deliverFiles(req, res, data);
        } else if (req == REQ_GALLERY) {
            if (res == RESULT_OK && data != null && data.getData() != null) processPhoto(data.getData());
            else sendPhoto(null);
        } else {
            super.onActivityResult(req, res, data);
        }
    }

    void processPhoto(final Uri uri) {
        new Thread(new Runnable() {
            public void run() {
                String out = null;
                try {
                    BitmapFactory.Options o = new BitmapFactory.Options();
                    o.inJustDecodeBounds = true;
                    InputStream in = getContentResolver().openInputStream(uri);
                    BitmapFactory.decodeStream(in, null, o);
                    in.close();
                    int max = Math.max(o.outWidth, o.outHeight), sample = 1;
                    while (max / (sample * 2) >= 1800) sample *= 2;
                    BitmapFactory.Options o2 = new BitmapFactory.Options();
                    o2.inSampleSize = sample;
                    in = getContentResolver().openInputStream(uri);
                    Bitmap bm = BitmapFactory.decodeStream(in, null, o2);
                    in.close();
                    if (bm == null) throw new Exception("decode");
                    int rot = 0;
                    try {
                        in = getContentResolver().openInputStream(uri);
                        ExifInterface ex = new ExifInterface(in);
                        int or = ex.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL);
                        if (or == ExifInterface.ORIENTATION_ROTATE_90) rot = 90;
                        else if (or == ExifInterface.ORIENTATION_ROTATE_180) rot = 180;
                        else if (or == ExifInterface.ORIENTATION_ROTATE_270) rot = 270;
                        in.close();
                    } catch (Exception e) { }
                    float k = Math.min(1f, 1800f / Math.max(bm.getWidth(), bm.getHeight()));
                    Matrix m = new Matrix();
                    m.postScale(k, k);
                    if (rot != 0) m.postRotate(rot);
                    Bitmap fin = Bitmap.createBitmap(bm, 0, 0, bm.getWidth(), bm.getHeight(), m, true);
                    ByteArrayOutputStream bos = new ByteArrayOutputStream();
                    fin.compress(Bitmap.CompressFormat.JPEG, 88, bos);
                    out = "data:image/jpeg;base64," + Base64.encodeToString(bos.toByteArray(), Base64.NO_WRAP);
                } catch (Throwable e) {
                    out = null;
                }
                final String result = out;
                runOnUiThread(new Runnable() { public void run() { sendPhoto(result); } });
            }
        }).start();
    }

    /* ---------- file inputs in the page (attachments) ---------- */
    boolean showChooser(ValueCallback<Uri[]> cb, WebChromeClient.FileChooserParams p) {
        if (fileCb != null) fileCb.onReceiveValue(null);
        fileCb = cb;
        if (p.isCaptureEnabled()) {
            try {
                fileCamUri = PhotoProvider.newCameraUri(this);
                Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
                i.putExtra(MediaStore.EXTRA_OUTPUT, fileCamUri);
                i.setClipData(ClipData.newRawUri("", fileCamUri));
                i.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION);
                startActivityForResult(i, REQ_FILE_CAM);
                return true;
            } catch (Exception e) { /* fall back to picking a file */ }
        }
        Intent g = new Intent(Intent.ACTION_GET_CONTENT);
        g.addCategory(Intent.CATEGORY_OPENABLE);
        java.util.ArrayList<String> types = new java.util.ArrayList<String>();
        String[] acc = p.getAcceptTypes();
        if (acc != null) for (String t : acc) for (String part : t.split(",")) if (part.trim().contains("/")) types.add(part.trim());
        if (types.size() == 1) g.setType(types.get(0));
        else {
            g.setType("*/*");
            if (types.size() > 1) g.putExtra(Intent.EXTRA_MIME_TYPES, types.toArray(new String[0]));
        }
        if (p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE) g.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
        try {
            startActivityForResult(Intent.createChooser(g, Store.t(this, "اختر ملفًا", "Choose a file")), REQ_FILE);
        } catch (Exception e) {
            fileCb.onReceiveValue(null);
            fileCb = null;
            return false;
        }
        return true;
    }

    void deliverFiles(int req, int res, Intent data) {
        if (fileCb == null) return;
        Uri[] out = null;
        if (res == RESULT_OK) {
            if (req == REQ_FILE_CAM) out = new Uri[]{fileCamUri};
            else if (data != null) {
                if (data.getClipData() != null && data.getClipData().getItemCount() > 0) {
                    ClipData cd = data.getClipData();
                    out = new Uri[cd.getItemCount()];
                    for (int i = 0; i < cd.getItemCount(); i++) out[i] = cd.getItemAt(i).getUri();
                } else if (data.getData() != null) out = new Uri[]{data.getData()};
            }
        }
        fileCb.onReceiveValue(out);
        fileCb = null;
    }

    /* ---------- report as PDF through the system print screen ---------- */
    void printHtml(String html, final String title) {
        final WebView pv = new WebView(this);
        printView = pv;
        pv.setWebViewClient(new WebViewClient() {
            boolean sent = false;
            @Override
            public void onPageFinished(WebView v, String url) {
                if (sent) return;
                sent = true;
                PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                PrintDocumentAdapter ad = v.createPrintDocumentAdapter(title);
                pm.print(title, ad, new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
            }
        });
        pv.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
    }

    void openFile(String name, String mime, String base64) {
        try {
            byte[] bytes = Base64.decode(base64, Base64.DEFAULT);
            Uri u = PhotoProvider.writeOpenFile(this, name, bytes);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(u, mime);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(i, name));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, Store.t(this, "لا يوجد تطبيق لفتح هذا الملف.", "No app can open this file."), Toast.LENGTH_LONG).show();
        } catch (Exception e) {
            Toast.makeText(this, Store.t(this, "تعذّر فتح الملف.", "Couldn't open the file."), Toast.LENGTH_LONG).show();
        }
    }

    void pickBackupFolder() {
        try {
            Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION
                    | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
            startActivityForResult(i, REQ_TREE);
        } catch (Exception e) {
            Toast.makeText(this, Store.t(this, "تعذّر فتح اختيار المجلد.", "Couldn't open the folder picker."), Toast.LENGTH_LONG).show();
        }
    }

    void shareFile(String name, String mime, String text) {
        try {
            Uri u = PhotoProvider.writeOpenFile(this, name, text.getBytes("UTF-8"));
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType(mime);
            i.putExtra(Intent.EXTRA_STREAM, u);
            i.putExtra(Intent.EXTRA_SUBJECT, name);
            i.setClipData(ClipData.newRawUri(name, u));
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(i, Store.t(this, "حفظ أو مشاركة ملف النسخة", "Save or share the backup file")));
        } catch (Exception e) {
            Toast.makeText(this, Store.t(this, "تعذّر تجهيز الملف.", "Couldn't prepare the file."), Toast.LENGTH_LONG).show();
        }
    }

    void sendPhoto(String dataUrl) {
        if (web == null) return;
        String arg = dataUrl == null ? "''" : "'" + dataUrl + "'";
        web.evaluateJavascript("window.onNativePhoto&&window.onNativePhoto(" + arg + ")", null);
    }

    void refreshPage() {
        if (web != null && loaded) web.evaluateJavascript("window.onNativeResume&&window.onNativeResume()", null);
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] results) { refreshPage(); }

    @Override
    protected void onResume() {
        super.onResume();
        refreshPage();
        if (cover != null && cover.getVisibility() == View.VISIBLE && !authBusy) {
            boolean recent = stoppedAt > 0 && SystemClock.elapsedRealtime() - stoppedAt < LOCK_GRACE;
            if (!lockOn() || !deviceSecure() || ownResult || recent) hideCover(); else authenticate(0);
        }
        ownResult = false;
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (bridge != null) bridge.stopPreviewNow();
        // covered before the app leaves the screen, so the recent-apps preview shows the lock, not the data
        if (lockOn() && !authBusy) { stoppedAt = SystemClock.elapsedRealtime(); showCover(false); }
    }

    /* ---------- optional app lock: fingerprint, face or the phone's PIN ---------- */
    boolean lockOn() { return Store.prefs(this).getBoolean("lock", false); }

    boolean deviceSecure() {
        KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        return km != null && km.isDeviceSecure();
    }

    boolean dark() {
        String mode = Store.prefs(this).getString("theme", "auto");
        boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
        return "dark".equals(mode) || ("auto".equals(mode) && night);
    }

    int dp(float v) { return Math.round(TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, getResources().getDisplayMetrics())); }

    void showCover(boolean withButton) {
        boolean en = Store.en(this), dk = dark();
        if (cover == null) {
            cover = new LinearLayout(this);
            cover.setOrientation(LinearLayout.VERTICAL);
            cover.setGravity(Gravity.CENTER);
            cover.setClickable(true);
            cover.setPadding(dp(32), dp(32), dp(32), dp(32));
            root.addView(cover, new FrameLayout.LayoutParams(FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        }
        cover.removeAllViews();
        cover.setBackgroundColor(dk ? 0xFF0D1716 : 0xFFEEF3F2);
        FrameLayout badge = new FrameLayout(this);
        android.graphics.drawable.GradientDrawable bg = new android.graphics.drawable.GradientDrawable();
        bg.setColor(dk ? 0xFF4FC3B5 : 0xFF0B6B63);
        bg.setCornerRadius(dp(22));
        badge.setBackground(bg);
        ImageView ic = new ImageView(this);
        ic.setImageResource(R.drawable.ic_wlock);
        if (dk) ic.setColorFilter(0xFF06211E);
        badge.addView(ic, new FrameLayout.LayoutParams(dp(34), dp(34), Gravity.CENTER));
        cover.addView(badge, new LinearLayout.LayoutParams(dp(72), dp(72)));
        TextView t = new TextView(this);
        t.setText(en ? "Dawai is locked" : "دوائي مقفل");
        t.setTextSize(22);
        t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        t.setTextColor(dk ? 0xFFE4F1EE : 0xFF12302C);
        t.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = dp(18);
        cover.addView(t, lp);
        TextView s = new TextView(this);
        s.setText(en ? "Open it with your fingerprint or your phone's PIN" : "افتحه ببصمتك أو رمز الجوال");
        s.setTextSize(15);
        s.setTextColor(dk ? 0xFF93ACA7 : 0xFF56706B);
        s.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        sp.topMargin = dp(6);
        cover.addView(s, sp);
        TextView b = new TextView(this);
        b.setText(en ? "Unlock" : "فتح");
        b.setTextSize(16);
        b.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
        b.setTextColor(dk ? 0xFF06211E : 0xFFFFFFFF);
        b.setGravity(Gravity.CENTER);
        android.graphics.drawable.GradientDrawable bb = new android.graphics.drawable.GradientDrawable();
        bb.setColor(dk ? 0xFF4FC3B5 : 0xFF0B6B63);
        bb.setCornerRadius(dp(14));
        b.setBackground(bb);
        b.setPadding(dp(40), 0, dp(40), 0);
        b.setOnClickListener(new View.OnClickListener() { public void onClick(View x) { authenticate(0); } });
        LinearLayout.LayoutParams bp = new LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, dp(50));
        bp.topMargin = dp(28);
        cover.addView(b, bp);
        coverBtn = b;
        b.setVisibility(withButton ? View.VISIBLE : View.INVISIBLE);
        cover.setVisibility(View.VISIBLE);
        cover.bringToFront();
    }

    void hideCover() { if (cover != null) cover.setVisibility(View.GONE); }

    /** purpose 0 opens the app; 1 confirms it's you before turning the lock on. */
    void authenticate(final int purpose) {
        if (authBusy) return;
        if (!deviceSecure()) { authPurpose = purpose; authDone(purpose == 0); return; }
        authBusy = true;
        authPurpose = purpose;
        boolean en = Store.en(this);
        String title = en ? "Dawai" : "دوائي";
        String sub = purpose == 1 ? (en ? "Confirm it's you to turn on the lock" : "أكّد هويتك لتفعيل القفل")
                : (en ? "Unlock with your fingerprint or PIN" : "افتح ببصمتك أو رمز الجوال");
        if (Build.VERSION.SDK_INT >= 29) {
            try {
                BiometricPrompt.Builder pb = new BiometricPrompt.Builder(this).setTitle(title).setSubtitle(sub);
                if (Build.VERSION.SDK_INT >= 30)
                    pb.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
                else setCredentialAllowed(pb);
                pb.build().authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { authDone(true); }
                    @Override public void onAuthenticationError(int code, CharSequence msg) { authDone(false); }
                });
                return;
            } catch (Exception e) { authBusy = false; }
        }
        KeyguardManager km = (KeyguardManager) getSystemService(KEYGUARD_SERVICE);
        @SuppressWarnings("deprecation") Intent i = km == null ? null : km.createConfirmDeviceCredentialIntent(title, sub);
        if (i == null) { authDone(purpose == 0); return; }
        authBusy = true;
        try { startActivityForResult(i, REQ_UNLOCK); } catch (Exception e) { authDone(false); }
    }

    @SuppressWarnings("deprecation")
    static void setCredentialAllowed(BiometricPrompt.Builder pb) { pb.setDeviceCredentialAllowed(true); }

    void authDone(boolean ok) {
        authBusy = false;
        if (authPurpose == 1) {
            authPurpose = 0;
            if (ok) Store.prefs(this).edit().putBoolean("lock", true).apply();
            if (web != null) web.evaluateJavascript("window.onLockChanged&&window.onLockChanged(" + ok + ")", null);
            return;
        }
        if (ok) { hideCover(); stoppedAt = 0; }
        else showCover(true);
    }

    void setLock(boolean on) {
        if (on) { authenticate(1); return; }
        Store.prefs(this).edit().putBoolean("lock", false).apply();
        if (web != null) web.evaluateJavascript("window.onLockChanged&&window.onLockChanged(false)", null);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleShare(intent);
        refreshPage();
    }

    /** Files shared from another app (a hospital app's lab result, scan report or prescription). */
    String sharedJson = null;

    @SuppressWarnings("deprecation")
    void handleShare(Intent in) {
        if (in == null) return;
        String act = in.getAction();
        if (!Intent.ACTION_SEND.equals(act) && !Intent.ACTION_SEND_MULTIPLE.equals(act)) return;
        java.util.ArrayList<Uri> uris = new java.util.ArrayList<Uri>();
        if (Intent.ACTION_SEND.equals(act)) {
            Uri u = in.getParcelableExtra(Intent.EXTRA_STREAM);
            if (u != null) uris.add(u);
        } else {
            java.util.ArrayList<Uri> l = in.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (l != null) uris.addAll(l);
        }
        in.setAction(Intent.ACTION_MAIN);
        if (uris.isEmpty()) return;
        final java.io.File dir = new java.io.File(getCacheDir(), "shared");
        final java.util.ArrayList<Uri> list = uris;
        final Intent src = in;
        new Thread(new Runnable() { public void run() {
            if (dir.exists()) { java.io.File[] old = dir.listFiles(); if (old != null) for (java.io.File f : old) f.delete(); }
            dir.mkdirs();
            final org.json.JSONArray arr = new org.json.JSONArray();
            int n = 0;
            for (Uri u : list) {
                if (n >= 10) break;
                java.io.File out = null;
                try {
                    String mime = getContentResolver().getType(u);
                    if (mime == null) mime = src.getType();
                    String name = queryName(u);
                    boolean pdf = (mime != null && mime.contains("pdf")) || (name != null && name.toLowerCase().endsWith(".pdf"));
                    if (!pdf && (mime == null || !mime.startsWith("image/"))) continue;
                    String file = "f" + System.currentTimeMillis() + "_" + n + (pdf ? ".pdf" : ".img");
                    out = new java.io.File(dir, file);
                    InputStream is = getContentResolver().openInputStream(u);
                    java.io.FileOutputStream os = new java.io.FileOutputStream(out);
                    byte[] buf = new byte[65536]; int r; long total = 0; boolean big = false;
                    try {
                        while ((r = is.read(buf)) > 0) { total += r; if (total > MAX_SHARED) { big = true; break; } os.write(buf, 0, r); }
                    } finally { os.close(); is.close(); }
                    org.json.JSONObject o = new org.json.JSONObject();
                    o.put("name", name == null ? "" : name);
                    if (big) { out.delete(); o.put("error", "big"); arr.put(o); n++; continue; }
                    if (!looksValid(out, pdf)) { out.delete(); o.put("error", "bad"); arr.put(o); n++; continue; }
                    o.put("url", "https://" + HOST + "/shared/" + file);
                    o.put("type", pdf ? "application/pdf" : mime);
                    arr.put(o);
                    n++;
                } catch (Exception e) { if (out != null) out.delete(); ErrLog.add(MainActivity.this, "share-in", e); }
            }
            if (arr.length() == 0) return;
            runOnUiThread(new Runnable() { public void run() {
                sharedJson = arr.toString();
                if (web != null && loaded) web.evaluateJavascript("window.onShared&&window.onShared()", null);
            } });
        } }).start();
    }

    static final long MAX_SHARED = 30L * 1024 * 1024;

    /** The bytes must really be a PDF or a picture, whatever the name or type says. */
    static boolean looksValid(java.io.File f, boolean pdf) {
        try {
            if (pdf) {
                java.io.FileInputStream is = new java.io.FileInputStream(f);
                byte[] h = new byte[1024]; int r = is.read(h); is.close();
                if (r < 5) return false;
                String head = new String(h, 0, r, "ISO-8859-1");
                return head.contains("%PDF-");
            }
            android.graphics.BitmapFactory.Options o = new android.graphics.BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            android.graphics.BitmapFactory.decodeFile(f.getAbsolutePath(), o);
            return o.outWidth > 0 && o.outHeight > 0;
        } catch (Exception e) { return false; }
    }

    String queryName(Uri u) {
        try {
            android.database.Cursor c = getContentResolver().query(u, new String[]{android.provider.OpenableColumns.DISPLAY_NAME}, null, null, null);
            if (c != null) {
                try { if (c.moveToFirst()) return c.getString(0); } finally { c.close(); }
            }
        } catch (Exception e) { }
        return u.getLastPathSegment();
    }

    String takeShared() { String s = sharedJson; sharedJson = null; return s == null ? "" : s; }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() { goBack(); }

    /** Back: the page goes back a step if it can; otherwise the app goes to the background, as Android does. */
    void goBack() {
        if (cover != null && cover.getVisibility() == View.VISIBLE) { moveTaskToBack(true); return; }
        if (web == null || !loaded) { moveTaskToBack(true); return; }
        web.evaluateJavascript("(window.onBack&&window.onBack())?'1':'0'", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (v == null || !v.contains("1")) moveTaskToBack(true);
            }
        });
    }

    /** Android 15+ draws apps under the status and navigation bars; keep the page clear of them and of the keyboard. */
    void fitBars() {
        if (Build.VERSION.SDK_INT < 35) return;
        root.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
            public WindowInsets onApplyWindowInsets(View v, WindowInsets in) {
                android.graphics.Insets b = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets k = in.getInsets(WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, Math.max(b.bottom, k.bottom));
                return WindowInsets.CONSUMED;
            }
        });
        root.requestApplyInsets();
    }
}
