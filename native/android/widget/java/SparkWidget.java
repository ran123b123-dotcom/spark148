package com.ran.spark148;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.text.SpannableString;
import android.text.Spanned;
import android.text.style.StrikethroughSpan;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Calendar;
import java.util.TimeZone;

/**
 * 148 home-screen widget. Same receiver (.SparkWidget) and provider (spark_widget_info) as 1.5,
 * so widgets already on home screens keep working after the update.
 * Face 1: today's spark, one verbatim quote a day from res/raw/spark_quotes.json (same order as 1.5).
 * Face 2: the user's goals for today. The ⇄ button switches; tapping a goal checks it.
 */
public class SparkWidget extends AppWidgetProvider {
    static final String TOGGLE_FACE = "com.ran.spark148.widget.TOGGLE_FACE";
    static final String TOGGLE_GOAL = "com.ran.spark148.widget.TOGGLE_GOAL";
    private static final long START_DAY = 20753;
    private static final int[] ROWS = {R.id.goal0, R.id.goal1, R.id.goal2, R.id.goal3, R.id.goal4};

    static void refreshAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, SparkWidget.class));
        for (int id : ids) update(c, m, id);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) update(c, m, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) {
        update(c, m, id);
    }

    @Override
    public void onReceive(Context c, Intent i) {
        super.onReceive(c, i);
        String a = i.getAction();
        if (!TOGGLE_FACE.equals(a) && !TOGGLE_GOAL.equals(a)) return;
        try {
            JSONObject o = W148Store.load(c);
            if (TOGGLE_FACE.equals(a)) {
                o.put("mode", "goals".equals(o.optString("mode")) ? "spark" : "goals");
            } else {
                int k = i.getIntExtra("i", -1);
                JSONArray g = o.optJSONArray("goals");
                JSONArray d = o.optJSONArray("done");
                if (d == null) d = new JSONArray();
                while (g != null && d.length() < g.length()) d.put(false);
                if (k >= 0 && k < d.length()) d.put(k, !d.optBoolean(k));
                o.put("done", d);
                o.put("day", W148Store.today());
            }
            W148Store.save(c, o);
        } catch (Exception ignored) { }
        refreshAll(c);
    }

    private static PendingIntent broadcast(Context c, String action, int extra, int req) {
        Intent i = new Intent(c, SparkWidget.class).setAction(action).putExtra("i", extra);
        return PendingIntent.getBroadcast(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static String t(String lang, String he, String en, String fr) {
        return "en".equals(lang) ? en : "fr".equals(lang) ? fr : he;
    }

    /** Today's quote, exactly as in 1.5. */
    static String[] todaysQuote(Context c) {
        String text = "אחר לב נשבר, בא שמחה.";
        String author = "רבי נחמן מברסלב · שיחות הר״ן, סימן 45";
        try {
            InputStream in = c.getResources().openRawResource(R.raw.spark_quotes);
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
        return new String[]{text, author};
    }

    static void update(Context c, AppWidgetManager m, int id) {
        JSONObject o = W148Store.load(c);
        String lang = o.optString("lang", "he");
        boolean rtl = !"en".equals(lang) && !"fr".equals(lang);
        boolean show = o.optBoolean("showGoals", true);
        boolean goalsFace = show && "goals".equals(o.optString("mode"));
        JSONArray g = o.optJSONArray("goals"), d = o.optJSONArray("done");
        int n = g == null ? 0 : g.length(), done = 0;
        for (int k = 0; k < n; k++) if (d != null && d.optBoolean(k)) done++;
        Bundle opts = m.getAppWidgetOptions(id);
        int h = opts == null ? 110 : opts.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 110);
        int max = Math.max(1, Math.min(ROWS.length, (h - 66) / 30)); // padding + header, 30dp a row

        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.spark_widget);
        v.setInt(R.id.spark_root, "setLayoutDirection", rtl ? View.LAYOUT_DIRECTION_RTL : View.LAYOUT_DIRECTION_LTR);

        // header: logo + label, and the ⇄ chip when goals are on
        v.setTextViewText(R.id.spark_label, goalsFace
                ? t(lang, "היעדים שלי · ", "My goals · ", "Mes objectifs · ") + done + "/" + n
                : c.getString(R.string.spark_widget_label));
        v.setViewVisibility(R.id.spark_toggle, show ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.spark_toggle, "⇄ " + (goalsFace ? t(lang, "ניצוץ", "Spark", "Étincelle") : t(lang, "יעדים", "Goals", "Objectifs")));
        v.setOnClickPendingIntent(R.id.spark_toggle, broadcast(c, TOGGLE_FACE, -1, id * 10));

        // face 1: today's spark
        String[] q = todaysQuote(c);
        v.setTextViewText(R.id.spark_text, q[0]);
        v.setTextViewText(R.id.spark_author, q[1]);
        v.setViewVisibility(R.id.spark_face, goalsFace ? View.GONE : View.VISIBLE);

        // face 2: goals
        v.setViewVisibility(R.id.goals_face, goalsFace ? View.VISIBLE : View.GONE);
        for (int k = 0; k < ROWS.length; k++) {
            if (k < n && k < max) {
                boolean on = d != null && d.optBoolean(k);
                String s = (on ? "●  " : "○  ") + g.optString(k);
                SpannableString sp = new SpannableString(s);
                if (on) sp.setSpan(new StrikethroughSpan(), 3, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
                v.setTextViewText(ROWS[k], sp);
                v.setTextColor(ROWS[k], on ? 0xFFC9B48A : 0xFFF3E6C8);
                v.setOnClickPendingIntent(ROWS[k], broadcast(c, TOGGLE_GOAL, k, id * 10 + k + 1));
                v.setViewVisibility(ROWS[k], View.VISIBLE);
            } else {
                v.setViewVisibility(ROWS[k], View.GONE);
            }
        }
        v.setViewVisibility(R.id.goals_empty, n == 0 ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.goals_empty, t(lang, "הוסיפו יעד באפליקציה", "Add a goal in the app", "Ajoute un objectif dans l'app"));

        Intent open = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (open != null) {
            PendingIntent pi = PendingIntent.getActivity(c, id * 10 + 9, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            v.setOnClickPendingIntent(R.id.spark_face, pi);
            v.setOnClickPendingIntent(R.id.goals_empty, pi);
        }
        m.updateAppWidget(id, v);
    }
}
