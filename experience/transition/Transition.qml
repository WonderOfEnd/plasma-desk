import QtQuick
import QtQuick.Window
import org.kde.layershell as Layers
import "TransitionArt.js" as Art

Window {
    id: curtain
    required property var controller
    required property var targetScreen
    required property string design
    required property color ground
    required property color panel
    required property color light
    required property color secondary

    property real amount: 0

    width: targetScreen.geometry.width
    height: targetScreen.geometry.height
    title: "Desk theme transition"
    color: "transparent"
    flags: Qt.FramelessWindowHint | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput | Qt.Tool
    Layers.Window.scope: "desk-theme-transition"
    Layers.Window.screen: targetScreen
    Layers.Window.wantsToBeOnActiveScreen: false
    Layers.Window.layer: Layers.Window.LayerBottom
    Layers.Window.anchors: Layers.Window.AnchorTop | Layers.Window.AnchorBottom | Layers.Window.AnchorLeft | Layers.Window.AnchorRight
    Layers.Window.exclusionZone: -1
    Layers.Window.keyboardInteractivity: Layers.Window.KeyboardInteractivityNone
    Layers.Window.activateOnShow: false

    function depart() {
        closingCurtain.stop()
        openingCurtain.restart()
    }

    onVisibleChanged: if (visible) closingCurtain.restart()

    NumberAnimation {
        id: closingCurtain
        target: curtain
        property: "amount"
        to: 1
        duration: 440
        easing.type: Easing.InOutCubic
        onFinished: curtain.controller.covered()
    }

    NumberAnimation {
        id: openingCurtain
        target: curtain
        property: "amount"
        to: 0
        duration: 680
        easing.type: Easing.InOutCubic
        onFinished: curtain.controller.revealed()
    }

    Canvas {
        id: art
        readonly property real rasterScale: Math.min(1, 1024 / Math.max(1, curtain.width, curtain.height))
        width: Math.round(curtain.width * rasterScale)
        height: Math.round(curtain.height * rasterScale)
        scale: 1 / rasterScale
        transformOrigin: Item.TopLeft
        enabled: false
        onAvailableChanged: if (available) requestPaint()
        onPaint: Art.paint(getContext("2d"), width, height, curtain)

        Connections {
            target: curtain
            function onAmountChanged() { art.requestPaint() }
        }
    }
}
