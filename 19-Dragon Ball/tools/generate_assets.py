"""
Generate refined 16-bit SNES/GBA-quality pixel-art spritesheets for Goku,
enemies, bosses, multi-layer Rocky Wasteland backgrounds, and living-world
props/obstacles for DRAGON BALL: SAIYAN LEGACY.

Reflects authentic Akira Toriyama Dragon Ball art direction, matching
assets/sprites/main-character.jpg and classic 16-bit fighting games.
"""
import os
import math
import random
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")

for sub in ["sprites", "backgrounds", "effects", "audio"]:
    os.makedirs(os.path.join(ASSETS, sub), exist_ok=True)

CLEAR = (0, 0, 0, 0)
OUTLINE = (18, 14, 24, 255)

# ---------------------------------------------------------------------------
# 16-BIT PALETTES
# ---------------------------------------------------------------------------
PAL_GOKU_BASE = {
    ".": CLEAR,
    "K": OUTLINE,
    # Hair: Inky blue-black with deep indigo sheen
    "H": (22, 22, 34, 255),
    "h": (52, 56, 86, 255),
    "d": (12, 12, 20, 255),
    "m": (82, 88, 128, 255),     # Hair rim sheen
    # Skin: Warm golden martial artist peach (matches ref)
    "S": (246, 202, 156, 255),
    "L": (255, 226, 192, 255),
    "s": (202, 142, 98, 255),
    "v": (158, 98, 62, 255),      # Deep muscle crease
    # Face & Eyes
    "W": (248, 248, 255, 255),
    "E": (18, 20, 30, 255),
    "e": (18, 20, 30, 255),
    # Dogi: Iconic Dragon Ball orange with rich folds
    "O": (242, 108, 14, 255),
    "G": (255, 156, 44, 255),
    "o": (188, 66, 8, 255),
    "u": (136, 44, 6, 255),      # Deep gi shadow
    # Undershirt, Belt, Boots: Royal navy blue
    "B": (22, 98, 186, 255),
    "C": (54, 148, 236, 255),
    "b": (14, 62, 128, 255),
    "z": (8, 38, 86, 255),
    # Boot details (matches main-character.jpg)
    "R": (224, 36, 36, 255),     # Red vertical ribbon
    "Y": (248, 214, 42, 255),    # Golden ankle ties
    "M": (255, 248, 216, 255),   # Energy highlight
}

PAL_GOKU_SSJ = {
    **PAL_GOKU_BASE,
    # SSJ Hair: Luminous flame-gold (matches main-character.jpg)
    "H": (248, 208, 24, 255),
    "h": (255, 246, 114, 255),
    "d": (206, 144, 10, 255),
    "m": (255, 254, 188, 255),   # Brilliant hair peak sheen
    # Eyes: Iconic emerald green
    "E": (28, 198, 88, 255),
    "e": (14, 138, 54, 255),
    # Skin: Slightly more radiant under SSJ aura
    "S": (250, 208, 162, 255),
    "L": (255, 236, 204, 255),
    "s": (208, 148, 104, 255),
    # Gi: Saturated glowing orange
    "O": (250, 118, 18, 255),
    "G": (255, 178, 60, 255),
    "o": (196, 72, 10, 255),
    # Blue: Vibrant cobalt blue
    "B": (30, 118, 212, 255),
    "C": (74, 172, 255, 255),
    "b": (18, 76, 152, 255),
}

PAL_SCOUT = {
    ".": CLEAR,
    "K": OUTLINE,
    "W": (236, 238, 248, 255),   # White armor plates
    "L": (255, 255, 255, 255),
    "w": (158, 164, 192, 255),
    "P": (116, 58, 162, 255),    # Purple body suit
    "p": (68, 30, 102, 255),
    "V": (154, 94, 204, 255),
    "S": (142, 192, 228, 255),   # Alien teal-blue skin
    "s": (94, 138, 178, 255),
    "T": (188, 226, 250, 255),
    "G": (74, 244, 112, 255),    # Glowing green scouter lens
    "g": (32, 158, 64, 255),
    "R": (228, 54, 62, 255),
    "Y": (242, 194, 64, 255),
}

PAL_GREMLIN = {
    ".": CLEAR,
    "K": OUTLINE,
    # Saibaman mottled green bio-skin
    "G": (84, 182, 58, 255),
    "L": (146, 232, 92, 255),
    "g": (44, 116, 32, 255),
    "d": (26, 74, 20, 255),      # Deep cranium fissure
    "B": (148, 104, 60, 255),    # Earthy biological carapace
    "b": (96, 62, 32, 255),
    "T": (192, 146, 94, 255),
    "R": (242, 44, 48, 255),     # Sunken red predatory eyes
    "W": (248, 244, 222, 255),   # Fangs & claws
}

PAL_BLASTER = {
    ".": CLEAR,
    "K": OUTLINE,
    "A": (52, 60, 94, 255),      # Dark tactical battle armor
    "L": (88, 98, 144, 255),
    "a": (28, 32, 56, 255),
    "C": (202, 48, 142, 255),    # Crimson cape & accents
    "c": (124, 24, 88, 255),
    "M": (248, 112, 196, 255),
    "S": (198, 160, 224, 255),   # Alien lavender skin
    "s": (142, 104, 168, 255),
    "R": (255, 68, 76, 255),     # Glowing targeting visor
    "Y": (255, 222, 74, 255),    # Ki blaster muzzle charge
}

PAL_BRUTE = {
    ".": CLEAR,
    "K": OUTLINE,
    # Saiyan Titan tan skin
    "S": (226, 164, 118, 255),
    "L": (250, 200, 156, 255),
    "s": (164, 106, 72, 255),
    "v": (122, 72, 44, 255),
    # Saiyan battle armor: dark gray & golden wings
    "A": (38, 42, 64, 255),
    "a": (20, 22, 38, 255),
    "Y": (240, 186, 40, 255),
    "G": (255, 226, 98, 255),
    "y": (164, 118, 18, 255),
    "W": (246, 246, 250, 255),   # Boots & gloves
    "R": (232, 44, 48, 255),     # Scouter lens
    "H": (24, 22, 30, 255),
}

PAL_BOSS1 = {
    ".": CLEAR,
    "K": OUTLINE,
    # Raditz-style wild cascading mane
    "H": (20, 18, 32, 255),
    "h": (58, 56, 94, 255),
    "d": (10, 8, 18, 255),
    "S": (238, 180, 136, 255),
    "L": (254, 214, 174, 255),
    "s": (178, 122, 84, 255),
    "A": (36, 34, 54, 255),
    "a": (18, 16, 30, 255),
    "Y": (218, 168, 62, 255),
    "G": (250, 210, 104, 255),
    "y": (148, 106, 32, 255),
    "R": (220, 42, 58, 255),     # Crimson leg straps & scouter
    "W": (248, 248, 255, 255),
}

PAL_BOSS2 = {
    ".": CLEAR,
    "K": OUTLINE,
    "S": (184, 114, 84, 255),
    "L": (224, 150, 116, 255),
    "s": (126, 70, 50, 255),
    "H": (232, 230, 246, 255),
    "A": (58, 32, 44, 255),
    "a": (32, 16, 24, 255),
    "Y": (246, 186, 46, 255),
    "G": (255, 226, 102, 255),
    "y": (172, 120, 18, 255),
    "R": (255, 64, 48, 255),
    "W": (248, 248, 255, 255),
}

PAL_BOSS3 = {
    ".": CLEAR,
    "K": OUTLINE,
    "S": (166, 74, 172, 255),
    "L": (208, 118, 214, 255),
    "s": (112, 42, 120, 255),
    "W": (240, 242, 250, 255),
    "w": (174, 178, 200, 255),
    "A": (30, 30, 44, 255),
    "a": (16, 16, 26, 255),
    "Y": (238, 190, 54, 255),
    "G": (255, 226, 110, 255),
    "y": (166, 124, 26, 255),
    "R": (250, 56, 60, 255),
    "B": (60, 218, 244, 255),
}

PAL_BOSS4 = {
    ".": CLEAR,
    "K": OUTLINE,
    # Emperor Frost (Frieza Final Form sleek bio-armor)
    "W": (242, 244, 254, 255),   # Stark gleaming white skin
    "L": (255, 255, 255, 255),   # Specular white rim
    "w": (180, 184, 212, 255),   # Cool lavender-gray shadow
    "P": (138, 44, 184, 255),    # Lustrous purple bio-gem domes
    "p": (76, 18, 112, 255),     # Deep gem shadow
    "C": (228, 146, 255, 255),   # Gem specular reflection
    "R": (248, 44, 68, 255),     # Sinister crimson eyes
}


# ---------------------------------------------------------------------------
# PIXEL ART DRAWING PRIMITIVES
# ---------------------------------------------------------------------------
def new_frame(w=64, h=64):
    return [[None for _ in range(w)] for _ in range(h)]


def put(grid, x, y, ch):
    h, w = len(grid), len(grid[0])
    xi, yi = int(round(x)), int(round(y))
    if 0 <= xi < w and 0 <= yi < h and ch is not None:
        grid[yi][xi] = ch


def rect(grid, x, y, w, h, ch):
    for yy in range(int(round(y)), int(round(y + h))):
        for xx in range(int(round(x)), int(round(x + w))):
            put(grid, xx, yy, ch)


def ellipse(grid, cx, cy, rx, ry, ch):
    for yy in range(int(cy - ry - 1), int(cy + ry + 2)):
        for xx in range(int(cx - rx - 1), int(cx + rx + 2)):
            if rx > 0 and ry > 0:
                if ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1.0:
                    put(grid, xx, yy, ch)


def capsule(grid, x0, y0, x1, y1, r0, r1, ch, hi=None, sh=None):
    steps = max(int(math.hypot(x1 - x0, y1 - y0) * 2), 1)
    for i in range(steps + 1):
        t = i / steps
        cx = x0 + (x1 - x0) * t
        cy = y0 + (y1 - y0) * t
        r = r0 + (r1 - r0) * t
        ri = int(math.ceil(r))
        for dy in range(-ri, ri + 1):
            for dx in range(-ri, ri + 1):
                if dx * dx + dy * dy <= r * r + 0.15:
                    col = ch
                    if sh and (dx > r * 0.35 or dy > r * 0.35):
                        col = sh
                    elif hi and (dx < -r * 0.3 and dy < -r * 0.25):
                        col = hi
                    put(grid, cx + dx, cy + dy, col)


def line(grid, x0, y0, x1, y1, ch, thick=1):
    steps = max(abs(int(x1 - x0)), abs(int(y1 - y0)), 1)
    for i in range(steps + 1):
        t = i / steps
        x = round(x0 + (x1 - x0) * t)
        y = round(y0 + (y1 - y0) * t)
        if thick <= 1:
            put(grid, x, y, ch)
        else:
            ellipse(grid, x, y, thick * 0.5, thick * 0.5, ch)


