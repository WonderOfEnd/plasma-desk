"""Give Desk themes different cursor colors with the same Breeze geometry."""

import colorsys
from hashlib import sha256
from pathlib import Path
import struct
import tempfile


BASE = "breeze_cursors"
PALETTES = {
    "ASCII Crystal": ("c9baef", "8e86c5"),
    "BlackGlass": ("e0e5e9", "98a8b7"),
    "Dark Fantasy": ("f0d7b1", "bc8a62"),
    "Drow Ranger": ("a8dcff", "538bc7"),
    "Frieren": ("e2efe9", "8cb3a8"),
    "Furina": ("9be9ef", "749adf"),
    "Miku Monitoring": ("8be4dd", "d88cbd"),
    "Mount Fuji": ("f1c0cc", "b390ca"),
    "Night of Russia": ("f2c08a", "b87e55"),
    "Sakura Oasis": ("ffb8cb", "a5c985"),
    "Universal": ("e7eadf", "9daf9f"),
    "Windows 11": ("c2e0fe", "7b9cd6"),
    "Windows XP": ("e0f0b2", "8ca35a"),
    "Winter Forest": ("bce2cc", "6daca3"),
    "Yuno": ("dce1f0", "ae9bb9"),
    "macOS": ("f1e5d7", "b2b4c9"),
}
ROLES = ("left_ptr", "pointing_hand", "text", "crosshair", "openhand", "closedhand", "help", "move")
IMAGE_TYPE = 0xfffd0002


def palette(name):
    if name in PALETTES:
        return tuple(bytes.fromhex(value) for value in PALETTES[name])
    digest = sha256(name.encode()).digest()
    hue = int.from_bytes(digest[:2], "big") / 65536
    colors = (colorsys.hsv_to_rgb(hue, .28 + digest[2] / 1600, .95),
              colorsys.hsv_to_rgb((hue + .15) % 1, .41, .80))
    return tuple(tuple(round(channel * 255) for channel in color) for color in colors)


def recolor(source, light, accent):
    data = bytearray(source)
    if data[:4] != b"Xcur":
        raise ValueError("Invalid Xcursor file")
    header, _, entries = struct.unpack_from("<3I", data, 4)
    for index in range(entries):
        kind, _, offset = struct.unpack_from("<3I", data, header + index * 12)
        if kind != IMAGE_TYPE:
            continue
        chunk, _, _, _, width, height, _, _, _ = struct.unpack_from("<9I", data, offset)
        pixels = offset + chunk
        if not width or not height or pixels + width * height * 4 > len(data):
            raise ValueError("Invalid Xcursor image dimensions")
        for y in range(height):
            for x in range(width):
                pixel = pixels + (y * width + x) * 4
                blue, green, red, alpha = data[pixel:pixel + 4]
                if alpha < 24:
                    continue
                # Xcursor stores premultiplied BGRA. Keep the existing dark outline.
                value = (red + green + blue) / (3 * alpha)
                weight = min(.89, max(0., (value - .24) * 1.65))
                if not weight:
                    continue
                color = accent if .43 < (x + .52 * y) / max(width, height) < .57 else light
                for component, channel in enumerate(reversed(color)):
                    original = data[pixel + component]
                    data[pixel + component] = min(alpha, round(original * (1 - weight) + channel * alpha / 255 * weight))
    return data


def ensure(name, icon_directory, sources):
    source = next((base / "icons" / BASE / "cursors" for base in sources
                   if (base / "icons" / BASE / "cursors/left_ptr").is_file()), None)
    if source is None:
        return None
    cursor_id = "desk-cursor-" + sha256(name.encode()).hexdigest()[:16]
    target = icon_directory / cursor_id
    if (target / "cursors/left_ptr").is_file():
        return cursor_id
    if target.exists() or target.is_symlink():
        return None
    icon_directory.mkdir(parents=True, exist_ok=True)
    light, accent = palette(name)
    with tempfile.TemporaryDirectory(prefix=".desk-cursor-", dir=icon_directory) as work:
        package = Path(work) / "theme"
        cursors = package / "cursors"
        cursors.mkdir(parents=True)
        (package / "index.theme").write_text(f"[Icon Theme]\nName=Desk · {name}\nInherits={BASE}\n")
        originals = {p.resolve() for role in ROLES if (p := source / role).is_file()}
        for original in originals:
            (cursors / original.name).write_bytes(recolor(original.read_bytes(), light, accent))
        for file in source.iterdir():
            original = file.resolve()
            if file.name != original.name and original in originals:
                (cursors / file.name).symlink_to(original.name)
        package.rename(target)
    return cursor_id
