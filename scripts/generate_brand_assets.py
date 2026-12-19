"""Regenerate the navigation brand marks and favicon assets from the logo artwork.

Requires Pillow and NumPy. Run from the project root:
    python scripts/generate_brand_assets.py
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
BRAND = ROOT / "src" / "assets" / "brand"
PUBLIC = ROOT / "public"

# The full-color logo becomes the navigation brand mark. Centre the artwork in
# a square crop, then remove the light paper background so the mark sits
# cleanly on both light and dark headers.
full = Image.open(BRAND / "logo-full-source.jpg").convert("RGB")
crop_side = 1120
cx, cy = 767, 736
left, top = cx - crop_side // 2, cy - crop_side // 2
crop = full.crop((left, top, left + crop_side, top + crop_side))
rgb = np.asarray(crop, dtype=np.float64)
border = np.concatenate([rgb[:16].reshape(-1, 3), rgb[-16:].reshape(-1, 3), rgb[:, :16].reshape(-1, 3), rgb[:, -16:].reshape(-1, 3)])
background = np.median(border, axis=0)
navy = np.array([23.0, 42.0, 72.0])
gold = np.array([250.0, 180.0, 82.0])

# Estimate coverage from the projection of each pixel onto the two brand
# colors. This keeps anti-aliased edges soft without leaving a white halo.
delta = background - rgb
v_navy = background - navy
v_gold = background - gold
alpha_navy = np.clip(np.sum(delta * v_navy, axis=2) / np.dot(v_navy, v_navy), 0, 1)
alpha_gold = np.clip(np.sum(delta * v_gold, axis=2) / np.dot(v_gold, v_gold), 0, 1)
is_gold = (rgb[:, :, 0] - rgb[:, :, 2]) > 35
alpha = np.where(is_gold, alpha_gold, alpha_navy)
alpha = np.clip((alpha - 0.04) / 0.92, 0, 1)
alpha_safe = np.maximum(alpha, 0.001)[:, :, None]
recovered = np.clip((rgb - (1 - alpha[:, :, None]) * background) / alpha_safe, 0, 255)

# Light theme: original navy and gold. Dark theme: warm cream replaces navy,
# while the gold star and swoosh keep their color.
light_rgb = np.where(is_gold[:, :, None], recovered, navy)
dark_rgb = np.where(is_gold[:, :, None], recovered, np.array([244.0, 237.0, 226.0]))
light_rgba = np.dstack([light_rgb, alpha * 255]).astype(np.uint8)
dark_rgba = np.dstack([dark_rgb, alpha * 255]).astype(np.uint8)
Image.fromarray(light_rgba, "RGBA").save(ROOT / "src" / "assets" / "brand-logo.png", optimize=True)
Image.fromarray(dark_rgba, "RGBA").save(ROOT / "src" / "assets" / "brand-logo-dark.png", optimize=True)

# The dark square artwork becomes the browser-tab icon.
square = Image.open(BRAND / "logo-square-source.jpg").convert("RGB")
square_pixels = np.asarray(square, dtype=np.int32)
dark_pixels = square_pixels[square_pixels.mean(axis=2) < 80]
edge_fill = tuple(int(value) for value in np.median(dark_pixels, axis=0))

# The source artwork is a rounded square on a cream background. Replace the
# cream corner regions with the icon's own navy so the favicon fills the full
# square without a white border. Dilating the replaced area also removes the
# anti-aliased halo around the old rounded edge.
before_fill = np.array(square)
for corner in [(0, 0), (887, 0), (0, 887), (887, 887)]:
    ImageDraw.floodfill(square, corner, edge_fill, thresh=80)
after_fill = np.array(square)
changed = np.any(before_fill != after_fill, axis=2).astype("uint8") * 255
halo = np.array(Image.fromarray(changed, "L").filter(ImageFilter.MaxFilter(51))) > 0
after_fill[halo] = edge_fill
after_fill[:6, :] = edge_fill
after_fill[-6:, :] = edge_fill
after_fill[:, :6] = edge_fill
after_fill[:, -6:] = edge_fill
square = Image.fromarray(after_fill, "RGB")

sizes = {
    "favicon-16x16.png": 16,
    "favicon-32x32.png": 32,
    "favicon-48x48.png": 48,
    "apple-touch-icon.png": 180,
    "icon-192.png": 192,
    "icon-512.png": 512,
}
for filename, size in sizes.items():
    square.resize((size, size), Image.Resampling.LANCZOS).save(PUBLIC / filename, optimize=True)

# Multi-resolution ICO for older browsers and shortcuts.
square.resize((256, 256), Image.Resampling.LANCZOS).save(
    PUBLIC / "favicon.ico",
    format="ICO",
    sizes=[(16, 16), (32, 32), (48, 48), (64, 64)],
)

print("Generated transparent light/dark brand marks and the favicon/icon set.")
