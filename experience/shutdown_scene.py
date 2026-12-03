"""Play a themed scene between Plasma's confirmation and the native action."""
import json
from pathlib import Path

from runtime import atomic

LOGOUT = Path("contents/logout")
HERE = Path(__file__).with_name("shutdown")
ACTIONS = ("haltRequested", "haltUpdateRequested", "rebootRequested", "rebootUpdateRequested")


def logout_qml(source, style):
    palette = dict(design=style.key, ground=style.ground, panel=style.panel,
                   light=style.light, second=style.second)
    changes = {
        'import "controlsowner.js" as ControlsOwner': (
            'import "controlsowner.js" as ControlsOwner\n'
            'import "ShutdownState.js" as ShutdownSceneState'
        ),
        '    Component.onCompleted: ensureControlsExist()': f'''    readonly property bool deskShuttingDown: deskShutdown.started
    onDeskShuttingDownChanged: if (deskShuttingDown) countDownTimer.stop()

    function animatePowerAction(action) {{
        ShutdownSceneState.start(action)
    }}

    function holdBlack(action) {{
        deskShutdown.holdBlack(action)
    }}

    Component.onCompleted: {{
        ensureControlsExist()
        ShutdownSceneState.attach(deskShutdown)
    }}
    Component.onDestruction: ShutdownSceneState.detach(deskShutdown)

    ShutdownScene {{
        id: deskShutdown
        anchors.fill: parent
        renderColors: ({json.dumps(palette)})
        onFinished: ShutdownSceneState.complete(root)
        onProceed: action => root[action]()
    }}''',
        '    HoverHandler {': '    HoverHandler {\n        enabled: !root.deskShuttingDown',
        '    QQC2.Action {': '    QQC2.Action {\n        enabled: !root.deskShuttingDown',
        '    MouseArea {': '    MouseArea {\n        enabled: !root.deskShuttingDown',
        '            return () => softwareUpdatePending ? haltUpdateRequested() : haltRequested();': (
            '            return () => animatePowerAction(softwareUpdatePending ? "haltUpdateRequested" : "haltRequested");'
        ),
        '            return () => softwareUpdatePending ? rebootUpdateRequested() : rebootRequested();': (
            '            return () => animatePowerAction(softwareUpdatePending ? "rebootUpdateRequested" : "rebootRequested");'
        ),
    }
    for old, new in changes.items():
        if source.count(old) != 1:
            return None
        source = source.replace(old, new)
    return source


def configure_shutdown(package, stock, style):
    source, controls = stock / LOGOUT / "Logout.qml", stock / LOGOUT / "LogoutControls.qml"
    if not source.is_file() or not controls.is_file():
        return False
    root = logout_qml(source.read_text(), style)
    buttons = controls.read_text()
    anchor = "    readonly property Item hostRoot: parent\n"
    if root is None or buttons.count(anchor) != 1:
        return False
    buttons = buttons.replace(anchor, anchor + "    enabled: hostRoot !== null && !hostRoot.deskShuttingDown\n")
    for action in ACTIONS:
        call = f"controls.hostRoot.{action}();"
        if call not in buttons:
            return False
        buttons = buttons.replace(call, f'controls.hostRoot.animatePowerAction("{action}");')
    target = package / LOGOUT
    for file in ("ShutdownArt.js", "ShutdownScene.qml", "ShutdownState.js", "Blackout.qml", "blackout.py"):
        atomic(target / file, (HERE / file).read_text())
    atomic(target / controls.name, buttons)
    atomic(target / source.name, root)
    return True
