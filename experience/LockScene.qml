import QtQuick
import "LockMotion.js" as Motion

Item {
    id: scene
    required property string design
    required property color accent
    required property color secondary

    property real progress: 1
    property real originX: width * .5
    property real originY: height * .6
    readonly property real lift: Motion.smooth(0, .085, progress) * (1 - Motion.smooth(.63, 1, progress))
    readonly property real cameraZoom: lift * (design === "ascii" ? 0 : .045)
    readonly property real renderScale: Math.min(1, 1280 / Math.max(1, width, height))
    enabled: false // The greeter owns all pointer and keyboard input.

    function stir(pos) {
        if (motion.running || !visible || width < 1)
            return
        originX = pos.x
        originY = pos.y
        motion.restart()
    }

    NumberAnimation {
        id: motion
        target: scene
        property: "progress"
        from: 0
        to: 1
        duration: scene.design === "yuno" ? 5300 : 4650
    }

    Loader {
        id: layer
        active: motion.running
        sourceComponent: Canvas {
            id: art
            objectName: "desk-lock-atmosphere"
            width: Math.round(scene.width * scene.renderScale)
            height: Math.round(scene.height * scene.renderScale)
            transformOrigin: Item.TopLeft
            scale: 1 / scene.renderScale
            onPaint: Motion.paint(getContext("2d"), scene, width, height)
        }
    }

    Timer {
        interval: 33
        repeat: true
        running: layer.item !== null
        onTriggered: layer.item?.requestPaint()
    }
}
