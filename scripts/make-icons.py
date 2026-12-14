"""生成证迹的图标：圆形徽章 + 丝带，暖纸底色。

输出：
  assets/icons/icon-192.png          常规图标
  assets/icons/icon-512.png          常规图标
  assets/icons/icon-maskable-512.png 可裁切图标（安全区内）
  assets/icons/favicon.svg           矢量简化版
"""
from PIL import Image, ImageDraw
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join(ROOT, "assets", "icons")
os.makedirs(OUT, exist_ok=True)

BG = (246, 245, 241, 255)
ACCENT = (31, 111, 107, 255)      # --accent
ACCENT_D = (21, 84, 80, 255)      # --accent-strong
GOLD = (167, 111, 20, 255)        # --warn
WHITE = (255, 255, 255, 255)


def draw_icon(size, maskable=False):
    S = size * 4  # 4x 超采样后缩小，边缘更干净
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 背景
    if maskable:
        d.rectangle([0, 0, S, S], fill=ACCENT)
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=BG)

    # 安全区：maskable 时图形缩到 80%
    safe = 0.62 if maskable else 0.70
    cx = cy = S / 2
    r = S * safe / 2

    badge_fill = WHITE if maskable else ACCENT

    # 丝带（两条下垂的带子），先画在圆后面
    ribbon_w = r * 0.46
    ribbon_len = r * 0.72
    top_y = cy + r * 0.46
    for sign in (-1, 1):
        x0 = cx + sign * r * 0.30
        # 带子主体
        pts = [
            (x0 - ribbon_w / 2, top_y),
            (x0 + ribbon_w / 2, top_y),
            (x0 + ribbon_w / 2, top_y + ribbon_len),
            (x0, top_y + ribbon_len - ribbon_w * 0.42),
            (x0 - ribbon_w / 2, top_y + ribbon_len),
        ]
        d.polygon(pts, fill=(13, 61, 58, 255) if maskable else GOLD)

    # 徽章圆环
    ring_w = max(2, int(r * 0.13))
    d.ellipse([cx - r, cy - r, cx + r, cy + r],
              fill=badge_fill if maskable else (255, 255, 255, 255),
              outline=ACCENT_D if maskable else ACCENT,
              width=ring_w)

    # 内圆（浅色底）
    ir = r * 0.72
    d.ellipse([cx - ir, cy - ir, cx + ir, cy + ir],
              fill=(255, 255, 255, 255) if not maskable else (255, 255, 255, 255))

    # 对勾
    chk = r * 0.52
    lw = max(3, int(r * 0.15))
    pts = [
        (cx - chk * 0.52, cy + chk * 0.06),
        (cx - chk * 0.10, cy + chk * 0.48),
        (cx + chk * 0.58, cy - chk * 0.42),
    ]
    d.line(pts, fill=ACCENT if not maskable else ACCENT_D, width=lw, joint="curve")
    # 圆头补丁
    for px, py in (pts[0], pts[-1]):
        rr = lw / 2
        d.ellipse([px - rr, py - rr, px + rr, py + rr],
                  fill=ACCENT if not maskable else ACCENT_D)

    return img.resize((size, size), Image.LANCZOS)


for size in (192, 512):
    draw_icon(size).save(os.path.join(OUT, f"icon-{size}.png"))
    print(f"icon-{size}.png")

draw_icon(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"))
print("icon-maskable-512.png")

# favicon：单色简化，跟随 currentColor 不行，给个固定色
svg = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="14" fill="#f6f5f1"/>
  <path d="M26 22h4l6 20-6 20-4-14z" fill="#a76f14" opacity=".9"/>
  <path d="M38 22h-4l-6 20 6 20 4-14z" fill="#a76f14" opacity=".62"/>
  <circle cx="32" cy="28" r="15" fill="#fff" stroke="#1f6f6b" stroke-width="3.4"/>
  <path d="M25.5 28.2l4.6 4.6 8.6-8.8" fill="none" stroke="#1f6f6b"
        stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
'''
with open(os.path.join(OUT, "favicon.svg"), "w", encoding="utf-8") as f:
    f.write(svg)
print("favicon.svg")

# apple-touch-icon 用 180
draw_icon(180).save(os.path.join(OUT, "icon-180.png"))
print("icon-180.png")
