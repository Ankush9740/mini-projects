"""
Build high-detail 16-bit SNES/Neo Geo 64x64 (38-frame) Goku spritesheets
(goku_base.png & goku_ssj.png) anchored faithfully to assets/sprites/main-character.jpg.

Enhanced micro-details:
- Multi-tone cel-shaded spiky hair locks (crown highlight, base, deep separation shadow, SSJ glint)
- Iconic Kame chest emblem badge hint on left breast of the orange dogi
- Layered skin anatomy (peach base, bicep/knuckle highlight, cheek/neck/jaw shadow)
- Richer dogi folds (bright sunlit ridge, base orange, mid-fold shade, deep crease)
- Navy V-neck undershirt, obi belt knot with specular edge, fluttering double sash tails
- Royal-blue boots with vertical crimson center stripe, golden ankle tie & toe highlight
"""
import os
import math
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_SPRITES = os.path.join(ROOT, "assets", "sprites")
CLEAR = (0, 0, 0, 0)

PAL_SSJ = {
    ".": CLEAR,
    "K": (16, 13, 20, 255),      # Crisp ink outline
    # Super Saiyan Hair (rich 4-step flame gold ramp)
    "H": (250, 206, 20, 255),    # Base luminous gold
    "h": (255, 240, 96, 255),    # Bright lock highlight
    "d": (214, 144, 10, 255),    # Deep amber lock crease
    "m": (255, 254, 196, 255),   # Specular crown glint
    # Skin (warm 3-tone peach martial artist ramp)
    "S": (246, 212, 172, 255),
    "L": (255, 238, 210, 255),
    "s": (208, 158, 114, 255),
    # Eyes (SSJ emerald green iris matching main-character.jpg)
    "W": (248, 250, 255, 255),
    "E": (26, 212, 82, 255),
    # Orange Gi (4-tone cel-shaded cloth ramp)
    "O": (242, 108, 12, 255),
    "G": (255, 162, 42, 255),
    "o": (192, 68, 8, 255),
    "u": (138, 44, 6, 255),
    # Royal Blue undershirt, belt, wristbands & boots (3-tone ramp)
    "B": (18, 116, 216, 255),
    "C": (62, 172, 252, 255),
    "b": (10, 66, 144, 255),
    # Boot & emblem accents
    "R": (228, 30, 36, 255),
    "Y": (250, 218, 30, 255),
}

PAL_BASE = {
    **PAL_SSJ,
    # Base Goku rich 4-tone blue-black hair ramp
    "H": (26, 28, 44, 255),
    "h": (66, 74, 112, 255),
    "d": (14, 14, 24, 255),
    "m": (104, 114, 164, 255),
    # Base Goku sharp dark pupil
    "E": (16, 18, 28, 255),
}

