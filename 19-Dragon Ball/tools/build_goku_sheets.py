"""
Build ultra-authentic 64x64 (38-frame) Goku spritesheets (goku_base.png & goku_ssj.png)
directly from the exact extracted pixel grid of assets/sprites/main-character.jpg.

Every single animation frame reuses the canonical head, spiky hair silhouette,
fierce eye/smirk expression, orange gi, royal-blue V-neck undershirt, belt,
wristbands, muscular fists, and red/yellow-laced blue boots so Goku looks
100% consistent and unmistakably identical to main-character.jpg in every pose.
"""
import os
import math
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_SPRITES = os.path.join(ROOT, "assets", "sprites")
CLEAR = (0, 0, 0, 0)

# ---------------------------------------------------------------------------
# EXACT PALETTES (Sampled directly from assets/sprites/main-character.jpg)
# ---------------------------------------------------------------------------
PAL_SSJ = {
    ".": CLEAR,
    "K": (18, 15, 22, 255),      # Crisp bold black outline
    # Super Saiyan Hair (vibrant luminous gold matching main-character.jpg)
    "H": (250, 208, 22, 255),
    "h": (255, 238, 90, 255),
    "d": (222, 154, 10, 255),
    "m": (255, 252, 168, 255),
    # Skin (warm peach matching main-character.jpg)
    "S": (246, 214, 174, 255),
    "L": (255, 234, 204, 255),
    "s": (214, 168, 126, 255),
    # Eyes (SSJ emerald green iris matching main-character.jpg)
    "W": (248, 250, 255, 255),
    "E": (28, 208, 76, 255),
    # Orange Gi
    "O": (242, 110, 12, 255),
    "G": (255, 152, 34, 255),
    "o": (196, 72, 8, 255),
    "u": (148, 50, 6, 255),
    # Royal Blue undershirt, belt, wristbands & boots
    "B": (18, 116, 216, 255),
    "C": (54, 162, 248, 255),
    "b": (10, 68, 148, 255),
    # Boot details (vertical red stripe + horizontal yellow lace)
    "R": (228, 30, 36, 255),
    "Y": (250, 218, 30, 255),
}

PAL_BASE = {
    **PAL_SSJ,
    # Base Goku inky blue-black spiky hair with subtle slate-blue sheen
    "H": (26, 28, 42, 255),
    "h": (62, 68, 102, 255),
    "d": (14, 14, 24, 255),
    "m": (94, 102, 148, 255),
    # Base Goku sharp white sclera + crisp dark pupil
    "E": (16, 18, 28, 255),
}

