import QtQuick
import org.kde.plasma.plasma5support as Support

import "ShutdownArt.js" as Art

Item {
    id: scene
    required property var renderColors
    property bool started: false
    property real progress: 0
    property string confirmedAction: ""

    signal finished()
    signal proceed(string action)

    z: 1000
    visible: started
    opacity: Art.smooth(progress, 0, .13)
    readonly property real rasterScale: Math.min(1, 960 / Math.max(1, width, height))

    function play() {
        started = true
        sequence.start()
    }

    function holdBlack(action) {
        confirmedAction = action
        const fileUrl = Qt.resolvedUrl("blackout.py").toString()
        const path = decodeURIComponent(fileUrl.slice("file://".length))
        const quotedPath = "'" + path.replace(/'/g, "'\\''") + "'"
        handoffTimeout.start()
        cover.connectSource("/usr/bin/python3 -I " + quotedPath)
    }

    function finishHandoff() {
        if (!confirmedAction)
            return
        const action = confirmedAction
        confirmedAction = ""
        handoffTimeout.stop()
        proceed(action)
    }

    Support.DataSource {
        id: cover
        engine: "executable"
        onNewData: (source, data) => {
            disconnectSource(source)
            scene.finishHandoff()
        }
    }

    Timer {
        id: handoffTimeout
        interval: 1800
        onTriggered: scene.finishHandoff()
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
        visible: scene.progress < 1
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

    Rectangle {
        anchors.fill: parent
        color: "black"
        visible: scene.progress >= 1
    }

    MouseArea {
        anchors.fill: parent
        acceptedButtons: Qt.NoButton
        hoverEnabled: true
        cursorShape: Qt.BlankCursor
    }
}
