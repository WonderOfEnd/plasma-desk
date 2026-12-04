import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore
import org.kde.plasma.components as PC
import org.kde.plasma.plasma5support as Support
import org.kde.kirigami as K

PlasmoidItem {
    id: root
    readonly property string design: Plasmoid.configuration.design
    readonly property bool panel: Plasmoid.configuration.onPanel || Plasmoid.formFactor === PlasmaCore.Types.Horizontal || Plasmoid.formFactor === PlasmaCore.Types.Vertical
    property var report: ({})
    readonly property bool hasData: typeof report.temp === "number"
    readonly property string temperature: hasData ? (report.temp > 0 ? "+" : "") + report.temp + "°" : "…"
    readonly property string sourceUrl: report.url || "https://yandex.ru/pogoda/ru"
    readonly property string observation: hasData ? Qt.formatDateTime(new Date(report.observed * 1000), "dd.MM HH:mm") : ""
    readonly property bool stale: hasData && (report.error || report.checked - report.observed > 3 * 3600)
    readonly property string statusText: hasData ? (stale ? "Последние данные · " + observation : report.condition)
                                               : (report.error ? "Прогноз недоступен" : "Обновление…")
    readonly property var colors: ({
        mac:["#f2f5ff","#333b51"], xp:["#ffffff","#285893"], win11:["#e7f2ff","#233448"],
        glass:["#e4e8ef","#192027"], night:["#ffc568","#14253a"], fuji:["#e5c1ff","#33274c"],
        sakura:["#ffd1c6","#443842"], winter:["#c0d2ca","#1b292b"], furina:["#b7eef6","#173a54"],
        yuno:["#d9eded","#455967"], ruby:["#ff9ba1","#47182c"], ascii:["#c6c4d8","#222330"],
        drow:["#c4e7ff","#13243b"], miku:["#cbeaf2","#151b29"],
        frieren:["#e6f0eb","#263439"], darkfantasy:["#f0d7b6","#251e19"]
    })[design] || ["#f0f1f4","#253042"]
    readonly property string iconName: {
        const s = String(report.condition || "").toLowerCase()
        if (!s) return "weather-none-available"
        if (/гроз/.test(s)) return "weather-storm"
        if (/снег|метел|снеж/.test(s)) return "weather-snow"
        if (/дожд|лив|морос/.test(s)) return "weather-showers"
        if (/туман|дымк/.test(s)) return "weather-fog"
        if (/пасмур/.test(s)) return "weather-overcast"
        if (/облач/.test(s)) return "weather-few-clouds"
        return /ясно|солнеч/.test(s) ? "weather-clear" : "weather-none-available"
    }
    preferredRepresentation: panel ? compactRepresentation : fullRepresentation
    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground
    toolTipMainText: (report.city || "Яндекс Погода") + "  " + temperature
    toolTipSubText: statusText + (hasData && !stale ? " · " + observation : "")
    Support.DataSource {
        id: fetch
        engine: "executable"
        function refresh() { connectSource("~/.local/bin/desk-yandex-weather") }
        onNewData: (source, data) => {
            disconnectSource(source)
            try { root.report = JSON.parse(data.stdout) }
            catch (e) { root.report = Object.assign({}, root.report, {error: true}) }
        }
    }
    Timer { interval: 300000; repeat: true; running: true; triggeredOnStart: true; onTriggered: fetch.refresh() }
    compactRepresentation: MouseArea {
        Layout.minimumWidth: root.design === "win11" ? 90 : 26
        implicitWidth: Layout.minimumWidth
        implicitHeight: 28
        onClicked: root.expanded = !root.expanded
        Row {
            anchors.centerIn: parent
            K.Icon { width: Math.min(26,parent.parent.height); height: width; source: root.iconName }
            PC.Label { visible: root.design === "win11"; anchors.verticalCenter: parent.verticalCenter; text: root.temperature }
        }
    }
    fullRepresentation: Rectangle {
        id: card
        Layout.preferredWidth: 330
        Layout.preferredHeight: 188
        Layout.minimumWidth: 204
        Layout.minimumHeight: 166
        radius: ["sakura","ascii","darkfantasy"].includes(root.design) ? 0 : root.design === "yuno" ? 24 : 8
        color: "transparent"
        readonly property color ink: root.colors[0]
        readonly property color paper: root.colors[1]
        Rectangle {
            anchors.fill: parent; radius: parent.radius; color: card.paper
            visible: root.design !== "drow" && root.design !== "miku"
            opacity: ["winter","darkfantasy"].includes(root.design) ? .94 : .82
            border.width: ["furina","ascii","frieren","darkfantasy"].includes(root.design) ? 1 : 0
            border.color: ({frieren:"#95aaa5", darkfantasy:"#a68463"})[root.design] || card.ink
            Rectangle {
                visible: root.design === "frieren"
                anchors.top: parent.top; anchors.left: parent.left; anchors.leftMargin: 13
                width: parent.width * .38; height: 2; color: "#d2e4dc"
            }
            Rectangle {
                visible: root.design === "darkfantasy"
                anchors.fill: parent; anchors.margins: 4; color: "transparent"
                border.color: "#694e39"
            }
        }
        Rectangle {
            anchors.fill: parent
            visible: root.design === "miku"
            color: card.paper
            opacity: .94
            radius: 5
            border.color: "#536d87"
            Rectangle { x: 12; y: 1; width: 42; height: 2; color: "#8cdae3" }
            Rectangle { anchors.right: parent.right; anchors.bottom: parent.bottom; anchors.margins: 1
                        width: 29; height: 2; color: "#c186b2" }
        }
        Canvas {
            anchors.fill: parent
            visible: root.design === "drow"
            onVisibleChanged: if (visible) requestPaint()
            onWidthChanged: requestPaint()
            onHeightChanged: requestPaint()
            onAvailableChanged: if (available) requestPaint()
            onPaint: {
                const c=getContext("2d")
                c.clearRect(0,0,width,height)
                c.beginPath()
                c.moveTo(1,21);c.lineTo(22,1);c.lineTo(width-1,1)
                c.lineTo(width-1,height-23);c.lineTo(width-24,height-1);c.lineTo(1,height-1)
                c.closePath()
                const tint=c.createLinearGradient(0,0,width,height)
                tint.addColorStop(0,"#253d58");tint.addColorStop(.49,"#11223a");tint.addColorStop(1,"#1b2e49")
                c.fillStyle=tint;c.fill()
                c.strokeStyle="#739fc7";c.lineWidth=1;c.stroke()
                c.beginPath()
                c.moveTo(4,23);c.lineTo(23,4);c.lineTo(92,4)
                c.moveTo(width-87,height-4);c.lineTo(width-25,height-4);c.lineTo(width-4,height-24)
                c.strokeStyle="#c4e7ff";c.stroke()
            }
        }
        ColumnLayout {
            anchors.fill: parent; anchors.margins: 12; spacing: 2
            RowLayout {
                Layout.fillWidth: true
                PC.Label { Layout.fillWidth: true; text: root.report.city || "Погода"; color: card.ink; elide: Text.ElideRight }
                K.Icon { source: root.iconName; Layout.preferredWidth: 28; Layout.preferredHeight: 28 }
            }
            RowLayout {
                PC.Label { text: root.temperature; color: card.ink; font.pixelSize: Math.max(26,Math.min(40,card.height*.2)); font.family: ["ascii","night","sakura","miku"].includes(root.design) ? "monospace" : root.design === "darkfantasy" ? "serif" : "sans-serif" }
                PC.Label { Layout.fillWidth: true; wrapMode: Text.WordWrap; text: root.statusText; color: card.ink; font.pixelSize: 13 }
            }
            ForecastStrip {
                visible: card.height >= 174 && root.hasData
                Layout.fillWidth: true
                Layout.preferredHeight: visible ? 23 : 0
                Layout.fillHeight: ["miku","darkfantasy"].includes(root.design) && visible
                days: root.report.days || []
                design: root.design
                ink: card.ink
            }
            RowLayout {
                Layout.fillWidth: true
                spacing: 1
                Repeater {
                    model: root.report.days || []
                    Column {
                        required property var modelData
                        Layout.fillWidth: true
                        PC.Label {
                            text: modelData.date.split(" ")[0]
                            color: card.ink; opacity: .7; font.pixelSize: 12
                        }
                        PC.Label { text: modelData.day + "°"; color: card.ink; font.bold: true }
                        PC.Label { text: modelData.night + "°"; color: card.ink; opacity: .7; font.pixelSize: 12 }
                    }
                }
            }
            Item { visible: !["miku","darkfantasy"].includes(root.design) || !root.hasData; Layout.fillHeight: true }
            RowLayout {
                Layout.fillWidth: true
                PC.Label { text: "День / ночь"; color: card.ink; opacity: .72; font.pixelSize: 11; Layout.fillWidth: true }
                PC.Label {
                    text: "Яндекс Погода ↗"; color: card.ink; font.pixelSize: 12
                    MouseArea { anchors.fill: parent; cursorShape: Qt.PointingHandCursor; onClicked: Qt.openUrlExternally(root.sourceUrl) }
                }
            }
        }
    }
}
