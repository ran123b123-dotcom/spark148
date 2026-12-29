package com.ran.spark148;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Calendar;
import java.util.TimeZone;

/** 148 · daily spark widget (1.5): one quote a day from res/raw/spark_quotes.json, same order as the app. */
public class SparkWidget extends AppWidgetProvider {
    private static final long START_DAY = 20753;

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) update(context, manager, id);
    }

    static void update(Context context, AppWidgetManager manager, int id) {
        String text = "אחר לב נשבר, בא שמחה.";
        String author = "רבי נחמן מברסלב · שיחות הר״ן, סימן 45";
        try {
            InputStream in = context.getResources().openRawResource(R.raw.spark_quotes);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
            in.close();
            JSONArray all = new JSONArray(new String(out.toByteArray(), "UTF-8"));
            if (all.length() > 0) {
                Calendar now = Calendar.getInstance();
                Calendar utc = Calendar.getInstance(TimeZone.getTimeZone("UTC"));
                utc.clear();
                utc.set(now.get(Calendar.YEAR), now.get(Calendar.MONTH), now.get(Calendar.DAY_OF_MONTH));
                long day = utc.getTimeInMillis() / 86400000L;
                JSONObject q = all.getJSONObject((int) (Math.max(0, day - START_DAY) % all.length()));
                text = q.getString("text");
                author = q.optString("author", "").replaceFirst("^—\\s*", "");
            }
        } catch (Exception ignored) { }
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.spark_widget);
        views.setTextViewText(R.id.spark_text, text);
        views.setTextViewText(R.id.spark_author, author);
        Intent launch = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (launch != null) {
            views.setOnClickPendingIntent(R.id.spark_root,
                PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        }
        manager.updateAppWidget(id, views);
    }
}
