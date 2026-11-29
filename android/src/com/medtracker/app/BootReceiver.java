package com.medtracker.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent intent) {
        ErrLog.install(c);
        Scheduler.fireDue(c);
    }
}