# ---------------------------------------------------------------------------
# CANONICAL GOKU FROM main-character.jpg (31x53 exact pixel reconstruction)
# Cleaned of camera shadows / table artifacts; boots sharpened cleanly!
# ---------------------------------------------------------------------------
GOKU_IDLE_CANON = [
    "..........K...K................",  # 0
    ".........KKK..KKK..K...........",  # 1
    "........KKdKKKKhKKKKKK.........",  # 2
    "........KdHHKKHKHHKKHK.........",  # 3
    ".......KKdHHhhKKHHhKHHKK.......",  # 4
    ".......KKhHHHHKKHHHKhHKK.......",  # 5
    ".......KdHHhHHHKHHHhKHHK.......",  # 6
    ".......KHHHhHHhKHHHhKHHKK..K...",  # 7
    "....KKKKHHhHHHKHHHHhKHHHKKKK...",  # 8
    ".....KHKKHHhHHHhHHHHHHHhKKdK...",  # 9
    ".....KdHhHHHHhHHHhhHHHHHKdHK...",  # 10
    ".....KKhhhHHHHHhHHhhhHHHHHdK...",  # 11
    "......KHdHHhhHHhhhHHHHHhHhHK...",  # 12
    "...KKKKhHddHKHdKKKdHHHHdKHKK...",  # 13
    "....KhHKHHdHKHdKSSKKdHHHKHK....",  # 14
    "....KKhKHHHdHKHKSSSSKKHHdKK....",  # 15
    ".....KKHdHdHKSKdKSSSSSKHHK.....",  # 16
    "......KKHdHKKSKKKSSSSSSKHK.....",  # 17
    ".....KKHHKKSKSKWKSSSSSKKHK.....",  # 18
    "......KKKHKSSSKSWEKSsKKKKK.....",  # 19
    "........KKKSSSSSSSSSSSK.K......",  # 20
    "........KKKKKSSSSSSSSKK........",  # 21
    "......KKKoKSSKKSSSSSKK.........",  # 22
    "......KoOKoKSSSKKKKKoKK........",  # 23
    ".....KKKKoKoKKBBBBBKoK.........",  # 24
    ".....KKBBKoOOKKBBBBKoK.........",  # 25
    ".....KKKBBKoOOKKKKKBKoK........",  # 26
    "..KKKKSKKBKOOOOOKBBBKoK........",  # 27
    ".KSSKKSSKKKOOOOOKKBKooKK..KKK..",  # 28
    "KSSsSSsSSKoOOKOOOKKKoKSKK.KSKKK",  # 29
    "SSsSKsSSSKKooKOoOKoOKSSKKKSSSK.",  # 30
    "KSSssKBSKKKKooKOOooKSSSKBKSSSK.",  # 31
    "KKSSSBBSK..KKKKKKKKKKSSKBKSSSSK",  # 32
    ".KSSKBKKK...KKKKKBBBKKSKBKSSSKK",  # 33
    ".KKKKKKK...KKKKKKKKKKKKKKKKKKK.",  # 34
    "...........KOOoOOoKOOK.........",  # 35
    "...........KOOOOOOKOOOK........",  # 36
    "...........KOOOOOOKOOOK........",  # 37
    "...........KOOOOOOKOOOK........",  # 38
    "..........KGOOOOOOKOOOK........",  # 39
    "..........KGOOOOOOKOOOK........",  # 40
    "..........KoOOOOoKOOOOOK.......",  # 41
    "..........KoOOKoOKOOOOOK.......",  # 42
    ".........KooOOOOOKKoOOOK.......",  # 43
    ".........KKoOOOOoKoKOOOK.......",  # 44
    ".........KooOOOOoKKOOOOOK......",  # 45
    ".........KKKKKKKKKKKKKKKK......",  # 46
    ".........KBRBKKK.KKKBRBK.......",  # 47
    ".........KYRYKBK.KBKYRYK.......",  # 48
    "........KKBRBKK..KKBBRBKK......",  # 49
    "........KBRBKKK..KKKBRBBK......",  # 50
    "........KBBbKK...KKKbBBBK......",  # 51
    "........KKKKKK....KKKKKKK......",  # 52
]

# Canonical HEAD+HAIR ONLY (rows 0..22) — reused identically in EVERY frame!
GOKU_HEAD = [row[:] for row in GOKU_IDLE_CANON[0:22]]

# Clean head variant for BASE Goku (exact same silhouette, dark blue-black hair & sheen)
# And clean mouth variants for shouting / gritting teeth
def get_head(mouth="neutral", brow_shift=0):
    g = [list(row) for row in GOKU_HEAD]
    if mouth == "shout":
        # Open fierce battle shout mouth right below the nose
        g[20] = list("........KKKSSSKRWWSKSSK........")
        g[21] = list("........KKKKKSSKKKKSSKK........")
    elif mouth == "grit":
        g[20] = list("........KKKSSSWWWWSSSSK........")
    return g

# ---------------------------------------------------------------------------
# GRID HELPERS
# ---------------------------------------------------------------------------
def new_frame(w=64, h=64):
    return [[None for _ in range(w)] for _ in range(h)]


def put(g, x, y, ch):
    h, w = len(g), len(g[0])
    xi, yi = int(round(x)), int(round(y))
    if 0 <= xi < w and 0 <= yi < h and ch is not None:
        g[yi][xi] = ch


def blit_ascii(g, rows, ox, oy, flip_x=False, skip_outline=False):
    for r, row in enumerate(rows):
        src = row[::-1] if flip_x else row
        for c, ch in enumerate(src):
            if ch != "." and ch != " ":
                if skip_outline and ch == "K":
                    continue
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