def tri(grid, x0, y0, x1, y1, x2, y2, ch):
    minx = max(0, int(min(x0, x1, x2)))
    maxx = min(len(grid[0]) - 1, int(max(x0, x1, x2)))
    miny = max(0, int(min(y0, y1, y2)))
    maxy = min(len(grid) - 1, int(max(y0, y1, y2)))

    def edge(ax, ay, bx, by, px, py):
        return (px - ax) * (by - ay) - (py - ay) * (bx - ax)

    area = edge(x0, y0, x1, y1, x2, y2)
    if area == 0:
        return
    for y in range(miny, maxy + 1):
        for x in range(minx, maxx + 1):
            w0 = edge(x1, y1, x2, y2, x, y)
            w1 = edge(x2, y2, x0, y0, x, y)
            w2 = edge(x0, y0, x1, y1, x, y)
            if (area > 0 and w0 >= 0 and w1 >= 0 and w2 >= 0) or (
                area < 0 and w0 <= 0 and w1 <= 0 and w2 <= 0
            ):
                put(grid, x, y, ch)


def add_outline(grid, outline_ch="K"):
    """Crisp retro 1-pixel boundary around any non-transparent pixel."""
    h, w = len(grid), len(grid[0])
    out = [row[:] for row in grid]
    for y in range(h):
        for x in range(w):
            if grid[y][x] is None:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and grid[ny][nx] is not None:
                        out[y][x] = outline_ch
                        break
    return out


def render_grid(grid, palette):
    h, w = len(grid), len(grid[0])
    img = Image.new("RGBA", (w, h), CLEAR)
    px = img.load()
    for y in range(h):
        for x in range(w):
            ch = grid[y][x]
            if ch is not None and ch in palette:
                px[x, y] = palette[ch]
    return img


def build_sheet(frames, palette, cell_w=64, cell_h=64):
    sheet = Image.new("RGBA", (cell_w * len(frames), cell_h), CLEAR)
    for i, g in enumerate(frames):
        img = render_grid(add_outline(g), palette)
        sheet.paste(img, (i * cell_w, 0))
    return sheet


# ---------------------------------------------------------------------------
# HIGH-FIDELITY GOKU SPRITES (64x64, 38 frames, feet at y=58)
#
# Accurately translates Akira Toriyama's character design and the reference
# image assets/sprites/main-character.jpg:
# - Spiky hair silhouette with distinctive lobe spikes & forehead bangs
# - Intense angular martial-arts eyes with emerald iris for SSJ
# - Orange dogi with V-neck navy undershirt & broad shoulder straps
# - Muscular forearms with thick navy wristbands and clenched fists
# - Billowy martial arts pants bunched at knees
# - Royal navy boots with vertical red stripe & yellow top laces
# ---------------------------------------------------------------------------
def draw_goku_head(g, cx, cy, ssj=False, mouth="neutral", look_up=0, tilt=0):
    # Base head & jaw structure (athletic Toriyama jaw profile)
    ellipse(g, cx, cy + 1, 5.4, 5.0, "S")
    # Jaw / chin contour
    rect(g, cx - 2 + tilt, cy + 4, 6, 2, "S")
    put(g, cx - 1 + tilt, cy + 6, "S")
    put(g, cx + tilt, cy + 6, "S")
    put(g, cx + 1 + tilt, cy + 6, "s")
    # Temple & ear
    rect(g, cx - 5, cy, 2, 4, "s")
    put(g, cx - 4, cy + 1, "S")
    put(g, cx + 4, cy + 3, "L")           # Cheek highlight

    if ssj:
        # SUPER SAIYAN: 5 massive flared golden blade locks (matches main-character.jpg)
        # Main mass
        ellipse(g, cx - 1, cy - 6, 7.2, 5.0, "H")
        # Far-left flaring spike
        tri(g, cx - 7, cy + 1, cx - 14, cy - 4, cx - 4, cy - 6, "H")
        tri(g, cx - 14, cy - 4, cx - 12, cy - 10, cx - 4, cy - 6, "h")
        # Mid-left towering blade
        tri(g, cx - 6, cy - 3, cx - 14, cy - 12, cx - 1, cy - 8, "H")
        line(g, cx - 12, cy - 10, cx - 4, cy - 6, "h")
        # Top-center towering blade (highest peak)
        tri(g, cx - 5, cy - 6, cx - 5, cy - 18, cx + 2, cy - 8, "H")
        line(g, cx - 4, cy - 16, cx - 1, cy - 8, "m")
        line(g, cx - 5, cy - 17, cx - 3, cy - 9, "h")
        # Upper-right towering blade
        tri(g, cx - 1, cy - 6, cx + 2, cy - 18, cx + 5, cy - 7, "H")
        line(g, cx + 2, cy - 16, cx + 3, cy - 8, "m")
        line(g, cx + 1, cy - 16, cx + 3, cy - 8, "h")
        # Right temple flaring horn
        tri(g, cx + 2, cy - 6, cx + 8, cy - 15, cx + 7, cy - 4, "H")
        line(g, cx + 7, cy - 13, cx + 6, cy - 6, "h")
        tri(g, cx + 4, cy - 3, cx + 12, cy - 8, cx + 7, cy + 1, "H")
        # Deep hair shadows at crevices
        line(g, cx - 11, cy - 7, cx - 5, cy - 4, "d")
        line(g, cx + 8, cy - 6, cx + 5, cy - 2, "d")
        # Iconic forehead bangs: prominent left bang curving over eye + right bang
        tri(g, cx - 5, cy - 4, cx - 6, cy + 1, cx - 2, cy - 1, "H")
        line(g, cx - 5, cy - 2, cx - 5, cy + 1, "h")
        tri(g, cx - 1, cy - 5, cx - 1, cy + 0.5, cx + 2, cy - 2, "H")
        line(g, cx - 1, cy - 2, cx - 1, cy, "h")
        tri(g, cx + 2, cy - 5, cx + 5, cy + 1, cx + 5, cy - 2, "H")
    else:
        # BASE GOKU: Legendary Son Goku black spiky hair
        # Main mass
        ellipse(g, cx - 1, cy - 5, 6.8, 4.4, "H")
        # 4 iconic leftward sweeping spikes
        tri(g, cx - 5, cy + 1, cx - 15, cy + 2, cx - 4, cy - 3, "H")
        tri(g, cx - 5, cy - 1, cx - 16, cy - 5, cx - 2, cy - 6, "H")
        line(g, cx - 14, cy - 4, cx - 6, cy - 4, "h")
        tri(g, cx - 5, cy - 3, cx - 13, cy - 13, cx, cy - 6, "H")
        line(g, cx - 11, cy - 11, cx - 3, cy - 6, "h")
        # Top crest spike
        tri(g, cx - 3, cy - 5, cx - 2, cy - 17, cx + 3, cy - 6, "H")
        line(g, cx - 2, cy - 15, cx, cy - 7, "m")
        # Right sweep spikes
        tri(g, cx + 1, cy - 4, cx + 10, cy - 11, cx + 6, cy - 2, "H")
        line(g, cx + 8, cy - 9, cx + 5, cy - 4, "h")
        tri(g, cx + 3, cy - 1, cx + 12, cy - 3, cx + 5, cy + 1, "H")
        # Crevice shadow
        line(g, cx - 12, cy - 4, cx - 5, cy - 2, "d")
        # Distinctive front forehead bangs
        tri(g, cx - 5, cy - 4, cx - 6, cy + 1, cx - 2, cy - 1, "H")
        tri(g, cx - 1, cy - 5, cx, cy + 0.5, cx + 2, cy - 2, "H")
        tri(g, cx + 3, cy - 4, cx + 5, cy, cx + 5, cy - 2, "H")

    # Sharp Akira Toriyama angled anime eye & brow
    ey = cy - look_up
    put(g, cx + 1 + tilt, ey, "W")
    put(g, cx + 2 + tilt, ey, "W")
    put(g, cx + 3 + tilt, ey, "E")
    put(g, cx + 1 + tilt, ey + 1, "W")
    put(g, cx + 2 + tilt, ey + 1, "E")
    put(g, cx + 3 + tilt, ey + 1, "E")
    if ssj:
        # Emerald iris specular accent
        put(g, cx + 2 + tilt, ey, "h")
    # Slanted fierce martial arts brow ridge
    put(g, cx + tilt, ey - 2, "K")
    put(g, cx + 1 + tilt, ey - 1, "K")
    put(g, cx + 2 + tilt, ey - 1, "K")
    put(g, cx + 3 + tilt, ey - 1, "K")
    # Toriyama cheek action mark
    put(g, cx + 2 + tilt, ey + 3, "s")

    # Expressive mouth
    if mouth == "shout":
        rect(g, cx + 1 + tilt, cy + 3, 4, 3, "K")
        rect(g, cx + 2 + tilt, cy + 3, 2, 1, "W")   # Top teeth
        put(g, cx + 2 + tilt, cy + 4, "R")           # Tongue
    elif mouth == "grit":
        line(g, cx + tilt, cy + 3, cx + 4 + tilt, cy + 3, "W")
        put(g, cx + tilt, cy + 4, "K")
        put(g, cx + 4 + tilt, cy + 4, "K")
    else:
        line(g, cx + 1 + tilt, cy + 3, cx + 4 + tilt, cy + 3, "K")
        put(g, cx + 4 + tilt, cy + 2, "K")           # Subtle confident smirk


def draw_goku_torso(g, cx, cy, lean=0, sash_swing=0, broad=0):
    # Muscular neck & trapezoids
    rect(g, cx - 2 + lean, cy - 2, 5 + broad, 4, "s")
    put(g, cx + lean, cy - 1, "S")
    put(g, cx + 1 + lean, cy - 1, "L")

    # Broad orange Dogi torso
    w_top = 7 + broad
    tri(g, cx - w_top + lean, cy + 1, cx + w_top + lean, cy + 1, cx + 5 + lean, cy + 12, "O")
    tri(g, cx - w_top + lean, cy + 1, cx - 5 + lean, cy + 12, cx + 5 + lean, cy + 12, "O")
    rect(g, cx - w_top + lean, cy + 1, (w_top * 2) + 1, 3, "O")
    # Gi fold shading
    rect(g, cx - w_top + 1 + lean, cy + 2, 2, 10, "o")
    line(g, cx + w_top - 3 + lean, cy + 3, cx + w_top - 1 + lean, cy + 9, "G")
    line(g, cx - w_top + 2 + lean, cy + 5, cx - w_top + 2 + lean, cy + 11, "u")

    # Royal blue undershirt V-neck opening (matches main-character.jpg)
    tri(g, cx - 1 + lean, cy + 1, cx + 4 + lean, cy + 1, cx + 2 + lean, cy + 6, "B")
    put(g, cx + 1 + lean, cy + 2, "C")
    line(g, cx - 2 + lean, cy + 1, cx + 1 + lean, cy + 7, "o")
    line(g, cx + 4 + lean, cy + 1, cx + 2 + lean, cy + 7, "o")

    # Navy Obi Belt & dangling sash
    rect(g, cx - 5 + lean, cy + 11, 11 + broad, 2, "B")
    rect(g, cx - 5 + lean, cy + 12, 4, 1, "b")
    rect(g, cx - 1 + lean, cy + 11, 4, 1, "C")
    line(g, cx - 4 + lean, cy + 12, cx - 9 + lean - sash_swing, cy + 18, "B", 2)
    line(g, cx - 3 + lean, cy + 12, cx - 7 + lean - sash_swing, cy + 16, "C", 1)

    # Gi waist skirt flare
    rect(g, cx - 5 + lean, cy + 13, 11 + broad, 2, "O")
    rect(g, cx - 5 + lean, cy + 14, 3, 1, "o")


