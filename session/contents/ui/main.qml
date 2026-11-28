import QtQuick
import QtQuick.Layouts
import org.kde.kworkspace as Workspace
import org.kde.plasma.plasmoid
import org.kde.plasma.core as PlasmaCore

PlasmoidItem {
    id: root
    Plasmoid.backgroundHints: PlasmaCore.Types.NoBackground
    preferredRepresentation: fullRepresentation
    Layout.minimumWidth: 150
    Layout.minimumHeight: 42
    Layout.preferredWidth: 224
    Layout.preferredHeight: 64
    Workspace.SessionManagement { id: session }
    fullRepresentation: SessionStrip {
        design: Plasmoid.configuration.design
        available: [session.canShutdown, session.canLock, session.canReboot]
        onActivated: index => {
            if (index === 0 && session.canShutdown) session.requestShutdown(Workspace.SessionManagement.ForcePrompt)
            if (index === 1 && session.canLock) session.lock()
            if (index === 2 && session.canReboot) session.requestReboot(Workspace.SessionManagement.ForcePrompt)
        }
    }
}
