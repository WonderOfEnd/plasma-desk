import QtQuick
import "DayArt.js" as Art

Item {
    id: daylight
    required property string design
    property int period: Art.periodAt(localTime)
    property date localTime: new Date()

    property int shown: -1
    property int departing: -1
    property real mix: 1
    readonly property real rasterScale: Math.min(1, 1050 / Math.max(1, width, height))

    enabled: false
    Component.onCompleted: {
        shown = period
        refreshClock()
    }

    function refreshClock() {
        const now = new Date()
        localTime = now
        // All monitors sample the same wall-clock minute, even after hotplug.
        minute.interval = 60000 - (now.getSeconds() * 1000 + now.getMilliseconds())
        minute.restart()
    }

    onPeriodChanged: {
        const previous = shown
        shown = period
        if (previous < 0 || !visible)
            return
        departing = previous
        crossfade.restart()
    }

    Timer {
        id: minute
        onTriggered: daylight.refreshClock()
    }

    NumberAnimation {
        id: crossfade
        target: daylight
        property: "mix"
        from: 0
        to: 1
        duration: 8500
        easing.type: Easing.InOutSine
    }

    component Plate: Canvas {
        id: plate
        required property int phase
        width: Math.round(daylight.width * daylight.rasterScale)
        height: Math.round(daylight.height * daylight.rasterScale)
        transformOrigin: Item.TopLeft
        scale: 1 / daylight.rasterScale
        onAvailableChanged: if (available) requestPaint()
        onPhaseChanged: requestPaint()
        onWidthChanged: requestPaint()
        onHeightChanged: requestPaint()
        Component.onCompleted: requestPaint()
        onPaint: Art.paint(getContext("2d"), width, height, daylight.design, phase)
    }

    Loader {
        active: crossfade.running
        sourceComponent: Plate {
            phase: daylight.departing
            opacity: 1 - daylight.mix
        }
    }

    Plate {
        phase: daylight.shown
        opacity: daylight.mix
    }
}
