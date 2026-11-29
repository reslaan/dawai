package com.medtracker.app;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.util.List;

/**
 * Serves files from the app's cache folder: the box photo for scanning (scan.jpg),
 * camera photos for attachments (cam/...), and attachments being opened in another app (open/...).
 */
public class PhotoProvider extends ContentProvider {
    /** "<application id>.photos", so the Play build and a side-loaded build can live side by side */
    static String authority(Context c) { return c.getPackageName() + ".photos"; }
    static final String FILE = "scan.jpg";

    static String safe(String name) {
        String n = name == null ? "file" : name.replaceAll("[\\\\/:*?\"<>|]", "_").trim();
        if (n.isEmpty() || n.startsWith(".")) n = "file" + n;
        return n.length() > 80 ? n.substring(n.length() - 80) : n;
    }

    static Uri newCameraUri(Context c) {
        File dir = new File(c.getCacheDir(), "cam");
        dir.mkdirs();
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) if (f.lastModified() < System.currentTimeMillis() - 86400000L) f.delete();
        return Uri.parse("content://" + authority(c) + "/cam/photo_" + System.currentTimeMillis() + ".jpg");
    }

    static Uri writeOpenFile(Context c, String name, byte[] bytes) throws Exception {
        File dir = new File(c.getCacheDir(), "open");
        dir.mkdirs();
        File[] old = dir.listFiles();
        if (old != null) for (File f : old) f.delete();
        String n = safe(name);
        FileOutputStream out = new FileOutputStream(new File(dir, n));
        out.write(bytes);
        out.close();
        return Uri.parse("content://" + authority(c) + "/open/" + Uri.encode(n));
    }

    File resolve(Uri uri) throws FileNotFoundException {
        List<String> seg = uri.getPathSegments();
        File cache = getContext().getCacheDir();
        if (seg.size() == 1 && FILE.equals(seg.get(0))) return new File(cache, FILE);
        if (seg.size() == 2 && ("cam".equals(seg.get(0)) || "open".equals(seg.get(0)))) {
            String n = seg.get(1);
            if (n.contains("/") || n.contains("..")) throw new FileNotFoundException();
            File dir = new File(cache, seg.get(0));
            dir.mkdirs();
            return new File(dir, n);
        }
        throw new FileNotFoundException();
    }

    @Override public boolean onCreate() { return true; }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        int m = ParcelFileDescriptor.parseMode(mode);
        if (mode.contains("w")) m |= ParcelFileDescriptor.MODE_CREATE;
        return ParcelFileDescriptor.open(resolve(uri), m);
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String sel, String[] args, String sort) {
        MatrixCursor c = new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE});
        try {
            File f = resolve(uri);
            c.addRow(new Object[]{f.getName(), f.length()});
        } catch (Exception e) { }
        return c;
    }

    @Override
    public String getType(Uri uri) {
        String n = uri.getLastPathSegment() == null ? "" : uri.getLastPathSegment().toLowerCase();
        if (n.endsWith(".pdf")) return "application/pdf";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".json")) return "application/json";
        return "image/jpeg";
    }

    @Override public Uri insert(Uri uri, ContentValues v) { return null; }
    @Override public int delete(Uri uri, String s, String[] a) { return 0; }
    @Override public int update(Uri uri, ContentValues v, String s, String[] a) { return 0; }
}
