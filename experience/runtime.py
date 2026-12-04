"""Activate the two application choices that are outside normal desktop snapshots."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SHARE = Path(os.getenv("XDG_DATA_HOME") or Path.home()/".local/share")
CONFIG = Path(os.getenv("XDG_CONFIG_HOME") or Path.home()/".config")
STATE = SHARE / "desk-themes/.experience"
MARKER = "desk-experience"
KEYS = (("konsolerc", "Desktop Entry", "DefaultProfile"), ("kdeglobals", "Sounds", "Theme"),
        ("dolphinrc", "IconsMode", "IconSize"), ("dolphinrc", "IconsMode", "PreviewSize"),
        ("dolphinrc", "IconsMode", "CompactSpacing"))
DOLPHIN = {
    "glass": (48, 80, True), "tide": (64, 96, False), "oasis": (64, 80, True),
    "fuji": (48, 96, False), "night": (48, 64, True), "forest": (48, 80, False),
    "ascii": (32, 64, True), "yuno": (48, 64, False), "drow": (48, 88, False), "miku": (40, 72, True),
    "frieren": (48, 80, True), "darkfantasy": (40, 96, False),
}


def atomic(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", dir=path.parent, delete=False) as f:
        f.write(value)
    Path(f.name).replace(path)


def local_value(file, group, key):
    path = CONFIG / file
    inside = False
    for line in path.read_text().splitlines() if path.exists() else ():
        if line.startswith("["):
            inside = line == "[" + group + "]"
        elif inside and line.startswith(key + "="):
            return line[len(key)+1:]
    return None


def activate(source):
    marker = source / MARKER
    key = marker.read_text().strip() if marker.exists() else ""
    saved = STATE / "before.json"
    if key not in DOLPHIN and not saved.exists():
        return
    if key in DOLPHIN and not saved.exists():
        atomic(saved, json.dumps([local_value(*args) for args in KEYS]))
    if key in DOLPHIN:
        size, preview, compact = DOLPHIN[key]
        values = ["desk-" + key + ".profile", "desk-" + key, str(size), str(preview), str(compact).lower()]
    else:
        values = json.loads(saved.read_text())
    for (file, group, setting), value in zip(KEYS, values):
        if local_value(file, group, setting) == value:
            continue
        cmd = ["kwriteconfig6", "--notify", "--file", str(CONFIG/file), "--group", group, "--key", setting]
        subprocess.run(cmd + (["--delete"] if value is None else [value]), check=True)
    if key in DOLPHIN:
        atomic(STATE/"active", key+"\n")
    else:
        (STATE/"active").unlink(missing_ok=True)
        saved.unlink()


def refresh_effects():
    # KWin's general reconfigure call reloads settings but can leave the previous
    # effect loaded. Apply the same load/unload sequence as its Effects panel.
    if not shutil.which("busctl") or not os.getenv("DBUS_SESSION_BUS_ADDRESS"):
        return
    endpoint = ["busctl", "--user", "call", "org.kde.KWin", "/Effects", "org.kde.kwin.Effects"]
    enabled = {}
    for name, default in (("fade","false"), ("scale","true"), ("wobblywindows","false"),
                          ("desk-notifications","false"), ("slidingnotifications","true")):
        value = subprocess.check_output(["kreadconfig6", "--file", "kwinrc", "--group", "Plugins",
                                        "--key", name+"Enabled", "--default", default],text=True)
        enabled[name] = value.strip().lower() == "true"
    for name in sorted(enabled, key=enabled.get):
        loaded = subprocess.run(endpoint + ["isEffectLoaded","s",name],capture_output=True,text=True)
        if loaded.returncode:
            return
        present = loaded.stdout.strip() == "b true"
        if present != enabled[name]:
            method = "loadEffect" if enabled[name] else "unloadEffect"
            subprocess.run(endpoint + [method,"s",name], stdout=subprocess.DEVNULL,check=True)
        if enabled[name]:
            subprocess.run(endpoint + ["reconfigureEffect","s",name],check=True)


if __name__ == "__main__":
    if sys.argv[1:] == ["--refresh-effects"]:
        refresh_effects()
    else:
        activate(Path(sys.argv[1]))
