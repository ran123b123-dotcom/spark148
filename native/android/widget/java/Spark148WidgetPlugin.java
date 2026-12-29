package com.ran.spark148;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

/** Bridge for goals.js: Capacitor.Plugins.Spark148Widget.update({...}) and read(). */
@CapacitorPlugin(name = "Spark148Widget")
public class Spark148WidgetPlugin extends Plugin {

    @PluginMethod
    public void update(PluginCall call) {
        try {
            JSONObject o = W148Store.load(getContext());
            String mode = o.optString("mode", "spark");
            String lang = call.getString("lang");
            if (lang != null) o.put("lang", lang);
            JSArray goals = call.getArray("goals", new JSArray());
            JSArray done = call.getArray("done", new JSArray());
            o.put("goals", new JSONArray(goals.toString()));
            o.put("done", new JSONArray(done.toString()));
            o.put("day", W148Store.today());
            boolean show = call.getBoolean("showGoals", true);
            o.put("showGoals", show);
            o.put("mode", show ? mode : "spark"); // the widget keeps its own face
            W148Store.save(getContext(), o);
            SparkWidget.refreshAll(getContext());
            call.resolve();
        } catch (Exception e) {
            call.reject("widget update failed");
        }
    }

    @PluginMethod
    public void read(PluginCall call) {
        JSONObject o = W148Store.load(getContext());
        JSObject r = new JSObject();
        r.put("day", o.optString("day", ""));
        try {
            JSONArray d = o.optJSONArray("done");
            r.put("done", new JSArray(d == null ? "[]" : d.toString()));
        } catch (Exception e) {
            r.put("done", new JSArray());
        }
        call.resolve(r);
    }
}
