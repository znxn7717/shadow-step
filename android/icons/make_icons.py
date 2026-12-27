#!/usr/bin/env python3
"""Premium neon launcher icon for Shadow Step: multi-pass glow rendering.
Renders at 512 then downsamples with LANCZOS for crisp anti-aliasing."""
from PIL import Image, ImageDraw, ImageFilter
import os, math

S = 512                    # master render size
BASE = '/home/z/my-project/scripts/android-app/res'
OUT_MASTER = '/home/z/my-project/scripts/icon_master.png'

CYAN = (25, 227, 255)
PURPLE = (124, 92, 255)
GREEN = (62, 240, 160)
BG_TOP = (16, 26, 52)
BG_BOT = (5, 8, 16)

def rr(d, box, r, **kw):
    d.rounded_rectangle(box, radius=r, **kw)

# ---------- 1. background: vertical gradient + vignette ----------
bg = Image.new('RGB', (S, S))
px = bg.load()
for y in range(S):
    t = y / S
    r = int(BG_TOP[0]*(1-t) + BG_BOT[0]*t)
    g = int(BG_TOP[1]*(1-t) + BG_TOP[1]*0  + (BG_BOT[1])*t)
    b = int(BG_TOP[2]*(1-t) + BG_BOT[2]*t)
    for x in range(S):
        px[x, y] = (r, g, b)
# subtle radial vignette (darker corners)
vig = Image.new('L', (S, S), 0)
dv = ImageDraw.Draw(vig)
dv.ellipse([S*0.08, S*0.08, S*0.92, S*0.92], fill=255)
vig = vig.filter(ImageFilter.GaussianBlur(60))
black = Image.new('RGB', (S, S), (0, 0, 0))
icon = Image.composite(bg, black, vig)

# ---------- 2. floor glow ----------
glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
dg = ImageDraw.Draw(glow)
dg.ellipse([S*0.18, S*0.70, S*0.82, S*0.86], fill=(25, 227, 255, 60))
glow = glow.filter(ImageFilter.GaussianBlur(28))
icon = Image.alpha_composite(icon.convert('RGBA'), glow)

# ---------- 3. glow layers (wide, mid, sharp) ----------
def runner(d, ox, oy, sc, col, w, outline=False):
    """dynamic sprinting stick figure. (ox,oy)=hip point, sc=scale, w=stroke width"""
    L = lambda x1,y1,x2,y2: d.line([ox+x1*sc, oy+y1*sc, ox+x2*sc, oy+y2*sc],
                                   fill=col, width=w, joint='curve')
    # head
    r = 13*sc
    hx, hy = ox + 6*sc, oy - 46*sc
    d.ellipse([hx-r, hy-r, hx+r, hy+r], outline=col, width=max(2, int(w*0.75)))
    # torso (leaning forward)
    L(3, -37, 0, 0)
    # back leg (pushed back, bent)
    L(0, 0, -20, 14)
    L(-20, 14, -26, 34)
    # front leg (reaching forward)
    L(0, 0, 18, 18)
    L(18, 18, 24, 38)
    # arms
    L(1, -30, 22, -22)
    L(22, -22, 30, -8)
    L(1, -30, -16, -20)
    L(-16, -20, -24, -6)

def render_runners(w_mult, alpha):
    layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    # shadow runner: purple, left, slightly behind
    runner(d, S*0.34, S*0.66, S/512, PURPLE + (alpha,), int(10*w_mult))
    # player: cyan, right, sprinting
    runner(d, S*0.60, S*0.60, S/512, CYAN + (alpha,), int(11*w_mult))
    return layer

for wm, a, blur in [(3.2, 70, 22), (1.8, 110, 10), (1.0, 255, 0)]:
    icon = Image.alpha_composite(icon, render_runners(wm, a).filter(
        ImageFilter.GaussianBlur(blur)) if blur else render_runners(wm, a))

# ---------- 4. exit portal (green ring, right) ----------
portal = Image.new('RGBA', (S, S), (0, 0, 0, 0))
dp = ImageDraw.Draw(portal)
cx, cy, r = S*0.845, S*0.62, S*0.055
for w_, a_ in [(9, 60), (5, 120), (2.6, 255)]:
    dp.ellipse([cx-r, cy-r, cx+r, cy+r], outline=GREEN+(a_,), width=int(w_))
portal_glow = portal.filter(ImageFilter.GaussianBlur(8))
icon = Image.alpha_composite(icon, portal_glow)
icon = Image.alpha_composite(icon, portal)

# ---------- 5. motion streaks (speed lines behind player) ----------
streaks = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ds = ImageDraw.Draw(streaks)
for i, (yy, ln, a) in enumerate([(0.44, .13, 90), (0.55, .16, 70), (0.50, .10, 55)]):
    y = S*yy
    ds.line([S*(0.36-ln), y, S*0.36, y], fill=CYAN+(a,), width=3)
icon = Image.alpha_composite(icon, streaks.filter(ImageFilter.GaussianBlur(1)))

# ---------- 6. top ambient glow (light source feel) ----------
amb = Image.new('RGBA', (S, S), (0, 0, 0, 0))
da = ImageDraw.Draw(amb)
da.ellipse([S*0.25, -S*0.25, S*0.75, S*0.15], fill=(60, 120, 200, 45))
icon = Image.alpha_composite(icon, amb.filter(ImageFilter.GaussianBlur(40)))

# ---------- 7. subtle border ring (app-icon finishing) ----------
d2 = ImageDraw.Draw(icon)
d2.rounded_rectangle([4, 4, S-4, S-4], radius=64,
                     outline=(100, 200, 255, 40), width=3)

master = icon.convert('RGB')
master.save(OUT_MASTER)
print('master saved', master.size)

# ---------- export all densities ----------
for dpi, sz in [('mipmap-hdpi', 48), ('mipmap-xhdpi', 96),
                ('mipmap-xxhdpi', 144), ('mipmap-xxxhdpi', 192)]:
    os.makedirs(f'{BASE}/{dpi}', exist_ok=True)
    master.resize((sz, sz), Image.LANCZOS).save(f'{BASE}/{dpi}/ic_launcher.png')

# adaptive icon foreground (432/108 canvas: center 66% safe zone -> art in middle ~286px)
fg = master.resize((286, 286), Image.LANCZOS)
canvas = Image.new('RGB', (432, 432), (10, 16, 32))
canvas.paste(fg, ((432-286)//2, (432-286)//2))
os.makedirs(f'{BASE}/mipmap-anydpi-v26', exist_ok=True)
canvas.resize((108, 108), Image.LANCZOS).save(f'{BASE}/mipmap-anydpi-v26/ic_launcher_fg.png')
# adaptive background: plain brand gradient
bgimg = Image.new('RGB', (108, 108))
bp = bgimg.load()
for y in range(108):
    t = y/108
    bp_col = tuple(int(BG_TOP[i]*(1-t) + BG_BOT[i]*t) for i in range(3))
    for x in range(108):
        bp[x, y] = bp_col
bgimg.save(f'{BASE}/mipmap-anydpi-v26/ic_launcher_bg.png')
print('all densities + adaptive layers exported')
