#!/usr/bin/env python3
"""Generates the static image assets: portrait crop, favicon, social card.

Run from the project root:  python3 scripts/make-assets.py <source-photo>

Only needed when the source photo or the branding changes; the outputs are
committed to public/ so a normal build does not depend on Python at all.
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
os.makedirs(PUBLIC, exist_ok=True)

FONT_DIR = "/usr/share/fonts/truetype/dejavu"
SERIF = os.path.join(FONT_DIR, "DejaVuSerif.ttf")
SERIF_B = os.path.join(FONT_DIR, "DejaVuSerif-Bold.ttf")
SANS = os.path.join(FONT_DIR, "DejaVuSans.ttf")
MONO = os.path.join(FONT_DIR, "DejaVuSansMono.ttf")

INK = (7, 7, 11)
TEXT = (237, 237, 242)
MUTED = (158, 158, 172)
VIOLET = (139, 92, 246)
MAGENTA = (240, 98, 146)
AMBER = (255, 180, 84)


def font(path, size):
    try:
        return ImageFont.truetype(path, size)
    except OSError:
        return ImageFont.load_default()


# ----------------------------------------------------------------- portrait --
def make_portrait(src):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    # Framed on the subject: centred horizontally on him, from chest height up.
    # Expressed in fractions so a different source photo still lands sensibly.
    cx, top = 0.615, 0.42
    target_ratio = 4 / 5
    box_h = h - int(h * top)
    box_w = int(box_h * target_ratio)
    left = max(0, min(w - box_w, int(w * cx) - box_w // 2))
    crop = im.crop((left, int(h * top), left + box_w, h))
    crop = crop.resize((760, 950), Image.LANCZOS)
    crop.save(os.path.join(PUBLIC, "portrait.jpg"), quality=86, optimize=True, progressive=True)
    print("✓ public/portrait.jpg", crop.size)


# ------------------------------------------------------------------ favicon --
def make_favicon():
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="p" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#8B5CF6"/>
      <stop offset="52%" stop-color="#F06292"/>
      <stop offset="100%" stop-color="#FFB454"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="url(#p)"/>
  <text x="32" y="43" font-family="ui-monospace,'JetBrains Mono',monospace" font-size="26"
        font-weight="700" fill="#07070B" text-anchor="middle">EM</text>
</svg>
"""
    with open(os.path.join(PUBLIC, "favicon.svg"), "w", encoding="utf-8") as f:
        f.write(svg)

    # PNG fallback for iOS, which ignores SVG favicons.
    size = 180
    im = Image.new("RGB", (size, size), INK)
    d = ImageDraw.Draw(im)
    for y in range(size):
        for_x = y / size
        r = int(VIOLET[0] + (AMBER[0] - VIOLET[0]) * for_x)
        g = int(VIOLET[1] + (AMBER[1] - VIOLET[1]) * for_x)
        b = int(VIOLET[2] + (AMBER[2] - VIOLET[2]) * for_x)
        d.line([(0, y), (size, y)], fill=(r, g, b))
    f = font(MONO, 72)
    d.text((size / 2, size / 2), "EM", font=f, fill=INK, anchor="mm")
    im.save(os.path.join(PUBLIC, "apple-touch-icon.png"))
    print("✓ public/favicon.svg + apple-touch-icon.png")


# ----------------------------------------------------------------- og image --
def make_og():
    W, H = 1200, 630
    im = Image.new("RGB", (W, H), INK)

    # Plasma bloom, painted small and blurred up so it stays smooth.
    glow = Image.new("RGB", (W // 4, H // 4), INK)
    gd = ImageDraw.Draw(glow)
    for cx, cy, rad, col in (
        (0.22, 0.30, 0.42, VIOLET),
        (0.46, 0.18, 0.34, MAGENTA),
        (0.74, 0.62, 0.40, AMBER),
    ):
        x, y, r = cx * W / 4, cy * H / 4, rad * W / 4
        gd.ellipse([x - r, y - r, x + r, y + r], fill=col)
    glow = glow.filter(ImageFilter.GaussianBlur(28)).resize((W, H), Image.LANCZOS)
    im = Image.blend(im, glow, 0.22)

    # Vignette, so the type always sits on something close to black.
    vign = Image.new("L", (W, H), 0)
    vd = ImageDraw.Draw(vign)
    vd.ellipse([-W * 0.25, -H * 0.6, W * 1.25, H * 1.6], fill=120)
    vign = vign.filter(ImageFilter.GaussianBlur(120))
    im = Image.composite(im, Image.new("RGB", (W, H), INK), vign)

    d = ImageDraw.Draw(im)
    pad = 76

    # A strip of the plasma ramp — the same colormap the site is built from.
    for i in range(W - pad * 2):
        t = i / (W - pad * 2)
        stops = [(13, 8, 135), (139, 10, 165), (219, 92, 104), (254, 188, 43), (240, 249, 33)]
        u = t * (len(stops) - 1)
        k = min(len(stops) - 2, int(u))
        f = u - k
        c = tuple(int(stops[k][j] + (stops[k + 1][j] - stops[k][j]) * f) for j in range(3))
        d.line([(pad + i, H - 10), (pad + i, H - 6)], fill=c)

    d.text((pad, pad - 6), "ELFADEL  MOHAMED", font=font(MONO, 21), fill=AMBER)
    d.text((pad, 150), "Software Engineer", font=font(SERIF_B, 82), fill=TEXT)
    d.text((pad, 246), "& Machine Learning", font=font(SERIF, 82), fill=MUTED)

    d.line([(pad, 390), (W - pad, 390)], fill=(40, 40, 52), width=1)

    d.text(
        (pad, 420),
        "MSc Computer Science, University of Debrecen  ·  Published CNN research",
        font=font(SANS, 25),
        fill=MUTED,
    )
    d.text(
        (pad, 462),
        "I build things that learn.",
        font=font(SANS, 25),
        fill=TEXT,
    )

    d.text((pad, H - pad - 22), "mohammed-gamal.github.io", font=font(MONO, 22), fill=MUTED)
    d.text((W - pad - 150, H - pad - 26), "❯ _", font=font(MONO, 30), fill=AMBER)

    im.save(os.path.join(PUBLIC, "og.png"), optimize=True)
    print("✓ public/og.png", im.size)


if __name__ == "__main__":
    if len(sys.argv) > 1:
        make_portrait(sys.argv[1])
    make_favicon()
    make_og()
