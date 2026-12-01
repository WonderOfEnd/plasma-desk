import QtQuick
import QtQuick.Window
import org.kde.layershell as Layers
import "TransitionArt.js" as Art

Window {
    id: curtain
    required property var controller
    required property var targetScreen
    required property var outgoing
    required property var incoming

    property real amount: 0
    property real paletteMix: 0
    property bool revealing: false
    readonly property string design: revealing ? incoming.design : outgoing.design
    readonly property color ground: mixColor(outgoing.ground, incoming.ground, paletteMix)
    readonly property color panel: mixColor(outgoing.panel, incoming.panel, paletteMix)
    readonly property color light: mixColor(outgoing.light, incoming.light, paletteMix)
    readonly property color secondary: mixColor(outgoing.secondary, incoming.secondary, paletteMix)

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

    function mixColor(from, to, mix) {
        return Qt.rgba(from.r + (to.r - from.r) * mix,
                       from.g + (to.g - from.g) * mix,
                       from.b + (to.b - from.b) * mix, 1)
    }

    function depart() {
        closingCurtain.stop()
        revealing = true
        openingCurtain.restart()
    }

    onVisibleChanged: if (visible) closingCurtain.restart()

    NumberAnimation {
        id: closingCurtain
        target: curtain
        property: "amount"
        to: 1
        duration: 370
        easing.type: Easing.InOutCubic
        onFinished: curtain.controller.covered()
    }

    ParallelAnimation {
        id: openingCurtain
        NumberAnimation {
            target: curtain
            property: "amount"
            to: 0
            duration: 600
            easing.type: Easing.InOutCubic
        }
        NumberAnimation {
            target: curtain
            property: "paletteMix"
            to: 1
            duration: 250
            easing.type: Easing.InOutSine
        }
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
            function onPaletteMixChanged() { art.requestPaint() }
        }
    }
}
