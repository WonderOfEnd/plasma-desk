"""Artwork for Plasma's nine-slice popup, search field and result frames."""

# Each engraving has a 24px canvas. Only the corner carries it, so long notification
# bodies, progress bars, buttons and inline replies retain their native geometry.
ENGRAVINGS = {
    "forest": '<path d="M2 11q0-6 5-6h10q4 0 4 5v7h-7v5h-3v-5H2z" fill="#334942"/><path d="M5 10h13v8H5z" fill="#e0e6d6"/><path d="m5 10 6.5 5 6.5-5" stroke="#536a63"/><path d="M16 9V2h5v3h-5" stroke="#ceb098"/>',
    "oasis": '<path d="M7 3h10v3h4v6h-3v2h-4v3h3v3H7v-3h3v-3H6v-2H3V6h4z" fill="#e6bf66"/><path d="M8 4h3v6H8z" fill="#fff0ae"/><path d="M14 8h3v5h-3zM6 20h12v2H6z" fill="#916e38"/>',
    "glass": '<path d="m12 2 9 5v10l-9 5-9-5V7z M12 2l5 9-5 6-8-3m17 3-9 0" fill="none" stroke="#dae2eb"/>',
    "tide": '<path d="M12 2C11 7 4 12 5 16a7 7 0 0 0 14-1c0-4-6-9-7-13z" fill="#559ebc" stroke="#bcf2fa"/><circle cx="10" cy="16" r="2" fill="#effeff"/>',
    "fuji": '<circle cx="17" cy="6" r="3" fill="#ecc2ce"/><path d="m2 20 10-15 10 15z" fill="#71698a"/><path d="m7 13 5-8 4 7-3-1-2 2-2-1z" fill="#e7e1f2"/>',
    "night": '<path d="M3 4h18v16H3z" fill="#192634" stroke="#b8a27c"/><path d="M6 7h4v4H6zm7 0h5v4h-5zm0 6h5v4h-5z" fill="#efbf72"/>',
    "ascii": '<path d="M7 4H3v16h4m10-16h4v16h-4 M8 12l4-6 4 6-4 6z" stroke="#cbc4df" fill="none"/>',
    "yuno": '<path d="M2 16l16-10m-10 12 14-9" stroke="#c4b7c7" fill="none"/><circle cx="5" cy="6" r="1" fill="#d0e1dd"/>',
    "drow": '<path d="m12 2 7 8-7 12-7-12z" fill="#223b62" stroke="#bce9ff"/><path d="M12 2v20M5 10h14m-12-2 9 8M2 16l2-3m16 2 2-3" stroke="#79aaf0" fill="none"/>',
    "miku": '<path d="M2 6h20v13H2z" fill="#141c2b" stroke="#75aebf"/><path d="M5 13q7-7 14 0-7 7-14 0z" fill="none" stroke="#8cdae3"/><circle cx="12" cy="13" r="2" fill="#d99ac8"/>',
    "frieren": '<path d="M12 3q0 7 8 9-8 2-8 9-2-7-8-9 6-2 8-9z" fill="#e2e8e8"/><path d="M6 4Q0 9 2 15m16 5q6-5 4-11" fill="none" stroke="#91b2a1"/>',
    "darkfantasy": '<path d="M4 4h16v8q0 6-8 10-8-4-8-10z" fill="#3b2b21" stroke="#dcb68a"/><path d="M8 11h8m-4-4v9" stroke="#e7c395"/><circle cx="7" cy="7" r="1" fill="#a27c55"/><circle cx="17" cy="7" r="1" fill="#a27c55"/>',
}


MARKERS = {
    "forest": "M3 10l9-8M7 6V3m0 3h4",
    "oasis": "M3 3h7v7H3z",
    "glass": "M3 6l4-4 4 4-4 4z",
    "tide": "M2 7q3-5 6 0t6 0",
    "fuji": "M2 9l5-6 4 6m0-7h2",
    "night": "M3 3h2v2H3zm5 0h2v2H8zM3 7h2v2H3z",
    "ascii": "M5 2H2v8h3m2-7 4 3-4 3",
    "yuno": "M2 8l8-4m-2 5 5-2",
    "drow": "M7 1l4 4-4 5-4-5zM7 1v9",
    "miku": "M2 6q5-6 10 0-5 6-10 0zM7 4v4",
    "frieren": "M7 2l1 3 3 1-3 1-1 3-1-3-3-1 3-1z",
    "darkfantasy": "M3 3h8v4l-4 3-4-3zM5 5h4",
}


