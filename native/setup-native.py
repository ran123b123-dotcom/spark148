#!/usr/bin/env python3
"""Settings the generated native projects need, applied after `npx cap sync`.
    python3 native/setup-native.py android|ios
Safe to run more than once.

Environment (Codemagic):
  APP_VERSION   versionName / CFBundleShortVersionString (default 1.5)
  BUILD_NUMBER  set by Codemagic (default 1)
  Android versionCode = 1000 + BUILD_NUMBER (1.5 in Play is 220; the new Codemagic app starts at 1)."""
import os, re, sys, shutil, plistlib

ROOT = os.getcwd()
HERE = os.path.dirname(os.path.abspath(__file__))
VERSION = os.environ.get("APP_VERSION", "1.5")
BUILD = int(os.environ.get("BUILD_NUMBER", "1"))
CODE = 1000 + BUILD


def android():
    app = os.path.join(ROOT, "android", "app", "src", "main")
    res = os.path.join(app, "res")
    # SDK levels
    vg = os.path.join(ROOT, "android", "variables.gradle")
    v = open(vg, encoding="utf-8").read()
    v = re.sub(r"minSdkVersion = \d+", "minSdkVersion = 24", v)
    v = re.sub(r"targetSdkVersion = \d+", "targetSdkVersion = 36", v)
    v = re.sub(r"compileSdkVersion = \d+", "compileSdkVersion = 36", v)
    open(vg, "w", encoding="utf-8").write(v)
    gp = os.path.join(ROOT, "android", "gradle.properties")
    if "suppressUnsupportedCompileSdk" not in open(gp, encoding="utf-8").read():
        open(gp, "a", encoding="utf-8").write("\nandroid.suppressUnsupportedCompileSdk=36\n")
    # version
    bg = os.path.join(ROOT, "android", "app", "build.gradle")
    g = open(bg, encoding="utf-8").read()
    g = re.sub(r"versionCode \d+", "versionCode %d" % CODE, g)
    g = re.sub(r'versionName "[^"]*"', 'versionName "%s"' % VERSION, g)
    open(bg, "w", encoding="utf-8").write(g)
    # 1.5 daily-spark widget: same names as in Play, so widgets already on home screens keep working
    for sub in ("layout", "xml", "drawable", "values", "raw"):
        os.makedirs(os.path.join(res, sub), exist_ok=True)
    shutil.copy(os.path.join(HERE, "android", "spark_widget.xml"), os.path.join(res, "layout", "spark_widget.xml"))
    shutil.copy(os.path.join(HERE, "android", "spark_widget_info.xml"), os.path.join(res, "xml", "spark_widget_info.xml"))
    shutil.copy(os.path.join(HERE, "android", "spark_widget_bg.xml"), os.path.join(res, "drawable", "spark_widget_bg.xml"))
    shutil.copy(os.path.join(HERE, "android", "spark_widget_strings.xml"), os.path.join(res, "values", "spark_widget_strings.xml"))
    shutil.copy(os.path.join(HERE, "android", "spark_quotes.json"), os.path.join(res, "raw", "spark_quotes.json"))
    java = os.path.join(app, "java", "com", "ran", "spark148")
    os.makedirs(java, exist_ok=True)
    shutil.copy(os.path.join(HERE, "android", "SparkWidget.java"), os.path.join(java, "SparkWidget.java"))
    # 1.6: the same widget grows a goals face (native/android/widget overrides the 1.5 files)
    w = os.path.join(HERE, "android", "widget")
    if os.path.isdir(w):
        for sub in os.listdir(os.path.join(w, "res")):
            for f in os.listdir(os.path.join(w, "res", sub)):
                os.makedirs(os.path.join(res, sub), exist_ok=True)
                shutil.copy(os.path.join(w, "res", sub, f), os.path.join(res, sub, f))
        for f in os.listdir(os.path.join(w, "java")):
            shutil.copy(os.path.join(w, "java", f), os.path.join(java, f))
        ma = os.path.join(java, "MainActivity.java")
        a = open(ma, encoding="utf-8").read()
        if "Spark148WidgetPlugin" not in a:
            if "onCreate" in a:
                a = a.replace("super.onCreate(savedInstanceState);",
                              "registerPlugin(Spark148WidgetPlugin.class);\n        super.onCreate(savedInstanceState);", 1)
            else:
                a = a.replace("public class MainActivity extends BridgeActivity {}",
                              """public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(android.os.Bundle savedInstanceState) {
        registerPlugin(Spark148WidgetPlugin.class);
        super.onCreate(savedInstanceState);
    }
}""")
            open(ma, "w", encoding="utf-8").write(a)
        print("Android: goals widget + Spark148Widget plugin")
    # manifest: Play Billing permission + widget receiver
    mf = os.path.join(app, "AndroidManifest.xml")
    m = open(mf, encoding="utf-8").read()
    if "com.android.vending.BILLING" not in m:
        m = m.replace("<application", '<uses-permission android:name="com.android.vending.BILLING" />\n\n    <application', 1)
    if ".SparkWidget" not in m:
        rec = """        <receiver android:name=".SparkWidget" android:exported="false" android:label="@string/spark_widget_label">
            <intent-filter>
                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />
            </intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/spark_widget_info" />
        </receiver>
"""
        m = m.replace("</application>", rec + "    </application>", 1)
    open(mf, "w", encoding="utf-8").write(m)
    print("Android: %s (%d), widget .SparkWidget in place" % (VERSION, CODE))


def ios():
    path = os.path.join(ROOT, "ios", "App", "App", "Info.plist")
    with open(path, "rb") as f:
        p = plistlib.load(f)
    p["ITSAppUsesNonExemptEncryption"] = False
    p["CFBundleShortVersionString"] = "$(MARKETING_VERSION)"
    p["CFBundleVersion"] = "$(CURRENT_PROJECT_VERSION)"
    with open(path, "wb") as f:
        plistlib.dump(p, f)
    pbx = os.path.join(ROOT, "ios", "App", "App.xcodeproj", "project.pbxproj")
    s = open(pbx, encoding="utf-8").read()
    s = re.sub(r"MARKETING_VERSION = [^;]+;", "MARKETING_VERSION = %s;" % VERSION, s)
    s = re.sub(r"CURRENT_PROJECT_VERSION = [^;]+;", "CURRENT_PROJECT_VERSION = %d;" % BUILD, s)
    s = s.replace('TARGETED_DEVICE_FAMILY = "1,2";', "TARGETED_DEVICE_FAMILY = 1;")  # iPhone only
    open(pbx, "w", encoding="utf-8").write(s)
    print("iOS: %s (%d)" % (VERSION, BUILD))


if __name__ == "__main__":
    {"android": android, "ios": ios}[sys.argv[1]]()