def draw_goku_arm(g, sx, sy, ex, ey, hx, hy, fist_size=2.4):
    # Blue undershirt sleeve cap
    s_start_x = sx + (ex - sx) * 0.12
    s_start_y = sy + (ey - sy) * 0.12
    capsule(g, s_start_x, s_start_y, sx + (ex - sx) * 0.44, sy + (ey - sy) * 0.44, 2.7, 2.4, "B", "C", "b")
    # Muscular upper bicep
    capsule(g, sx + (ex - sx) * 0.38, sy + (ey - sy) * 0.38, ex, ey, 2.4, 2.1, "S", "L", "s")
    # Forearm
    mx = ex + (hx - ex) * 0.52
    my = ey + (hy - ey) * 0.52
    capsule(g, ex, ey, mx, my, 2.2, 2.0, "S", "L", "s")
    # Thick Royal Blue Wristband (matches main-character.jpg)
    capsule(g, mx, my, hx, hy, 2.2, 2.1, "B", "C", "b")
    # Clenched martial arts fist with highlighted knuckles
    ellipse(g, hx, hy, fist_size, fist_size, "S")
    put(g, hx + 0.6, hy - 0.6, "L")
    put(g, hx - 0.5, hy + 0.6, "s")


def draw_goku_leg(g, hx, hy, kx, ky, fx, fy):
    # Baggy orange martial arts pants with bunching fold creases
    capsule(g, hx, hy, kx, ky, 3.6, 3.1, "O", "G", "o")
    capsule(g, kx, ky, fx, fy - 4, 3.1, 2.4, "O", "G", "o")
    put(g, kx, ky + 1, "o")
    put(g, kx - 1, ky + 2, "u")

    # Iconic Dragon Ball Boots (Royal navy, vertical red stripe, gold ties)
    capsule(g, fx, fy - 4, fx, fy, 2.6, 2.6, "B", "C", "b")
    rect(g, fx - 2, fy - 1, 6, 3, "B")
    # Bright golden ankle collar / ties across top of boot
    line(g, fx - 2, fy - 3, fx + 2, fy - 3, "Y")
    # Vertical crimson center ribbon running down front of boot
    line(g, fx, fy - 2, fx, fy + 1, "R")
    # Dark black boot sole grip
    line(g, fx - 2, fy + 1, fx + 3, fy + 1, "K")


