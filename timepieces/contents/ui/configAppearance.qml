import QtQuick
import QtQuick.Controls as Controls
import org.kde.kirigami as K

K.FormLayout {
    id: page
    property string cfg_design
    property string cfg_display
    Controls.ComboBox {
        K.FormData.label: i18n("Design")
        readonly property var ids: ["ascii","darkfantasy","drow","frieren","furina","miku","fuji","night","ruby","sakura","winter","yuno"]
        model: ["ASCII Crystal","Dark Fantasy","Drow Ranger","Frieren","Furina","Miku Monitoring","Mount Fuji","Night of Russia","Ruby Eyes","Sakura Oasis","Winter Forest","Yuno"]
        currentIndex: ids.indexOf(page.cfg_design)
        onActivated: page.cfg_design = ids[currentIndex]
    }
    Controls.ComboBox {
        K.FormData.label: i18n("Display")
        readonly property var ids: ["dial","time","date"]
        model: [i18n("Illustrated clock"), i18n("Digital time"), i18n("Date and weekday")]
        currentIndex: ids.indexOf(page.cfg_display)
        onActivated: page.cfg_display = ids[currentIndex]
    }
}
