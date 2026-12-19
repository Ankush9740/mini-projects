"""
Convert the four high-craft 16-bit pixel-art generated stage backdrops into
seamless 960x270 multi-layer parallax PNGs matching DRAGON BALL: SAIYAN LEGACY.
"""
import os
import math
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS_BG = os.path.join(ROOT, "assets", "backgrounds")
ARTIFACT_DIR = r"C:\Users\Ankush\.gemini\antigravity\brain\287696f9-d828-46e1-af32-bde935d97600"

STAGE_SOURCES = {
    1: "dbz_rocky_wasteland_bg_1797689488271.jpg",
    2: "mountain_battlefield_bg_1797689494756.jpg",
    3: "namek_battlefield_bg_1797689486668.jpg",
    4: "volcanic_ruin_arena_1797689482944.jpg",
}

W_VIEW, H_VIEW = 480, 270
W_TILE = 960


def make_seamless_960(img_480):
    """Build a seamless 960x270 horizontal tile from a 480x270 scene using mirrored blend."""
    left = np.array(img_480.convert("RGB"), dtype=np.float32)
    right = left[:, ::-1, :].copy()
    pano = np.concatenate([left, right], axis=1)  # (270, 960, 3)

    # Subtle cosine crossfade over seam at x=480 and wrap seam at x=0/960
    blend_w = 18
    for i in range(blend_w):
        t = 0.5 - 0.5 * math.cos(math.pi * (i + 0.5) / blend_w)
        # Blend center seam around 480
        lx = 480 - blend_w // 2 + i
        src_l = left[:, (480 - blend_w // 2 + i) % 480, :]
        src_r = right[:, (i) % 480, :]
        # Gently pull pixels toward midpoint mean right on the seam
        avg = 0.5 * (pano[:, 479, :] + pano[:, 480, :])
        w_seam = math.exp(-((i - blend_w / 2.0) ** 2) / (2.0 * (blend_w * 0.28) ** 2)) * 0.35
        pano[:, lx, :] = pano[:, lx, :] * (1 - w_seam) + avg * w_seam

    return Image.fromarray(np.clip(pano, 0, 255).astype(np.uint8), "RGB")


def quantize_crisp(img_rgb, colors=96):
    """Quantize smoothly to crisp 16-bit SNES/Neo Geo palette without fuzzy dithering."""
    q = img_rgb.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    return q.convert("RGBA")


def build_ground_strip(pano_rgba, split_y=218, feather=6):
    """Extract painted ground floor strip with subtle top alpha feathering."""
    arr = np.array(pano_rgba, dtype=np.uint8).copy()
    arr[:split_y, :, 3] = 0
    for dy in range(feather):
        y = split_y + dy
        if y < H_VIEW:
            alpha = int(round(255 * ((dy + 1) / (feather + 1))))
            arr[y, :, 3] = np.minimum(arr[y, :, 3], alpha)
    return Image.fromarray(arr, "RGBA")


def build_stage1_fg():
    """Subtle dark foreground canyon rock silhouettes at bottom edge for depth."""
    fg = Image.new("RGBA", (W_TILE, H_VIEW), (0, 0, 0, 0))
    d = ImageDraw.Draw(fg)
    rocks = [
        [(20, 270), (34, 258), (52, 255), (68, 260), (80, 270)],
        [(295, 270), (308, 260), (324, 256), (342, 261), (352, 270)],
        [(565, 270), (582, 257), (602, 254), (618, 261), (630, 270)],
        [(810, 270), (824, 259), (842, 257), (858, 264), (866, 270)],
    ]
    for poly in rocks:
        d.polygon(poly, fill=(58, 30, 18, 235))
        d.line([poly[1], poly[2]], fill=(128, 74, 42, 235), width=1)
        d.line([poly[2], poly[3]], fill=(92, 48, 28, 235), width=1)
    return fg


def process_all():
    os.makedirs(ASSETS_BG, exist_ok=True)
    empty = Image.new("RGBA", (W_TILE, H_VIEW), (0, 0, 0, 0))

    # Ground split heights matched cleanly to each generated painting's floor horizon
    split_heights = {1: 214, 2: 218, 3: 222, 4: 220}

    for st_id, fname in STAGE_SOURCES.items():
        src_path = os.path.join(ARTIFACT_DIR, fname)
        if not os.path.exists(src_path):
            print(f"MISSING source for stage {st_id}: {src_path}")
            continue
        raw = Image.open(src_path).convert("RGB")
        # Resize cleanly to native 16-bit viewport 480x270
        small = raw.resize((W_VIEW, H_VIEW), Image.Resampling.LANCZOS)
        pano = make_seamless_960(small)
        pano_q = quantize_crisp(pano, colors=96)

        # Save rich sky+scenery backdrop
        sky_path = os.path.join(ASSETS_BG, f"stage{st_id}_sky.png")
        pano_q.save(sky_path)

        # Extract true painted floor strip scrolling at 1.0x
        gnd = build_ground_strip(pano_q, split_y=split_heights[st_id], feather=8)
        gnd_path = os.path.join(ASSETS_BG, f"stage{st_id}_ground.png")
        gnd.save(gnd_path)

        # Clear flat procedural mid/far layers so they never obscure the painted world
        empty.save(os.path.join(ASSETS_BG, f"stage{st_id}_mid.png"))
        if st_id == 1:
            empty.save(os.path.join(ASSETS_BG, "stage1_far.png"))
            build_stage1_fg().save(os.path.join(ASSETS_BG, "stage1_fg.png"))

        print(f"Processed Stage {st_id}: sky={pano_q.size}, ground split={split_heights[st_id]}")


if __name__ == "__main__":
    process_all()
