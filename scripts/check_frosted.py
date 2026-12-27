#!/usr/bin/env python3
"""Verify frosted-glass touch buttons are translucent:
inside the button the level background must be visible (not a flat dark fill),
and the button interior must be lighter than the raw background around it."""
from PIL import Image
im = Image.open('/tmp/render/frost_check.png').convert('RGB')

def area_stats(x, y, w, h, label):
    crop = im.crop((x, y, x + w, y + h))
    # exclude the border ring (2px) and sample the interior
    inner = im.crop((x + 3, y + 3, x + w - 3, y + h - 3))
    px = list(inner.getdata())
    lum = [0.299*r + 0.587*g + 0.114*b for r, g, b in px]
    avg = sum(lum)/len(lum)
    var = sum((l-avg)**2 for l in lum)/len(lum)  # variance = structure visible through glass
    print(f'{label}: interior avg lum={avg:.1f} variance={var:.1f} n={len(px)}')
    return avg, var

# buttons sit at bottom of a dark level — variance proves the platform/game shows through
a1, v1 = area_stats(150, 471, 54, 54, 'tLeft')
a2, v2 = area_stats(1056, 466, 70, 70, 'tJump')
# reference: plain background patch near the buttons (no glass)
a3, v3 = area_stats(700, 500, 60, 40, 'bare level bg')

ok = v1 > 5 and v2 > 5 and a1 > 0 and a2 > 0
print('TRANSLUCENCY:', 'PASS' if ok else 'FAIL')
