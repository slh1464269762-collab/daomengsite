"""Regenerate the navigation brand mark and favicon assets from the logo artwork.

Requires Pillow. Run from the project root:
    python scripts/generate_brand_assets.py
"""

from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
BRAND = ROOT / "src" / "assets" / "brand"
PUBLIC = ROOT / "public"

# The new full-color logo becomes the navigation brand mark. Centre the
# artwork in a square crop so the wordmark and swoosh stay fully visible.
full = Image.open(BRAND / "logo-full-source.jpg").convert("RGB")
crop_side = 1120
cx, cy = 767, 736
left, top = cx - crop_side // 2, cy - crop_side // 2
brand_mark = full.crop((left, top, left + crop_side, top + crop_side))
brand_mark.save(ROOT / "src" / "assets" / "brand-logo.png", optimize=True)

# The dark square artwork becomes the browser-tab icon.
square = Image.open(BRAND / "logo-square-source.jpg").convert("RGB")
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

print("Generated brand-logo.png and the favicon/icon set.")
