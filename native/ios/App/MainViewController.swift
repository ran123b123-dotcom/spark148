import UIKit
import Capacitor

/// Registers the app's own (local) plugins. CapacitorView.swift creates this class.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(Spark148WidgetPlugin())
    }
}
