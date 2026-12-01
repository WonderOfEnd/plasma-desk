import QtQuick

import "ShutdownArt.js" as Art

Item {
    id: scene
    required property var renderColors
    property bool started: false
    property real progress: 0

    signal finished()

    z: 1000
    visible: started
    opacity: Art.smooth(progress, 0, .13)
    readonly property real rasterScale: Math.min(1, 960 / Math.max(1, width, height))

    function play() {
        started = true
        sequence.start()
    }

    SequentialAnimation {
        id: sequence
        NumberAnimation {
            target: scene
            property: "progress"
            from: 0
            to: 1
            duration: 1550
        }
        PauseAnimation { duration: 70 }
        onFinished: scene.finished()
    }

    Canvas {
        id: art
        width: Math.round(scene.width * scene.rasterScale)
        height: Math.round(scene.height * scene.rasterScale)
        scale: 1 / scene.rasterScale
        transformOrigin: Item.TopLeft
        enabled: false
        onAvailableChanged: if (available) requestPaint()
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        onPaint: Art.paint(getContext("2d"), width, height, scene.renderColors, scene.progress)

        Connections {
            target: scene
            function onProgressChanged() { art.requestPaint() }
        }
    }
}
