import WidgetKit
import SwiftUI
import AppIntents

// MARK: - Shared data (written by the app through Spark148WidgetPlugin)

struct W148: Codable {
    var day: String = ""
    var lang: String = "he"
    var goals: [String] = []
    var done: [Bool] = []
    var showGoals: Bool = true
    var mode: String = "spark"

    static let group = "group.com.ran.spark148"
    static let key = "w148"

    static func load() -> W148 {
        guard let s = UserDefaults(suiteName: group)?.string(forKey: key),
              let d = s.data(using: .utf8),
              var w = try? JSONDecoder().decode(W148.self, from: d) else { return W148() }
        if w.day != W148.today() { // a new day: check marks reset, the goals stay
            w.done = Array(repeating: false, count: w.goals.count)
            w.day = W148.today()
        }
        return w
    }
    func save() {
        if let d = try? JSONEncoder().encode(self), let s = String(data: d, encoding: .utf8) {
            UserDefaults(suiteName: W148.group)?.set(s, forKey: W148.key)
        }
    }
    static func today(_ date: Date = Date()) -> String {
        let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: date)
        return "\(c.year!)-\(c.month!)-\(c.day!)"
    }
    var rtl: Bool { lang != "en" && lang != "fr" }
    func t(_ he: String, _ en: String, _ fr: String) -> String { lang == "en" ? en : lang == "fr" ? fr : he }
}

// MARK: - Today's quote: verbatim from spark_quotes.json, same day order as the app and the Android widget

struct Quote { let text: String; let author: String }

enum Quotes {
    static let startDay = 20753
    static let fallback = Quote(text: "אחר לב נשבר, בא שמחה.", author: "רבי נחמן מברסלב · שיחות הר״ן, סימן 45")
    static let all: [[String: String]] = {
        guard let url = Bundle.main.url(forResource: "spark_quotes", withExtension: "json"),
              let data = try? Data(contentsOf: url),
              let arr = try? JSONSerialization.jsonObject(with: data) as? [[String: String]] else { return [] }
        return arr
    }()
    static func forDay(_ date: Date) -> Quote {
        guard !all.isEmpty else { return fallback }
        var utc = Calendar(identifier: .gregorian); utc.timeZone = TimeZone(identifier: "UTC")!
        let local = Calendar.current.dateComponents([.year, .month, .day], from: date)
        guard let d = utc.date(from: local) else { return fallback }
        let day = Int(d.timeIntervalSince1970 / 86400)
        let q = all[max(0, day - startDay) % all.count]
        var author = q["author"] ?? ""
        if author.hasPrefix("—") { author = String(author.dropFirst()).trimmingCharacters(in: .whitespaces) }
        return Quote(text: q["text"] ?? fallback.text, author: author)
    }
}

// MARK: - Buttons

struct ToggleFaceIntent: AppIntent {
    static var title: LocalizedStringResource = "Switch spark / goals"
    func perform() async throws -> some IntentResult {
        var w = W148.load()
        w.mode = (w.mode == "goals") ? "spark" : "goals"
        w.save()
        return .result()
    }
}

struct ToggleGoalIntent: AppIntent {
    static var title: LocalizedStringResource = "Check a goal"
    @Parameter(title: "Index") var index: Int
    init() {}
    init(index: Int) { self.index = index }
    func perform() async throws -> some IntentResult {
        var w = W148.load()
        while w.done.count < w.goals.count { w.done.append(false) }
        if index >= 0 && index < w.done.count { w.done[index].toggle() }
        w.save()
        return .result()
    }
}

// MARK: - Timeline: one entry now and one after each midnight, for 7 days

struct Entry: TimelineEntry { let date: Date; let w: W148; let q: Quote }

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: Date(), w: W148(), q: Quotes.fallback) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        completion(Entry(date: Date(), w: W148.load(), q: Quotes.forDay(Date())))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let now = Date(), cal = Calendar.current
        var entries = [Entry(date: now, w: W148.load(), q: Quotes.forDay(now))]
        var w = W148.load()
        var day = cal.startOfDay(for: now)
        for _ in 0..<7 {
            day = cal.date(byAdding: .day, value: 1, to: day)!
            w.done = Array(repeating: false, count: w.goals.count)
            w.day = W148.today(day)
            entries.append(Entry(date: day, w: w, q: Quotes.forDay(day)))
        }
        completion(Timeline(entries: entries, policy: .atEnd))
    }
}

// MARK: - Look: the 1.5 widget's black and gold

