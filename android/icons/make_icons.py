#!/usr/bin/env python3
"""Shadow Step launcher icon — rebuilt FROM the game's own art.

v6: the icon is a scene composed with the exact in-game geometry, scaled up:
  - drawRunner  (ss_part4.js): stroked stick figure — torso (0,-14)-(0,6),
    head = STROKED circle r6 at (0,-19), legs to (±7±sin,15), arms to (±9,-2±cos),
    line width 3.2, round caps, neon glow
  - drawEcho: same runner in ECHO_COLORS[0] = #7c5cff with radial aura
  - drawExit: 52x66 roundRect r8, stroke 3, #3ef0a0 + 3 swirl arcs + EXIT label
  - drawPlatform: #0e1830 fill, cyan stroke, top glow line
  - drawBG: #0a1024/#070b16/#04060d gradient + grid rgba(35,48,82,.35)
No new logo language: what you see on the homescreen is what you see in game.
Paths are RELATIVE to the repo (this file lives at android/icons/).
"""
from PIL import Image, ImageDraw, ImageFilter
import math
import os

S = 512
K = 4.3                     # scale: game units -> icon px (runner is 40u tall in game)
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'res')
OUT_MASTER = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'icon_master.png')

CYAN = (25, 227, 255)       # player (in-game stroke color)
PURPLE = (124, 92, 255)     # ECHO_COLORS[0] — first shadow
GREEN = (62, 240, 160)      # unlocked exit portal
EXIT_TXT = (184, 247, 216)  # 'EXIT' label fill in drawExit


# ---------- in-game helpers, replicated ----------
def rline(d, p1, p2, col, w):
    """canvas lineTo with lineCap='round': bar + round caps"""
    w = max(2, int(round(w)))
    p1 = (p1[0], p1[1]); p2 = (p2[0], p2[1])
    d.line([p1, p2], fill=col, width=w)
    r = w / 2
    for p in (p1, p2):
        d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col)


def draw_runner(d, x, y, k, col, face=1, runph=0.6, w=None):
    """exact replica of drawRunner(): (x,y) = body origin, strokes only"""
    w = w or 3.2 * k
    P = lambda gx, gy: (x + gx * k * face, y + gy * k)  # note: face flips x only
    # torso
    rline(d, P(0, -14), P(0, 6), col, w)
    # head — STROKED circle, not filled (that is the in-game look)
    hx, hy = x, y - 19 * k
    r = 6 * k
    d.ellipse([hx - r, hy - r, hx + r, hy + r], outline=col, width=max(2, int(round(w))))
    # legs (mid-stride: sin(runph), cos(runph) exactly as the game computes)
    s, c = math.sin(runph), math.cos(runph)
    rline(d, P(0, 6), P(7 + s * 6, 15), col, w)
    rline(d, P(0, 6), P(-7 - s * 6, 15), col, w)
    # arms
    rline(d, P(0, -9), P(9, -2 + c * 4), col, w)
    rline(d, P(0, -9), P(-9, -2 - c * 4), col, w)


def draw_exit(d, ex, ey, k):
    """exact replica of drawExit() unlocked: roundRect 52x66 r8 + swirl + label"""
    w = 3 * k
    x0, y0 = ex - 26 * k, ey - 46 * k
    x1, y1 = ex + 26 * k, ey + 20 * k
    d.rounded_rectangle([x0, y0, x1, y1], radius=8 * k, outline=GREEN, width=max(2, int(w)))
    # portal swirl: arcs r = 10,16,22 alpha .5/.36/.22 around (ex, ey-14)
    for i in range(3):
        r = (10 + i * 6) * k
        a = int(255 * (.5 - i * .14))
        d.ellipse([ex - r, ey - 14 * k - r, ex + r, ey - 14 * k + r],
                  outline=GREEN + (a,), width=max(1, int(1.6 * k)))


def aura(size, r, col, a_inner):
    """drawEcho's radial aura: col+'55' center fading to col+'00'"""
    lay = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    d.ellipse([-r, -r, r, r], fill=col + (a_inner,))
    return lay.filter(ImageFilter.GaussianBlur(r * 0.45))


