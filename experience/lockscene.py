"""Install ambient animation on the distribution's lock screen."""
import json
import shutil
import warnings
from pathlib import Path

from desktop_daylight import configure_daylight
from runtime import atomic
from shutdown_scene import configure_shutdown

SHELL = Path("plasma/shells/org.kde.plasma.desktop")
LOCK = Path("contents/lockscreen")


def greeter_ui(native, style):
    """Drive the artwork from the system greeter's own MouseArea."""
    path = native / "LockScreenUi.qml"
    if not path.is_file():
        return None
    source = path.read_text()
    changes = {
        "cursorShape: uiVisible ? Qt.ArrowCursor : Qt.BlankCursor": "cursorShape: Qt.ArrowCursor",
        "onPressed: uiVisible = true;": """onPressed: mouse => {
            uiVisible = true
            atmosphere.stir(Qt.point(mouse.x, mouse.y))
        }""",
        """onPositionChanged: {
            uiVisible = seenPositionChange;
            seenPositionChange = true;
        }""": """onPositionChanged: mouse => {
            // Qt can report an initial pointer position as the greeter opens.
            if (seenPositionChange || !launchAnimation.running) {
                uiVisible = true
                atmosphere.stir(Qt.point(mouse.x, mouse.y))
            }
            seenPositionChange = true
        }""",
        "        WallpaperFader {\n            anchors.fill: parent": """        WallpaperFader {
            anchors.fill: parent
            scale: 1 + atmosphere.cameraZoom
            transform: Translate {
                x: atmosphere.cameraZoom * (atmosphere.width / 2 - atmosphere.originX) * .32
                y: atmosphere.cameraZoom * (atmosphere.height / 2 - atmosphere.originY) * .32
            }""",
        "        DropShadow {\n            id: clockShadow": f"""        DeskScene {{
            id: atmosphere
            anchors.fill: parent
            design: {json.dumps(style.key)}
            accent: "{style.light}"
            secondary: "{style.second}"
        }}

        DropShadow {{
            id: clockShadow""",
    }
    for original, replacement in changes.items():
        if source.count(original) != 1:
            return None
        source = source.replace(original, replacement)
    return source


def configure_shell(share, theme, system, style, live=False):
    package = (share if live else theme/"share") / SHELL
    native = system / LOCK
    if not (native/"LockScreen.qml").exists():
        raise RuntimeError(f"Missing stock lock screen: {native}")
    entry = package/LOCK/"LockScreen.qml"
    if entry.exists() and "desk-lock-scene" not in entry.read_text():
        raise RuntimeError(f"Existing custom lock screen in {package}")
    ui = greeter_ui(native, style)
    patched = {LOCK / "LockScreen.qml"}
    if ui is not None:
        patched.add(LOCK / "LockScreenUi.qml")
    elif live:
        warnings.warn(f"Using the stock greeter from {native}: its input handlers have changed.")
    # KPackage rejects external symlinks for shell components.
    for source in system.rglob("*"):
        relative = source.relative_to(system)
        if relative in patched:
            continue
        target = package / relative
        if target.is_symlink():
            target.unlink()
        if source.is_dir():
            target.mkdir(parents=True, exist_ok=True)
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
    if ui is not None:
        atomic(package / LOCK / "LockMotion.js", Path(__file__).with_name("LockMotion.js").read_text())
        atomic(package / LOCK / "DeskScene.qml", Path(__file__).with_name("LockScene.qml").read_text())
        atomic(package / LOCK / "LockScreenUi.qml", ui)
    atomic(entry, "// desk-lock-scene\n" + (native / "LockScreen.qml").read_text())
    configure_daylight(package, system, style)
    if not configure_shutdown(package, system, style) and live:
        warnings.warn(f"Using the stock power prompt from {system}: its action handlers have changed.")
    if not live:
        absent = theme/"config/.absent-data"
        if absent.is_file():
            absent.write_text(''.join(line for line in absent.read_text().splitlines(True) if line.strip()!=str(SHELL)))