extension Color {
    static let bgTop = Color(red: 0x1C/255, green: 0x17/255, blue: 0x10/255)
    static let bgBottom = Color(red: 0x0B/255, green: 0x09/255, blue: 0x07/255)
    static let gold = Color(red: 0xE0/255, green: 0xC2/255, blue: 0x7D/255)
    static let cream = Color(red: 0xF3/255, green: 0xE6/255, blue: 0xC8/255)
    static let beige = Color(red: 0xE8/255, green: 0xD5/255, blue: 0xB7/255)
    static let author = Color(red: 0xC9/255, green: 0xB4/255, blue: 0x8A/255)
}

struct FaceButton: View {
    let w: W148
    var body: some View {
        Button(intent: ToggleFaceIntent()) {
            HStack(spacing: 4) {
                Image(systemName: "arrow.left.arrow.right").font(.system(size: 10, weight: .bold))
                Text(w.mode == "goals" ? w.t("ניצוץ", "Spark", "Étincelle") : w.t("יעדים", "Goals", "Objectifs"))
                    .font(.system(size: 11, weight: .bold))
            }
            .foregroundColor(.beige).padding(.horizontal, 9).padding(.vertical, 5)
            .background(Capsule().fill(Color.gold.opacity(0.15)))
            .overlay(Capsule().stroke(Color.gold.opacity(0.4), lineWidth: 1))
        }
        .buttonStyle(.plain)
    }
}

struct SparkFace: View {
    let q: Quote; let small: Bool
    var body: some View {
        VStack(spacing: 4) {
            Spacer(minLength: 0)
            Text(q.text)
                .font(.system(size: small ? 16 : 20, weight: .bold))
                .foregroundColor(.cream)
                .multilineTextAlignment(.center)
                .lineLimit(small ? 5 : 4).minimumScaleFactor(0.6)
            Text(q.author).font(.system(size: 11)).foregroundColor(.author).lineLimit(1)
            Spacer(minLength: 0)
        }
        .frame(maxWidth: .infinity)
    }
}

struct GoalRow: View {
    let w: W148; let i: Int
    var body: some View {
        let on = i < w.done.count && w.done[i]
        Button(intent: ToggleGoalIntent(index: i)) {
            HStack(spacing: 8) {
                ZStack {
                    Circle().strokeBorder(on ? Color.gold : Color.author, lineWidth: 2)
                        .background(Circle().fill(on ? Color.gold : Color.clear))
                    if on { Image(systemName: "checkmark").font(.system(size: 9, weight: .heavy)).foregroundColor(.bgBottom) }
                }.frame(width: 18, height: 18)
                Text(w.goals[i]).font(.system(size: 14, weight: .bold))
                    .foregroundColor(on ? .author : .cream).strikethrough(on).lineLimit(1)
                Spacer(minLength: 0)
            }
        }
        .buttonStyle(.plain)
    }
}

struct GoalsFace: View {
    let w: W148; let small: Bool
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if w.goals.isEmpty {
                Text(w.t("הוסיפו יעד באפליקציה", "Add a goal in the app", "Ajoute un objectif dans l'app"))
                    .font(.system(size: 13)).foregroundColor(.author)
            } else {
                ForEach(0..<min(small ? 3 : 4, w.goals.count), id: \.self) { GoalRow(w: w, i: $0) }
            }
            Spacer(minLength: 0)
        }
    }
}

struct Spark148View: View {
    @Environment(\.widgetFamily) var family
    let e: Entry
    var body: some View {
        let w = e.w, small = family == .systemSmall
        let goalsFace = w.showGoals && w.mode == "goals"
        let doneN = w.done.prefix(w.goals.count).filter { $0 }.count
        VStack(spacing: 6) {
            HStack(spacing: 6) {
                Text(goalsFace ? w.t("היעדים שלי", "My goals", "Mes objectifs") + " · \(doneN)/\(w.goals.count)"
                               : (small ? "148" : "148 · ניצוץ יומי"))
                    .font(.system(size: 12, weight: .bold)).foregroundColor(.gold).lineLimit(1)
                Spacer(minLength: 0)
                if w.showGoals { FaceButton(w: w) }
            }
            if goalsFace { GoalsFace(w: w, small: small) } else { SparkFace(q: e.q, small: small) }
        }
        .environment(\.layoutDirection, w.rtl ? .rightToLeft : .leftToRight)
        .containerBackground(for: .widget) {
            LinearGradient(colors: [.bgTop, .bgBottom], startPoint: .top, endPoint: .bottom)
        }
    }
}

// MARK: - Widget

@main
struct Spark148Widget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Spark148Widget", provider: Provider()) { Spark148View(e: $0) }
            .configurationDisplayName("148 · ניצוץ יומי")
            .description("ניצוץ אחד מרבי נחמן כל יום, והיעדים שלך")
            .supportedFamilies([.systemSmall, .systemMedium])
    }
}
