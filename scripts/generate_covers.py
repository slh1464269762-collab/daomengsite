"""Regenerate the sample covers. Optional development tool: requires Pillow."""

from pathlib import Path
import math
import random
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "content" / "blog" / "images"
PUBLIC = ROOT / "public"
OUT.mkdir(parents=True, exist_ok=True)
PUBLIC.mkdir(parents=True, exist_ok=True)

PAPER = "#f5efe6"
BROWN = "#7c4a2d"
TAN = "#d8c3a5"
CARAMEL = "#c07a45"
INK = "#3a2c1f"
CREAM = "#ffffff"


def font(size: int, chinese: bool = False):
    candidates = [
        "C:/Windows/Fonts/msyh.ttc" if chinese else "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            pass
    return ImageFont.load_default(size=size)


def canvas(seed: int):
    image = Image.new("RGB", (1600, 1000), PAPER)
    draw = ImageDraw.Draw(image)
    random.seed(seed)
    for _ in range(2600):
        x, y = random.randrange(1600), random.randrange(1000)
        shade = random.choice(["#e8e3d7", "#f2ede2", "#e5e0d4"])
        draw.point((x, y), fill=shade)
    draw.rectangle((64, 64, 1536, 936), outline="#d4d0c4", width=2)
    return image, draw


def label(draw, index: str, text: str):
    draw.text((105, 98), f"DAOMENG NOTES  /  {index}", font=font(25), fill=INK)
    draw.text((105, 866), text.upper(), font=font(28), fill=INK)
    draw.line((105, 835, 1495, 835), fill="#c9c5b9", width=2)


def save(image, name: str):
    image.save(OUT / name, optimize=True)


image, d = canvas(1)
label(d, "01", "A garden, not a feed")
d.ellipse((1030, 150, 1240, 360), fill=CARAMEL)
d.rounded_rectangle((380, 250, 950, 835), radius=285, fill=BROWN)
d.rounded_rectangle((470, 340, 860, 835), radius=195, fill=CREAM)
for x, y, angle in [(1090, 600, -1), (1210, 710, 1), (1100, 790, -1)]:
    d.line((1135, 825, x, y - 130), fill=INK, width=5)
    d.ellipse((x - 80, y - 170, x + 35, y - 95), fill=TAN)
save(image, "cover-garden.png")

image, d = canvas(2)
label(d, "02", "Content, structured")
d.rounded_rectangle((300, 210, 1300, 770), radius=28, fill=BROWN)
for y, width in [(305, 490), (390, 630), (475, 400)]:
    d.rounded_rectangle((405, y, 405 + width, y + 24), radius=12, fill=TAN)
d.ellipse((925, 300, 1185, 560), outline=CREAM, width=3)
d.ellipse((875, 250, 1235, 610), outline=TAN, width=2)
d.line((875, 610, 1235, 250), fill=CARAMEL, width=8)
d.ellipse((1030, 405, 1080, 455), fill=CARAMEL)
save(image, "cover-astro.png")

image, d = canvas(3)
label(d, "03", "Room for attention")
d.rectangle((280, 220, 940, 745), fill=TAN)
d.rectangle((350, 275, 1010, 800), fill=CREAM, outline=INK, width=3)
d.rectangle((700, 345, 1260, 800), fill=BROWN)
d.ellipse((470, 380, 700, 610), fill=CARAMEL)
d.line((790, 450, 1160, 450), fill=TAN, width=3)
d.line((790, 520, 1080, 520), fill=TAN, width=3)
save(image, "cover-focus.png")

image, d = canvas(4)
label(d, "04", "Less switching, more depth")
for radius, color, width in [(330, TAN, 70), (245, BROWN, 65), (155, CREAM, 55)]:
    d.ellipse((800 - radius, 490 - radius, 800 + radius, 490 + radius), outline=color, width=width)
d.ellipse((755, 445, 845, 535), fill=CARAMEL)
d.line((170, 795, 1430, 205), fill=INK, width=3)
save(image, "cover-deep-work.png")

image, d = canvas(5)
label(d, "05", "Choose what to notice")
d.rounded_rectangle((340, 200, 1030, 740), radius=35, fill=BROWN)
d.rounded_rectangle((520, 270, 1210, 810), radius=35, fill=CREAM, outline=INK, width=3)
d.rounded_rectangle((670, 410, 1050, 555), radius=72, fill=TAN)
d.ellipse((680, 420, 815, 545), fill=CARAMEL)
d.line((675, 650, 1045, 650), fill="#c9c5b9", width=3)
d.line((675, 705, 935, 705), fill="#c9c5b9", width=3)
save(image, "cover-offline.png")

image, d = canvas(6)
label(d, "06", "Review with kindness")
d.rounded_rectangle((260, 220, 930, 560), radius=45, fill=BROWN)
d.polygon([(400, 560), (400, 650), (530, 560)], fill=BROWN)
d.rounded_rectangle((650, 480, 1340, 785), radius=45, fill=CREAM, outline=INK, width=3)
d.polygon([(1130, 785), (1200, 855), (1200, 785)], fill=CREAM)
d.text((350, 305), "{  ?  }", font=font(105), fill=CREAM)
d.text((770, 560), "// thanks", font=font(72), fill=CARAMEL)
save(image, "cover-review.png")

# Default social sharing card.
og = Image.new("RGB", (1200, 630), CREAM)
d = ImageDraw.Draw(og)
d.rectangle((42, 42, 1158, 588), outline="#ded9cc", width=2)
d.ellipse((925, 85, 1095, 255), fill=CARAMEL)
d.ellipse((75, 78, 145, 148), fill=BROWN)
d.text((180, 78), "DAOMENG / PERSONAL BLOG", font=font(25), fill=BROWN)
d.text((90, 235), "到梦site", font=font(86, chinese=True), fill=INK)
d.text((95, 375), "写作、技术与生活", font=font(37, chinese=True), fill=BROWN)
d.line((95, 490, 1105, 490), fill="#ded9cc", width=2)
d.text((95, 525), "SLOW THOUGHTS, LASTING IDEAS.", font=font(22), fill=INK)
og.save(PUBLIC / "og-default.png", optimize=True)

print(f"Generated 6 covers in {OUT} and the default social card in {PUBLIC}.")