# ---------------------------------------------------------------------------
# CANONICAL GOKU FROM main-character.jpg (31x53 exact + refined micro-shading!)
# ---------------------------------------------------------------------------
GOKU_IDLE_CANON = [
    "..........K...K................",  # 0
    ".........KKK..KKK..K...........",  # 1
    "........KKmKKKKhKKKKKK.........",  # 2
    "........KdHHKKHKmHKKhK.........",  # 3
    ".......KKdHHhhKKHHhKHHKK.......",  # 4
    ".......KKhHmhHKKHmhKhHKK.......",  # 5
    ".......KdHHhHHHKHHHhKHHK.......",  # 6
    ".......KHHHhHHhKHHHhKHHKK..K...",  # 7
    "....KKKKHHhHHHKHHHHhKHHHKKKK...",  # 8
    ".....KHKKHHhHHHhHHHHHHHhKKdK...",  # 9
    ".....KdHhHHHHhHHHhhHHHHHKdHK...",  # 10
    ".....KKhhhHHHHHhHHhhhHHHHHdK...",  # 11
    "......KHdHHhhHHhhhHHHHHhHhHK...",  # 12
    "...KKKKhHddHKHdKKKdHHHHdKHKK...",  # 13
    "....KhHKHHdHKHdKSSKKdHHHKHK....",  # 14
    "....KKhKHHHdHKHKSSSLKKHHdKK....",  # 15
    ".....KKHdHdHKSKdKSSSLSKHHK.....",  # 16
    "......KKHdHKKSKKKSSSLSSKHK.....",  # 17
    ".....KKHHKKSKSKWKSSSLSKKHK.....",  # 18
    "......KKKHKSSSKSWEKSsKKKKK.....",  # 19
    "........KKKSSSLSSsSSSSK.K......",  # 20
    "........KKKKKSSSsSSSSKK........",  # 21
    "......KKKuKSSKKssSSSKK.........",  # 22
    "......KoGKOKSSSKKKKKoKK........",  # 23
    ".....KKKKoGOkKBBCCBKuK.........",  # 24
    ".....KKCBKGOOKKBBBCKoK.........",  # 25
    ".....KKKBBKGOOKKKKKBKoK........",  # 26
    "..KKKKSKKCKOOWOOKCBBKuK........",  # 27  (tiny crisp Kame crest glint 'W')
    ".KSLKKSLKKKGOKOOOKBKooKK..KKK..",  # 28
    "KLSsSSsSLKoGOKOOOKKKoKSKK.KSLKK",  # 29
    "SLsSKsSSSKKooKOoOKoGKSLKKKSLsK.",  # 30
    "KSSssKBSKKKKuuKOOouKSSSKBKSSsK.",  # 31
    "KKSLSCBSK..KKKKKKKKKKSSKBKSLSSK",  # 32
    ".KSSKBKKK...KKKKKBCBKKSKBKSSSKK",  # 33
    ".KKKKKKK...KKKKKKKKKKKKKKKKKKK.",  # 34
    "...........KGOuGOoKGOK.........",  # 35
    "...........KGOOOOKGOOK.........",  # 36
    "...........KGOOOOKGOOK.........",  # 37
    "...........KOOOOOKOOOK.........",  # 38
    "..........KGOOOOOuKOOOK........",  # 39
    "..........KGOOOOOuKOOOK........",  # 40
    "..........KoOOOOoKOOOOOK.......",  # 41
    "..........KuOOKoOKOGOOOK.......",  # 42
    ".........KuuOOOOOKKoOOOK.......",  # 43
    ".........KKoOOOOoKoKOOOK.......",  # 44
    ".........KuuOOOOuKKoOOuOK......",  # 45
    ".........KKKKKKKKKKKKKKKK......",  # 46
    ".........KCRBKKK.KKKBRCK.......",  # 47
    ".........KYRYKBK.KBKYRYK.......",  # 48
    "........KKBRBKK..KKBBRBKK......",  # 49
    "........KCRBKKK..KKKBRCCK......",  # 50
    "........KCbbKK...KKKbbBCK......",  # 51
    "........KKKKKK....KKKKKKK......",  # 52
]

# Sanitize any stray lowercase 'k' typo to 'K'
GOKU_IDLE_CANON = [row.replace("k", "K") for row in GOKU_IDLE_CANON]
GOKU_HEAD = [row[:] for row in GOKU_IDLE_CANON[0:22]]


def get_head(mouth="neutral", glint=False):
    g = [list(row) for row in GOKU_HEAD]
    if mouth == "shout":
        g[20] = list("........KKKSSSKRWWSKSSK........")
        g[21] = list("........KKKKKSSKKKKSSKK........")
    elif mouth == "grit":
        g[20] = list("........KKKSSSWWWWSSSSK........")
    if glint:
        # Subtle energetic crown shine on charge/transform/SSJ power-up
        g[4][10] = "m"
        g[5][17] = "m"
        g[9][14] = "m"
    return g


# ---------------------------------------------------------------------------
# GRID PRIMITIVES
# ---------------------------------------------------------------------------
def new_frame(w=64, h=64):
    return [[None for _ in range(w)] for _ in range(h)]


def put(g, x, y, ch):
    h, w = len(g), len(g[0])
    xi, yi = int(round(x)), int(round(y))
    if 0 <= xi < w and 0 <= yi < h and ch is not None:
        g[yi][xi] = ch


def blit_ascii(g, rows, ox, oy):
    for r, row in enumerate(rows):
        for c, ch in enumerate(row):
            if ch != "." and ch != " ":
                put(g, ox + c, oy + r, ch)


def rect(g, x, y, w, h, ch):
    for yy in range(int(round(y)), int(round(y + h))):
        for xx in range(int(round(x)), int(round(x + w))):
            put(g, xx, yy, ch)


def ellipse(g, cx, cy, rx, ry, ch):
    for yy in range(int(cy - ry - 1), int(cy + ry + 2)):
        for xx in range(int(cx - rx - 1), int(cx + rx + 2)):
            if rx > 0 and ry > 0 and ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 <= 1.0:
                put(g, xx, yy, ch)


