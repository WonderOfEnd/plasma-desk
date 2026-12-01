import QtQuick
import "DayArt.js" as Art
import "DayDetails.js" as Details

Item {
    id: daylight
    required property string design
    property bool animated: false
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

    Item {
        id: details
        anchors.fill: parent
        clip: true
        opacity: daylight.mix
        property real seconds: 0
        readonly property real unit: Math.min(width, height) / 495

        FrameAnimation {
            running: daylight.visible && daylight.animated
            onTriggered: details.seconds += Math.min(.05, frameTime)
        }

        Repeater {
            model: Details.elements(daylight.design, daylight.shown)
            delegate: Item {
                id: sprite
                required property var modelData
                readonly property real elapsed: details.seconds
                readonly property real beat: Details.fraction(modelData.seed + elapsed * modelData.pulse)
                readonly property real sway: Math.sin(elapsed * .62 + modelData.seed * 8) * modelData.drift
                width: modelData.size * details.unit
                height: width * modelData.aspect
                x: Details.fraction(modelData.x + elapsed * modelData.dx + sway) * (details.width + width) - width
                y: Details.fraction(modelData.y + elapsed * modelData.dy) * (details.height + height) - height
                scale: modelData.kind === "ring" ? .52 + beat * 1.4 : 1
                opacity: modelData.alpha * (modelData.pulse > 0 ? .25 + .75 * Math.sin(Math.PI * beat) : 1)

                Canvas {
                    id: artwork
                    width: 32
                    height: 32
                    anchors.centerIn: parent
                    transform: Scale { xScale: sprite.width / 32; yScale: sprite.height / 32; origin.x: 16; origin.y: 16 }
                    // Paint the small texture once; subsequent frames move or scale the item.
                    onAvailableChanged: if (available) requestPaint()
                    onPaint: Details.paint(getContext("2d"), sprite.modelData)
                }
            }
        }
    }
}
