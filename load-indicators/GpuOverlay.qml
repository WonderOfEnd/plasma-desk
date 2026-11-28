import QtQuick

Item {
    id: overlay
    z: 10
    property string surface
    required property string sensorId
    Rectangle {
        parent: overlay.parent
        anchors.fill: parent
        z: -1
        visible: overlay.surface.length > 0
        radius: 10
        color: overlay.surface || "transparent"
    }
    LoadBadge {
        anchors.fill: parent
        metric: "GPU"
        sensorId: overlay.sensorId
    }
}
