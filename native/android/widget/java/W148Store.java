package com.ran.spark148;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Calendar;

/** One JSON string shared by the app (Spark148Widget plugin) and the home-screen widget. */
final class W148Store {
    private static final String PREFS = "spark148_widget";
    private static final String KEY = "w148";

    static JSONObject load(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        try {
            JSONObject o = new JSONObject(p.getString(KEY, "{}"));
            // a new day: check marks reset, the goals stay
            if (!today().equals(o.optString("day"))) {
                JSONArray g = o.optJSONArray("goals");
                JSONArray d = new JSONArray();
                for (int i = 0; g != null && i < g.length(); i++) d.put(false);
                o.put("done", d);
                o.put("day", today());
            }
            return o;
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static void save(Context c, JSONObject o) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, o.toString()).apply();
    }

    /** Same format as goals.js: YYYY-M-D in local time. */
    static String today() {
        Calendar k = Calendar.getInstance();
        return k.get(Calendar.YEAR) + "-" + (k.get(Calendar.MONTH) + 1) + "-" + k.get(Calendar.DAY_OF_MONTH);
    }
}
