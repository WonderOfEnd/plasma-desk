#!/usr/bin/python3
"""A temporary, input-transparent Wayland layer below application windows."""
import os
from pathlib import Path
import sys

from PySide6.QtCore import ClassInfo, QObject, QSocketNotifier, QTimer, QUrl, Slot
from PySide6.QtDBus import QDBusConnection
from PySide6.QtGui import QColor, QGuiApplication
from PySide6.QtQml import QQmlComponent, QQmlEngine
from PySide6.QtQuick import QQuickWindow

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from styles import STYLES

SERVICE = "local.desk.ThemeTransition"


def look_for(key):
    style = next((style for style in STYLES.values() if style.key == key), None)
    if style is None:
        return {"design": "plain", "ground": QColor("#171b22"), "panel": QColor("#27313b"),
                "light": QColor("#bcc6d4"), "secondary": QColor("#a5b4c6")}
    return {"design": style.key, "ground": QColor(style.ground), "panel": QColor(style.panel),
            "light": QColor(style.light), "secondary": QColor(style.second)}


@ClassInfo(**{"D-Bus Interface": SERVICE})
class WallpaperGate(QObject):
    def __init__(self, bridge):
        super().__init__(bridge)
        self.bridge = bridge

    @Slot(str, str)
    def wallpaperReady(self, output, design):
        self.bridge.wallpaper_ready(output, design)


class Bridge(QObject):
    def __init__(self, app, outgoing, incoming, wait_for_wallpaper):
        super().__init__()
        self.app = app
        self.windows = []
        self.pending_cover = 0
        self.pending_reveal = 0
        self.releasing = False
        self.wait_for_wallpaper = wait_for_wallpaper
        self.incoming_design = incoming["design"]
        self.outputs = {screen.name() for screen in app.screens()}
        self.ready_outputs = set()
        self.bus = QDBusConnection.sessionBus()
        self.gate = WallpaperGate(self)
        self.advertised = False
        self.engine = QQmlEngine()
        self.component = QQmlComponent(self.engine, QUrl.fromLocalFile(str(HERE / "Transition.qml")))
        if self.component.isError():
            raise RuntimeError(self.component.errorString())
        for screen in app.screens():
            window = self.component.createWithInitialProperties({
                "controller": self, "targetScreen": screen,
                "outgoing": outgoing, "incoming": incoming,
            })
            if window is None:
                raise RuntimeError(self.component.errorString())
            self.windows.append(window)
        self.pending_cover = len(self.windows)
        self.end_pipe = QSocketNotifier(sys.stdin.fileno(), QSocketNotifier.Type.Read, self)
        self.end_pipe.activated.connect(self.request_release)
        app.screenRemoved.connect(lambda _: self.release())
        QTimer.singleShot(13000, self.release)
        for window in self.windows:
            window.show()

    @Slot()
    def covered(self):
        self.pending_cover -= 1
        if not self.pending_cover and not self.releasing:
            # Give both surfaces a frame at full coverage before replacing Plasma.
            QTimer.singleShot(55, self.announce)

    def announce(self):
        if not self.releasing:
            print("ready", flush=True)

    @Slot()
    def request_release(self):
        self.end_pipe.setEnabled(False)
        if self.releasing:
            return
        if (self.wait_for_wallpaper and self.outputs
                and self.bus.registerObject("/Transition", self.gate, QDBusConnection.ExportAllSlots)
                and self.bus.registerService(SERVICE)):
            self.advertised = True
            QTimer.singleShot(3900, self.release)
        else:
            self.release()

    def wallpaper_ready(self, output, design):
        if not self.advertised or design != self.incoming_design or output not in self.outputs:
            return
        self.ready_outputs.add(output)
        if self.outputs <= self.ready_outputs:
            self.release()

    @Slot()
    def release(self):
        if self.releasing:
            return
        self.releasing = True
        self.end_pipe.setEnabled(False)
        if self.advertised:
            self.advertised = False
            self.bus.unregisterService(SERVICE)
            self.bus.unregisterObject("/Transition")
        self.pending_reveal = len(self.windows)
        for window in self.windows:
            window.depart()
        QTimer.singleShot(1000, self.app.quit)

    @Slot()
    def revealed(self):
        self.pending_reveal -= 1
        if not self.pending_reveal:
            self.app.quit()


def main():
    keys = [arg for arg in sys.argv[1:] if arg != "--wait-wallpaper"]
    outgoing, incoming = look_for(keys[0]), look_for(keys[-1])
    QQuickWindow.setDefaultAlphaBuffer(True)
    app = QGuiApplication([sys.argv[0]])
    app.setQuitOnLastWindowClosed(False)
    bridge = Bridge(app, outgoing, incoming, "--wait-wallpaper" in sys.argv)
    return app.exec()


if __name__ == "__main__":
    sys.exit(main())
