"""Add live weather to saved desktops and to the active Plasma shell."""
import argparse
from pathlib import Path
import re
import runpy
import shutil
from tempfile import TemporaryDirectory

from desktop_daylight import configure_weather, VIEWS, WEATHER_PATTERN
from lockscene import SHELL
from runtime import atomic
from styles import STYLES

HERE = Path(__file__).resolve().parent


def design_for(name):
    return STYLES[name].key if name in STYLES else "plain"


def remove_weather(package):
    views = package / VIEWS
    desktop = views / "Desktop.qml"
    if not desktop.is_file() or any(path.is_symlink() for path in (package, package / "contents", views, desktop)):
        return
    updated, count = re.subn(WEATHER_PATTERN, "", desktop.read_text())
    if count:
        atomic(desktop, updated)
        (views / "DeskWeather.qml").unlink(missing_ok=True)
        (views / "WeatherArt.js").unlink(missing_ok=True)


def add_weather(package, stock, design):
    if not package.exists():
        package.parent.mkdir(parents=True, exist_ok=True)
        shutil.copytree(stock, package)
    for path in (package, package / "contents", package / VIEWS):
        if not path.is_symlink():
            continue
        # Older themes can link their views directly to the system shell.
        with TemporaryDirectory(dir=path.parent) as temp:
            local = Path(temp) / path.name
            shutil.copytree(path, local, symlinks=True)
            source = path.readlink()
            path.unlink()
            try:
                local.rename(path)
            except OSError:
                path.symlink_to(source, target_is_directory=True)
                raise
    if not configure_weather(package, stock, design):
        raise RuntimeError(f"Unrecognized Plasma Desktop.qml in {package}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--theme", action="append", help="update only the named theme; repeatable")
    args = parser.parse_args()
    desk = runpy.run_path(str(HERE.parent / "desk"))
    share = desk["SHARE"]
    stock = next(base / SHELL for base in desk["data_dirs"]()
                 if base != share and (base / SHELL / VIEWS / "Desktop.qml").is_file())
    with desk["locked"]():
        installed = desk["themes"]()
        targets = args.theme or installed
        unknown = set(targets).difference(installed)
        if unknown:
            parser.error("Unknown theme: " + ", ".join(sorted(unknown)))
        excluded = {name for name in targets if desk["theme_group"](name).casefold() == "joke"}
        for name in targets:
            theme = desk["theme_dir"](name)
            package = theme / "share" / SHELL
            if name in excluded:
                remove_weather(package)
                continue
            add_weather(package, stock, design_for(name))
            absent = theme / "config" / desk["ABSENT_DATA"]
            if absent.is_file():
                lines = absent.read_text().splitlines(keepends=True)
                updated = "".join(line for line in lines if line.strip() != str(SHELL))
                if updated != "".join(lines):
                    atomic(absent, updated)
        active = desk["current"]()
        if active in targets:
            if active in excluded:
                remove_weather(share / SHELL)
            else:
                add_weather(share / SHELL, stock, design_for(active))
    print("Weather:", ", ".join(name for name in targets if name not in excluded))
    if excluded:
        print("Excluded (Joke):", ", ".join(sorted(excluded)))


if __name__ == "__main__":
    main()
