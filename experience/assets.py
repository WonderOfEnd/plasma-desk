"""Build user-local KDE assets from a theme's art direction."""
import json
import math
import random
import struct
import wave
from dataclasses import asdict
from pathlib import Path

from surfaces import artwork

HERE = Path(__file__).resolve().parent


def put(path, content):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content)


def rgb(color):
    return tuple(bytes.fromhex(color[1:]))


def mixed(a, b, amount):
    return tuple(round(x + (y - x) * amount) for x, y in zip(a, b))


def metadata(plugin, name, structure):
    return json.dumps({"KPackageStructure": structure, "KPlugin": {"Id": plugin, "Name": name,
                      "License": "GPL-3.0-or-later", "Version": "1.0"}}, indent=2)


def svg(body, view="0 0 48 48"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}">{body}</svg>\n'


def icons(directory, name, base, s):
    put(directory / "index.theme", f"[Icon Theme]\nName={name}\nInherits={base},hicolor\nDirectories=scalable/places\n\n[scalable/places]\nSize=48\nMinSize=16\nMaxSize=256\nType=Scalable\nContext=Places\n")
    marks = {
        "folder": s.motif, "folder-open": s.motif,
        "folder-documents": "M19 20h8l4 4v10H19z M27 20v5h4m-9 3h6m-6 3h5",
        "folder-download": "M24 20v11m-5-5 5 5 5-5m-14 5v3h18v-3",
        "folder-music": "M21 31V22l10-2v9m-10 2c0 3-6 4-6 1s6-4 6-1m10-2c0 3-6 4-6 1s6-4 6-1",
        "folder-pictures": "M15 21h18v13H15z M16 32l6-6 4 4 3-3 4 5 M27 24h2",
        "folder-videos": "M15 22h13v11H15z M28 26l6-4v11l-6-4z",
        "folder-desktop": "M14 21h20v12H14z M24 33v3m-5 0h10",
    }
    outline = {
        "glass":"M4 15h15l4 4h21l-2 17-3 4H7l-3-4z",
        "tide":"M3 16q2-4 6-3l10 1 5 4q11 3 20-2l-2 17q-1 8-9 8H13Q5 41 4 34z",
        "oasis":"M3 14h17v3h4v3h20v17h-3v4H6v-3H3z",
        "fuji":"M3 16l9-4 8 1 6 5 17-3-2 22-6 4H9l-5-5z",
        "night":"M4 17h12v-3h6v4h21v21H4z",
        "forest":"M4 15l6-3h8l5 5 20 1-2 19-4 3H9l-5-4z",
        "ascii":"M3 14h14l5 5h21v18l-4 4H7l-4-4z",
        "yuno":"M4 17q0-3 5-3h11l5 4h15q4 0 4 4l-1 13q0 5-5 5H9q-5 0-5-5z",
        "drow":"M4 17l5-4h10l6 5h19l-3 17-5 6H8l-4-7z",
        "miku":"M4 15h15l4 4h21v17l-5 5H8l-4-4z",
        "frieren":"M4 17l5-5h12l4 5h19v18l-6 6H8l-4-4z",
        "darkfantasy":"M4 19l5-6h11l5 4h19l-4 20-5 4H12l-5-4z",
    }[s.key]
    for kind, mark in marks.items():
        front = "M3 23h42l-4 16H7z" if kind == "folder-open" else outline
        body = (f'<path d="M5 9h13l5 4h18v24H5z" fill="{s.second}"/>'
                f'<path d="{front}" fill="{s.panel}" stroke="{s.light}" stroke-width="1.5"/>'
                f'<path d="{mark}" fill="none" stroke="{s.light}" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"/>')
        put(directory / "scalable/places" / (kind + ".svg"), svg(body))
    for alias, target in {"folder-downloads": "folder-download", "folder-image": "folder-pictures"}.items():
        link(directory / "scalable/places" / (alias + ".svg"), Path(target + ".svg"))


def link(dst, target):
    if dst.is_symlink() and dst.readlink() == target:
        return
    if dst.is_symlink():
        dst.unlink()
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.symlink_to(target)


def meter(s):
    # FrameSvg tiles the centre at its natural width, preserving the small engraved pattern.
    parts = ['<rect id="hint-tile-center" width="1" height="1"/>',
             '<rect id="hint-bar-size" x="2" width="1" height="10"/>']
    for i, state in enumerate(("active", "inactive")):
        x = 20 + 30 * i
        grain = s.grain.replace("currentColor", s.light)
        ink = s.light if not i else s.second
        parts.append(f'<g id="bar-{state}-center" transform="translate({x} 0)">'
                     f'<rect width="16" height="10" rx="{0 if s.edge < 2 else 2}" fill="{s.panel if not i else s.ground}"/>'
                     f'<g stroke="{ink}" opacity="{1 if not i else .20}" fill="none">{grain if not i else grain.replace(s.light,s.second)}</g></g>')
    return svg("".join(parts), "0 0 80 12")


def plasma(directory, base, name, s):
    # Link the rest of the installed desktop style so the panel and widgets retain their artwork.
    generated = artwork(s)
    generated["widgets/bar_meter_horizontal"] = meter(s)
    for f in base.rglob("*"):
        rel = f.relative_to(base)
        if f.is_dir() or rel.as_posix() in ("metadata.json", "metadata.desktop"):
            continue
        if f.suffix in (".svg",".svgz") and f.parent.name+"/"+f.stem in generated:
            continue
        link(directory / rel, f)
    for variant in ("", "opaque", "solid", "translucent"):
        for asset, drawing in generated.items():
            path = directory / variant / asset
            for ext in (".svg",".svgz"):
                previous = path.with_suffix(ext)
                if previous.is_symlink():
                    previous.unlink()
            put(path.with_suffix(".svg"), drawing)
    info = json.loads((base / "metadata.json").read_text())
    info["KPlugin"] = {"Id": directory.name, "Name": name, "Version": "2.1"}
    put(directory / "metadata.json", json.dumps(info))


