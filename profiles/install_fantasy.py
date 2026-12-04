"""Build the two fantasy profiles from the shared Miku desktop layout and local artwork."""

import argparse
import json
from pathlib import Path
import re
import runpy
import shutil
import sys
from tempfile import TemporaryDirectory

from desktop import transform

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "experience"))
from assets import rgb, svg
from install import edit, install
from styles import STYLES

SOURCES = {
    "Frieren": ("frieren", "FrierenSilver", "companion-frieren-pass.png"),
    "Dark Fantasy": ("dark-fantasy", "DarkFantasyBronze", "companion-dark-fantasy-arch.png"),
}
VIDEO = "luisbocanegra.smart.video.wallpaper.reborn"
IMAGE = "org.kde.image"


def replace_wallpapers(desk, text, video, still):
    groups = desk["parse_ini"](text)
    screens = {}
    for group, lines in groups:
        if re.fullmatch(r"Containments\]\[\d+", group) and "formfactor=0" in lines:
            if any(line.startswith("plugin=org.kde.plasma.folder") for line in lines):
                screens[group] = VIDEO if "lastScreen=0" in lines else IMAGE
    if set(screens.values()) != {VIDEO, IMAGE}:
        raise ValueError("The base theme must have two desktop containments")

    result = []
    for group, lines in groups:
        if group in screens:
            lines = [line for line in lines if desk["key_of"](line) != "wallpaperplugin"]
            lines.append("wallpaperplugin=" + screens[group])
        parent, marker, _ = group.partition("][Wallpaper][")
        if not marker or parent not in screens:
            result.append((group, lines))
    urls = json.dumps([{"filename": video.as_uri(), "enabled": True, "loop": True}])
    for group, plugin in screens.items():
        settings = ["Image=" + still.as_uri(), "FillMode=2"] if plugin == IMAGE else [
            "VideoUrls=" + urls, "FillMode=2", "MuteMode=5", "PauseMode=0", "CheckWindowsActiveScreen=true",
            "ResumeLastVideo=false", "BlurMode=5",
        ]
        result.append((f"{group}][Wallpaper][{plugin}][General", settings))
    return desk["dump_ini"](result)


def build_theme(desk, base, destination, name, assets):
    slug, scheme, companion = SOURCES[name]
    still, video = assets / slug / companion, assets / slug / (slug + "-workshop.mp4")
    for file in (still, video):
        if not file.is_file() or file.stat().st_size == 0:
            raise FileNotFoundError(file)
    configuration = destination / "config"
    shutil.copytree(base / "config", configuration)
    monitor = base / "main-output"
    if monitor.is_file():
        shutil.copy2(monitor, destination / monitor.name)
    style = STYLES[name]
    (destination / "desk-group.txt").write_text("Main\n")
    (destination / "furina-spaces.json").write_text(json.dumps({"skin": style.key}) + "\n")
    (destination / "icon.svg").write_text(svg(f'<path d="{style.motif}" fill="none" stroke="{style.ink}" stroke-width="2.6" stroke-linejoin="round"/>'))
    kde = configuration / "kdeglobals.part"
    kept = [(name, lines) for name, lines in desk["parse_ini"](kde.read_text()) if not name.startswith("Colors:")]
    palette = (REPO / "profiles" / (scheme + ".colors")).read_text()
    new = [(name, lines) for name, lines in desk["parse_ini"](palette) if name.startswith("Colors:")]
    kde.write_text(desk["dump_ini"](kept + new))
    edit(kde, "General", {"ColorScheme": scheme, "ColorSchemeHash": "", "AccentColor": ",".join(map(str, rgb(style.light)))})
    edit(kde, "Icons", {"Theme": "breeze-dark"})
    edit(configuration / "kdedefaults/kdeglobals", "General", {"ColorScheme": scheme})
    edit(configuration / "plasmarc", "Theme", {"name": "breeze-dark"})
    edit(configuration / "plasmarc", "Wallpapers", {"usersWallpapers": str(still)})
    lock = configuration / "kscreenlockerrc.part"
    lock.write_text(f"[Greeter][Wallpaper][{IMAGE}][General]\nImage={still.as_uri()}\nFillMode=2\n")
    plasma = configuration / desk["PLASMA_RC"]
    plasma.write_text(replace_wallpapers(desk, transform(plasma.read_text(), name), video, still))
    desk["prepare_cursor"](destination, name)
    desk["collect_assets"](destination)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("wallpapers", type=Path, help="directory containing the two rendered wallpaper sets")
    parser.add_argument("--base", default="Miku Monitoring", help="existing theme with the standard two-monitor widget layout")
    args = parser.parse_args()
    desk = runpy.run_path(str(REPO / "desk"))
    base = desk["theme_dir"](args.base)
    root = desk["ROOT"]
    with desk["locked"](), TemporaryDirectory(dir=root, prefix=".fantasy-") as temporary:
        for name in SOURCES:
            target = root / name
            if target.exists():
                raise FileExistsError(target)
            build_theme(desk, base, Path(temporary) / name, name, args.wallpapers.resolve())
        published = []
        try:
            for name in SOURCES:
                target = root / name
                (Path(temporary) / name).rename(target)
                published.append(target)
            install(theme_names=SOURCES)
            for name in SOURCES:
                desk["make_preview"](name)
        except Exception:
            for target in published:
                shutil.rmtree(target)
            raise


if __name__ == "__main__":
    main()