def build_goku_frames(ssj=False):
    frames = []

    # 0-3: Idle (4 frames of martial arts guard stance with dynamic breathing)
    for dy, gx, sw in [(0, 0, 0), (1, 0, 1), (1, 1, 1), (0, 0, 0)]:
        g = new_frame()
        draw_goku_leg(g, 26, 43, 24, 50, 23, 57)
        draw_goku_leg(g, 33, 43, 36, 50, 37, 57)
        draw_goku_torso(g, 29, 28 + dy, sash_swing=sw)
        # Martial arts guard: left fist raised, right fist chambered by ribs
        draw_goku_arm(g, 25, 31 + dy, 23, 36 + dy, 29, 36 + dy)
        draw_goku_arm(g, 34, 31 + dy, 37, 36 + dy, 41 + gx, 33 + dy)
        draw_goku_head(g, 30, 20 + dy, ssj=ssj)
        frames.append(g)

    # 4-7: Walk (4 frames)
    walk_poses = [
        (-1, 25, 50, 22, 57, 35, 49, 39, 57, 22, 36, 39, 34),
        (0, 28, 50, 29, 57, 33, 46, 34, 53, 27, 37, 35, 35),
        (-1, 34, 49, 38, 57, 26, 50, 23, 57, 36, 36, 24, 36),
        (0, 32, 47, 31, 54, 28, 50, 29, 57, 33, 37, 27, 36),
    ]
    for dy, klx, kly, flx, fly, krx, kry, frx, fry, a1x, a1y, a2x, a2y in walk_poses:
        g = new_frame()
        draw_goku_leg(g, 28, 43 + dy, klx, kly, flx, fly)
        draw_goku_leg(g, 33, 43 + dy, krx, kry, frx, fry)
        draw_goku_torso(g, 30, 28 + dy, lean=1, sash_swing=2)
        draw_goku_arm(g, 26, 31 + dy, 24, 36 + dy, a1x, a1y)
        draw_goku_arm(g, 35, 31 + dy, 36, 36 + dy, a2x, a2y)
        draw_goku_head(g, 32, 20 + dy, ssj=ssj)
        frames.append(g)

    # 8-11: Run / Dash (4 frames dynamic low-center-of-gravity martial arts sprint)
    run_poses = [
        (-1, 23, 50, 17, 57, 38, 48, 44, 55, 18, 35, 42, 34),
        (1, 28, 49, 26, 57, 35, 45, 32, 52, 22, 37, 38, 36),
        (-1, 37, 48, 43, 56, 24, 50, 18, 57, 40, 35, 20, 36),
        (1, 34, 46, 31, 53, 29, 49, 27, 57, 35, 37, 24, 36),
    ]
    for dy, klx, kly, flx, fly, krx, kry, frx, fry, a1x, a1y, a2x, a2y in run_poses:
        g = new_frame()
        draw_goku_leg(g, 28, 43 + dy, klx, kly, flx, fly)
        draw_goku_leg(g, 32, 43 + dy, krx, kry, frx, fry)
        draw_goku_torso(g, 30, 29 + dy, lean=3, sash_swing=6)
        draw_goku_arm(g, 27, 32 + dy, 23, 36 + dy, a1x, a1y)
        draw_goku_arm(g, 36, 32 + dy, 39, 35 + dy, a2x, a2y)
        draw_goku_head(g, 35, 21 + dy, ssj=ssj, mouth="grit", tilt=1)
        frames.append(g)

    # 12-15: Jump (takeoff, rise, fall, landing squash)
    # 12: takeoff squash
    g = new_frame()
    draw_goku_leg(g, 26, 44, 22, 51, 24, 57)
    draw_goku_leg(g, 33, 44, 37, 50, 36, 57)
    draw_goku_torso(g, 29, 30, lean=2)
    draw_goku_arm(g, 25, 33, 21, 38, 19, 39)
    draw_goku_arm(g, 34, 33, 38, 37, 41, 35)
    draw_goku_head(g, 32, 22, ssj=ssj)
    frames.append(g)
    # 13: rise
    g = new_frame()
    draw_goku_leg(g, 27, 41, 24, 49, 22, 55)
    draw_goku_leg(g, 33, 40, 39, 42, 37, 49)
    draw_goku_torso(g, 29, 26, lean=1, sash_swing=3)
    draw_goku_arm(g, 25, 29, 20, 27, 18, 23)
    draw_goku_arm(g, 34, 29, 39, 27, 42, 24)
    draw_goku_head(g, 31, 18, ssj=ssj, look_up=1)
    frames.append(g)
    # 14: fall
    g = new_frame()
    draw_goku_leg(g, 27, 41, 23, 48, 20, 55)
    draw_goku_leg(g, 33, 41, 37, 48, 40, 54)
    draw_goku_torso(g, 29, 27, lean=0, sash_swing=2)
    draw_goku_arm(g, 25, 30, 19, 26, 17, 22)
    draw_goku_arm(g, 34, 30, 40, 26, 43, 23)
    draw_goku_head(g, 30, 19, ssj=ssj)
    frames.append(g)
    # 15: land squash
    g = new_frame()
    draw_goku_leg(g, 25, 45, 20, 51, 21, 57)
    draw_goku_leg(g, 34, 45, 39, 51, 39, 57)
    draw_goku_torso(g, 29, 32, lean=2, sash_swing=1)
    draw_goku_arm(g, 24, 35, 19, 39, 17, 42)
    draw_goku_arm(g, 34, 35, 40, 39, 42, 42)
    draw_goku_head(g, 31, 24, ssj=ssj, mouth="grit")
    frames.append(g)

    # 16-19: Punch Combo (windup, straight jab, cross windup, rising dragon uppercut)
    # 16: Windup
    g = new_frame()
    draw_goku_leg(g, 26, 43, 23, 50, 22, 57)
    draw_goku_leg(g, 33, 43, 36, 50, 37, 57)
    draw_goku_torso(g, 28, 28, lean=-1)
    draw_goku_arm(g, 33, 31, 38, 35, 42, 34)
    draw_goku_arm(g, 24, 31, 20, 35, 18, 33)
    draw_goku_head(g, 29, 20, ssj=ssj)
    frames.append(g)
    # 17: Straight Jab
    g = new_frame()
    draw_goku_leg(g, 26, 43, 22, 50, 19, 57)
    draw_goku_leg(g, 34, 43, 39, 49, 42, 57)
    draw_goku_torso(g, 31, 29, lean=3, sash_swing=4)
    draw_goku_arm(g, 27, 32, 22, 36, 19, 35)
    draw_goku_arm(g, 36, 31, 45, 31, 54, 30, fist_size=2.8)
    line(g, 44, 28, 51, 28, "M")
    line(g, 43, 33, 52, 33, "Y")
    draw_goku_head(g, 34, 21, ssj=ssj, mouth="shout", tilt=1)
    frames.append(g)
    # 18: Cross windup
    g = new_frame()
    draw_goku_leg(g, 26, 43, 24, 50, 23, 57)
    draw_goku_leg(g, 34, 43, 38, 50, 39, 57)
    draw_goku_torso(g, 30, 29, lean=1)
    draw_goku_arm(g, 26, 32, 24, 39, 21, 41)
    draw_goku_arm(g, 35, 32, 40, 35, 44, 33)
    draw_goku_head(g, 32, 21, ssj=ssj, mouth="grit")
    frames.append(g)
    # 19: Rising Dragon Uppercut
    g = new_frame()
    draw_goku_leg(g, 27, 43, 23, 50, 20, 57)
    draw_goku_leg(g, 34, 42, 38, 49, 40, 57)
    draw_goku_torso(g, 31, 27, lean=2, sash_swing=5)
    draw_goku_arm(g, 26, 30, 22, 36, 20, 37)
    draw_goku_arm(g, 35, 29, 42, 24, 50, 16, fist_size=2.8)
    line(g, 46, 23, 52, 16, "M")
    draw_goku_head(g, 33, 19, ssj=ssj, mouth="shout", look_up=1)
    frames.append(g)

    # 20-23: Kick Combo (chamber, extended roundhouse, recover, flying air kick)
    # 20: Chamber
    g = new_frame()
    draw_goku_leg(g, 26, 43, 24, 50, 23, 57)
    draw_goku_leg(g, 32, 42, 38, 38, 36, 45)
    draw_goku_torso(g, 28, 28, lean=-1)
    draw_goku_arm(g, 24, 31, 20, 29, 22, 25)
    draw_goku_arm(g, 33, 31, 37, 30, 39, 27)
    draw_goku_head(g, 28, 20, ssj=ssj)
    frames.append(g)
    # 21: High Roundhouse Extension
    g = new_frame()
    draw_goku_leg(g, 25, 43, 23, 50, 21, 57)
    draw_goku_leg(g, 31, 41, 43, 34, 56, 26)
    line(g, 46, 25, 54, 22, "M")
    draw_goku_torso(g, 26, 29, lean=-2, sash_swing=5)
    draw_goku_arm(g, 22, 32, 17, 28, 16, 24)
    draw_goku_arm(g, 30, 32, 35, 30, 37, 28)
    draw_goku_head(g, 26, 21, ssj=ssj, mouth="shout")
    frames.append(g)
    # 22: Recover
    g = new_frame()
    draw_goku_leg(g, 26, 43, 24, 50, 23, 57)
    draw_goku_leg(g, 33, 43, 37, 46, 41, 52)
    draw_goku_torso(g, 28, 28)
    draw_goku_arm(g, 24, 31, 21, 35, 25, 34)
    draw_goku_arm(g, 33, 31, 37, 34, 40, 31)
    draw_goku_head(g, 29, 20, ssj=ssj)
    frames.append(g)
    # 23: Flying Dragon Kick
    g = new_frame()
    draw_goku_leg(g, 25, 41, 21, 45, 17, 49)
    draw_goku_leg(g, 31, 40, 43, 38, 56, 34)
    line(g, 45, 32, 55, 30, "M")
    draw_goku_torso(g, 26, 27, lean=-2, sash_swing=6)
    draw_goku_arm(g, 22, 30, 16, 27, 15, 23)
    draw_goku_arm(g, 31, 30, 36, 28, 39, 26)
    draw_goku_head(g, 26, 19, ssj=ssj, mouth="shout")
    frames.append(g)

    # 24-25: Ki Blast (gather, fire)
    for step, hx in [(0, 41), (1, 52)]:
        g = new_frame()
        draw_goku_leg(g, 26, 43, 24, 50, 22, 57)
        draw_goku_leg(g, 33, 43, 37, 50, 39, 57)
        draw_goku_torso(g, 30, 28, lean=1 + step)
        draw_goku_arm(g, 26, 31, 22, 36, 20, 35)
        draw_goku_arm(g, 35, 31, 41, 31, hx, 30)
        if step == 1:
            ellipse(g, hx + 2, 30, 2.4, 2.4, "Y")
            put(g, hx + 2, 30, "M")
        draw_goku_head(g, 32 + step, 20, ssj=ssj, mouth="shout" if step else "grit")
        frames.append(g)

    # 26-28: Kamehameha (cup1, cup2, fire)
    for step in range(3):
        g = new_frame()
        if step < 2:
            draw_goku_leg(g, 25, 44, 21, 51, 19, 57)
            draw_goku_leg(g, 34, 44, 38, 51, 40, 57)
            draw_goku_torso(g, 29, 30, lean=-1)
            draw_goku_arm(g, 25, 33, 21, 39, 17, 39 + step)
            draw_goku_arm(g, 33, 33, 26, 40, 19, 41 + step)
            draw_goku_head(g, 30, 22, ssj=ssj, mouth="grit")
        else:
            # Full double-palm forward thrust
            draw_goku_leg(g, 25, 43, 21, 50, 18, 57)
            draw_goku_leg(g, 35, 43, 41, 49, 44, 57)
            draw_goku_torso(g, 32, 29, lean=3, sash_swing=6)
            draw_goku_arm(g, 28, 31, 38, 31, 49, 30)
            draw_goku_arm(g, 37, 32, 44, 32, 52, 32)
            draw_goku_head(g, 35, 21, ssj=ssj, mouth="shout", tilt=1)
        frames.append(g)

    # 29-30: Charge Ki (2 frames power flare)
    for dy in (0, 1):
        g = new_frame()
        draw_goku_leg(g, 25, 44, 21, 51, 19, 57)
        draw_goku_leg(g, 34, 44, 38, 51, 40, 57)
        draw_goku_torso(g, 29, 30 + dy, sash_swing=5 + dy)
        draw_goku_arm(g, 24, 33 + dy, 19, 38 + dy, 17, 42 + dy)
        draw_goku_arm(g, 34, 33 + dy, 40, 38 + dy, 42, 42 + dy)
        draw_goku_head(g, 29, 22 + dy, ssj=ssj, mouth="shout")
        frames.append(g)

    # 31-33: Hit stagger, Airborne knockback, Recovery
    for lean, airborne in [(-3, False), (-5, True), (-1, False)]:
        g = new_frame()
        if airborne:
            draw_goku_leg(g, 26, 41, 21, 45, 16, 48)
            draw_goku_leg(g, 32, 42, 34, 49, 33, 55)
            draw_goku_torso(g, 27, 29, lean=lean, sash_swing=5)
            draw_goku_arm(g, 22, 31, 16, 27, 13, 22)
            draw_goku_arm(g, 31, 32, 37, 29, 41, 24)
            draw_goku_head(g, 24, 22, ssj=ssj, mouth="shout")
        else:
            draw_goku_leg(g, 26, 43, 23, 50, 21, 57)
            draw_goku_leg(g, 33, 43, 37, 50, 39, 56)
            draw_goku_torso(g, 28, 29, lean=lean, sash_swing=3)
            draw_goku_arm(g, 23, 31, 18, 28, 15, 24)
            draw_goku_arm(g, 32, 32, 38, 30, 41, 27)
            draw_goku_head(g, 27, 21, ssj=ssj, mouth="grit")
        frames.append(g)

    # 34-35: Transform (crouch, burst roar)
    g = new_frame()
    draw_goku_leg(g, 25, 44, 21, 51, 19, 57)
    draw_goku_leg(g, 34, 44, 38, 51, 40, 57)
    draw_goku_torso(g, 29, 31)
    draw_goku_arm(g, 25, 34, 22, 40, 25, 43)
    draw_goku_arm(g, 34, 34, 37, 40, 34, 43)
    draw_goku_head(g, 29, 23, ssj=ssj, mouth="grit")
    frames.append(g)

    g = new_frame()
    draw_goku_leg(g, 25, 44, 21, 51, 19, 57)
    draw_goku_leg(g, 34, 44, 38, 51, 40, 57)
    draw_goku_torso(g, 29, 28, sash_swing=7)
    draw_goku_arm(g, 24, 31, 17, 26, 13, 20)
    draw_goku_arm(g, 34, 31, 41, 26, 45, 20)
    draw_goku_head(g, 29, 20, ssj=True, mouth="shout", look_up=1)
    frames.append(g)

    # 36-37: KO (airborne tumble, flat defeated)
    g = new_frame()
    draw_goku_leg(g, 26, 41, 20, 44, 14, 46)
    draw_goku_leg(g, 30, 43, 26, 49, 22, 54)
    draw_goku_torso(g, 31, 31, lean=-4)
    draw_goku_arm(g, 27, 32, 22, 27, 18, 23)
    draw_goku_arm(g, 35, 34, 40, 32, 44, 30)
    draw_goku_head(g, 27, 24, ssj=ssj, mouth="grit")
    frames.append(g)

    g = new_frame()
    capsule(g, 11, 53, 24, 53, 3.2, 3.0, "O", "G", "o")
    rect(g, 10, 50, 5, 6, "B")
    capsule(g, 25, 52, 38, 52, 4.2, 4.0, "O", "G", "o")
    rect(g, 25, 48, 3, 8, "B")
    ellipse(g, 43, 52, 4.5, 4.0, "S")
    tri(g, 46, 50, 55, 45, 51, 54, "H")
    tri(g, 44, 48, 52, 43, 49, 50, "H")
    frames.append(g)

    return frames


# ---------------------------------------------------------------------------
# ENEMY & BOSS SPRITES (64x64, 12 frames each)
# ---------------------------------------------------------------------------
def build_scout_frames():
    """Frieza Scout with winged shoulder pauldrons, green scouter, alien skin."""
    frames = []
    poses = [
        (0, 0, (26, 50, 24, 57), (34, 50, 36, 57), (22, 36, 27, 36), (37, 36, 41, 33), "idle"),
        (1, 0, (26, 50, 24, 57), (34, 50, 36, 57), (22, 37, 27, 37), (37, 37, 41, 34), "idle"),
        (-1, 1, (24, 50, 21, 57), (36, 49, 39, 57), (21, 36, 20, 35), (37, 36, 41, 34), "walk"),
        (0, 1, (28, 50, 29, 57), (34, 46, 34, 53), (24, 37, 27, 37), (35, 36, 37, 35), "walk"),
        (-1, 1, (35, 49, 38, 57), (25, 50, 22, 57), (26, 36, 36, 36), (35, 37, 24, 36), "walk"),
        (0, 1, (32, 47, 31, 54), (28, 50, 29, 57), (27, 37, 32, 36), (34, 37, 27, 37), "walk"),
        (0, -1, (25, 50, 23, 57), (34, 50, 37, 57), (21, 34, 19, 31), (37, 34, 40, 33), "windup"),
        (0, 3, (24, 50, 20, 57), (37, 49, 42, 57), (22, 36, 19, 35), (41, 32, 53, 31), "attack"),
        (0, 2, (25, 50, 22, 57), (35, 50, 39, 57), (22, 36, 19, 36), (40, 32, 49, 31), "special"),
        (0, -3, (25, 50, 22, 57), (35, 50, 38, 56), (19, 30, 16, 25), (37, 30, 41, 26), "hit"),
        (0, -4, (22, 45, 17, 49), (28, 49, 24, 54), (20, 29, 16, 24), (39, 32, 44, 30), "ko1"),
        (0, 0, None, None, None, None, "ko2"),
    ]
    for dy, lean, legL, legR, armB, armF, mode in poses:
        g = new_frame()
        if mode == "ko2":
            capsule(g, 12, 53, 24, 53, 3.0, 2.6, "P", "V", "p")
            rect(g, 10, 50, 5, 6, "W")
            capsule(g, 25, 52, 38, 52, 4.2, 4.0, "W", "L", "w")
            rect(g, 26, 48, 3, 8, "P")
            ellipse(g, 43, 52, 4.5, 4.0, "S")
            rect(g, 43, 49, 3, 2, "G")
            frames.append(g)
            continue

        cx = 30 + lean
        capsule(g, cx - 3, 42 + dy, legL[0], legL[1], 3.0, 2.5, "P", "V", "p")
        capsule(g, legL[0], legL[1], legL[2], legL[3] - 2, 2.5, 2.1, "P", "V", "p")
        rect(g, legL[2] - 2, legL[3] - 2, 6, 4, "W")
        capsule(g, cx + 2, 42 + dy, legR[0], legR[1], 3.0, 2.5, "P", "V", "p")
        capsule(g, legR[0], legR[1], legR[2], legR[3] - 2, 2.5, 2.1, "P", "V", "p")
        rect(g, legR[2] - 2, legR[3] - 2, 6, 4, "W")

        # Frieza-force battle armor with pointed winged shoulder pauldrons
        capsule(g, cx, 30 + dy, cx, 40 + dy, 5.5, 4.8, "W", "L", "w")
        rect(g, cx - 5, 38 + dy, 11, 2, "P")
        tri(g, cx - 7, 40 + dy, cx - 2, 40 + dy, cx - 6, 46 + dy, "W")
        tri(g, cx + 2, 40 + dy, cx + 7, 40 + dy, cx + 6, 46 + dy, "W")
        rect(g, cx - 2, 31 + dy, 5, 5, "P")
        # Winged pauldrons
        tri(g, cx - 11, 26 + dy, cx - 4, 29 + dy, cx - 5, 33 + dy, "W")
        tri(g, cx + 4, 29 + dy, cx + 11, 26 + dy, cx + 5, 33 + dy, "W")

        capsule(g, cx - 5, 32 + dy, armB[0], armB[1], 2.0, 1.8, "P", "V", "p")
        capsule(g, armB[0], armB[1], armB[2], armB[3], 1.8, 1.8, "S", "T", "s")
        capsule(g, cx + 5, 32 + dy, armF[0], armF[1], 2.2, 2.0, "P", "V", "p")
        capsule(g, armF[0], armF[1], armF[2], armF[3], 2.0, 2.0, "S", "T", "s")
        ellipse(g, armF[2], armF[3], 2.2, 2.2, "S")

        # Alien head with twin back-swept ear fins & glowing green scouter
        hx, hy = cx + 1, 21 + dy
        ellipse(g, hx, hy + 1, 4.5, 4.7, "S")
        tri(g, hx - 4, hy - 2, hx - 9, hy - 6, hx - 2, hy - 4, "P")
        ellipse(g, hx - 1, hy - 3, 4.8, 2.4, "P")
        rect(g, hx - 3, hy - 1, 2, 3, "W")
        rect(g, hx, hy - 1, 5, 2, "G")
        put(g, hx + 4, hy - 1, "g")
        line(g, hx + 1, hy + 3, hx + 3, hy + 3, "K")
        frames.append(g)
    return frames