def frame(prefix, s, role):
    prefix = prefix+"-" if prefix else ""
    popup = role == "popup"
    mask = role == "mask"
    applet = role == "applet"
    overlay = role in ("focus", "hover")
    clear = role in ("plain","focus","hover")
    left, top, right, bottom = (30, 26, 8, 8) if popup or mask else (7, 5, 7, 5)
    if role in ("selected","base","hover","focus","plain"):
        left = 15
    center = s.ground if popup or applet or role == "base" else s.panel
    opacity = ".002" if clear else ".94" if applet else "1"
    if mask:
        center = "#fff"
    accent = {"oasis":"#d7b663"}.get(s.key,s.light)
    pieces = []
    for side,x,y,w,h in (("topleft",0,0,left,top),("top",left,0,20,top),("topright",left+20,0,right,top),
                          ("left",0,top,left,12),("center",left,top,20,12),("right",left+20,top,right,12),
                          ("bottomleft",0,top+12,left,bottom),("bottom",left,top+12,20,bottom),
                          ("bottomright",left+20,top+12,right,bottom)):
        art = f'<rect width="{w}" height="{h}" fill="{center}" opacity="{opacity}"/>'
        if applet:
            if side.startswith("top"):
                art += f'<rect width="{w}" height="1" fill="{accent}" opacity=".28"/>'
            if side.startswith("bottom"):
                art += f'<rect y="{h-1}" width="{w}" height="1" fill="{accent}" opacity=".14"/>'
        elif not mask and role != "plain":
            if side.startswith("top") and (popup or overlay):
                art += f'<rect width="{w}" height="1" fill="{accent}" opacity=".72"/>'
                if popup and s.key in ("oasis","night","miku","darkfantasy"):
                    art += f'<rect y="3" width="{w}" height="1" fill="{s.second}" opacity=".55"/>'
            if side.startswith("bottom") and role not in ("hover",):
                art += f'<rect y="{h-1}" width="{w}" height="1" fill="{accent}" opacity=".72"/>'
            if side in ("left","topleft","bottomleft") and (popup or role=="selected"):
                art += f'<rect width="{3 if role=="selected" else 1}" height="{h}" fill="{accent}"/>'
            # Keep the area for the native search and password field icons clear.
            if side=="left" and role=="selected":
                art += f'<path d="{MARKERS[s.key]}" fill="none" stroke="{accent}" stroke-width="1.5"/>'
            if side=="top" and popup and s.key in ("tide","forest","ascii","drow","frieren"):
                art += f'<path d="{MARKERS[s.key]}" transform="translate(2 1) scale(.55)" fill="none" stroke="{s.second}" opacity=".55"/>'
            if side=="topleft" and popup:
                art += '<g transform="translate(4 2)">'+ENGRAVINGS[s.key]+'</g>'
        pieces.append(f'<g id="{prefix}{side}" transform="translate({x} {y})">{art}</g>')
    for side,value in zip(("left","top","right","bottom"),(left,8 if popup else top,right,bottom)):
        pieces.append(f'<rect id="{prefix}hint-{side}-margin" x="70" width="{value}" height="{value}"/>')
    return ''.join(pieces)


def artwork(s):
    layers = {
        "dialogs/background": [("", "popup"),("mask","mask")],
        "widgets/lineedit":[("base","base"),("focus","focus"),("hover","hover"),("focusframe","focus")],
        "widgets/listitem":[("normal","plain"),("pressed","selected"),("hover","hover"),("section","base")],
        "widgets/viewitem":[("normal","plain"),("selected","selected"),("hover","hover"),("selected+hover","selected")],
    }
    if s.key in ("miku", "frieren", "darkfantasy"):
        layers["widgets/background"] = [("", "applet")]
    return {key: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="64">'+
            ''.join(frame(prefix,s,role) for prefix,role in parts)+'</svg>' for key,parts in layers.items()}
