import QtQuick
import org.kde.plasma.plasma5support as Support
import "DayArt.js" as DayArt
import "WeatherArt.js" as Art

Item {
    id: weather
    objectName: "desk-weather-layer"
    required property string design
    property bool animate: true
    property int period: DayArt.periodAt(sampledAt)
    readonly property var style: Art.look(design)
    readonly property bool moving: visible && animate && !style.quiet
    readonly property real rasterScale: Math.min(1, 720 / Math.max(1, width, height))
    property date sampledAt: new Date()
    property var report: ({})
    property var pending: Art.clear
    property var shown: Art.clear
    property string signature: JSON.stringify(Art.clear)

    enabled: false
    clip: true

    function updateCondition() {
        sampledAt = new Date()
        const next = Art.read(report, sampledAt.getTime())
        const key = JSON.stringify(next)
        if (signature === key)
            return
        signature = key
        pending = next
        blend.restart()
    }

    Support.DataSource {
        id: fetch
        engine: "executable"
        readonly property string command: "~/.local/bin/desk-yandex-weather"
        onNewData: (source, data) => {
            disconnectSource(source)
            if (data.stdout) {
                try {
                    weather.report = JSON.parse(data.stdout)
                } catch (e) {
                    // The last valid observation expires on the normal refresh timer.
                }
            }
            weather.updateCondition()
        }
    }

    Timer {
        interval: 300000
        repeat: true
        running: weather.visible
        triggeredOnStart: true
        onTriggered: {
            weather.updateCondition()
            fetch.connectSource(fetch.command)
        }
    }

    SequentialAnimation {
        id: blend
        NumberAnimation { target: field; property: "opacity"; to: 0; duration: 690; easing.type: Easing.InOutSine }
        ScriptAction { script: weather.shown = weather.pending }
        NumberAnimation { target: field; property: "opacity"; to: 1; duration: 1850; easing.type: Easing.OutCubic }
    }

    Item {
        id: field
        anchors.fill: parent
        property real seconds: 0
        readonly property var motes: Art.motes(weather.style, weather.shown)
        readonly property real unit: Math.min(width, height) / 850

        FrameAnimation {
            running: weather.moving && field.motes.length > 0
            onTriggered: field.seconds += Math.min(.058, frameTime)
        }

        Loader {
            active: weather.shown.clouds > 0 || weather.shown.event === "fog"
            sourceComponent: Canvas {
                objectName: "desk-weather-sky"
                width: Math.round(weather.width * weather.rasterScale)
                height: Math.round(weather.height * weather.rasterScale)
                transformOrigin: Item.TopLeft
                scale: 1 / weather.rasterScale
                onAvailableChanged: if (available) requestPaint()
                onWidthChanged: requestPaint()
                onHeightChanged: requestPaint()
                property var conditions: weather.shown
                property int daylightPeriod: weather.period
                onConditionsChanged: requestPaint()
                onDaylightPeriodChanged: requestPaint()
                onPaint: Art.paintSky(getContext("2d"), width, height, weather.style, conditions, daylightPeriod)
            }
        }

        Repeater {
            model: field.motes
            delegate: Item {
                id: sprite
                required property var modelData
                readonly property bool airborne: modelData.category !== "cloud"
                readonly property real band: weather.shown.event === "fog" ? .69
                                             : weather.style.cloud === "horizon" ? .36 : .03
                readonly property real seconds: field.seconds
                readonly property real sway: modelData.category === "snow"
                    ? Math.sin(seconds * 1.03 + modelData.phase * Math.PI * 2) * .013 : 0
                width: modelData.size * field.unit
                height: width * modelData.aspect
                x: Art.fraction(modelData.x + seconds * modelData.vx + sway) * (field.width + width) - width
                y: airborne
                    ? Art.fraction(modelData.y + seconds * modelData.vy) * (field.height + height) - height
                    : field.height * (band + modelData.y * .28) - height / 2
                opacity: modelData.opacity
                rotation: modelData.category === "rain"
                    ? -weather.shown.direction * (11 + weather.style.lean * 26 + weather.shown.wind * 8) : 0

                Canvas {
                    anchors.centerIn: parent
                    width: 32
                    height: 32
                    transform: Scale { xScale: sprite.width / 32; yScale: sprite.height / 32; origin.x: 16; origin.y: 16 }
                    onAvailableChanged: if (available) requestPaint()
                    onPaint: Art.paintMote(getContext("2d"), sprite.modelData)
                }
            }
        }

        Loader {
            active: weather.shown.event === "thunder"
            sourceComponent: Canvas {
                id: lightning
                objectName: "desk-weather-lightning"
                width: Math.round(weather.width * weather.rasterScale)
                height: Math.round(weather.height * weather.rasterScale)
                transformOrigin: Item.TopLeft
                scale: 1 / weather.rasterScale
                opacity: weather.style.quiet ? .10 : 0
                onAvailableChanged: if (available) requestPaint()
                onWidthChanged: requestPaint()
                onHeightChanged: requestPaint()
                onPaint: Art.paintLightning(getContext("2d"), width, height, weather.style)

                Timer {
                    interval: 13000
                    running: weather.moving
                    repeat: true
                    onTriggered: {
                        strike.restart()
                        interval = 14500 + Math.round(Math.random() * 8500)
                    }
                }
                SequentialAnimation {
                    id: strike
                    NumberAnimation { target: lightning; property: "opacity"; from: 0; to: .38; duration: 230 }
                    NumberAnimation { target: lightning; property: "opacity"; to: 0; duration: 1350; easing.type: Easing.OutCubic }
                }
            }
        }
    }
}