def terminal(directory, name, ident, parent, s):
    put(directory / (ident + ".profile"), f"[General]\nName={name}\nParent={parent}\n\n[Appearance]\nColorScheme={ident}\n")
    text = f"[General]\nDescription={name}\nOpacity=1\n"
    bg, fg = rgb(s.ground), rgb(s.ink)
    # ANSI semantics stay legible (errors red, success green); highlights borrow the theme ink.
    colors = [mixed(bg,fg,.20), (230,137,144), (147,199,161), (227,196,139),
              mixed((128,161,221),rgb(s.second),.32), mixed((194,153,204),rgb(s.second),.3),
              mixed((121,198,201),rgb(s.light),.4), fg]
    for suffix, strength in (("",0), ("Intense",.17), ("Faint",-.14)):
        for key, col in [("Foreground",fg), ("Background",bg)] + [(f"Color{i}",v) for i,v in enumerate(colors)]:
            tone = col if key == "Background" else mixed(col, fg if strength >= 0 else bg, abs(strength))
            text += f"\n[{key}{suffix}]\nColor={','.join(map(str,tone))}\n"
    put(directory / (ident + ".colorscheme"), text)


def sound_pack(directory, name, s):
    put(directory / "index.theme", f"[Sound Theme]\nName={name}\nInherits=ocean,freedesktop\nDirectories=stereo\n\n[stereo]\nOutputProfile=stereo\n")
    events = {"audio-volume-change": (0,), "device-added": (0,7), "device-removed": (7,0),
              "message-new-instant": (7,12), "dialog-information": (0,5),
              "dialog-warning": (3,-2), "dialog-error": (0,-5), "desktop-login": (0,4,7,12),
              "desktop-logout": (7,4,0), "completion-success": (0,7,12)}
    shapes = {"glass": (.19, 2.74, .28), "tide": (.25, 2.01, .24), "oasis": (.12, 3, .20),
              "fuji": (.32, 3.52, .28), "night": (.23, 2.68, .32), "forest": (.15, 1.50, .20),
              "ascii": (.09, 3, .13), "yuno": (.29, 2, .09), "drow": (.24, 2.43, .23),
              "miku": (.18, 2.003, .17), "frieren": (.31, 2.66, .18), "darkfantasy": (.24, 1.49, .24)}
    decay, overtone, strength = shapes[s.key]
    rate = 24000
    for event, notes in events.items():
        click = event == "audio-volume-change"
        tail = decay * (.6 if click else 1.7)
        stride = decay * .6
        samples = [0.] * int(rate * (tail + stride * (len(notes) - 1) + .01))
        rng = random.Random(42)
        for n, step in enumerate(notes):
            freq = s.pitch * 2 ** (step / 12) * (.72 if click else 1)
            offset = int(rate * n * stride)
            for j in range(int(tail * rate)):
                t = j / rate
                env = min(1, t / .008, (tail-t)/.025) * math.exp(-4*t/tail)
                a = math.tau * freq * t
                tone = math.sin(a) + strength * math.sin(overtone*a) * math.exp(-7*t)
                if s.key == "tide":
                    tone = math.sin(a - 4*math.exp(-28*t)) + .18*math.sin(2*a)
                if s.key in ("forest", "oasis", "night"):
                    tone += .23 * rng.uniform(-1,1) * math.exp(-70*t)
                if s.key == "oasis":
                    tone += .14*math.sin(5*a)
                if s.key == "drow":
                    tone += .14 * math.sin(3.76*a) * math.exp(-17*t)
                if s.key == "darkfantasy":
                    tone += .18 * math.sin(4.16*a) * math.exp(-20*t) + .13 * rng.uniform(-1,1) * math.exp(-49*t)
                samples[offset+j] += env * tone * (.082 if click else .14)
        path = directory / "stereo" / (event + ".wav")
        path.parent.mkdir(parents=True, exist_ok=True)
        with wave.open(str(path), "wb") as wav:
            wav.setparams((1,2,rate,0,"NONE",""))
            wav.writeframes(struct.pack(f"<{len(samples)}h", *(round(v*32767) for v in samples)))
    for alias, target in {"message-new-email":"message-new-instant","theme-demo":"desktop-login",
                          "power-plug":"device-added","power-unplug":"device-removed",
                          "dialog-error-critical":"dialog-error","dialog-error-serious":"dialog-error"}.items():
        link(directory / "stereo" / (alias+".wav"), Path(target+".wav"))


def build(share, name, s, icon_base, plasma_base, parent):
    ident = "desk-" + s.key
    icons(share / "icons" / ident, name, icon_base, s)
    plasma(share / "plasma/desktoptheme" / ident, plasma_base, name, s)
    terminal(share / "konsole", name, ident, parent, s)
    switcher = share / "kwin/tabbox" / ident
    put(switcher / "metadata.json", metadata(ident, name, "KWin/WindowSwitcher"))
    put(switcher / "contents/ui/main.qml", (HERE/"Switcher.qml").read_text().replace("STYLE_DATA",json.dumps(asdict(s))))
    put(switcher / "contents/ui/mark.svg", svg(f'<circle cx="24" cy="27" r="15" fill="{s.ground}"/><path d="{s.motif}" fill="none" stroke="{s.light}" stroke-width="2"/>'))
    sound_pack(share / "sounds" / ident, name, s)
