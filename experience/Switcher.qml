import QtQuick
import org.kde.kwin as KWin
import org.kde.kirigami as Kirigami
import org.kde.plasma.core as PlasmaCore

KWin.TabBoxSwitcher {
    id: box
    readonly property var s: STYLE_DATA
    readonly property bool rows: ["ascii", "yuno"].includes(s.key)
    readonly property bool small: screenGeometry.width < 640
    readonly property int tile: rows ? Math.min(420, screenGeometry.width * .78) : small ? 114 : 165
    readonly property int tall: rows ? 48 : small ? 92 : 114
    PlasmaCore.Dialog {
        location: PlasmaCore.Types.Floating
        flags: Qt.ToolTip | Qt.X11BypassWindowManagerHint
        backgroundHints: PlasmaCore.Dialog.NoBackground
        visible: box.visible
        x: box.screenGeometry.x + (box.screenGeometry.width - plate.width) / 2
        y: box.screenGeometry.y + (box.screenGeometry.height - plate.height) / 2
        mainItem: Rectangle {
            id: plate
            color: box.s.ground
            radius: box.s.edge + 2
            border.color: box.s.second
            width: box.rows ? box.tile + 24 : Math.min(box.screenGeometry.width * .86, Math.max(1, cards.count) * box.tile + 24)
            height: box.rows ? Math.min(box.screenGeometry.height * .76, Math.max(1, cards.count) * box.tall + 24) : box.tall + 24
            ListView {
                id: cards
                anchors.fill: parent
                anchors.margins: 12
                clip: true
                focus: true
                orientation: box.rows ? ListView.Vertical : ListView.Horizontal
                model: box.model
                currentIndex: box.currentIndex
                keyNavigationEnabled: false
                Keys.onPressed: event => {
                    const step = [Qt.Key_Left, Qt.Key_Up].includes(event.key) ? -1 :
                                 [Qt.Key_Right, Qt.Key_Down].includes(event.key) ? 1 : 0
                    if (step && count > 0) {
                        box.currentIndex = (box.currentIndex + step + count) % count
                        event.accepted = true
                    }
                }
                onCurrentIndexChanged: positionViewAtIndex(currentIndex, ListView.Contain)
                delegate: Item {
                    id: cell
                    required property int index
                    required property string caption
                    required property var icon
                    required property var windowId
                    readonly property bool chosen: index === box.currentIndex
                    width: box.tile
                    height: box.tall
                    Rectangle {
                        anchors.fill: parent
                        anchors.leftMargin: 3
                        anchors.rightMargin: 3
                        anchors.topMargin: box.s.key === "fuji" ? (cell.chosen ? 2 : 10) : 3
                        anchors.bottomMargin: box.s.key === "fuji" && cell.chosen ? 10 : 3
                        radius: box.s.edge
                        color: cell.chosen ? box.s.panel : box.s.ground
                        border.color: cell.chosen ? box.s.light : box.s.panel
                        Item {
                            visible: !box.rows
                            anchors { top: parent.top; left: parent.left; right: parent.right; bottom: title.top; margins: 7 }
                            KWin.WindowThumbnail { anchors.fill: parent; wId: cell.windowId }
                        }
                        Kirigami.Icon {
                            id: appIcon
                            width: box.rows ? 23 : 16
                            height: width
                            anchors.left: parent.left
                            anchors.leftMargin: 9
                            anchors.verticalCenter: title.verticalCenter
                            source: cell.icon
                        }
                        Text {
                            id: title
                            anchors { left: appIcon.right; leftMargin: 8; right: parent.right; rightMargin: 8; bottom: parent.bottom; bottomMargin: box.rows ? 12 : 6 }
                            color: cell.chosen ? box.s.ink : box.s.second
                            text: (box.s.key === "ascii" && cell.chosen ? "> " : "") + cell.caption
                            textFormat: Text.PlainText
                            font.family: box.s.key === "ascii" ? "monospace" : Kirigami.Theme.defaultFont.family
                            font.pixelSize: 13
                            elide: Text.ElideRight
                        }
                        Rectangle {
                            anchors { left: parent.left; right: parent.right; bottom: parent.bottom; margins: 3 }
                            height: box.s.key === "oasis" ? 3 : 2
                            color: box.s.light
                            visible: cell.chosen && ["night","oasis","yuno"].includes(box.s.key)
                        }
                        Image {
                            visible: cell.chosen && !box.rows
                            source: "mark.svg"
                            width: 26; height: 26
                            anchors { top: parent.top; right: parent.right; margins: 5 }
                        }
                    }
                    TapHandler { onTapped: { box.currentIndex = cell.index; box.model.activate(cell.index) } }
                }
            }
        }
    }
}
