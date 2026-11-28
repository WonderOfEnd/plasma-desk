import QtQuick

StockFace {
    id: face
    LoadBadge {
        parent: face
        anchors.fill: parent
        readonly property var sensors: face.controller ? face.controller.highPrioritySensorIds : []
        readonly property bool ram: sensors.some(id => id === "memory/physical/used" || id === "memory/physical/usedPercent")
        metric: ram ? "RAM" : "CPU"
        sensorId: ram ? "memory/physical/usedPercent" : sensors.includes("cpu/all/usage") ? "cpu/all/usage" : ""
    }
}
