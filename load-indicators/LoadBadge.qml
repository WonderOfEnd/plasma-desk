import QtQuick
import org.kde.ksysguard.sensors as Sensors
import "Pressure.js" as Pressure

Item {
    id: badge
    required property string sensorId
    required property string metric
    property var state: Pressure.initial()
    readonly property color signalColor: state.level === 2 ? "#ff9396" : "#ffd18b"
    readonly property bool memory: metric === "RAM"
    z: 20
    Sensors.Sensor {
        id: sensor
        sensorId: badge.sensorId
        updateRateLimit: 1000
        onSensorIdChanged: badge.state = Pressure.initial()
    }
    Timer {
        interval: 1000
        running: badge.visible && badge.sensorId.length > 0
        repeat: true
        onTriggered: {
            const v = sensor.value
            const percent = sensor.status === Sensors.Sensor.Ready && typeof v === "number" ? v : NaN
            badge.state = Pressure.sample(badge.state, percent, Date.now(), badge.memory ? 85 : 90, badge.memory ? 95 : 98)
        }
    }
    Rectangle {
        anchors.fill: parent
        visible: badge.state.level > 0
        radius: 8
        color: "transparent"
        border.width: 2
        border.color: badge.signalColor
    }
    Rectangle {
        anchors.right: parent.right; anchors.bottom: parent.bottom; anchors.margins: 4
        width: warning.implicitWidth + 16; height: warning.implicitHeight + 7
        visible: badge.state.level > 0
        radius: 4; color: "#252027"
        Text {
            id: warning
            anchors.centerIn: parent
            text: (badge.state.level === 2 ? "!!  " : "!  ") + badge.metric + "  " + Math.round(sensor.value || 0) + "%"
            font.bold: true; font.pixelSize: 13; color: badge.signalColor
        }
    }
}