def build_gremlin_frames():
    """Saibaman with bulbous cranium fissures, sunken red eyes, hunched stance."""
    frames = []
    poses = [
        (0, 2, (24, 51, 21, 57), (35, 51, 38, 57), (22, 41, 29, 43), (38, 40, 44, 41), "idle"),
        (1, 2, (24, 52, 21, 57), (35, 52, 38, 57), (22, 42, 29, 44), (38, 41, 44, 42), "idle"),
        (-1, 3, (22, 51, 18, 57), (37, 49, 40, 56), (21, 41, 19, 42), (39, 40, 45, 39), "walk"),
        (-3, 3, (25, 48, 22, 53), (36, 47, 39, 52), (22, 38, 27, 39), (39, 37, 46, 36), "walk"),
        (-1, 3, (37, 50, 40, 57), (23, 51, 19, 57), (24, 41, 34, 42), (37, 41, 27, 42), "walk"),
        (0, 3, (31, 49, 30, 55), (27, 51, 27, 57), (24, 41, 30, 41), (37, 40, 43, 41), "walk"),
        (2, 0, (23, 52, 20, 57), (36, 52, 39, 57), (18, 38, 15, 33), (37, 38, 40, 35), "windup"),
        (-2, 5, (21, 49, 16, 55), (38, 48, 44, 54), (20, 39, 17, 38), (43, 35, 54, 33), "attack"),
        (-2, 4, (22, 50, 18, 56), (37, 49, 42, 55), (21, 39, 18, 37), (42, 36, 51, 35), "special"),
        (0, -2, (23, 51, 20, 57), (36, 51, 39, 56), (18, 35, 15, 30), (38, 35, 42, 31), "hit"),
        (0, -3, (20, 46, 15, 50), (28, 50, 24, 54), (19, 34, 15, 29), (39, 36, 44, 34), "ko1"),
        (0, 0, None, None, None, None, "ko2"),
    ]
    for dy, lean, legL, legR, armB, armF, mode in poses:
        g = new_frame()
        if mode == "ko2":
            ellipse(g, 24, 53, 9, 4.5, "G")
            ellipse(g, 24, 52, 5, 2.5, "L")
            ellipse(g, 36, 52, 5, 4.5, "B")
            frames.append(g)
            continue

        cx = 28 + lean
        capsule(g, cx - 4, 46 + dy, legL[0], legL[1], 3.0, 2.3, "G", "L", "g")
        capsule(g, legL[0], legL[1], legL[2], legL[3], 2.3, 1.9, "G", "L", "g")
        put(g, legL[2] + 2, legL[3], "W")
        capsule(g, cx + 3, 46 + dy, legR[0], legR[1], 3.0, 2.3, "G", "L", "g")
        capsule(g, legR[0], legR[1], legR[2], legR[3], 2.3, 1.9, "G", "L", "g")
        put(g, legR[2] + 3, legR[3], "W")

        # Hunched bio-torso with abdominal lines
        ellipse(g, cx, 40 + dy, 6.8, 6.2, "G")
        ellipse(g, cx + 1, 38 + dy, 3.6, 3.6, "L")
        capsule(g, cx - 5, 37 + dy, armB[0], armB[1], 2.1, 1.8, "G", "L", "g")
        capsule(g, armB[0], armB[1], armB[2], armB[3], 1.8, 1.6, "G", "L", "g")
        put(g, armB[2] + 2, armB[3], "W")
        capsule(g, cx + 5, 37 + dy, armF[0], armF[1], 2.2, 1.9, "G", "L", "g")
        capsule(g, armF[0], armF[1], armF[2], armF[3], 1.9, 1.7, "G", "L", "g")
        line(g, armF[2] + 1, armF[3] - 1, armF[2] + 4, armF[3] - 2, "W")
        line(g, armF[2] + 1, armF[3] + 1, armF[2] + 4, armF[3] + 1, "W")

        # Forward-thrust bulbous cranium with distinct brain clefts
        hx, hy = cx + 4, 30 + dy
        ellipse(g, hx, hy + 1, 5.8, 5.0, "G")
        ellipse(g, hx, hy - 3, 5.4, 3.4, "B")
        line(g, hx - 3, hy - 4, hx + 3, hy - 4, "T")
        # Deep cranium fissure
        line(g, hx, hy - 5, hx, hy - 1, "d")
        line(g, hx - 2, hy - 3, hx - 2, hy - 1, "d")
        line(g, hx + 2, hy - 3, hx + 2, hy - 1, "d")
        # Sunken menacing red eyes
        put(g, hx + 2, hy, "R")
        put(g, hx + 4, hy, "R")
        line(g, hx + 1, hy + 3, hx + 5, hy + 3, "W")
        frames.append(g)
    return frames


def build_blaster_frames():
    """Ki Trooper with crimson cape, visor helmet, forearm blaster."""
    frames = []
    poses = [
        (0, 0, (26, 50, 24, 57), (34, 50, 36, 57), (22, 36, 26, 36), (37, 36, 42, 34), "idle"),
        (1, 0, (26, 50, 24, 57), (34, 50, 36, 57), (22, 37, 26, 37), (37, 37, 42, 35), "idle"),
        (-1, 1, (24, 50, 21, 57), (36, 49, 39, 57), (21, 36, 20, 35), (37, 35, 42, 34), "walk"),
        (0, 1, (28, 50, 29, 57), (34, 46, 34, 53), (24, 37, 27, 37), (36, 36, 40, 35), "walk"),
        (-1, 1, (35, 49, 38, 57), (25, 50, 22, 57), (26, 36, 34, 36), (36, 36, 41, 35), "walk"),
        (0, 1, (32, 47, 31, 54), (28, 50, 29, 57), (26, 37, 30, 36), (36, 36, 41, 35), "walk"),
        (0, -1, (25, 50, 23, 57), (34, 50, 37, 57), (21, 35, 19, 34), (37, 34, 43, 33), "windup"),
        (0, 1, (24, 50, 21, 57), (35, 50, 38, 57), (22, 36, 20, 35), (41, 33, 50, 32), "attack"),
        (0, 1, (24, 50, 21, 57), (35, 50, 38, 57), (22, 36, 20, 35), (41, 33, 50, 32), "special"),
        (0, -3, (25, 50, 22, 57), (35, 50, 38, 56), (19, 30, 16, 26), (37, 30, 41, 27), "hit"),
        (0, -4, (22, 45, 17, 49), (28, 49, 24, 54), (20, 29, 16, 24), (39, 32, 44, 30), "ko1"),
        (0, 0, None, None, None, None, "ko2"),
    ]
    for dy, lean, legL, legR, armB, armF, mode in poses:
        g = new_frame()
        if mode == "ko2":
            capsule(g, 12, 53, 24, 53, 3.0, 2.6, "A", "L", "a")
            capsule(g, 25, 52, 38, 52, 4.2, 4.0, "C", "M", "c")
            ellipse(g, 43, 52, 4.5, 4.0, "S")
            frames.append(g)
            continue

        cx = 30 + lean
        capsule(g, cx - 3, 42 + dy, legL[0], legL[1], 3.0, 2.5, "A", "L", "a")
        capsule(g, legL[0], legL[1], legL[2], legL[3], 2.5, 2.2, "A", "L", "a")
        rect(g, legL[2] - 2, legL[3] - 2, 5, 3, "C")
        capsule(g, cx + 2, 42 + dy, legR[0], legR[1], 3.0, 2.5, "A", "L", "a")
        capsule(g, legR[0], legR[1], legR[2], legR[3], 2.5, 2.2, "A", "L", "a")
        rect(g, legR[2] - 2, legR[3] - 2, 5, 3, "C")

        # Flowing sniper cape + dark armor + Ki cannon
        tri(g, cx - 5, 29 + dy, cx - 13, 47 + dy, cx - 2, 43 + dy, "c")
        capsule(g, cx, 30 + dy, cx, 40 + dy, 5.5, 4.8, "A", "L", "a")
        rect(g, cx - 4, 31 + dy, 8, 5, "C")
        rect(g, cx - 5, 38 + dy, 10, 2, "Y")
        capsule(g, cx - 5, 32 + dy, armB[0], armB[1], 2.0, 1.8, "A", "L", "a")
        capsule(g, armB[0], armB[1], armB[2], armB[3], 1.8, 1.8, "S", None, "s")
        capsule(g, cx + 5, 32 + dy, armF[0], armF[1], 2.2, 2.2, "C", "M", "c")
        capsule(g, armF[0], armF[1], armF[2], armF[3], 2.8, 2.5, "C", "M", "c")
        if mode == "windup":
            ellipse(g, armF[2] + 2, armF[3], 2.5, 2.5, "Y")
        elif mode in ("attack", "special"):
            ellipse(g, armF[2] + 2, armF[3], 3.2, 3.2, "R")
            put(g, armF[2] + 2, armF[3], "Y")

        hx, hy = cx + 1, 21 + dy
        ellipse(g, hx, hy + 1, 4.5, 4.6, "S")
        tri(g, hx - 6, hy - 2, hx - 9, hy - 9, hx + 4, hy - 3, "A")
        rect(g, hx - 4, hy - 4, 9, 3, "A")
        line(g, hx - 6, hy - 7, hx + 3, hy - 4, "L")
        rect(g, hx, hy - 1, 5, 2, "R")
        put(g, hx + 2, hy - 1, "Y")
        frames.append(g)
    return frames


