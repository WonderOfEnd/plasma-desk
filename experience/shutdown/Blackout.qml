import QtQuick
import QtQuick.Window
import org.kde.layershell as Layers

Window {
    required property var output

    width: output.geometry.width
    height: output.geometry.height
    color: "black"
    flags: Qt.FramelessWindowHint | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput | Qt.Tool
    Layers.Window.scope: "desk-shutdown-blackout"
    Layers.Window.screen: output
    Layers.Window.wantsToBeOnActiveScreen: false
    Layers.Window.layer: Layers.Window.LayerOverlay
    Layers.Window.anchors: Layers.Window.AnchorTop | Layers.Window.AnchorBottom | Layers.Window.AnchorLeft | Layers.Window.AnchorRight
    Layers.Window.exclusionZone: -1
    Layers.Window.keyboardInteractivity: Layers.Window.KeyboardInteractivityNone
    Layers.Window.activateOnShow: false
}