def capsule(g, x0, y0, x1, y1, r0, r1, ch, hi=None, sh=None, deep=None):
    steps = max(int(math.hypot(x1 - x0, y1 - y0) * 2.5), 1)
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
                    if deep and (dx > r * 0.55 or dy > r * 0.62):
                        col = deep
                    elif sh and (dx > r * 0.30 or dy > r * 0.38):
                        col = sh
                    elif hi and (dx < -r * 0.22 and dy < -r * 0.22):
                        col = hi
                    put(g, cx + dx, cy + dy, col)


def line(g, x0, y0, x1, y1, ch, thick=1):
    steps = max(abs(int(x1 - x0)), abs(int(y1 - y0)), 1)
    for i in range(steps + 1):
        t = i / steps
        x = round(x0 + (x1 - x0) * t)
        y = round(y0 + (y1 - y0) * t)
        if thick <= 1:
            put(g, x, y, ch)
        else:
            ellipse(g, x, y, thick * 0.5, thick * 0.5, ch)


def add_outline(g, outline_ch="K"):
    h, w = len(g), len(g[0])
    out = [row[:] for row in g]
    for y in range(h):
        for x in range(w):
            if g[y][x] is None:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < w and 0 <= ny < h and g[ny][nx] is not None and g[ny][nx] != outline_ch:
                        out[y][x] = outline_ch
                        break
    return out


# ---------------------------------------------------------------------------
# DETAILED PART BUILDERS (Matched cel-shading, Kame emblem, muscle rim!)
# ---------------------------------------------------------------------------
def draw_ref_torso(g, cx, cy, lean=0, belt_tail=0):
    # Neck with collar cast shadow
    rect(g, cx - 2 + lean, cy - 1, 5, 3, "S")
    put(g, cx - 2 + lean, cy, "s")
    put(g, cx + 2 + lean, cy, "s")
    put(g, cx + lean, cy, "L")
    # Orange gi body with 4-tone cel shading
    capsule(g, cx + lean, cy + 2, cx + lean * 0.4, cy + 10, 5.5, 4.6, "O", "G", "o", "u")
    rect(g, cx - 5 + lean, cy + 1, 11, 3, "O")
    line(g, cx - 4 + lean, cy + 1, cx - 2 + lean, cy + 1, "G")
    # Diagonal gi wrap lapels & crisp cloth folds
    line(g, cx - 3 + lean, cy + 2, cx + 1 + lean, cy + 9, "o")
    line(g, cx - 4 + lean, cy + 3, cx - 1 + lean, cy + 9, "u")
    line(g, cx + 3 + lean, cy + 2, cx + 2 + lean, cy + 8, "o")
    line(g, cx + 4 + lean, cy + 2, cx + 3 + lean, cy + 5, "G")
    # Royal blue V-neck undershirt with bright specular collarbone rim
    rect(g, cx - 1 + lean, cy + 1, 5, 2, "B")
    rect(g, cx + lean, cy + 3, 3, 2, "B")
    put(g, cx + 1 + lean, cy + 2, "C")
    put(g, cx + 2 + lean, cy + 1, "C")
    put(g, cx + lean, cy + 4, "b")
    # Iconic Kame / Turtle crest badge on left chest!
    put(g, cx + 2 + lean, cy + 5, "W")
    put(g, cx + 3 + lean, cy + 5, "W")
    put(g, cx + 2 + lean, cy + 6, "u")
    put(g, cx + 3 + lean, cy + 6, "W")
    # Obi belt with knot highlight & shadowed lower edge
    rect(g, cx - 5 + lean * 0.4, cy + 10, 11, 2, "B")
    rect(g, cx - 2 + lean * 0.4, cy + 10, 5, 1, "C")
    line(g, cx - 5 + lean * 0.4, cy + 11, cx + 5 + lean * 0.4, cy + 11, "b")
    # Belt knot square
    put(g, cx - 1 + lean * 0.4, cy + 10, "C")
    put(g, cx - 1 + lean * 0.4, cy + 11, "B")
    # Flowing double belt sash tails
    if belt_tail != 0:
        line(g, cx - 5 + lean * 0.4, cy + 11, cx - 8 - belt_tail, cy + 15, "B", 1.8)
        line(g, cx - 4 + lean * 0.4, cy + 11, cx - 7 - belt_tail, cy + 14, "C", 1)
        line(g, cx - 4 + lean * 0.4, cy + 12, cx - 7 - max(0, belt_tail - 2), cy + 17, "b", 1.2)
    # Gi waist skirt flare with hem fold
    rect(g, cx - 5 + lean * 0.3, cy + 12, 11, 2, "O")
    put(g, cx - 5 + lean * 0.3, cy + 13, "u")
    put(g, cx + 4 + lean * 0.3, cy + 12, "G")


