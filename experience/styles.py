"""Art direction for the optional Main desktop collection."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Style:
    key: str
    ground: str
    panel: str
    ink: str
    light: str
    second: str
    edge: int
    duration: int
    scale: float
    pitch: int
    prompt: str
    motif: str
    grain: str


STYLES = {
    "BlackGlass": Style("glass", "#101215", "#272b32", "#edf0f4", "#c0cbd6", "#8192a4", 5, 105, .982, 880,
        r"\W  ›", "M15 28l9-9 9 9-9 8z M18 28h12 M24 21l-3 7 3 6 3-6z",
        '<path d="M0 2h16M3 5h9" stroke-width="1"/>'),
    "Furina": Style("tide", "#0d1c30", "#194158", "#e1f9ff", "#91e0ec", "#9cbaff", 15, 180, .94, 734,
        r"≈  \w  ❯", "M24 18c-1 6-7 9-7 13a7 7 0 0 0 14 0c0-4-6-7-7-13z M20 30q0 4 4 4",
        '<path d="M-4 6q4-6 8 0t8 0t8 0" stroke-width="1.6"/>'),
    "Sakura Oasis": Style("oasis", "#211d24", "#42333c", "#ffe4df", "#edafb9", "#bbd893", 0, 95, .89, 523,
        r"[\W] ▸", "M17 22h14v4h3v8H14v-8h3z M15 28h18 M22 27h4v4h-4z",
        '<path d="M1 2h5v6H1zM9 2h5v6H9z" fill="currentColor" stroke="none"/>'),
    "Mount Fuji": Style("fuji", "#191929", "#343049", "#ede7ff", "#c6b4ed", "#f2afc3", 12, 195, .963, 659,
        r"△  \w  ›", "M12 34l12-15 12 15z M19 26l3 1 2-3 3 3 2-1 M32 18h1",
        '<path d="M0 8l8-6 8 6M5 5l3-2 3 2" stroke-width="1.3"/>'),
    "Night of Russia": Style("night", "#101722", "#253240", "#e5e5e3", "#f3bd77", "#8faecb", 3, 138, .975, 554,
        r"\u@\h · \W  ›", "M14 34h21 M17 33V23h6v10m2 0V18h7v15 M19 26h2m6-4h3m-3 4h3m-3 4h3",
        '<path d="M2 2h4v3H2zM10 2h4v3h-4zM2 7h4v2H2z" fill="currentColor" stroke="none"/>'),
    "Winter Forest": Style("forest", "#101b1c", "#263735", "#dfece6", "#b7cfc3", "#82acaa", 7, 175, .986, 392,
        r"⌁  \w  ❯", "M24 18l-6 8h3l-6 7h18l-6-7h3z M24 33v4",
        '<path d="M0 9l11-8M6 5V2m0 3 5 1M13 9l5-4" stroke-width="1.2"/>'),
    "ASCII Crystal": Style("ascii", "#191922", "#30303d", "#e3e1f0", "#c0b9dc", "#a1b5c7", 1, 82, .994, 784,
        r"[\u:\W] >", "M18 20h-4v15h4m12-15h4v15h-4 M19 30l4-7m0 9 5-8",
        '<path d="M2 8l4-6m3 6 4-6" stroke-width="1.6"/>'),
    "Yuno": Style("yuno", "#22232b", "#353741", "#e4e2e8", "#c4c0d1", "#d6b4bb", 9, 220, .998, 440,
        r"\w  ·", "M15 31l15-9m-11 12 14-9 M17 23h4 M27 34h4",
        '<path d="M0 7h10m2-3h4" stroke-width="1.4"/>'),
    "Drow Ranger": Style("drow", "#0c1424", "#1a2e49", "#e2efff", "#a9ddff", "#6f91de", 4, 156, .968, 622,
        r"❄  \w  ›", "M24 18l7 8-7 11-7-11z M17 26h14 M24 18v19 M20 23l8 9",
        '<path d="M0 8l5-6 3 6 5-6 3 6M5 2l2 3" stroke-width="1.2"/>'),
    "Miku Monitoring": Style("miku", "#101520", "#212b3b", "#e1edf4", "#8cdae3", "#d99ac8", 6, 148, .974, 740,
        r"◉  \w  ›", "M12 27q12-14 24 0-12 14-24 0z M24 22v10 M19 27h10",
        '<path d="M0 3h7m3 0h6M2 7h3m4 0h7" stroke-width="1.2"/>'),
    "Frieren": Style("frieren", "#171e23", "#29363b", "#edf1ee", "#cbdad7", "#90b49f", 12, 208, .985, 587,
        r"✧  \w  ›", "M25 14q-1 10-10 14 9 2 10 11 2-9 10-11-8-4-10-14z M12 30q-5-7 0-13 M35 35q4-3 5-9",
        '<path d="M2 6l3-3 3 3-3 3z M12 5h3" stroke-width=".9"/>'),
    "Dark Fantasy": Style("darkfantasy", "#1c1917", "#352b24", "#f2e6d6", "#dcb68a", "#ac745b", 3, 174, .96, 294,
        r"◇  \w  ›", "M14 18h20v10q0 7-10 12-10-5-10-12z M18 25h12m-6-4v12 M12 16l2 2m20 0 2-2",
        '<path d="M2 2h3v3H2z M10 5h3v3h-3z M7 1v8" stroke-width=".8"/>'),
}