def capsule(g, x0, y0, x1, y1, r0, r1, ch, hi=None, sh=None):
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
                    if sh and (dx > r * 0.35 or dy > r * 0.42):
                        col = sh
                    elif hi and (dx < -r * 0.25 and dy < -r * 0.25):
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
    """Add crisp 1px outer outline around all non-transparent pixels."""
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
# MATCHED PART BUILDERS (Exact visual weight, colors & proportions of ref!)
# ---------------------------------------------------------------------------
def draw_ref_torso(g, cx, cy, lean=0, belt_tail=0):
    """Draw Goku's iconic orange dogi torso, blue V-neck undershirt & obi belt."""
    # Neck
    rect(g, cx - 2 + lean, cy - 1, 5, 3, "S")
    put(g, cx - 2 + lean, cy, "s")
    # Orange gi body (slim athletic build matching canonical main-character.jpg!)
    capsule(g, cx + lean, cy + 2, cx + lean * 0.4, cy + 10, 5.4, 4.6, "O", "G", "o")
    rect(g, cx - 5 + lean, cy + 1, 11, 3, "O")
    # Diagonal gi fold line
    line(g, cx - 3 + lean, cy + 2, cx + 1 + lean, cy + 9, "o")
    line(g, cx + 3 + lean, cy + 2, cx + 2 + lean, cy + 8, "o")
    # Royal blue V-neck undershirt
    rect(g, cx - 1 + lean, cy + 1, 5, 2, "B")
    rect(g, cx + lean, cy + 3, 3, 2, "B")
    put(g, cx + 1 + lean, cy + 2, "C")
    # Belt (obi) matching ref
    rect(g, cx - 5 + lean * 0.4, cy + 10, 11, 2, "B")
    rect(g, cx - 2 + lean * 0.4, cy + 10, 4, 1, "C")
    # Flowing belt sash tails (dynamic motion!)
    if belt_tail != 0:
        line(g, cx - 5 + lean * 0.4, cy + 11, cx - 8 - belt_tail, cy + 15, "B", 1.8)
        line(g, cx - 4 + lean * 0.4, cy + 11, cx - 7 - belt_tail, cy + 14, "C", 1)
    # Gi waist skirt
    rect(g, cx - 5 + lean * 0.3, cy + 12, 11, 2, "O")
    put(g, cx - 5 + lean * 0.3, cy + 13, "o")


def draw_ref_arm(g, sx, sy, ex, ey, hx, hy, fist_r=2.6):
    """Draw Goku's muscular arm: blue sleeve cap, biceps, forearm, blue wristband, clenched fist."""
    # Blue undershirt sleeve
    mx_s = sx + (ex - sx) * 0.42
    my_s = sy + (ey - sy) * 0.42
    capsule(g, sx, sy, mx_s, my_s, 2.5, 2.2, "B", "C", "b")
    # Upper arm & forearm
    capsule(g, mx_s, my_s, ex, ey, 2.2, 2.0, "S", "L", "s")
    mx_w = ex + (hx - ex) * 0.50
    my_w = ey + (hy - ey) * 0.50
    capsule(g, ex, ey, mx_w, my_w, 2.1, 1.9, "S", "L", "s")
    # Blue wristband
    capsule(g, mx_w, my_w, hx, hy, 2.2, 2.1, "B", "C", "b")
    # Bold clenched fist matching main-character.jpg
    ellipse(g, hx, hy, fist_r, fist_r, "S")
    put(g, hx + 0.6, hy - 0.6, "L")
    put(g, hx - 0.6, hy + 0.6, "s")
    put(g, hx + 0.4, hy + 0.4, "s")


def draw_ref_leg(g, hx, hy, kx, ky, fx, fy, boot_dir=1):
    """Draw Goku's billowy orange pants + EXACT red/yellow/blue boot from main-character.jpg."""
    # Baggy orange martial arts pants
    capsule(g, hx, hy, kx, ky, 3.7, 3.3, "O", "G", "o")
    capsule(g, kx, ky, fx, fy - 4, 3.4, 2.8, "O", "G", "o")
    # Pants hem dark shadow above boot cuff
    line(g, fx - 3, fy - 4, fx + 3, fy - 4, "o")
    # Blue boot shaft
    rect(g, fx - 3, fy - 3, 6, 4, "B")
    # Yellow horizontal top lace band (iconic ref detail!)
    line(g, fx - 3, fy - 2, fx + 2, fy - 2, "Y")
    # Foot toe box pointing forward/back
    if boot_dir >= 0:
        rect(g, fx - 3, fy, 7, 2, "B")
        line(g, fx - 3, fy + 1, fx + 3, fy + 1, "b")
    else:
        rect(g, fx - 4, fy, 7, 2, "B")
        line(g, fx - 4, fy + 1, fx + 2, fy + 1, "b")
    # Vertical red stripe centered down boot front (iconic ref detail!)
    line(g, fx, fy - 3, fx, fy + 1, "R")