def draw_ref_arm(g, sx, sy, ex, ey, hx, hy, fist_r=2.6):
    mx_s = sx + (ex - sx) * 0.42
    my_s = sy + (ey - sy) * 0.42
    # Blue undershirt shoulder sleeve with rim highlight
    capsule(g, sx, sy, mx_s, my_s, 2.5, 2.2, "B", "C", "b")
    # Sculpted bicep & forearm
    capsule(g, mx_s, my_s, ex, ey, 2.2, 2.0, "S", "L", "s")
    mx_w = ex + (hx - ex) * 0.50
    my_w = ey + (hy - ey) * 0.50
    capsule(g, ex, ey, mx_w, my_w, 2.1, 1.9, "S", "L", "s")
    # Royal-blue wristband with highlight stripe
    capsule(g, mx_w, my_w, hx, hy, 2.2, 2.1, "B", "C", "b")
    # Clenched martial-arts fist with knuckle ridge
    ellipse(g, hx, hy, fist_r, fist_r, "S")
    put(g, hx + 0.7, hy - 0.8, "L")
    put(g, hx - 0.2, hy - 0.8, "L")
    put(g, hx - 0.7, hy + 0.7, "s")
    put(g, hx + 0.5, hy + 0.5, "s")


def draw_ref_leg(g, hx, hy, kx, ky, fx, fy, boot_dir=1):
    # Billowy orange pants with 4-tone cel shading & knee bunching crease
    capsule(g, hx, hy, kx, ky, 3.8, 3.4, "O", "G", "o", "u")
    capsule(g, kx, ky, fx, fy - 4, 3.5, 2.8, "O", "G", "o", "u")
    # Knee fold highlight & shadow
    put(g, kx + 1, ky - 1, "G")
    put(g, kx - 1, ky + 1, "u")
    line(g, fx - 3, fy - 4, fx + 3, fy - 4, "u")
    # Iconic Dragon Ball royal-blue boot
    rect(g, fx - 3, fy - 3, 6, 4, "B")
    put(g, fx - 2, fy - 3, "C")
    # Yellow ankle cord tie
    line(g, fx - 3, fy - 2, fx + 2, fy - 2, "Y")
    # Boot foot toe box
    if boot_dir >= 0:
        rect(g, fx - 3, fy, 7, 2, "B")
        put(g, fx + 2, fy, "C")
        line(g, fx - 3, fy + 1, fx + 3, fy + 1, "b")
    else:
        rect(g, fx - 4, fy, 7, 2, "B")
        put(g, fx - 3, fy, "C")
        line(g, fx - 4, fy + 1, fx + 2, fy + 1, "b")
    # Vertical crimson front stripe
    line(g, fx, fy - 3, fx, fy + 1, "R")


def draw_ref_head(g, ox, oy, mouth="neutral", glint=False):
    blit_ascii(g, get_head(mouth=mouth, glint=glint), ox, oy)


