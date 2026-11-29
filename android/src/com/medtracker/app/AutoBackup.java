package com.medtracker.app;

import android.content.ContentResolver;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;

import org.json.JSONObject;

import java.io.OutputStream;

/** Writes the page's backup into a folder the user picked (Storage Access Framework). */
public class AutoBackup {
    static Uri tree(Context c) {
        String s = Store.prefs(c).getString("bkTree", null);
        return s == null ? null : Uri.parse(s);
    }

    static String folderName(Context c, Uri tree) {
        try {
            Uri doc = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree));
            Cursor cur = c.getContentResolver().query(doc, new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null);
            if (cur != null) {
                try { if (cur.moveToFirst()) return cur.getString(0); } finally { cur.close(); }
            }
        } catch (Exception e) { }
        return null;
    }

    static String info(Context c) {
        try {
            JSONObject o = new JSONObject();
            Uri t = tree(c);
            String name = t == null ? null : folderName(c, t);
            o.put("folder", name == null ? JSONObject.NULL : name);
            o.put("last", Store.prefs(c).getLong("bkLast", 0));
            return o.toString();
        } catch (Exception e) { return "{}"; }
    }

    static boolean sameBytes(ContentResolver r, Uri u, byte[] want) {
        try {
            java.io.InputStream is = r.openInputStream(u);
            if (is == null) return false;
            java.io.ByteArrayOutputStream bo = new java.io.ByteArrayOutputStream();
            byte[] buf = new byte[65536]; int n;
            try { while ((n = is.read(buf)) > 0) bo.write(buf, 0, n); } finally { is.close(); }
            return java.util.Arrays.equals(bo.toByteArray(), want);
        } catch (Exception e) { return false; }
    }

    static String write(Context c, String fileName, String text) {
        Uri t = tree(c);
        if (t == null) return "nofolder";
        try {
            ContentResolver r = c.getContentResolver();
            String parentId = DocumentsContract.getTreeDocumentId(t);
            Uri parent = DocumentsContract.buildDocumentUriUsingTree(t, parentId);
            Uri children = DocumentsContract.buildChildDocumentsUriUsingTree(t, parentId);
            Uri target = null, stale = null;
            String tmpName = fileName + ".part";
            Cursor cur = r.query(children, new String[]{DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null);
            if (cur != null) {
                try {
                    while (cur.moveToNext()) {
                        String nm = cur.getString(1);
                        if (fileName.equals(nm)) target = DocumentsContract.buildDocumentUriUsingTree(t, cur.getString(0));
                        else if (tmpName.equals(nm)) stale = DocumentsContract.buildDocumentUriUsingTree(t, cur.getString(0));
                    }
                } finally { cur.close(); }
            }
            if (stale != null) try { DocumentsContract.deleteDocument(r, stale); } catch (Exception ignored) { }
            // write the new copy beside the old one, check it, and only then replace the old one
            byte[] bytes = text.getBytes("UTF-8");
            Uri tmp = DocumentsContract.createDocument(r, parent, "application/octet-stream", tmpName);
            if (tmp == null) return "error";
            OutputStream out = r.openOutputStream(tmp, "w");
            if (out == null) { DocumentsContract.deleteDocument(r, tmp); return "error"; }
            try { out.write(bytes); } finally { out.close(); }
            if (!sameBytes(r, tmp, bytes)) { try { DocumentsContract.deleteDocument(r, tmp); } catch (Exception ignored) { } return "error"; }
            if (target != null) DocumentsContract.deleteDocument(r, target);
            Uri done = null;
            try { done = DocumentsContract.renameDocument(r, tmp, fileName); } catch (Exception e) { ErrLog.add(c, "backup-rename", e); }
            if (done == null) ErrLog.add(c, "backup-rename", new Exception("kept as " + tmpName));
            Store.prefs(c).edit().putLong("bkLast", System.currentTimeMillis()).apply();
            return "ok";
        } catch (Exception e) {
            ErrLog.add(c, "auto-backup", e);
            return "error";
        }
    }
}
