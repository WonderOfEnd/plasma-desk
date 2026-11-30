"""Add ambient animation as a passive child of the distribution's lock screen."""
import json
import shutil
from pathlib import Path

SHELL = Path("plasma/shells/org.kde.plasma.desktop")
LOCK = Path("contents/lockscreen")


def configure_shell(share, theme, system, style, live=False):
    package = (share if live else theme/"share") / SHELL
    native = system / LOCK
    if not (native/"LockScreen.qml").exists():
        raise RuntimeError(f"Missing stock lock screen: {native}")
    entry = package/LOCK/"LockScreen.qml"
    if entry.exists() and "desk-lock-scene" not in entry.read_text():
        raise RuntimeError(f"Existing custom lock screen in {package}")
    # KPackage rejects external symlinks for shell components. Keep a complete
    # local package while delegating authentication to the distribution at runtime.
    for source in system.rglob("*"):
        relative = source.relative_to(system)
        if relative == LOCK/"LockScreen.qml":
            continue
        target = package / relative
        if target.is_symlink():
            target.unlink()
        if source.is_dir():
            target.mkdir(parents=True, exist_ok=True)
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
    shutil.copy2(Path(__file__).with_name("LockScene.qml"),package/LOCK/"DeskScene.qml")
    entry.write_text(f'''// desk-lock-scene
import QtQuick
import "{native.as_uri()}" as Distribution
Distribution.LockScreen {{
    DeskScene {{
        anchors.fill: parent
        design: {json.dumps(style.key)}
        accent: "{style.light}"
        secondary: "{style.second}"
    }}
}}
''')
    if not live:
        absent = theme/"config/.absent-data"
        if absent.is_file():
            absent.write_text(''.join(line for line in absent.read_text().splitlines(True) if line.strip()!=str(SHELL)))
