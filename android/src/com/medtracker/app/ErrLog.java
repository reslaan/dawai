package com.medtracker.app;

import android.content.Context;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.io.FileInputStream;
import java.io.ByteArrayOutputStream;

/** Small on-device log of native errors, so problems can be reported precisely. */
public class ErrLog {
    static final String FILE = "errors.jsonl";
    static final int MAX_BYTES = 40 * 1024;
    static boolean installed = false;

    static synchronized void install(Context c) {
        if (installed) return;
        installed = true;
        final Context app = c.getApplicationContext();
        final Thread.UncaughtExceptionHandler def = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler(new Thread.UncaughtExceptionHandler() {
            public void uncaughtException(Thread t, Throwable e) {
                add(app, "crash", e);
                if (def != null) def.uncaughtException(t, e);
            }
        });
    }

    static synchronized void add(Context c, String where, Throwable e) {
        try {
            JSONObject o = new JSONObject();
            o.put("t", System.currentTimeMillis());
            o.put("w", where);
            o.put("m", String.valueOf(e));
            StringBuilder sb = new StringBuilder();
            StackTraceElement[] st = e.getStackTrace();
            for (int i = 0; i < st.length && i < 4; i++) sb.append(st[i].toString()).append('\n');
            o.put("s", sb.toString().trim());
            File f = new File(c.getFilesDir(), FILE);
            if (f.exists() && f.length() > MAX_BYTES) trim(f);
            FileOutputStream out = new FileOutputStream(f, true);
            out.write((o.toString() + "\n").getBytes("UTF-8"));
            out.close();
        } catch (Throwable ignored) { }
    }

    /** Keeps the newer half of the file when it grows too large. */
    static void trim(File f) throws Exception {
        String all = new String(readAll(f), "UTF-8");
        int cut = all.indexOf('\n', all.length() / 2);
        String keep = cut >= 0 ? all.substring(cut + 1) : "";
        FileOutputStream out = new FileOutputStream(f, false);
        out.write(keep.getBytes("UTF-8"));
        out.close();
    }

    static byte[] readAll(File f) throws Exception {
        FileInputStream in = new FileInputStream(f);
        ByteArrayOutputStream bo = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n;
        while ((n = in.read(buf)) > 0) bo.write(buf, 0, n);
        in.close();
        return bo.toByteArray();
    }

    static synchronized String read(Context c) {
        JSONArray arr = new JSONArray();
        try {
            File f = new File(c.getFilesDir(), FILE);
            if (!f.exists()) return "[]";
            for (String line : new String(readAll(f), "UTF-8").split("\n")) {
                line = line.trim();
                if (line.isEmpty()) continue;
                try { arr.put(new JSONObject(line)); } catch (Exception ignored) { }
            }
        } catch (Throwable ignored) { }
        return arr.toString();
    }

    static synchronized void clear(Context c) {
        try { new File(c.getFilesDir(), FILE).delete(); } catch (Throwable ignored) { }
    }
}