def build_heavy_or_boss(kind):
    pal = {
        "brute": PAL_BRUTE,
        "boss1": PAL_BOSS1,
        "boss2": PAL_BOSS2,
        "boss3": PAL_BOSS3,
        "boss4": PAL_BOSS4,
    }[kind]
    frames = []
    poses = [
        (0, 0, (25, 48, 22, 57), (36, 48, 38, 57), (20, 34, 24, 36), (40, 34, 44, 32), "idle"),
        (1, 0, (25, 48, 22, 57), (36, 48, 38, 57), (20, 35, 24, 37), (40, 35, 44, 33), "idle"),
        (-1, 1, (23, 48, 19, 57), (38, 47, 42, 57), (19, 34, 17, 34), (40, 34, 45, 32), "walk"),
        (0, 1, (28, 48, 29, 57), (36, 44, 36, 52), (22, 35, 26, 36), (38, 34, 41, 33), "walk"),
        (-1, 1, (37, 47, 41, 57), (24, 48, 20, 57), (24, 34, 36, 35), (38, 35, 24, 35), "walk"),
        (0, 1, (34, 45, 33, 53), (28, 48, 29, 57), (25, 35, 31, 35), (36, 35, 28, 36), "walk"),
        (0, -1, (24, 48, 21, 57), (36, 48, 39, 57), (19, 31, 16, 26), (39, 31, 42, 27), "windup"),
        (0, 3, (23, 48, 18, 57), (39, 47, 45, 57), (20, 34, 16, 33), (44, 29, 56, 28), "attack"),
        (-2, 1, (24, 47, 21, 55), (37, 47, 40, 55), (17, 29, 13, 23), (43, 28, 51, 24), "special"),
        (0, -3, (24, 48, 20, 57), (37, 48, 41, 56), (17, 28, 14, 22), (40, 28, 45, 24), "hit"),
        (0, -4, (21, 43, 15, 47), (29, 47, 24, 52), (18, 27, 14, 22), (41, 30, 46, 28), "ko1"),
        (0, 0, None, None, None, None, "ko2"),
    ]
    for dy, lean, legL, legR, armB, armF, mode in poses:
        g = new_frame()
        if mode == "ko2":
            if kind == "boss4":
                capsule(g, 11, 53, 24, 53, 3.2, 2.8, "W", "L", "w")
                capsule(g, 25, 52, 39, 52, 4.5, 4.2, "P", "C", "p")
                ellipse(g, 45, 52, 5, 4.2, "W")
            else:
                capsule(g, 10, 53, 24, 53, 3.8, 3.2, "A", None, "a")
                capsule(g, 25, 52, 41, 52, 5.2, 4.8, "Y" if "Y" in pal else "W", None, "y" if "y" in pal else "w")
                ellipse(g, 47, 52, 5, 4.5, "S" if "S" in pal else "W")
            frames.append(g)
            continue

        cx = 30 + lean
        leg_c = "W" if kind == "boss4" else ("A" if "A" in pal else "W")
        leg_hi = "L" if kind == "boss4" else None
        leg_sh = "w" if kind == "boss4" else "a"
        boot_c = "w" if kind == "boss4" else ("Y" if kind in ("brute", "boss2") else "W")

        capsule(g, cx - 4, 40 + dy, legL[0], legL[1], 3.6, 3.0, leg_c, leg_hi, leg_sh)
        capsule(g, legL[0], legL[1], legL[2], legL[3] - 2, 3.0, 2.5, leg_c, leg_hi, leg_sh)
        rect(g, legL[2] - 3, legL[3] - 3, 7, 4, boot_c)
        capsule(g, cx + 4, 40 + dy, legR[0], legR[1], 3.6, 3.0, leg_c, leg_hi, leg_sh)
        capsule(g, legR[0], legR[1], legR[2], legR[3] - 2, 3.0, 2.5, leg_c, leg_hi, leg_sh)
        rect(g, legR[2] - 3, legR[3] - 3, 7, 4, boot_c)

        # Emperor Frost Tail: long swaying tail
        if kind == "boss4":
            tail_sway = math.sin(len(frames) * 1.2) * 3
            capsule(g, cx - 5, 38 + dy, cx - 15, 33 + dy + tail_sway, 2.4, 2.0, "W", "L", "w")
            capsule(g, cx - 15, 33 + dy + tail_sway, cx - 21, 38 + dy + tail_sway * 1.5, 2.0, 1.4, "W", None, "w")

        if kind == "boss4":
            capsule(g, cx, 26 + dy, cx, 38 + dy, 6.2, 5.0, "W", "L", "w")
            ellipse(g, cx + 1, 30 + dy, 3.5, 3.0, "P")
            put(g, cx + 2, 29 + dy, "C")
            rect(g, cx - 6, 36 + dy, 12, 2, "w")
        else:
            armor_c = "W" if kind == "boss3" else "A"
            armor_sh = "w" if kind == "boss3" else "a"
            plate_c = "Y" if "Y" in pal else "W"
            plate_hi = "G" if "G" in pal else "W"
            plate_sh = "y" if "y" in pal else "w"
            capsule(g, cx, 27 + dy, cx, 39 + dy, 7.5, 6.0, armor_c, None, armor_sh)
            capsule(g, cx, 28 + dy, cx, 36 + dy, 6.2, 5.2, plate_c, plate_hi, plate_sh)
            tri(g, cx - 13, 24 + dy, cx - 4, 24 + dy, cx - 5, 30 + dy, plate_c)
            tri(g, cx + 4, 24 + dy, cx + 13, 24 + dy, cx + 5, 30 + dy, plate_c)
            line(g, cx - 12, 24 + dy, cx - 5, 24 + dy, plate_hi)
            line(g, cx + 5, 24 + dy, cx + 12, 24 + dy, plate_hi)
            rect(g, cx - 7, 37 + dy, 14, 3, "R" if kind == "boss1" else plate_sh)

        arm_c = "W" if kind == "boss4" else "S"
        arm_hi = "L"
        arm_sh = "w" if kind == "boss4" else "s"
        capsule(g, cx - 7, 27 + dy, armB[0], armB[1], 2.8, 2.3, arm_c, arm_hi, arm_sh)
        capsule(g, armB[0], armB[1], armB[2], armB[3], 2.3, 2.2, arm_c, arm_hi, arm_sh)
        capsule(g, cx + 7, 27 + dy, armF[0], armF[1], 3.0, 2.5, arm_c, arm_hi, arm_sh)
        capsule(g, armF[0], armF[1], armF[2], armF[3], 2.5, 2.4, arm_c, arm_hi, arm_sh)
        fist_c = "P" if kind == "boss4" else ("R" if mode == "special" else arm_c)
        ellipse(g, armF[2], armF[3], 2.8, 2.8, fist_c)

        hx, hy = cx + 1, 18 + dy
        skin_c = "W" if kind == "boss4" else "S"
        ellipse(g, hx, hy + 1, 5.2, 5.2, skin_c)
        if kind != "boss4":
            rect(g, hx - 4, hy + 2, 2, 3, "s")
            put(g, hx + 3, hy + 1, "L")

        # Distinct heads
        if kind == "boss1":
            # Raditz-style long wild spiky hair mane cascading down back
            tri(g, hx - 4, hy - 2, hx - 18, hy + 12, hx - 4, hy + 16, "H")
            tri(g, hx - 5, hy - 3, hx - 16, hy + 2, hx - 3, hy + 7, "H")
            tri(g, hx - 4, hy - 4, hx - 13, hy - 12, hx, hy - 5, "H")
            tri(g, hx + 1, hy - 4, hx + 9, hy - 11, hx + 5, hy - 2, "H")
            line(g, hx - 13, hy + 4, hx - 6, hy + 10, "h")
            # Green scouter
            rect(g, hx, hy - 1, 5, 2, "R")
        elif kind == "boss2":
            tri(g, hx - 2, hy - 4, hx + 2, hy - 12, hx + 5, hy - 3, "H")
            put(g, hx + 3, hy, "R")
            put(g, hx + 4, hy, "R")
        elif kind == "boss3":
            tri(g, hx - 4, hy - 3, hx - 10, hy - 10, hx - 1, hy - 4, "S")
            tri(g, hx + 3, hy - 3, hx + 10, hy - 10, hx + 5, hy - 3, "S")
            rect(g, hx, hy - 1, 5, 2, "B")
            put(g, hx + 3, hy + 1, "R")
        elif kind == "brute":
            rect(g, hx, hy - 1, 5, 2, "R")
            line(g, hx - 3, hy - 3, hx + 2, hy - 3, "s")
        elif kind == "boss4":
            # Glossy purple dome (Frieza Final Form)
            ellipse(g, hx, hy - 3, 4.6, 2.8, "P")
            put(g, hx - 1, hy - 4, "C")
            put(g, hx + 3, hy, "R")
            put(g, hx + 4, hy, "R")
        frames.append(g)
    return build_sheet(frames, pal, 64, 64)