# ---------------------------------------------------------------------------
# BUILD ALL 38 FRAMES (Feet anchored firmly at y = 56!)
# ---------------------------------------------------------------------------
def build_goku_sheet(ssj=False):
    palette = PAL_SSJ if ssj else PAL_BASE
    frames = []

    # 0-3: IDLE (Exact main-character.jpg canonical + crisp breathing)
    g0 = new_frame()
    blit_ascii(g0, GOKU_IDLE_CANON, 16, 4)
    frames.append(g0)

    g1 = new_frame()
    blit_ascii(g1, GOKU_IDLE_CANON[34:], 16, 38)
    blit_ascii(g1, GOKU_IDLE_CANON[22:34], 16, 25)
    blit_ascii(g1, get_head("neutral", glint=ssj), 16, 3)
    frames.append(g1)

    g2 = new_frame()
    blit_ascii(g2, GOKU_IDLE_CANON[36:], 16, 40)
    blit_ascii(g2, GOKU_IDLE_CANON[22:36], 16, 27)
    blit_ascii(g2, GOKU_IDLE_CANON[0:22], 16, 5)
    frames.append(g2)

    g3 = new_frame()
    blit_ascii(g3, GOKU_IDLE_CANON[34:], 16, 38)
    blit_ascii(g3, GOKU_IDLE_CANON[22:34], 16, 26)
    blit_ascii(g3, GOKU_IDLE_CANON[0:22], 16, 4)
    frames.append(g3)

    # 4-7: WALK (Proper painter's depth order: far arm -> legs -> torso -> near arm -> head)
    walk_specs = [
        (0,  (26, 46, 22, 55), (36, 46, 40, 55), (39, 34, 44, 32), (24, 35, 29, 35), 2),
        (-1, (29, 46, 30, 55), (34, 43, 33, 51), (37, 35, 42, 33), (27, 36, 32, 35), 3),
        (0,  (36, 46, 40, 55), (26, 46, 22, 55), (34, 35, 29, 35), (36, 35, 42, 33), 2),
        (-1, (34, 43, 32, 51), (29, 46, 30, 55), (36, 35, 40, 34), (25, 35, 29, 35), 3),
    ]
    for dy, lL, lR, aB, aF, tail in walk_specs:
        g = new_frame()
        draw_ref_arm(g, 35, 30 + dy, aB[0], aB[1], aB[2], aB[3])
        draw_ref_leg(g, 28, 39 + dy, lL[0], lL[1], lL[2], lL[3])
        draw_ref_leg(g, 33, 39 + dy, lR[0], lR[1], lR[2], lR[3])
        draw_ref_torso(g, 31, 27 + dy, lean=1, belt_tail=tail)
        draw_ref_arm(g, 26, 30 + dy, aF[0], aF[1], aF[2], aF[3])
        draw_ref_head(g, 17, 5 + dy, glint=ssj and dy < 0)
        frames.append(g)

    # 8-11: RUN / DASH
    run_specs = [
        (-1, (23, 46, 17, 54), (39, 45, 46, 53), (42, 33, 47, 30), (22, 34, 17, 34), 6),
        (1,  (29, 46, 26, 55), (36, 42, 32, 49), (40, 34, 45, 32), (25, 36, 21, 36), 7),
        (-1, (39, 45, 45, 53), (23, 46, 18, 54), (38, 34, 44, 31), (24, 35, 19, 34), 6),
        (1,  (35, 43, 31, 50), (29, 46, 27, 55), (39, 34, 44, 32), (26, 36, 22, 36), 7),
    ]
    for dy, lL, lR, aB, aF, tail in run_specs:
        g = new_frame()
        draw_ref_arm(g, 37, 30 + dy, aB[0], aB[1], aB[2], aB[3])
        draw_ref_leg(g, 28, 39 + dy, lL[0], lL[1], lL[2], lL[3])
        draw_ref_leg(g, 33, 39 + dy, lR[0], lR[1], lR[2], lR[3])
        draw_ref_torso(g, 32, 27 + dy, lean=3, belt_tail=tail)
        draw_ref_arm(g, 27, 30 + dy, aF[0], aF[1], aF[2], aF[3])
        draw_ref_head(g, 20, 6 + dy, mouth="grit", glint=ssj)
        frames.append(g)

    # 12-15: JUMP
    g = new_frame()
    draw_ref_leg(g, 27, 42, 22, 49, 23, 55)
    draw_ref_leg(g, 34, 42, 39, 49, 38, 55)
    draw_ref_torso(g, 31, 30, lean=2, belt_tail=2)
    draw_ref_arm(g, 26, 33, 21, 37, 19, 38)
    draw_ref_arm(g, 36, 33, 41, 36, 44, 34)
    draw_ref_head(g, 18, 8)
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 27, 38, 24, 46, 21, 53)
    draw_ref_leg(g, 34, 38, 41, 41, 38, 48)
    draw_ref_torso(g, 31, 25, lean=1, belt_tail=4)
    draw_ref_arm(g, 26, 28, 20, 26, 17, 22)
    draw_ref_arm(g, 36, 28, 42, 26, 45, 22)
    draw_ref_head(g, 17, 4, glint=ssj)
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 27, 38, 23, 45, 19, 53)
    draw_ref_leg(g, 34, 38, 38, 45, 42, 52)
    draw_ref_torso(g, 31, 26, lean=0, belt_tail=3)
    draw_ref_arm(g, 26, 29, 20, 26, 17, 21)
    draw_ref_arm(g, 36, 29, 42, 26, 45, 22)
    draw_ref_head(g, 16, 4)
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 26, 43, 21, 49, 21, 55)
    draw_ref_leg(g, 35, 43, 40, 49, 40, 55)
    draw_ref_torso(g, 31, 31, lean=2, belt_tail=2)
    draw_ref_arm(g, 26, 34, 20, 38, 17, 41)
    draw_ref_arm(g, 36, 34, 42, 38, 45, 41)
    draw_ref_head(g, 18, 9, mouth="grit")
    frames.append(g)

    # 16-19: PUNCH COMBO
    g = new_frame()
    draw_ref_leg(g, 27, 39, 23, 47, 22, 55)
    draw_ref_leg(g, 34, 39, 38, 47, 39, 55)
    draw_ref_torso(g, 29, 27, lean=-1, belt_tail=1)
    draw_ref_arm(g, 35, 30, 40, 34, 44, 33)
    draw_ref_arm(g, 25, 30, 20, 34, 18, 32)
    draw_ref_head(g, 15, 5)
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 26, 39, 22, 47, 19, 55)
    draw_ref_leg(g, 35, 39, 41, 46, 44, 55)
    draw_ref_torso(g, 32, 28, lean=3, belt_tail=5)
    draw_ref_arm(g, 27, 31, 21, 35, 19, 34)
    draw_ref_arm(g, 38, 30, 46, 30, 55, 29, fist_r=3.0)
    line(g, 45, 27, 52, 27, "W")
    line(g, 44, 32, 53, 32, "h" if ssj else "C")
    draw_ref_head(g, 20, 6, mouth="shout", glint=ssj)
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 27, 39, 24, 47, 23, 55)
    draw_ref_leg(g, 35, 39, 40, 47, 41, 55)
    draw_ref_torso(g, 31, 28, lean=1, belt_tail=2)
    draw_ref_arm(g, 26, 31, 23, 37, 20, 40)
    draw_ref_arm(g, 37, 31, 42, 34, 46, 32)
    draw_ref_head(g, 18, 6, mouth="grit")
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 27, 39, 23, 47, 21, 55)
    draw_ref_leg(g, 34, 39, 39, 46, 42, 55)
    draw_ref_torso(g, 32, 26, lean=2, belt_tail=4)
    draw_ref_arm(g, 26, 29, 22, 33, 20, 32)
    draw_ref_arm(g, 37, 28, 43, 21, 47, 13, fist_r=3.1)
    line(g, 44, 24, 49, 14, "W")
    draw_ref_head(g, 19, 4, mouth="shout", glint=ssj)
    frames.append(g)

    # 20-23: KICK COMBO
    g = new_frame()
    draw_ref_leg(g, 28, 39, 26, 47, 25, 55)
    draw_ref_leg(g, 34, 39, 42, 42, 38, 47)
    draw_ref_torso(g, 30, 27, lean=-1, belt_tail=2)
    draw_ref_arm(g, 25, 30, 21, 34, 19, 32)
    draw_ref_arm(g, 35, 30, 39, 33, 42, 31)
    draw_ref_head(g, 16, 5)
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 27, 39, 25, 47, 23, 55)
    draw_ref_leg(g, 33, 39, 44, 32, 54, 25)
    line(g, 46, 28, 56, 21, "W")
    draw_ref_torso(g, 29, 27, lean=-2, belt_tail=5)
    draw_ref_arm(g, 24, 30, 18, 28, 16, 24)
    draw_ref_arm(g, 34, 30, 38, 35, 42, 34)
    draw_ref_head(g, 15, 5, mouth="shout", glint=ssj)
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 28, 39, 25, 47, 24, 55)
    draw_ref_leg(g, 34, 39, 42, 45, 45, 54)
    draw_ref_torso(g, 30, 27, lean=1, belt_tail=2)
    draw_ref_arm(g, 25, 30, 20, 34, 18, 33)
    draw_ref_arm(g, 36, 30, 41, 33, 44, 31)
    draw_ref_head(g, 17, 5)
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 26, 37, 21, 41, 18, 45)
    draw_ref_leg(g, 33, 37, 45, 35, 55, 33)
    line(g, 46, 38, 56, 36, "h" if ssj else "C")
    draw_ref_torso(g, 29, 25, lean=1, belt_tail=6)
    draw_ref_arm(g, 24, 28, 19, 25, 16, 22)
    draw_ref_arm(g, 34, 28, 40, 28, 44, 27)
    draw_ref_head(g, 16, 4, mouth="shout", glint=ssj)
    frames.append(g)

    # 24-25: KI BLAST
    for ext, glow in [(0, False), (4, True)]:
        g = new_frame()
        draw_ref_leg(g, 27, 39, 23, 47, 20, 55)
        draw_ref_leg(g, 35, 39, 40, 47, 43, 55)
        draw_ref_torso(g, 31, 28, lean=2, belt_tail=3)
        draw_ref_arm(g, 26, 31, 21, 35, 18, 34)
        draw_ref_arm(g, 37, 30, 44 + ext // 2, 30, 50 + ext, 29, fist_r=2.8)
        if glow:
            ellipse(g, 55 + ext, 29, 3.8, 3.8, "h" if ssj else "C")
            ellipse(g, 55 + ext, 29, 2.0, 2.0, "W")
        draw_ref_head(g, 19, 6, mouth="shout" if glow else "grit", glint=glow and ssj)
        frames.append(g)

    # 26-28: KAMEHAMEHA
    for chg in (False, True):
        g = new_frame()
        draw_ref_leg(g, 26, 40, 21, 48, 19, 55)
        draw_ref_leg(g, 36, 40, 42, 48, 44, 55)
        draw_ref_torso(g, 31, 29, lean=-1, belt_tail=4 if chg else 2)
        draw_ref_arm(g, 27, 32, 22, 38, 17, 39)
        draw_ref_arm(g, 36, 32, 26, 38, 19, 39)
        if chg:
            ellipse(g, 16, 39, 4.4, 4.4, "C" if not ssj else "h")
            ellipse(g, 16, 39, 2.2, 2.2, "W")
        draw_ref_head(g, 18, 7, mouth="grit", glint=chg)
        frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 25, 40, 20, 48, 17, 55)
    draw_ref_leg(g, 36, 40, 42, 47, 45, 55)
    draw_ref_torso(g, 32, 29, lean=3, belt_tail=7)
    draw_ref_arm(g, 28, 32, 41, 31, 52, 31, fist_r=3.0)
    draw_ref_arm(g, 37, 31, 43, 30, 53, 30, fist_r=3.0)
    ellipse(g, 56, 30, 4.0, 4.0, "C" if not ssj else "h")
    ellipse(g, 56, 30, 2.0, 2.0, "W")
    draw_ref_head(g, 20, 7, mouth="shout", glint=True)
    frames.append(g)

    # 29-30: KI CHARGE
    for p_dy in (0, 1):
        g = new_frame()
        draw_ref_leg(g, 26, 40, 20, 48, 19, 55)
        draw_ref_leg(g, 36, 40, 42, 48, 43, 55)
        draw_ref_torso(g, 31, 28 + p_dy, lean=0, belt_tail=6 - p_dy)
        draw_ref_arm(g, 25, 31 + p_dy, 20, 37 + p_dy, 23, 41 + p_dy, fist_r=3.0)
        draw_ref_arm(g, 37, 31 + p_dy, 42, 37 + p_dy, 39, 41 + p_dy, fist_r=3.0)
        draw_ref_head(g, 16, 6 + p_dy, mouth="shout", glint=True)
        frames.append(g)

    # 31-33: HIT / KNOCKBACK
    g = new_frame()
    draw_ref_leg(g, 27, 39, 22, 47, 21, 55)
    draw_ref_leg(g, 35, 39, 39, 47, 41, 55)
    draw_ref_torso(g, 29, 28, lean=-3, belt_tail=4)
    draw_ref_arm(g, 24, 30, 18, 25, 16, 21)
    draw_ref_arm(g, 35, 30, 40, 26, 43, 23)
    draw_ref_head(g, 13, 6, mouth="shout")
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 26, 38, 21, 44, 16, 48)
    draw_ref_leg(g, 32, 41, 28, 47, 24, 52)
    draw_ref_torso(g, 29, 27, lean=-3, belt_tail=5)
    draw_ref_arm(g, 24, 29, 18, 24, 15, 20)
    draw_ref_arm(g, 35, 30, 41, 28, 45, 26)
    draw_ref_head(g, 13, 5, mouth="shout")
    frames.append(g)

    g = new_frame()
    draw_ref_leg(g, 27, 40, 23, 47, 22, 55)
    draw_ref_leg(g, 34, 40, 39, 47, 40, 55)
    draw_ref_torso(g, 30, 28, lean=-1, belt_tail=2)
    draw_ref_arm(g, 25, 31, 20, 34, 18, 32)
    draw_ref_arm(g, 36, 31, 41, 31, 43, 28)
    draw_ref_head(g, 15, 6, mouth="grit")
    frames.append(g)

    # 34-35: SUPER SAIYAN TRANSFORM
    for t_dy in (0, -1):
        g = new_frame()
        draw_ref_leg(g, 26, 39, 21, 47, 19, 55)
        draw_ref_leg(g, 36, 39, 41, 47, 43, 55)
        draw_ref_torso(g, 31, 27 + t_dy, lean=0, belt_tail=7)
        draw_ref_arm(g, 25, 30 + t_dy, 18, 24 + t_dy, 14, 18 + t_dy, fist_r=3.0)
        draw_ref_arm(g, 37, 30 + t_dy, 44, 24 + t_dy, 48, 18 + t_dy, fist_r=3.0)
        draw_ref_head(g, 16, 4 + t_dy, mouth="shout", glint=True)
        frames.append(g)

    # 36-37: KO
    g = new_frame()
    draw_ref_leg(g, 25, 42, 20, 48, 17, 52)
    draw_ref_leg(g, 32, 43, 27, 49, 24, 54)
    draw_ref_torso(g, 29, 31, lean=-3, belt_tail=3)
    draw_ref_arm(g, 24, 32, 18, 30, 14, 29)
    draw_ref_arm(g, 35, 33, 41, 35, 45, 37)
    draw_ref_head(g, 13, 10, mouth="shout")
    frames.append(g)

    g = new_frame()
    capsule(g, 10, 52, 23, 52, 3.8, 3.4, "O", "G", "o", "u")
    rect(g, 8, 50, 4, 5, "B")
    line(g, 9, 50, 9, 54, "Y")
    line(g, 10, 50, 10, 54, "R")
    capsule(g, 24, 51, 38, 51, 4.6, 4.2, "O", "G", "o", "u")
    rect(g, 24, 48, 3, 7, "B")
    ellipse(g, 43, 50, 5.2, 4.6, "S")
    ellipse(g, 50, 49, 5.0, 4.2, "H")
    line(g, 49, 46, 54, 45, "h")
    line(g, 48, 52, 55, 53, "d")
    frames.append(g)

    sheet = Image.new("RGBA", (64 * len(frames), 64), CLEAR)
    for idx, grid in enumerate(frames):
        final_grid = grid if idx <= 3 else add_outline(grid, "K")
        im = Image.new("RGBA", (64, 64), CLEAR)
        px = im.load()
        for y in range(64):
            for x in range(64):
                ch = final_grid[y][x]
                if ch is not None and ch in palette:
                    px[x, y] = palette[ch]
        sheet.paste(im, (idx * 64, 0))
    return sheet


