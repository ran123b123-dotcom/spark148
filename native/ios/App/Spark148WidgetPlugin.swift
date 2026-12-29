import Foundation
import Capacitor
import WidgetKit

/// Bridge between goals.js and the home-screen widget. Both sides share one JSON string
/// in the App Group "group.com.ran.spark148". The widget's quote comes from its own copy of
/// spark_quotes.json, so the app only sends the goals.
@objc(Spark148WidgetPlugin)
public class Spark148WidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "Spark148WidgetPlugin"
    public let jsName = "Spark148Widget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise)
    ]

    static let group = "group.com.ran.spark148"
    static let key = "w148"

    private var defaults: UserDefaults? { UserDefaults(suiteName: Spark148WidgetPlugin.group) }

    static func today() -> String {
        let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: Date())
        return "\(c.year!)-\(c.month!)-\(c.day!)"
    }

    private func current() -> [String: Any] {
        guard let s = defaults?.string(forKey: Spark148WidgetPlugin.key),
              let d = s.data(using: .utf8),
              let o = try? JSONSerialization.jsonObject(with: d) as? [String: Any] else { return [:] }
        return o
    }

    @objc func update(_ call: CAPPluginCall) {
        var o = current()
        let keepMode = o["mode"] as? String
        if let l = call.getString("lang") { o["lang"] = l }
        let goals = (call.getArray("goals") ?? []).compactMap { $0 as? String }
        let done = (call.getArray("done") ?? []).map { ($0 as? Bool) ?? false }
        o["goals"] = goals
        o["done"] = done
        o["day"] = Spark148WidgetPlugin.today()
        let show = call.getBool("showGoals") ?? true
        o["showGoals"] = show
        o["mode"] = show ? (keepMode ?? "spark") : "spark" // the widget keeps its own face
        if let d = try? JSONSerialization.data(withJSONObject: o), let s = String(data: d, encoding: .utf8) {
            defaults?.set(s, forKey: Spark148WidgetPlugin.key)
        }
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve()
    }

    @objc func read(_ call: CAPPluginCall) {
        let o = current()
        let day = o["day"] as? String ?? ""
        let done = (day == Spark148WidgetPlugin.today()) ? (o["done"] as? [Bool] ?? []) : []
        call.resolve(["day": day, "done": done])
    }
}
