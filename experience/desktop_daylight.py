"""Place the lighting and weather on Plasma's existing wallpaper item."""
import json
from pathlib import Path
import re

from runtime import atomic

HERE = Path(__file__).resolve().parent
VIEWS = Path("contents/views")
DESKTOP_ANCHOR = "    property QtObject widgetExplorer\n"
WEATHER_PATTERN = r"\n    // desk-weather begin\n[\s\S]*?    // desk-weather end\n"


def configure_weather(package, stock, design):
    views = package / VIEWS
    desktop_qml = views / "Desktop.qml"
    source = desktop_qml if desktop_qml.is_file() else stock / VIEWS / "Desktop.qml"
    if not source.is_file():
        return False
    desktop = re.sub(WEATHER_PATTERN, "", source.read_text())
    if desktop.count(DESKTOP_ANCHOR) != 1:
        return False

    phase = "period: deskLighting.period" if "id: deskLighting" in desktop else ""
    layer = f"""
    // desk-weather begin
    DeskWeather {{
        parent: root.containment?.wallpaper ?? root
        anchors.fill: parent
        visible: root.containment?.wallpaper !== undefined && root.containment?.wallpaper !== null
        z: 10001
        design: {json.dumps(design)}
        {phase}
        animate: {{
            const wallpaper = root.containment?.wallpaper
            const plugin = root.containment?.plasmoid?.wallpaperPlugin
            if (plugin === "local.web.wallpaper" || plugin === "local.desk.workshop")
                return wallpaper?.paused === false
            if (plugin === "luisbocanegra.smart.video.wallpaper.reborn")
                return wallpaper?.playing === true
            return true
        }}
    }}
    // desk-weather end
"""
    atomic(views / "DeskWeather.qml", (HERE / "daylight/Weather.qml").read_text())
    atomic(views / "WeatherArt.js", (HERE / "daylight/WeatherArt.js").read_text())
    if not (views / "DayArt.js").exists():
        atomic(views / "DayArt.js", (HERE / "daylight/DayArt.js").read_text())
    if "id: deskLighting" in desktop:
        atomic(views / "DayDetails.js", (HERE / "daylight/DayDetails.js").read_text())
    atomic(desktop_qml, desktop.replace(DESKTOP_ANCHOR, DESKTOP_ANCHOR + layer, 1))
    return True


def configure_daylight(package, stock, style):
    source = stock / VIEWS / "Desktop.qml"
    if not source.is_file():
        return False
    desktop = source.read_text()
    if desktop.count(DESKTOP_ANCHOR) != 1:
        return False
    layer = f"""
    DeskDaylight {{
        id: deskLighting
        parent: root.containment?.wallpaper ?? root
        anchors.fill: parent
        visible: root.containment?.wallpaper !== undefined && root.containment?.wallpaper !== null
        z: 10000
        animated: {{
            const wallpaper = root.containment?.wallpaper
            const plugin = root.containment?.plasmoid?.wallpaperPlugin
            if (plugin === "local.web.wallpaper")
                return wallpaper?.paused === false
            return plugin === "luisbocanegra.smart.video.wallpaper.reborn" && wallpaper?.playing === true
        }}
        design: {json.dumps(style.key)}
    }}

    Loader {{
        source: "DeskWallpaperReady.qml"
        onLoaded: {{
            item.wallpaper = Qt.binding(() => root.containment?.wallpaper ?? null)
            item.pluginName = Qt.binding(() => root.containment?.plasmoid?.wallpaperPlugin ?? "")
            item.outputName = Qt.binding(() => desktop.screenToFollow?.name ?? "")
            item.design = deskLighting.design
        }}
    }}
"""
    views = package / VIEWS
    atomic(views / "DayArt.js", (HERE / "daylight/DayArt.js").read_text())
    atomic(views / "DeskDaylight.qml", (HERE / "daylight/Daylight.qml").read_text())
    atomic(views / "DeskWallpaperReady.qml", (HERE / "daylight/WallpaperReady.qml").read_text())
    atomic(views / "Desktop.qml", desktop.replace(DESKTOP_ANCHOR, DESKTOP_ANCHOR + layer, 1))
    return configure_weather(package, stock, style.key)