def main():
    os.makedirs(ASSETS_SPRITES, exist_ok=True)
    base_sheet = build_goku_sheet(ssj=False)
    ssj_sheet = build_goku_sheet(ssj=True)
    base_sheet.save(os.path.join(ASSETS_SPRITES, "goku_base.png"))
    ssj_sheet.save(os.path.join(ASSETS_SPRITES, "goku_ssj.png"))
    print(f"Saved detailed goku_base.png {base_sheet.size} and goku_ssj.png {ssj_sheet.size}")

    key_idxs = [0, 4, 5, 8, 17, 21, 28, 34]
    preview = Image.new("RGBA", (len(key_idxs) * 192, 384), (44, 38, 56, 255))
    for i, fidx in enumerate(key_idxs):
        cb = base_sheet.crop((fidx * 64, 0, (fidx + 1) * 64, 64)).resize((192, 192), Image.NEAREST)
        cs = ssj_sheet.crop((fidx * 64, 0, (fidx + 1) * 64, 64)).resize((192, 192), Image.NEAREST)
        preview.paste(cb, (i * 192, 0), cb)
        preview.paste(cs, (i * 192, 192), cs)
    preview.save(os.path.join(ROOT, "tools", "preview_goku_frames.png"))
    print("Saved tools/preview_goku_frames.png")


if __name__ == "__main__":
    main()
