import QtQuick
import QtQuick.Layouts
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore
import org.kde.plasma.workspace.calendar as Calendar

PlasmoidItem {
    id: root
    readonly property var settings: Plasmoid.configuration
    property date now: new Date()
    readonly property var locale: settings.dateLocale ? Qt.locale(settings.dateLocale) : Qt.locale()
    preferredRepresentation: compactRepresentation
    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground
    Layout.preferredWidth: settings.display === "dial" ? 224 : 336
    Layout.preferredHeight: settings.display === "dial" ? 224 : 104
    toolTipMainText: locale.toString(now, "dddd, d MMMM yyyy")
    toolTipSubText: locale.toString(now, "HH:mm")
    Timer {
        interval: (60 - root.now.getSeconds()) * 1000 - root.now.getMilliseconds() + 30
        running: root.visible
        repeat: true
        onTriggered: root.now = new Date()
    }
    onVisibleChanged: if (visible) now = new Date()
    compactRepresentation: Timepiece {
        design: root.settings.design
        display: root.settings.display
        now: root.now
        locale: root.locale
        Accessible.role: Accessible.Button
        Accessible.name: root.toolTipMainText + " " + root.toolTipSubText
        Accessible.onPressAction: root.expanded = !root.expanded
        TapHandler { onTapped: root.expanded = !root.expanded }
    }
    fullRepresentation: Calendar.MonthView {
        Layout.minimumWidth: 340
        Layout.minimumHeight: 340
        today: root.now
        currentDate: root.now
        eventPluginsManager: Calendar.EventPluginsManager {
            enabledPlugins: ["holidaysevents"]
        }
    }
}
