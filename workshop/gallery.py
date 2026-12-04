"""Connect the Workshop Wallpaper Bridge library to per-screen Plasma wallpapers."""

import json
import os
from pathlib import Path
import runpy
import subprocess
import sys

from gi.repository import Gio, GLib
from PySide6.QtCore import QTimer, QUrl
from PySide6.QtWidgets import QApplication, QFileDialog, QMessageBox, QPushButton

from workshop_wallpaper_bridge import app as bridge


DESK = Path.home() / ".local/bin/desk"
HERE = Path(__file__).parent
manager = runpy.run_path(str(DESK))
PLASMA = "org.kde.plasmashell"
OBJECT = "/PlasmaShell"
INTERFACE = "org.kde.PlasmaShell"
VIDEO = "luisbocanegra.smart.video.wallpaper.reborn"
WEB = "local.desk.workshop"
IMAGES = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".svg", ".bmp", ".gif"}


def wallpaper(bus, screen):
    reply = bus.call_sync(PLASMA, OBJECT, INTERFACE, "wallpaper", GLib.Variant("(u)", (screen,)),
                          GLib.VariantType.new("(a{sv})"), Gio.DBusCallFlags.NONE, 1500)
    return reply.unpack()[0]


def set_wallpaper(bus, screen, settings):
    plugin = settings["wallpaperPlugin"]
    types = {str: "s", bool: "b", int: "i", float: "d"}
    arguments = {key: GLib.Variant(types[type(value)], value)
                 for key, value in settings.items()
                 if key != "wallpaperPlugin" and not key.endswith("Default") and type(value) in types}
    arguments.update({key: GLib.Variant("as", value) for key, value in settings.items()
                      if not key.endswith("Default") and isinstance(value, list) and all(isinstance(item, str) for item in value)})
    bus.call_sync(PLASMA, OBJECT, INTERFACE, "setWallpaper", GLib.Variant("(sa{sv}u)", (plugin, arguments, screen)),
                  None, Gio.DBusCallFlags.NONE, 3000)


def media_config(path, kind, properties):
    url = QUrl.fromLocalFile(str(path)).toString()
    if kind == "video":
        videos = [{"filename": url, "enabled": True, "loop": True}]
        return {"wallpaperPlugin": VIDEO, "VideoUrls": json.dumps(videos), "MuteMode": 5,
                "ResumeLastVideo": False, "PauseMode": 0, "FillMode": 2}
    if kind == "web":
        return {"wallpaperPlugin": WEB, "Url": url, "Fps": int(properties.get("fps", 30)), "Audio": False}
    return {"wallpaperPlugin": "org.kde.image", "Image": url, "FillMode": 2}


def active_monitors():
    outputs = manager["enabled_outputs"]()
    main = manager["placement"](manager["theme_main"]())[0]
    return [{"screen": i, "label": f"{item['name']} · {'Главный' if i == main else 'Дополнительный'}",
             "connector": item["name"], "secondary": i != main, "source": ""}
            for i, item in enumerate(outputs)]


def visible_source(settings):
    plugin = settings.get("wallpaperPlugin", "")
    if plugin == VIDEO:
        videos = json.loads(settings.get("VideoUrls") or "[]")
        url = videos[0]["filename"] if len(videos) == 1 else ""
    else:
        url = settings.get("Url" if plugin == WEB else "Image", "")
    return plugin, QUrl(url).toLocalFile()


bridge.detect_monitors = active_monitors


