"""Keep the final black frame visible when the Plasma power prompt exits."""

import os
from pathlib import Path
import select
import shutil
import subprocess
import sys

HOLD_MS = 8000


def start():
    if not os.environ.get("WAYLAND_DISPLAY"):
        return 0

    env = dict(os.environ, QT_QPA_PLATFORM="wayland", QT_WAYLAND_SHELL_INTEGRATION="layer-shell")
    # The greeter owns the command that waits for readiness, while the layer
    # needs to survive the greeter and its executable data source.
    args = [sys.executable, "-I", __file__, "--layer"]
    if scope := shutil.which("systemd-run"):
        args = [scope, "--user", "--scope", "--quiet", "--collect", "-p", "RuntimeMaxSec=10s", *args]
    layer = subprocess.Popen(args, env=env,
                             start_new_session=True, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE)
    with layer.stdout:
        readable, _, _ = select.select([layer.stdout], [], [], 1.5)
        if readable and layer.stdout.readline() == b"ready\n":
            return 0
    layer.kill()
    layer.wait()
    return 1


def show_layer():
    from PySide6.QtCore import QTimer, Qt, QUrl
    from PySide6.QtGui import QGuiApplication
    from PySide6.QtQml import QQmlComponent, QQmlEngine

    app = QGuiApplication([sys.argv[0]])
    engine = QQmlEngine()
    component = QQmlComponent(engine, QUrl.fromLocalFile(str(Path(__file__).with_name("Blackout.qml"))))
    if component.isError():
        raise RuntimeError(component.errorString())
    windows = []
    for screen in app.screens():
        window = component.createWithInitialProperties({"output": screen})
        if window is None:
            raise RuntimeError(component.errorString())
        # A pointer-transparent Wayland layer would keep the cursor of the window behind it.
        window.setCursor(Qt.CursorShape.BlankCursor)
        windows.append(window)

    # Each output must present its first black frame before the greeter quits.
    pending = set(windows)
    lifetime = QTimer(app)
    lifetime.setSingleShot(True)
    lifetime.timeout.connect(app.quit)
    lifetime.start(HOLD_MS + 1500)

    def presented(window):
        if window in pending:
            pending.remove(window)
            if not pending:
                lifetime.start(HOLD_MS)
                print("ready", flush=True)

    if not windows:
        return 1
    for window in windows:
        window.frameSwapped.connect(lambda w=window: presented(w), Qt.ConnectionType.QueuedConnection)
        window.show()
    return app.exec()


if __name__ == "__main__":
    sys.exit(show_layer() if sys.argv[1:] == ["--layer"] else start())
