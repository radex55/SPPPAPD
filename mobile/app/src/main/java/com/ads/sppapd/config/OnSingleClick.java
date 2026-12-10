package com.ads.sppapd.config;

import android.os.SystemClock;
import android.view.View;

public abstract class OnSingleClick implements View.OnClickListener{
    private static final long delay =300;
    private long last_click;
    public abstract void onSingleClick(View v);

    @Override
    public final void onClick(View v) {
        long click_now= SystemClock.uptimeMillis();
        long jeda=click_now- last_click;
        last_click =click_now;
        if(jeda<= delay)
            return;
        onSingleClick(v);
    }
}