class Gallery(bridge.WallpaperChooserWindow):
    def __init__(self):
        self.bus = Gio.bus_get_sync(Gio.BusType.SESSION)
        self.temporary = None
        self.previewing = False
        self.scene_player = None
        super().__init__()
        self.setWindowTitle("Обои Workshop")
        self.resize(1320, 850)
        names = {"Open Preview": "Смотреть на мониторе", "Apply": "Поставить", "Apply Selected": "Поставить",
                 "Refresh": "Обновить",
                 "Select Steam Library": "Папка Steam", "Open Workshop Page": "Страница Workshop"}
        for button in self.findChildren(QPushButton):
            if button.text() in names:
                button.setText(names[button.text()])
        close_preview = QPushButton("Вернуть обои")
        close_preview.clicked.connect(self.restore_preview)
        self.statusBar().addPermanentWidget(close_preview)
        file_button = QPushButton("Поставить файл…")
        file_button.clicked.connect(self.apply_file)
        self.statusBar().addPermanentWidget(file_button)

    def populate_monitor_combo(self):
        previous = self.monitor_combo.currentData()
        self.monitor_combo.clear()
        default = next((item["connector"] for item in self.monitors if item["secondary"]), None)
        for monitor in self.monitors:
            self.monitor_combo.addItem(monitor["label"], monitor["connector"])
        index = self.monitor_combo.findData(previous)
        if index < 0:
            index = self.monitor_combo.findData(default)
        self.monitor_combo.setCurrentIndex(max(0, index))

    def selected_screen(self):
        connector = self.monitor_combo.currentData()
        match = next((item for item in active_monitors() if item["connector"] == connector), None)
        if match is None:
            raise RuntimeError("Выбранный монитор сейчас выключен. Нажми «Обновить».")
        return match

    def apply_wallpaper(self, item, _target_screen, properties):
        url, separator, kind = item.apply_url.rpartition("+")
        path = Path(QUrl(url).toLocalFile())
        if not separator or kind not in {"video", "web", "image"} or not path.is_file():
            QMessageBox.information(self, "Обои Workshop", "Этот формат нельзя поставить на рабочий стол Plasma.")
            return False
        return self.put(media_config(path, kind, properties))

    def put(self, settings):
        try:
            with manager["locked"]():
                monitor = self.selected_screen()
                screen = monitor["screen"]
                theme = manager["current"]()
                if self.previewing:
                    original = wallpaper(self.bus, screen)
                    if not original.get("wallpaperPlugin"):
                        raise RuntimeError("Plasma ещё загружает рабочий стол. Попробуй снова.")
                set_wallpaper(self.bus, screen, settings)
                if self.previewing:
                    self.temporary = (theme, monitor["connector"], original, settings)
                elif theme == "Universal":
                    manager["panel_pins"]().capture(manager["ROOT"])
                    manager["snapshot"](manager["theme_dir"](theme))
                    manager["gc_assets"]()
                    self.statusBar().showMessage("Обои сохранены в теме Universal", 4500)
            return True
        except (GLib.Error, OSError, RuntimeError) as error:
            QMessageBox.warning(self, "Обои Workshop", str(error))
            return False

    def apply_file(self):
        file, _ = QFileDialog.getOpenFileName(self, "Поставить файл на выбранный монитор",
                                             str(Path.home()), "Обои (*.jpg *.jpeg *.png *.webp *.avif *.svg *.gif *.mp4 *.mkv *.webm *.mov)")
        if file:
            self.restore_preview()
            path = Path(file)
            self.put(media_config(path, "image" if path.suffix.lower() in IMAGES else "video", {}))

    def apply_selected(self):
        self.restore_preview()
        super().apply_selected()

    def open_preview_dialog(self):
        if not self.current_item_id:
            return
        self.restore_preview()
        item = self.items[self.current_item_id]
        if item.wallpaper_type == "scene" and item.raw_dir and self.preview_scene(item):
            return
        self.preview_plasma()

    def preview_plasma(self):
        self.previewing = True
        try:
            super().apply_selected()
        finally:
            self.previewing = False
        if self.temporary:
            self.statusBar().showMessage("Предпросмотр. Нажми «Вернуть обои», «Поставить» или закрой окно.")

    def preview_scene(self, item):
        engine = HERE / "engine/linux-wallpaperengine"
        if not engine.is_file() or self.steam_library_root is None or not os.environ.get("DISPLAY"):
            return False
        assets = self.steam_library_root / "steamapps/common/wallpaper_engine/assets"
        if not assets.is_dir():
            return False
        try:
            monitor = self.selected_screen()
            screen = next(output for output in QApplication.screens() if output.name() == monitor["connector"])
        except (RuntimeError, StopIteration):
            return False
        rect = screen.geometry()
        region = f"{rect.x()}x{rect.y()}x{rect.width()}x{rect.height()}"
        launch_env = dict(os.environ, XDG_SESSION_TYPE="x11")
        launch_env.pop("WAYLAND_DISPLAY", None)
        command = [str(engine), "--assets-dir", str(assets), "--window", region,
                   "--window-normal", "--silent", "--fps", "30", str(item.raw_dir)]
        try:
            player = subprocess.Popen(command, env=launch_env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except OSError:
            return False
        self.scene_player = player
        QTimer.singleShot(1800, self, lambda: self.check_scene(player, item.workshop_id))
        self.statusBar().showMessage("Просмотр сцены. Нажми «Вернуть обои» или закрой окно.")
        return True

    def check_scene(self, player, workshop_id):
        if self.scene_player is player and player.poll() not in (0, None):
            self.scene_player = None
            if self.current_item_id == workshop_id:
                self.preview_plasma()

    def restore_preview(self):
        if self.scene_player is not None:
            if self.scene_player.poll() is None:
                self.scene_player.terminate()
            self.scene_player = None
        if self.temporary is None:
            return
        theme, connector, original, shown = self.temporary
        self.temporary = None
        try:
            with manager["locked"]():
                if manager["current"]() != theme:
                    return
                screen = next((item["screen"] for item in active_monitors() if item["connector"] == connector), None)
                if screen is not None and visible_source(wallpaper(self.bus, screen)) == visible_source(shown):
                    set_wallpaper(self.bus, screen, original)
        except GLib.Error as error:
            self.statusBar().showMessage(str(error), 5000)

    def closeEvent(self, event):
        self.restore_preview()
        super().closeEvent(event)


if __name__ == "__main__":
    app = QApplication(sys.argv)
    app.setDesktopFileName("local.desk.workshop-gallery")
    window = Gallery()
    window.show()
    sys.exit(app.exec())
