#!/bin/sh
# Installs desk for the current user (~/.local): the command, the panel switcher widget,
# its icon and a menu entry. Themes are never touched, also not by --uninstall.
set -eu

here=$(cd "$(dirname "$0")" && pwd)
bin="$HOME/.local/bin"
data="${XDG_DATA_HOME:-$HOME/.local/share}"
plasmoid="$data/plasma/plasmoids/local.desk.switcher"
icon="$data/icons/hicolor/scalable/apps/desk-themes-symbolic.svg"
menu="$data/applications/desk-themes.desktop"
unit="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user/desk-watch.service"

clock="$data/plasma/plasmoids/local.desk.timepieces"
weather="$data/plasma/plasmoids/local.desk.yandexweather"
session="$data/plasma/plasmoids/local.desk.session"
pins="$data/desk-panel-sync/pins.py"
pins_unit="$(dirname "$unit")/desk-panel-sync.service"
cursors="$data/plasma-desk/cursors.py"
gallery="$data/plasma-desk/workshop"
gallery_menu="$data/applications/local.desk.workshop-gallery.desktop"

if [ "${1:-}" = "--uninstall" ]; then
    systemctl --user disable --now desk-watch.service desk-panel-sync.service 2>/dev/null || true
    /usr/bin/python3 "$here/load-indicators/install.py" --uninstall
    rm -rf "$session" "$bin/desk" "$plasmoid" "$icon" "$menu" "$unit" "$clock" "$weather" "$pins" "$pins_unit" "$bin/desk-yandex-weather" "$cursors"
    rm -f "$gallery/gallery.py" "$gallery/launch" "$gallery_menu"
    echo "desk removed. Themes stay in $data/desk-themes"
    exit 0
fi

for cmd in python3 kreadconfig6 plasma-apply-colorscheme systemctl; do
    command -v "$cmd" >/dev/null || { echo "missing: $cmd (desk needs KDE Plasma 6)" >&2; exit 1; }
done
command -v kdialog >/dev/null || echo "note: install kdialog for the 'desk' picker window"
command -v ffmpeg >/dev/null || echo "note: install ffmpeg for theme previews in the panel switcher"
command -v kscreen-doctor >/dev/null || echo "note: install kscreen-doctor (kscreen) for desk swap / desk screens"

units="desk-watch.service"
if /usr/bin/python3 -I -c 'from PySide6 import QtCore, QtDBus' 2>/dev/null; then
    units="$units desk-panel-sync.service"
else
    echo "note: install PySide6 QtCore and QtDBus and rerun this installer for automatic panel pin sharing"
fi
install -Dm644 "$here/panel-sync/pins.py" "$pins"
install -Dm644 "$here/cursors.py" "$cursors"
install -Dm644 "$here/workshop/gallery.py" "$gallery/gallery.py"
install -Dm755 "$here/weather-fetch" "$bin/desk-yandex-weather"
/usr/bin/python3 "$here/load-indicators/install.py"
mkdir -p "$clock" "$weather" "$session"
cp -R "$here/session/." "$session/"
cp -R "$here/timepieces/." "$clock/"
cp -R "$here/weather/." "$weather/"
install -Dm755 "$here/desk" "$bin/desk"
rm -rf "$plasmoid"
mkdir -p "$(dirname "$plasmoid")"
cp -r "$here/plasmoid" "$plasmoid"
install -Dm644 "$here/icons/desk-themes-symbolic.svg" "$icon"
mkdir -p "$(dirname "$menu")"
sed "s|@BINDIR@|$bin|" "$here/desk-themes.desktop" > "$menu"
if [ -d "$gallery/vendor/workshop_wallpaper_bridge" ]; then
    install -Dm755 "$here/workshop/launch" "$gallery/launch"
    sed "s|@BINDIR@|$bin|" "$here/workshop/local.desk.workshop-gallery.desktop" > "$gallery_menu"
fi
# The watcher keeps a theme's main desktop on its monitor when monitors are turned on or off.
mkdir -p "$(dirname "$unit")"
sed "s|@BINDIR@|$bin|" "$here/desk-watch.service" > "$unit"
# Use the same XDG data directory as the desk command.
sed "s|@PINS@|$pins|g" "$here/panel-sync/desk-panel-sync.service" > "$pins_unit"
systemctl --user daemon-reload
systemctl --user enable $units >/dev/null 2>&1 || true
systemctl --user restart $units || echo "note: could not start all desktop watchers"

echo "desk installed: $bin/desk"
echo "Add the \"Desktop Themes\" widget to a panel; if it was already there, restart Plasma:"
echo "    systemctl --user restart plasma-plasmashell"
case ":$PATH:" in *":$bin:"*) ;; *) echo "note: $bin is not in PATH" ;; esac
