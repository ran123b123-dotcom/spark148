# Adds the 148 home-screen widget (spark + goals) to the Capacitor iOS project.
# Run from the project root on a Mac (Codemagic is fine), after `npx cap sync ios`:
#   gem install xcodeproj   (already on Codemagic machines)
#   ruby native/ios/setup-ios-widget.rb
# Safe to run more than once.
require 'xcodeproj'
require 'fileutils'

ROOT     = Dir.pwd
SRC      = File.join(ROOT, 'native', 'ios')
APP_DIR  = File.join(ROOT, 'ios', 'App')
PROJ     = File.join(APP_DIR, 'App.xcodeproj')
APP_ID   = 'com.ran.spark148'
WIDGET   = 'Spark148Widget'
WIDGET_ID = "#{APP_ID}.widget"
GROUP    = 'group.com.ran.spark148'
WIDGET_MIN_IOS = '17.0'

abort "ios/App/App.xcodeproj not found. Run `npx cap add ios` / `npx cap sync ios` first." unless File.exist?(PROJ)

# 1. files
%w[Spark148WidgetPlugin.swift MainViewController.swift].each do |f|
  FileUtils.cp(File.join(SRC, 'App', f), File.join(APP_DIR, 'App', f))
end
FileUtils.mkdir_p(File.join(APP_DIR, WIDGET))
%w[Spark148Widget.swift Info.plist Spark148Widget.entitlements].each do |f|
  FileUtils.cp(File.join(SRC, WIDGET, f), File.join(APP_DIR, WIDGET, f))
end
# the widget's own copy of the verbatim quotes (same file as the Android widget)
FileUtils.cp(File.join(ROOT, 'native', 'android', 'spark_quotes.json'), File.join(APP_DIR, WIDGET, 'spark_quotes.json'))

# 2. App Group on the app's own entitlements (merged, never replaced)
app_ent = File.join(APP_DIR, 'App', 'App.entitlements')
ent = File.exist?(app_ent) ? Xcodeproj::Plist.read_from_path(app_ent) : {}
groups = Array(ent['com.apple.security.application-groups'])
groups << GROUP unless groups.include?(GROUP)
ent['com.apple.security.application-groups'] = groups
Xcodeproj::Plist.write_to_path(ent, app_ent)

# 3. the app creates MainViewController, which registers the local plugin
sb = File.join(APP_DIR, 'App', 'Base.lproj', 'Main.storyboard')
cv = File.join(APP_DIR, 'App', 'CapacitorView.swift')
if File.exist?(cv)
  s = File.read(cv)
  s2 = s.gsub('CAPBridgeViewController()', 'MainViewController()')
  File.write(cv, s2) if s2 != s
  puts(s2.include?('MainViewController()') ? 'CapacitorView: MainViewController' : 'WARNING: CapacitorView.swift not patched')
elsif File.exist?(sb)
  s = File.read(sb)
  s2 = s.gsub('customClass="CAPBridgeViewController" customModule="Capacitor"',
              'customClass="MainViewController" customModule="App" customModuleProvider="target"')
  File.write(sb, s2) if s2 != s
  puts(s2.include?('MainViewController') ? 'storyboard: MainViewController' : 'WARNING: storyboard not patched')
else
  abort 'neither CapacitorView.swift nor Main.storyboard found'
end

project = Xcodeproj::Project.open(PROJ)
app = project.targets.find { |t| t.name == 'App' } or abort 'App target not found'

app_group = project.main_group.children.find { |g| g.respond_to?(:path) && g.path == 'App' } || project.main_group
%w[Spark148WidgetPlugin.swift MainViewController.swift].each do |f|
  next if app.source_build_phase.files_references.any? { |r| r && r.path == f }
  ref = app_group.files.find { |r| r.path == f } || app_group.new_reference(f)
  app.add_file_references([ref])
end
app.build_configurations.each do |c|
  c.build_settings['CODE_SIGN_ENTITLEMENTS'] = 'App/App.entitlements'
end
unless app_group.files.any? { |r| r.path == 'App.entitlements' }
  app_group.new_reference('App.entitlements')
end

# 4. widget extension target
widget = project.targets.find { |t| t.name == WIDGET }
unless widget
  widget = project.new_target(:app_extension, WIDGET, :ios, WIDGET_MIN_IOS)
  group = project.main_group.new_group(WIDGET, WIDGET)
  swift = group.new_reference('Spark148Widget.swift')
  group.new_reference('Info.plist')
  group.new_reference('Spark148Widget.entitlements')
  quotes = group.new_reference('spark_quotes.json')
  widget.add_file_references([swift])
  widget.resources_build_phase.add_file_reference(quotes)
  %w[WidgetKit SwiftUI AppIntents].each do |fw|
    widget.add_system_framework(fw)
  end

  embed = app.copy_files_build_phases.find { |p| p.name == 'Embed Foundation Extensions' } ||
          app.new_copy_files_build_phase('Embed Foundation Extensions')
  embed.symbol_dst_subfolder_spec = :plug_ins
  bf = embed.add_file_reference(widget.product_reference, true)
  bf.settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
  app.add_dependency(widget)
end

# Copy the extension right after Resources (before any script phases), or Xcode reports "Cycle inside App".
embed = app.copy_files_build_phases.find { |p| p.name == 'Embed Foundation Extensions' }
if embed
  app.build_phases.delete(embed)
  res = app.build_phases.index(app.resources_build_phase) || (app.build_phases.length - 1)
  app.build_phases.insert(res + 1, embed)
end

app_cfg = app.build_configurations.first.build_settings
widget.build_configurations.each do |c|
  b = c.build_settings
  b['PRODUCT_NAME'] = WIDGET
  b['PRODUCT_BUNDLE_IDENTIFIER'] = WIDGET_ID
  b['INFOPLIST_FILE'] = "#{WIDGET}/Info.plist"
  b['GENERATE_INFOPLIST_FILE'] = 'NO'
  b['CODE_SIGN_ENTITLEMENTS'] = "#{WIDGET}/Spark148Widget.entitlements"
  b['IPHONEOS_DEPLOYMENT_TARGET'] = WIDGET_MIN_IOS
  b['SWIFT_VERSION'] = '5.0'
  b['TARGETED_DEVICE_FAMILY'] = app_cfg['TARGETED_DEVICE_FAMILY'] || '1,2'
  b['SKIP_INSTALL'] = 'YES'
  b['LD_RUNPATH_SEARCH_PATHS'] = ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks']
  b['MARKETING_VERSION'] = app_cfg['MARKETING_VERSION'] if app_cfg['MARKETING_VERSION']
  b['CURRENT_PROJECT_VERSION'] = app_cfg['CURRENT_PROJECT_VERSION'] if app_cfg['CURRENT_PROJECT_VERSION']
  b['DEVELOPMENT_TEAM'] = app_cfg['DEVELOPMENT_TEAM'] if app_cfg['DEVELOPMENT_TEAM']
  b['CODE_SIGN_STYLE'] = app_cfg['CODE_SIGN_STYLE'] if app_cfg['CODE_SIGN_STYLE']
  b['ASSETCATALOG_COMPILER_WIDGET_BACKGROUND_COLOR_NAME'] = nil
end

project.save
puts "OK: #{WIDGET} (#{WIDGET_ID}) embedded in App, App Group #{GROUP} on both."