# ---------------------------------------------------------------------------
# EFFECTS SPRITESHEET (32x32 cells)
# ---------------------------------------------------------------------------
def build_effects_sheet():
    cell = 32
    n = 9
    sheet = Image.new("RGBA", (cell * n, cell), CLEAR)

    def circle_cell(idx, rings):
        im = Image.new("RGBA", (cell, cell), CLEAR)
        for r, col in rings:
            for y in range(cell):
                for x in range(cell):
                    if (x - 16) ** 2 + (y - 16) ** 2 <= r ** 2:
                        im.putpixel((x, y), col)
        sheet.paste(im, (idx * cell, 0))

    # 0: Blue Ki blast
    circle_cell(0, [(10, (38, 134, 240, 220)), (7, (108, 220, 255, 255)), (4, (248, 252, 255, 255))])
    # 1: SSJ Gold Ki blast
    circle_cell(1, [(10, (244, 150, 20, 220)), (7, (255, 230, 68, 255)), (4, (255, 252, 224, 255))])
    # 2: Enemy crimson Ki blast
    circle_cell(2, [(9, (188, 26, 84, 220)), (6, (255, 80, 110, 255)), (3, (255, 228, 232, 255))])

    # 3 & 4: Starburst hit sparks
    for idx, col_outer in [(3, (255, 220, 72, 255)), (4, (248, 120, 32, 255))]:
        im = Image.new("RGBA", (cell, cell), CLEAR)
        d = ImageDraw.Draw(im)
        for ang in range(0, 360, 45):
            rad = math.radians(ang)
            x2 = 16 + round(math.cos(rad) * 12)
            y2 = 16 + round(math.sin(rad) * 12)
            d.line([(16, 16), (x2, y2)], fill=col_outer, width=2)
        d.ellipse([12, 12, 20, 20], fill=(255, 255, 255, 255))
        sheet.paste(im, (idx * cell, 0))

    # 5 & 6: Dragon Ball flame auras
    for idx, c1, c2 in [
        (5, (60, 192, 255, 190), (210, 246, 255, 220)),
        (6, (248, 204, 44, 195), (255, 248, 164, 225)),
    ]:
        im = Image.new("RGBA", (cell, cell), CLEAR)
        d = ImageDraw.Draw(im)
        d.polygon([(4, 30), (8, 9), (13, 17), (16, 3), (20, 16), (25, 8), (28, 30)], fill=c1)
        d.polygon([(8, 30), (11, 15), (16, 9), (21, 15), (24, 30)], fill=c2)
        sheet.paste(im, (idx * cell, 0))

    # 7 & 8: Collectible Ki / HP orbs
    circle_cell(7, [(7, OUTLINE), (6, (44, 192, 248, 255)), (3, (224, 252, 255, 255))])
    circle_cell(8, [(7, OUTLINE), (6, (64, 212, 92, 255)), (3, (218, 255, 212, 255))])
    return sheet


# ---------------------------------------------------------------------------
# WORLD PROPS & LIVING-ENVIRONMENT SPRITESHEET (assets/effects/world_props.png)
# ---------------------------------------------------------------------------
def build_world_props():
    cell = 64
    sheet = Image.new("RGBA", (cell * 8, cell), CLEAR)

    # 0: Large Sculpted Cloud
    im = Image.new("RGBA", (cell, cell), CLEAR)
    d = ImageDraw.Draw(im)
    blobs = [(32, 34, 22, 9), (16, 37, 13, 6), (48, 38, 14, 6), (25, 28, 13, 8), (39, 30, 11, 7)]
    for cx, cy, rx, ry in blobs:
        d.ellipse([cx - rx, cy - ry + 2, cx + rx, cy + ry + 2], fill=(182, 136, 134, 235))
    for cx, cy, rx, ry in blobs:
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(244, 216, 192, 245))
    for cx, cy, rx, ry in blobs:
        d.ellipse([cx - rx * 0.8, cy - ry * 0.7 - 1, cx + rx * 0.8, cy + ry * 0.5 - 1], fill=(255, 248, 234, 255))
    sheet.paste(im, (0, 0))

    # 1: Small Sculpted Cloud
    im = Image.new("RGBA", (cell, cell), CLEAR)
    d = ImageDraw.Draw(im)
    blobs = [(32, 34, 15, 6), (21, 36, 9, 4), (42, 36, 10, 4), (30, 30, 9, 5)]
    for cx, cy, rx, ry in blobs:
        d.ellipse([cx - rx, cy - ry + 2, cx + rx, cy + ry + 2], fill=(182, 136, 134, 215))
    for cx, cy, rx, ry in blobs:
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(244, 216, 192, 230))
    for cx, cy, rx, ry in blobs:
        d.ellipse([cx - rx * 0.75, cy - ry * 0.65 - 1, cx + rx * 0.75, cy + ry * 0.45 - 1], fill=(255, 248, 234, 245))
    sheet.paste(im, (cell * 1, 0))

    # 2: Animated Bird Frames
    im = Image.new("RGBA", (cell, cell), CLEAR)
    d = ImageDraw.Draw(im)
    # Wings up at (32, 16)
    d.line([(24, 12), (28, 10), (32, 16), (36, 10), (40, 12)], fill=(48, 34, 46, 255), width=2)
    d.point((32, 17), fill=(92, 62, 68, 255))
    # Wings down at (32, 48)
    d.line([(24, 50), (28, 48), (32, 46), (36, 48), (40, 50)], fill=(48, 34, 46, 255), width=2)
    d.point((32, 45), fill=(92, 62, 68, 255))
    sheet.paste(im, (cell * 2, 0))

    # 3: Twisted Desert Tree
    im = Image.new("RGBA", (cell, cell), CLEAR)
    d = ImageDraw.Draw(im)
    d.polygon([(27, 62), (29, 34), (35, 34), (38, 62)], fill=(104, 62, 38, 255))
    d.polygon([(29, 34), (32, 34), (33, 62), (27, 62)], fill=(138, 86, 52, 255))
    d.line([(31, 36), (22, 28)], fill=(104, 62, 38, 255), width=3)
    d.line([(33, 36), (43, 29)], fill=(104, 62, 38, 255), width=3)
    for cx, cy, rx, ry, col in [
        (32, 22, 18, 10, (54, 96, 44, 255)),
        (20, 25, 11, 7, (54, 96, 44, 255)),
        (44, 25, 11, 7, (54, 96, 44, 255)),
        (32, 19, 15, 8, (86, 138, 58, 255)),
        (21, 22, 9, 5, (86, 138, 58, 255)),
        (43, 23, 8, 5, (86, 138, 58, 255)),
        (30, 15, 10, 5, (124, 178, 78, 255)),
    ]:
        d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=col)
    sheet.paste(im, (cell * 3, 0))

    # 4: Solid Boulder
    im = Image.new("RGBA", (cell, cell), CLEAR)
    d = ImageDraw.Draw(im)
    poly = [(10, 62), (12, 42), (20, 30), (35, 28), (48, 36), (54, 62)]
    d.polygon(poly, fill=(122, 66, 40, 255), outline=OUTLINE)
    d.polygon([(12, 42), (20, 30), (35, 28), (32, 62), (10, 62)], fill=(166, 94, 54, 255))
    d.polygon([(20, 30), (35, 28), (38, 36), (17, 39)], fill=(214, 134, 78, 255))
    d.line([(20, 30), (35, 28)], fill=(242, 176, 110, 255), width=2)
    d.line([(30, 38), (36, 49), (33, 59)], fill=OUTLINE, width=1)
    sheet.paste(im, (cell * 4, 0))

    # 5 & 6: Destructible Cracked Boulder (5=intact, 6=damaged)
    for idx, damaged in [(5, False), (6, True)]:
        im = Image.new("RGBA", (cell, cell), CLEAR)
        d = ImageDraw.Draw(im)
        poly = [(14, 62), (16, 40), (24, 28), (40, 29), (49, 43), (50, 62)]
        d.polygon(poly, fill=(144, 82, 52, 255), outline=OUTLINE)
        d.polygon([(16, 40), (24, 28), (36, 30), (32, 62), (14, 62)], fill=(192, 118, 72, 255))
        d.line([(24, 28), (39, 29)], fill=(246, 188, 120, 255), width=2)
        crack_col = (255, 212, 92, 255) if damaged else (52, 28, 22, 255)
        d.line([(28, 31), (32, 42), (26, 52), (31, 60)], fill=OUTLINE, width=2 if damaged else 1)
        d.line([(32, 42), (42, 45), (46, 52)], fill=crack_col, width=1)
        if damaged:
            d.line([(21, 41), (29, 44), (24, 54)], fill=crack_col, width=1)
        sheet.paste(im, (cell * idx, 0))

    # 7: Fallen Ancient Tree Trunk / Broken Pillar
    im = Image.new("RGBA", (cell, cell), CLEAR)
    d = ImageDraw.Draw(im)
    d.polygon([(6, 62), (8, 44), (52, 42), (58, 52), (56, 62)], fill=(94, 56, 36, 255), outline=OUTLINE)
    d.polygon([(8, 44), (52, 42), (50, 50), (8, 52)], fill=(138, 86, 52, 255))
    d.line([(12, 47), (46, 46)], fill=(172, 114, 72, 255), width=1)
    d.ellipse([50, 43, 58, 60], fill=(178, 128, 84, 255), outline=OUTLINE)
    sheet.paste(im, (cell * 7, 0))

    return sheet


# ---------------------------------------------------------------------------
# REDESIGNED ROCKY WASTELAND BACKGROUNDS (Organic Dragon Ball canyon spires,
# natural mesas, layered strata, dithered sky & detailed ground)
# ---------------------------------------------------------------------------
BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
]


def draw_dithered_sky(img, stops):
    W, H = img.size
    px = img.load()
    for y in range(H):
        c0, c1, t = stops[0][1], stops[-1][1], 0.0
        for i in range(len(stops) - 1):
            y0, col0 = stops[i]
            y1, col1 = stops[i + 1]
            if y0 <= y <= y1:
                c0, c1 = col0, col1
                t = (y - y0) / max(1, (y1 - y0))
                break
        by = y & 3
        for x in range(W):
            thresh = (BAYER4[by][x & 3] + 0.5) / 16.0
            col = c1 if t > thresh else c0
            px[x, y] = (col[0], col[1], col[2], 255)


