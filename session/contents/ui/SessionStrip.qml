import QtQuick
import QtQuick.Controls as Controls
import "Keys.js" as KeysArt

Item {
    id: strip
    property string design: "yuno"
    property var available: [true, true, true]
    signal activated(int index)
    Row {
        anchors.centerIn: parent
        spacing: Math.max(3, Math.min(10, strip.width / 28))
        Repeater {
            model: [qsTr("Выключить"), qsTr("Заблокировать"), qsTr("Перезагрузить")]
            Controls.AbstractButton {
                id: button
                required property string modelData
                required property int index
                width: Math.min(72, (strip.width - 2 * parent.spacing) / 3)
                height: Math.min(64,strip.height)
                hoverEnabled: true
                enabled: strip.available[index]
                text: modelData
                Accessible.name: text
                Controls.ToolTip.text: text
                Controls.ToolTip.visible: hovered || visualFocus
                Controls.ToolTip.delay: 350
                onClicked: strip.activated(index)
                background: Item {}
                contentItem: Canvas {
                    readonly property bool lit: button.hovered || button.visualFocus || button.down
                    readonly property string design: strip.design
                    onLitChanged: requestPaint()
                    onDesignChanged: requestPaint()
                    opacity: button.enabled ? 1 : .45
                    onPaint: {
                        const c=getContext("2d")
                        c.reset()
                        const s=Math.min(width/72,height/64)
                        c.translate((width-72*s)/2,(height-64*s)/2)
                        c.scale(s,s)
                        KeysArt.key(c, design, button.index, lit)
                    }
                }
            }
        }
    }
}
