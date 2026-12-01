"""Place the lighting on Plasma's existing wallpaper item."""
import json
from pathlib import Path

from runtime import atomic

HERE = Path(__file__).resolve().parent
VIEWS = Path("contents/views")


def configure_daylight(package, stock, style):
    source = stock / VIEWS / "Desktop.qml"
    if not source.is_file():
        return False
    desktop = source.read_text()
    anchor = "    property QtObject widgetExplorer\n"
    if desktop.count(anchor) != 1:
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
    atomic(views / "DayDetails.js", (HERE / "daylight/DayDetails.js").read_text())
    atomic(views / "DeskDaylight.qml", (HERE / "daylight/Daylight.qml").read_text())
    atomic(views / "DeskWallpaperReady.qml", (HERE / "daylight/WallpaperReady.qml").read_text())
    atomic(views / "Desktop.qml", desktop.replace(anchor, anchor + layer, 1))
    return True