def draw_organic_spire(img, cx, base_y, base_w, height, pal, seed):
    """Draw an irregular, tapered craggy rock spire/butte with natural ledges."""
    px = img.load()
    W, H = img.size
    lit, mid, sh, dark, rim = pal
    top_y = base_y - height

    for y in range(max(0, top_y), min(H, base_y)):
        p = (y - top_y) / max(1, height)
        if p < 0.08:
            half_w = base_w * (0.14 + p * 2.2)
        else:
            wobble = math.sin(p * 11 + seed) * 4.5 + math.cos(p * 23 + seed * 2) * 2.2
            half_w = base_w * (0.28 + 0.34 * (p ** 0.75)) + wobble
        tilt = math.sin(seed) * (1 - p) * 6
        lx = int(cx + tilt - half_w)
        rx = int(cx + tilt + half_w)

        strata = ((y + seed * 5) // 13)
        is_ledge = ((y + seed * 5) % 13) == 0
        for x in range(lx, rx + 1):
            wx = x % W
            rel = (x - lx) / max(1, (rx - lx))
            if y - top_y <= 3:
                col = rim
            elif is_ledge and rel < 0.74:
                col = lit if rel < 0.36 else sh
            elif rel < 0.16 or (rel < 0.28 and strata % 2 == 0):
                col = lit
            elif rel > 0.70:
                col = dark if rel > 0.86 else sh
            else:
                col = mid
            # Natural rock fissure cracks
            hsh = ((x * 11 + seed * 17) ^ (y // 9)) & 31
            if hsh == 0 and 0.14 < p < 0.9 and 0.18 < rel < 0.82:
                col = dark
            px[wx, y] = col


def make_stage1_rocky_wasteland():
    W, H = 960, 270

    # 1. SKY LAYER: Warm Dragon Ball sunset with luminous sun
    sky = Image.new("RGBA", (W, H), CLEAR)
    draw_dithered_sky(sky, [
        (0, (48, 86, 162)),
        (48, (88, 128, 194)),
        (98, (156, 158, 184)),
        (146, (222, 158, 114)),
        (198, (242, 178, 92)),
        (270, (214, 130, 68)),
    ])
    sd = ImageDraw.Draw(sky)
    sd.ellipse([708, 30, 778, 100], fill=(252, 206, 120, 120))
    sd.ellipse([720, 42, 766, 88], fill=(255, 232, 152, 255))
    sd.ellipse([728, 50, 758, 80], fill=(255, 248, 208, 255))

    # 2. FAR LAYER: Layered distant mountains with atmospheric haze
    far = Image.new("RGBA", (W, H), CLEAR)
    fd = ImageDraw.Draw(far)
    pts1 = [(0, 226)]
    for x in range(0, W + 20, 20):
        idx = (x % W) // 20
        y = 136 + int(math.sin(idx * 0.45) * 26 + math.cos(idx * 1.15) * 14 + math.sin(idx * 2.3) * 7)
        pts1.append((x, y))
    pts1.append((W, 226))
    fd.polygon(pts1, fill=(138, 84, 74, 255))
    for i in range(1, len(pts1) - 2):
        x0, y0 = pts1[i]
        x1, y1 = pts1[i + 1]
        if y1 < y0:
            fd.line([(x0, y0), (x1, y1)], fill=(178, 112, 88, 255), width=2)

    pts2 = [(0, 228)]
    for x in range(0, W + 16, 16):
        idx = (x % W) // 16
        y = 166 + int(math.sin(idx * 0.52 + 1.2) * 16 + math.cos(idx * 1.4) * 9)
        pts2.append((x, y))
    pts2.append((W, 228))
    fd.polygon(pts2, fill=(122, 68, 56, 255))
    fd.rectangle([0, 198, W, 228], fill=(184, 118, 84, 90))

    # 3. MIDGROUND LAYER: Weathered spires, arches, canyon foothills
    mid = Image.new("RGBA", (W, H), CLEAR)
    spire_pal = (
        (214, 128, 74, 255),
        (170, 90, 50, 255),
        (130, 64, 38, 255),
        (90, 42, 26, 255),
        (240, 162, 100, 255),
    )
    spires = [
        (72, 222, 74, 116, 3),
        (210, 222, 52, 86, 17),
        (365, 222, 92, 134, 29),
        (540, 222, 62, 94, 41),
        (715, 222, 86, 128, 53),
        (875, 222, 58, 82, 67),
    ]
    for cx, by, bw, bh, seed in spires:
        draw_organic_spire(mid, cx, by, bw, bh, spire_pal, seed)

    # Weathered sandstone arch
    md = ImageDraw.Draw(mid)
    md.arc([582, 152, 668, 232], 182, 358, fill=(166, 88, 50, 255), width=13)
    md.arc([582, 152, 668, 232], 195, 340, fill=(214, 128, 74, 255), width=4)

    # Canyon foothills
    hill_pts = [(0, 230)]
    for hx in range(0, W + 20, 20):
        idx = (hx % W) // 20
        hy = 194 + int(math.sin(idx * 0.65) * 10 + math.cos(idx * 1.35) * 6)
        hill_pts.append((hx, hy))
    hill_pts.append((W, 230))
    md.polygon(hill_pts, fill=(136, 70, 40, 255))
    for i in range(1, len(hill_pts) - 2):
        md.line([hill_pts[i], hill_pts[i + 1]], fill=(182, 102, 58, 255), width=2)

    # 4. BASE GROUND: Textured rocky terrain
    gnd = Image.new("RGBA", (W, H), CLEAR)
    gd = ImageDraw.Draw(gnd)
    gd.rectangle([0, 212, W, 270], fill=(104, 52, 28, 255))
    gd.rectangle([0, 212, W, 222], fill=(148, 82, 42, 255))
    for x in range(0, W, 32):
        gd.line([(x + 4, 224), (x + 16, 236)], fill=(78, 38, 20, 255), width=1)
        gd.ellipse([x + 12, 240 + (x % 17), x + 16, 243 + (x % 17)], fill=(78, 38, 20, 255))

    # 5. FOREGROUND SILHOUETTES
    fg = Image.new("RGBA", (W, H), CLEAR)
    fgd = ImageDraw.Draw(fg)
    for fx in [65, 310, 545, 800]:
        fgd.polygon([(fx, 270), (fx + 10, 257), (fx + 26, 255), (fx + 38, 270)], fill=(66, 32, 18, 255))
        fgd.line([(fx + 10, 257), (fx + 26, 255)], fill=(108, 56, 30, 255), width=1)

    return sky, far, mid, gnd, fg


def make_other_stage_backgrounds(stage_id):
    W, H = 960, 270
    sky = Image.new("RGBA", (W, H), CLEAR)
    mid = Image.new("RGBA", (W, H), CLEAR)
    gnd = Image.new("RGBA", (W, H), CLEAR)
    sd, md, gd = ImageDraw.Draw(sky), ImageDraw.Draw(mid), ImageDraw.Draw(gnd)

    if stage_id == 2:
        draw_dithered_sky(sky, [(0, (34, 46, 92)), (80, (58, 82, 138)), (160, (96, 128, 172)), (270, (138, 168, 192))])
        sd.ellipse([160, 30, 198, 68], fill=(238, 244, 255, 255))
        for x in range(0, W, 120):
            md.polygon([(x - 20, 218), (x + 50, 88 + (x % 29)), (x + 130, 218)], fill=(54, 72, 104, 255))
            md.polygon([(x + 50, 88 + (x % 29)), (x + 32, 124), (x + 68, 124)], fill=(208, 224, 238, 255))
        gd.rectangle([0, 212, W, 216], fill=(104, 176, 98, 255))
        gd.rectangle([0, 216, W, 224], fill=(72, 136, 78, 255))
        gd.rectangle([0, 224, W, 270], fill=(82, 88, 102, 255))
    elif stage_id == 3:
        draw_dithered_sky(sky, [(0, (42, 152, 146)), (90, (82, 198, 168)), (180, (132, 224, 178)), (270, (160, 236, 194))])
        sd.ellipse([640, 32, 678, 70], fill=(255, 248, 168, 255))
        sd.ellipse([700, 56, 726, 82], fill=(255, 212, 120, 255))
        md.rectangle([0, 200, W, 224], fill=(44, 134, 144, 255))
        for x in range(-40, W + 40, 120):
            h = 72 + ((x * 7) % 34)
            md.ellipse([x, 212 - h, x + 130, 240], fill=(56, 148, 152, 255))
            md.ellipse([x + 14, 214 - h, x + 116, 236], fill=(74, 174, 172, 255))
        for x in [70, 260, 490, 720, 880]:
            md.rectangle([x + 12, 155, x + 22, 216], fill=(132, 102, 74, 255))
            md.ellipse([x - 4, 120, x + 38, 162], fill=(28, 108, 146, 255))
            md.ellipse([x + 4, 125, x + 24, 142], fill=(84, 202, 224, 255))
        gd.rectangle([0, 212, W, 216], fill=(82, 216, 164, 255))
        gd.rectangle([0, 216, W, 228], fill=(48, 168, 128, 255))
        gd.rectangle([0, 228, W, 270], fill=(34, 122, 102, 255))
    else:
        draw_dithered_sky(sky, [(0, (32, 16, 40)), (80, (74, 24, 54)), (160, (132, 38, 44)), (270, (186, 68, 36))])
        for x in range(0, W, 110):
            md.polygon([(x, 218), (x + 36, 108 + (x % 31)), (x + 74, 218)], fill=(44, 24, 38, 255))
        gd.rectangle([0, 212, W, 216], fill=(104, 78, 96, 255))
        gd.rectangle([0, 216, W, 226], fill=(66, 50, 64, 255))
        gd.rectangle([0, 226, W, 270], fill=(38, 28, 38, 255))
        for x in range(0, W, 48):
            gd.line([(x + 6, 226), (x + 18, 244), (x + 12, 266)], fill=(244, 108, 32, 255), width=2)
    return sky, mid, gnd


def main():
    print("Generating refined 64x64 Goku spritesheets (38 frames)...")
    build_sheet(build_goku_frames(ssj=False), PAL_GOKU_BASE, 64, 64).save(
        os.path.join(ASSETS, "sprites", "goku_base.png")
    )
    build_sheet(build_goku_frames(ssj=True), PAL_GOKU_SSJ, 64, 64).save(
        os.path.join(ASSETS, "sprites", "goku_ssj.png")
    )

    print("Generating refined enemy & boss spritesheets...")
    build_sheet(build_scout_frames(), PAL_SCOUT, 64, 64).save(
        os.path.join(ASSETS, "sprites", "enemy_scout.png")
    )
    build_sheet(build_gremlin_frames(), PAL_GREMLIN, 64, 64).save(
        os.path.join(ASSETS, "sprites", "enemy_gremlin.png")
    )
    build_sheet(build_blaster_frames(), PAL_BLASTER, 64, 64).save(
        os.path.join(ASSETS, "sprites", "enemy_blaster.png")
    )
    for kind, fname in [
        ("brute", "enemy_brute.png"),
        ("boss1", "boss_1.png"),
        ("boss2", "boss_2.png"),
        ("boss3", "boss_3.png"),
        ("boss4", "boss_4.png"),
    ]:
        build_heavy_or_boss(kind).save(os.path.join(ASSETS, "sprites", fname))

    print("Generating effects & world props sheets...")
    build_effects_sheet().save(os.path.join(ASSETS, "effects", "effects.png"))
    build_world_props().save(os.path.join(ASSETS, "effects", "world_props.png"))

    print("Generating Rocky Wasteland & stage backgrounds...")
    sky, far, mid, gnd, fg = make_stage1_rocky_wasteland()
    sky.save(os.path.join(ASSETS, "backgrounds", "stage1_sky.png"))
    far.save(os.path.join(ASSETS, "backgrounds", "stage1_far.png"))
    mid.save(os.path.join(ASSETS, "backgrounds", "stage1_mid.png"))
    gnd.save(os.path.join(ASSETS, "backgrounds", "stage1_ground.png"))
    fg.save(os.path.join(ASSETS, "backgrounds", "stage1_fg.png"))

    for st in (2, 3, 4):
        s, m, g = make_other_stage_backgrounds(st)
        s.save(os.path.join(ASSETS, "backgrounds", f"stage{st}_sky.png"))
        m.save(os.path.join(ASSETS, "backgrounds", f"stage{st}_mid.png"))
        g.save(os.path.join(ASSETS, "backgrounds", f"stage{st}_ground.png"))

    print("All assets generated successfully!")


if __name__ == "__main__":
    main()