# ---------- scene assembly ----------
def render():
    # drawBG gradient: #0a1024 -> #070b16 (55%) -> #04060d
    icon = Image.new('RGBA', (S, S))
    dr = ImageDraw.Draw(icon)
    for yy in range(S):
        t = yy / S
        if t < .55:
            u = t / .55
            col = tuple(int(a + (b - a) * u) for a, b in
                        zip((10, 16, 36), (7, 11, 22)))
        else:
            u = (t - .55) / .45
            col = tuple(int(a + (b - a) * u) for a, b in
                        zip((7, 11, 22), (4, 6, 13)))
        dr.line([(0, yy), (S, yy)], fill=col + (255,))
    # grid, 80u spacing scaled: 80 * S/1280 = 32px
    gcol = (35, 48, 82, int(255 * .35))
    for gx in range(0, S + 32, 32):
        dr.line([(gx, 0), (gx, S)], fill=gcol, width=1)
    for gy in range(0, S + 32, 32):
        dr.line([(0, gy), (S, gy)], fill=gcol, width=1)

    FLOOR = 430               # platform top — everyone stands on it
    ex, ey = 330, FLOOR - 20 * K   # exit origin so the portal meets the floor
    px, py = 160, FLOOR - 15 * K   # player origin: feet (y+15k) on floor
    sx, sy = 85, FLOOR - 15 * K    # echo origin

    # --- echo (purple) with its radial aura, under everything ---
    au = aura(S, 26 * K, PURPLE, 85)
    icon.alpha_composite(au, (int(sx - S / 2), int(sy - S / 2)))
    echo = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    draw_runner(ImageDraw.Draw(echo), sx, sy, K, PURPLE + (230,))
    icon.alpha_composite(echo.filter(ImageFilter.GaussianBlur(14)))  # neon glow
    icon.alpha_composite(echo)

    # --- player (cyan) ---
    pl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    draw_runner(ImageDraw.Draw(pl), px, py, K, CYAN + (255,))
    icon.alpha_composite(pl.filter(ImageFilter.GaussianBlur(14)))
    icon.alpha_composite(pl)

    # --- platform: #0e1830 fill, cyan stroke, top glow line (drawPlatform) ---
    plat = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dp = ImageDraw.Draw(plat)
    x0, x1 = 85, 427
    dp.rounded_rectangle([x0, FLOOR, x1, FLOOR + 44], radius=6, fill=(14, 24, 48, 255),
                         outline=(25, 227, 255, 204), width=2)
    icon.alpha_composite(plat.filter(ImageFilter.GaussianBlur(10)))
    icon.alpha_composite(plat)
    # top glow line: gradient peak in the middle (as in drawPlatform)
    gl = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dg = ImageDraw.Draw(gl)
    for i in range(int(x0) + 4, int(x1) - 4):
        u = (i - x0) / (x1 - x0)
        a = int(230 * math.sin(u * math.pi))
        dg.line([(i, FLOOR - 1), (i, FLOOR + 2)], fill=CYAN + (a,), width=1)
    icon.alpha_composite(gl.filter(ImageFilter.GaussianBlur(1)))

    # --- exit portal (green) ---
    po = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    draw_exit(ImageDraw.Draw(po), ex, ey, K)
    icon.alpha_composite(po.filter(ImageFilter.GaussianBlur(12)))
    icon.alpha_composite(po)
    # EXIT label (drawExit uses 700 15px Arial centered at ex, ey-58)
    lab = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    dl = ImageDraw.Draw(lab)
    try:
        from PIL import ImageFont
        f = ImageFont.truetype('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
                               int(15 * K))
    except Exception:
        f = None
    dl.text((ex, ey - 58 * K - int(15 * K) * 0.35), 'EXIT', font=f,
            fill=EXIT_TXT + (255,), anchor='mm')
    icon.alpha_composite(lab)

    return icon


master = render().convert('RGB')
master.save(OUT_MASTER)
print('master saved', master.size)

for dpi, sz in [('mipmap-hdpi', 48), ('mipmap-xhdpi', 96),
                ('mipmap-xxhdpi', 144), ('mipmap-xxxhdpi', 192)]:
    os.makedirs(f'{BASE}/{dpi}', exist_ok=True)
    master.resize((sz, sz), Image.LANCZOS).save(f'{BASE}/{dpi}/ic_launcher.png')

# adaptive layers: art occupies the center 66% safe zone
fg_art = master.resize((286, 286), Image.LANCZOS)
canvas = Image.new('RGB', (432, 432), (7, 11, 22))
canvas.paste(fg_art, ((432 - 286) // 2, (432 - 286) // 2))
os.makedirs(f'{BASE}/mipmap-anydpi-v26', exist_ok=True)
canvas.resize((108, 108), Image.LANCZOS).save(f'{BASE}/mipmap-anydpi-v26/ic_launcher_fg.png')
Image.new('RGB', (108, 108), (7, 11, 22)).save(f'{BASE}/mipmap-anydpi-v26/ic_launcher_bg.png')
print('exported: 4 densities + adaptive fg/bg to', os.path.normpath(BASE))