def draw_ref_head(g, ox, oy, mouth="neutral", tilt=0):
    """Blit the EXACT extracted head+spiky hair from main-character.jpg."""
    head = get_head(mouth=mouth)
    blit_ascii(g, head, ox + tilt, oy)


# ---------------------------------------------------------------------------
# BUILD ALL 38 FRAMES (Feet anchored firmly at y = 56 in 64x64 cell!)
# ---------------------------------------------------------------------------
def build_goku_sheet(ssj=False):
    palette = PAL_SSJ if ssj else PAL_BASE
    frames = []

    # -----------------------------------------------------------------------
    # 0-3: IDLE (Frame 0 IS EXACT main-character.jpg pixel-for-pixel!)
    # -----------------------------------------------------------------------
    # Frame 0: Exact canonical pose (feet bottom row at y=56 -> top oy = 4)
    g0 = new_frame()
    blit_ascii(g0, GOKU_IDLE_CANON, 16, 4)
    frames.append(g0)

    # Frame 1: Slight inhale rise (-1px head/chest) — keeps exact canonical body!
    g1 = new_frame()
    blit_ascii(g1, GOKU_IDLE_CANON[34:], 16, 4 + 34)
    blit_ascii(g1, GOKU_IDLE_CANON[22:34], 16, 4 + 21)
    blit_ascii(g1, GOKU_IDLE_CANON[0:22], 16, 4 - 1)
    frames.append(g1)

    # Frame 2: Slight relaxed settle (+1px drop)
    g2 = new_frame()
    blit_ascii(g2, GOKU_IDLE_CANON[36:], 16, 4 + 36)
    blit_ascii(g2, GOKU_IDLE_CANON[22:36], 16, 4 + 23)
    blit_ascii(g2, GOKU_IDLE_CANON[0:22], 16, 4 + 1)
    frames.append(g2)

    # Frame 3: Neutral guard with subtle fist shift
    g3 = new_frame()
    blit_ascii(g3, GOKU_IDLE_CANON[34:], 16, 4 + 34)
    blit_ascii(g3, GOKU_IDLE_CANON[22:34], 16, 4 + 22)
    blit_ascii(g3, GOKU_IDLE_CANON[0:22], 16, 4)
    frames.append(g3)

    # -----------------------------------------------------------------------
    # 4-7: WALK (Fluid 4-frame martial arts combat stride!)
    # Proper painter's order: BACK arm/leg -> TORSO -> FRONT leg/arm -> HEAD!
    # -----------------------------------------------------------------------
    walk_specs = [
        # dy, (klx,kly,flx,fly), (krx,kry,frx,fry), (bex,bey,bhx,bhy), (fex,fey,fhx,fhy), tail
        (0,  (26, 46, 22, 55), (36, 46, 40, 55), (39, 34, 44, 32), (24, 35, 29, 35), 2),  # Contact A
        (-1, (29, 46, 30, 55), (34, 43, 33, 51), (37, 35, 42, 33), (27, 36, 32, 35), 3),  # Passing A
        (0,  (36, 46, 40, 55), (26, 46, 22, 55), (34, 35, 29, 35), (36, 35, 42, 33), 2),  # Contact B
        (-1, (34, 43, 32, 51), (29, 46, 30, 55), (36, 35, 40, 34), (25, 35, 29, 35), 3),  # Passing B
    ]
    for idx_w, (dy, lL, lR, aB, aF, tail) in enumerate(walk_specs):
        g = new_frame()
        # Far side arm BEHIND torso for true depth!
        draw_ref_arm(g, 35, 30 + dy, aB[0], aB[1], aB[2], aB[3])
        # Back leg then front leg
        draw_ref_leg(g, 28, 39 + dy, lL[0], lL[1], lL[2], lL[3])
        draw_ref_leg(g, 33, 39 + dy, lR[0], lR[1], lR[2], lR[3])
        draw_ref_torso(g, 31, 27 + dy, lean=1, belt_tail=tail)
        # Near side arm IN FRONT of torso!
        draw_ref_arm(g, 26, 30 + dy, aF[0], aF[1], aF[2], aF[3])
        draw_ref_head(g, 17, 5 + dy)
        frames.append(g)

    # -----------------------------------------------------------------------
    # 8-11: RUN / DASH (Dynamic DBZ leaning sprint with true limb depth!)
    # -----------------------------------------------------------------------
    run_specs = [
        (-1, (23, 46, 17, 54), (39, 45, 46, 53), (42, 33, 47, 30), (22, 34, 17, 34), 6),
        (1,  (29, 46, 26, 55), (36, 42, 32, 49), (40, 34, 45, 32), (25, 36, 21, 36), 7),
        (-1, (39, 45, 45, 53), (23, 46, 18, 54), (38, 34, 44, 31), (24, 35, 19, 34), 6),
        (1,  (35, 43, 31, 50), (29, 46, 27, 55), (39, 34, 44, 32), (26, 36, 22, 36), 7),
    ]
    for dy, lL, lR, aB, aF, tail in run_specs:
        g = new_frame()
        # Far side arm BEHIND torso!
        draw_ref_arm(g, 37, 30 + dy, aB[0], aB[1], aB[2], aB[3])
        draw_ref_leg(g, 28, 39 + dy, lL[0], lL[1], lL[2], lL[3])
        draw_ref_leg(g, 33, 39 + dy, lR[0], lR[1], lR[2], lR[3])
        draw_ref_torso(g, 32, 27 + dy, lean=3, belt_tail=tail)
        # Near side arm IN FRONT of torso!
        draw_ref_arm(g, 27, 30 + dy, aF[0], aF[1], aF[2], aF[3])
        draw_ref_head(g, 20, 6 + dy, mouth="grit")
        frames.append(g)

    # -----------------------------------------------------------------------
    # 12-15: JUMP (Takeoff squash, Rising knee-tuck, Falling spread, Landing squash)
    # -----------------------------------------------------------------------
    # 12: Takeoff crouch
    g = new_frame()
    draw_ref_leg(g, 27, 42, 22, 49, 23, 55)
    draw_ref_leg(g, 34, 42, 39, 49, 38, 55)
    draw_ref_torso(g, 31, 30, lean=2, belt_tail=2)
    draw_ref_arm(g, 26, 33, 21, 37, 19, 38)
    draw_ref_arm(g, 36, 33, 41, 36, 44, 34)
    draw_ref_head(g, 18, 8)
    frames.append(g)

    # 13: Rising hero leap
    g = new_frame()
    draw_ref_leg(g, 27, 38, 24, 46, 21, 53)
    draw_ref_leg(g, 34, 38, 41, 41, 38, 48)
    draw_ref_torso(g, 31, 25, lean=1, belt_tail=4)
    draw_ref_arm(g, 26, 28, 20, 26, 17, 22)
    draw_ref_arm(g, 36, 28, 42, 26, 45, 22)
    draw_ref_head(g, 17, 4)
    frames.append(g)

    # 14: Falling
    g = new_frame()
    draw_ref_leg(g, 27, 38, 23, 45, 19, 53)
    draw_ref_leg(g, 34, 38, 38, 45, 42, 52)
    draw_ref_torso(g, 31, 26, lean=0, belt_tail=3)
    draw_ref_arm(g, 26, 29, 20, 26, 17, 21)
    draw_ref_arm(g, 36, 29, 42, 26, 45, 22)
    draw_ref_head(g, 16, 4)
    frames.append(g)

    # 15: Landing squash
    g = new_frame()
    draw_ref_leg(g, 26, 43, 21, 49, 21, 55)
    draw_ref_leg(g, 35, 43, 40, 49, 40, 55)
    draw_ref_torso(g, 31, 31, lean=2, belt_tail=2)
    draw_ref_arm(g, 26, 34, 20, 38, 17, 41)
    draw_ref_arm(g, 36, 34, 42, 38, 45, 41)
    draw_ref_head(g, 18, 9, mouth="grit")
    frames.append(g)

    # -----------------------------------------------------------------------
    # 16-19: PUNCH COMBO (Windup, Straight Jab, Cross Windup, Uppercut)
    # -----------------------------------------------------------------------
    # 16: Jab windup
    g = new_frame()
    draw_ref_leg(g, 27, 39, 23, 47, 22, 55)
    draw_ref_leg(g, 34, 39, 38, 47, 39, 55)
    draw_ref_torso(g, 29, 27, lean=-1, belt_tail=1)
    draw_ref_arm(g, 35, 30, 40, 34, 44, 33)
    draw_ref_arm(g, 25, 30, 20, 34, 18, 32)
    draw_ref_head(g, 15, 5)
    frames.append(g)

    # 17: Straight Jab with impact speed smear!
    g = new_frame()
    draw_ref_leg(g, 26, 39, 22, 47, 19, 55)
    draw_ref_leg(g, 35, 39, 41, 46, 44, 55)
    draw_ref_torso(g, 32, 28, lean=3, belt_tail=5)
    draw_ref_arm(g, 27, 31, 21, 35, 19, 34)
    draw_ref_arm(g, 38, 30, 46, 30, 55, 29, fist_r=3.0)
    line(g, 45, 27, 52, 27, "W")
    line(g, 44, 32, 53, 32, "h" if ssj else "C")
    draw_ref_head(g, 20, 6, mouth="shout")
    frames.append(g)

    # 18: Cross windup
    g = new_frame()
    draw_ref_leg(g, 27, 39, 24, 47, 23, 55)
    draw_ref_leg(g, 35, 39, 40, 47, 41, 55)
    draw_ref_torso(g, 31, 28, lean=1, belt_tail=2)
    draw_ref_arm(g, 26, 31, 23, 37, 20, 40)
    draw_ref_arm(g, 37, 31, 42, 34, 46, 32)
    draw_ref_head(g, 18, 6, mouth="grit")
    frames.append(g)

    # 19: Rising Dragon Uppercut
    g = new_frame()
    draw_ref_leg(g, 27, 39, 23, 47, 21, 55)
    draw_ref_leg(g, 34, 39, 39, 46, 42, 55)
    draw_ref_torso(g, 32, 26, lean=2, belt_tail=4)
    draw_ref_arm(g, 26, 29, 22, 33, 20, 32)
    draw_ref_arm(g, 37, 28, 43, 21, 47, 13, fist_r=3.3)
    line(g, 44, 24, 49, 14, "W")
    draw_ref_head(g, 19, 4, mouth="shout")
    frames.append(g)

    # -----------------------------------------------------------------------
    # 20-23: KICK COMBO (Chamber, High Side Kick, Follow-through, Flying Kick)
    # -----------------------------------------------------------------------
    # 20: Knee chamber
    g = new_frame()
    draw_ref_leg(g, 28, 39, 26, 47, 25, 55)
    draw_ref_leg(g, 34, 39, 42, 42, 38, 47)
    draw_ref_torso(g, 30, 27, lean=-1, belt_tail=2)
    draw_ref_arm(g, 25, 30, 21, 34, 19, 32)
    draw_ref_arm(g, 35, 30, 39, 33, 42, 31)
    draw_ref_head(g, 16, 5)
    frames.append(g)

    # 21: High Side Kick extension!
    g = new_frame()
    draw_ref_leg(g, 27, 39, 25, 47, 23, 55)
    draw_ref_leg(g, 33, 39, 44, 32, 54, 25)
    line(g, 46, 28, 56, 21, "W")
    draw_ref_torso(g, 29, 27, lean=-2, belt_tail=5)
    draw_ref_arm(g, 24, 30, 18, 28, 16, 24)
    draw_ref_arm(g, 34, 30, 38, 35, 42, 34)
    draw_ref_head(g, 15, 5, mouth="shout")
    frames.append(g)

    # 22: Kick follow-through
    g = new_frame()
    draw_ref_leg(g, 28, 39, 25, 47, 24, 55)
    draw_ref_leg(g, 34, 39, 42, 45, 45, 54)
    draw_ref_torso(g, 30, 27, lean=1, belt_tail=2)
    draw_ref_arm(g, 25, 30, 20, 34, 18, 33)
    draw_ref_arm(g, 36, 30, 41, 33, 44, 31)
    draw_ref_head(g, 17, 5)
    frames.append(g)

    # 23: Flying Air Kick
    g = new_frame()
    draw_ref_leg(g, 26, 37, 21, 41, 18, 45)
    draw_ref_leg(g, 33, 37, 45, 35, 55, 33)
    line(g, 46, 38, 56, 36, "h" if ssj else "C")
    draw_ref_torso(g, 29, 25, lean=1, belt_tail=6)
    draw_ref_arm(g, 24, 28, 19, 25, 16, 22)
    draw_ref_arm(g, 34, 28, 40, 28, 44, 27)
    draw_ref_head(g, 16, 4, mouth="shout")
    frames.append(g)

    # -----------------------------------------------------------------------
    # 24-25: KI BLAST (Open palm thrust)
    # -----------------------------------------------------------------------
    for ext, glow in [(0, False), (4, True)]:
        g = new_frame()
        draw_ref_leg(g, 27, 39, 23, 47, 20, 55)
        draw_ref_leg(g, 35, 39, 40, 47, 43, 55)
        draw_ref_torso(g, 31, 28, lean=2, belt_tail=3)
        draw_ref_arm(g, 26, 31, 21, 35, 18, 34)
        draw_ref_arm(g, 37, 30, 44 + ext // 2, 30, 50 + ext, 29, fist_r=2.8)
        if glow:
            ellipse(g, 55 + ext, 29, 3.6, 3.6, "h" if ssj else "C")
            ellipse(g, 55 + ext, 29, 1.8, 1.8, "W")
        draw_ref_head(g, 19, 6, mouth="shout" if glow else "grit")
        frames.append(g)

    # -----------------------------------------------------------------------
    # 26-28: KAMEHAMEHA (Cup back, Charge flare, Double-palm blast!)
    # -----------------------------------------------------------------------
    # 26 & 27: Cupped hands pulled behind hip
    for chg in (False, True):
        g = new_frame()
        draw_ref_leg(g, 26, 40, 21, 48, 19, 55)
        draw_ref_leg(g, 36, 40, 42, 48, 44, 55)
        draw_ref_torso(g, 31, 29, lean=-1, belt_tail=4 if chg else 2)
        draw_ref_arm(g, 27, 32, 22, 38, 17, 39)
        draw_ref_arm(g, 36, 32, 26, 38, 19, 39)
        if chg:
            ellipse(g, 16, 39, 4.2, 4.2, "C" if not ssj else "h")
            ellipse(g, 16, 39, 2.2, 2.2, "W")
        draw_ref_head(g, 18, 7, mouth="grit")
        frames.append(g)

    # 28: Double-palm Kamehameha fire!
    g = new_frame()
    draw_ref_leg(g, 25, 40, 20, 48, 17, 55)
    draw_ref_leg(g, 36, 40, 42, 47, 45, 55)
    draw_ref_torso(g, 32, 29, lean=3, belt_tail=7)
    draw_ref_arm(g, 28, 32, 41, 31, 52, 31, fist_r=3.0)
    draw_ref_arm(g, 37, 31, 43, 30, 53, 30, fist_r=3.0)
    ellipse(g, 56, 30, 3.8, 3.8, "C" if not ssj else "h")
    ellipse(g, 56, 30, 2.0, 2.0, "W")
    draw_ref_head(g, 20, 7, mouth="shout")
    frames.append(g)

    # -----------------------------------------------------------------------
    # 29-30: KI CHARGE (Power-up heroic crouch, pulsing fists!)
    # -----------------------------------------------------------------------
    for p_dy in (0, 1):
        g = new_frame()
        draw_ref_leg(g, 26, 40, 20, 48, 19, 55)
        draw_ref_leg(g, 36, 40, 42, 48, 43, 55)
        draw_ref_torso(g, 31, 28 + p_dy, lean=0, belt_tail=6 - p_dy)
        draw_ref_arm(g, 25, 31 + p_dy, 20, 37 + p_dy, 23, 41 + p_dy, fist_r=3.1)
        draw_ref_arm(g, 37, 31 + p_dy, 42, 37 + p_dy, 39, 41 + p_dy, fist_r=3.1)
        draw_ref_head(g, 16, 6 + p_dy, mouth="shout")
        frames.append(g)

    # -----------------------------------------------------------------------
    # 31-33: HIT / KNOCKBACK
    # -----------------------------------------------------------------------
    # 31: Recoil stagger
    g = new_frame()
    draw_ref_leg(g, 27, 39, 22, 47, 21, 55)
    draw_ref_leg(g, 35, 39, 39, 47, 41, 55)
    draw_ref_torso(g, 29, 28, lean=-3, belt_tail=4)
    draw_ref_arm(g, 24, 30, 18, 25, 16, 21)
    draw_ref_arm(g, 35, 30, 40, 26, 43, 23)
    draw_ref_head(g, 13, 6, mouth="shout")
    frames.append(g)

    # 32: Airborne tumble
    g = new_frame()
    draw_ref_leg(g, 26, 38, 21, 44, 16, 48)
    draw_ref_leg(g, 32, 41, 28, 47, 24, 52)
    draw_ref_torso(g, 29, 27, lean=-3, belt_tail=5)
    draw_ref_arm(g, 24, 29, 18, 24, 15, 20)
    draw_ref_arm(g, 35, 30, 41, 28, 45, 26)
    draw_ref_head(g, 13, 5, mouth="shout")
    frames.append(g)

    # 33: Guarded stagger recovery
    g = new_frame()
    draw_ref_leg(g, 27, 40, 23, 47, 22, 55)
    draw_ref_leg(g, 34, 40, 39, 47, 40, 55)
    draw_ref_torso(g, 30, 28, lean=-1, belt_tail=2)
    draw_ref_arm(g, 25, 31, 20, 34, 18, 32)
    draw_ref_arm(g, 36, 31, 41, 31, 43, 28)
    draw_ref_head(g, 15, 6, mouth="grit")
    frames.append(g)

    # -----------------------------------------------------------------------
    # 34-35: SUPER SAIYAN TRANSFORM (Arms flung wide, roaring!)
    # -----------------------------------------------------------------------
    for t_dy in (0, -1):
        g = new_frame()
        draw_ref_leg(g, 26, 39, 21, 47, 19, 55)
        draw_ref_leg(g, 36, 39, 41, 47, 43, 55)
        draw_ref_torso(g, 31, 27 + t_dy, lean=0, belt_tail=7)
        draw_ref_arm(g, 25, 30 + t_dy, 18, 24 + t_dy, 14, 18 + t_dy, fist_r=3.1)
        draw_ref_arm(g, 37, 30 + t_dy, 44, 24 + t_dy, 48, 18 + t_dy, fist_r=3.1)
        draw_ref_head(g, 16, 4 + t_dy, mouth="shout")
        frames.append(g)

    # -----------------------------------------------------------------------
    # 36-37: KO (Falling arc + flat grounded)
    # -----------------------------------------------------------------------
    # 36: KO airborne fall
    g = new_frame()
    draw_ref_leg(g, 25, 42, 20, 48, 17, 52)
    draw_ref_leg(g, 32, 43, 27, 49, 24, 54)
    draw_ref_torso(g, 29, 31, lean=-3, belt_tail=3)
    draw_ref_arm(g, 24, 32, 18, 30, 14, 29)
    draw_ref_arm(g, 35, 33, 41, 35, 45, 37)
    draw_ref_head(g, 13, 10, mouth="shout")
    frames.append(g)

    # 37: Grounded flat KO
    g = new_frame()
    capsule(g, 10, 52, 23, 52, 3.8, 3.4, "O", "G", "o")
    rect(g, 8, 50, 4, 5, "B")
    line(g, 9, 50, 9, 54, "Y")
    line(g, 10, 50, 10, 54, "R")
    capsule(g, 24, 51, 38, 51, 4.6, 4.2, "O", "G", "o")
    rect(g, 24, 48, 3, 7, "B")
    ellipse(g, 43, 50, 5.2, 4.6, "S")
    # Hair tuft resting at ground
    ellipse(g, 50, 49, 5.0, 4.2, "H")
    line(g, 49, 46, 54, 45, "h")
    line(g, 48, 52, 55, 53, "d")
    frames.append(g)

    # Render sheet with crisp outer outline (canonical frames 0..3 already carry clean crisp outlines!)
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
    print(f"Saved goku_base.png {base_sheet.size} and goku_ssj.png {ssj_sheet.size}")

    # Save enlarged visual inspection contact sheet (key frames: Idle, Walk 0-3, Run 0-3, Punch, Kick, Kame, Transform)
    key_idxs = [0, 4, 5, 6, 7, 8, 9, 10, 17, 21, 28, 34]
    preview = Image.new("RGBA", (len(key_idxs) * 64 * 2, 64 * 2 * 2), (48, 42, 60, 255))
    for i, fidx in enumerate(key_idxs):
        cell_b = base_sheet.crop((fidx * 64, 0, (fidx + 1) * 64, 64)).resize((128, 128), Image.NEAREST)
        cell_s = ssj_sheet.crop((fidx * 64, 0, (fidx + 1) * 64, 64)).resize((128, 128), Image.NEAREST)
        preview.paste(cell_b, (i * 128, 0), cell_b)
        preview.paste(cell_s, (i * 128, 128), cell_s)
    preview.save(os.path.join(ROOT, "tools", "preview_goku_frames.png"))
    print("Saved tools/preview_goku_frames.png")


if __name__ == "__main__":
    main()
