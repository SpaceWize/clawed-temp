"""Trace SpaceWize's gremlin sketch (left figure) into a pixel grid.
Each sprite pixel takes the majority class of the sketch pixels it covers:
'.' background, 's' skin, 'h' hoodie, 'k' black (eyes)."""
import sys
from PIL import Image
from collections import Counter

SRC = sys.argv[1]
S = float(sys.argv[2]) if len(sys.argv) > 2 else 0.108
im = Image.open(SRC).convert('RGBA')
X0, X1, Y0, Y1 = 35, 419, 66, 692
W, H = 48, 80
OX, OY = 3.5, 2


def cls(p):
    r, g, b, a = p
    if a < 100:
        return '.'
    if r + g + b < 120:
        return 'k'
    if min(r, g, b) > 228:
        return '.'
    if abs(r - g) < 14 and abs(g - b) < 14:
        if r >= 200: return '.'
        return 'l' if r > 100 else 'h'
    return 'w' if r <= 210 else 's'


rows = []
for y in range(H):
    row = ''
    for x in range(W):
        sx0 = X0 + (x - OX) / S; sx1 = X0 + (x + 1 - OX) / S
        sy0 = Y0 + (y - OY) / S; sy1 = Y0 + (y + 1 - OY) / S
        c = Counter()
        for sy in range(int(sy0), int(sy1)):
            for sx in range(int(sx0), int(sx1)):
                if X0 <= sx < X1 and Y0 <= sy < Y1:
                    c[cls(im.getpixel((sx, sy)))] += 1
        tot = sum(c.values())
        if not tot or c['.'] / tot > 0.55:
            row += '.'
        else:
            skin = c['s'] + c['w']; hood = c['h'] + c['l']
            if c['k'] / tot > 0.12:
                row += 'k'
            elif skin >= hood:
                row += 'w' if c['w'] / skin > float(sys.argv[3] if len(sys.argv) > 3 else 0.2) else 's'
            else:
                row += 'l' if c['l'] / hood > float(sys.argv[4] if len(sys.argv) > 4 else 0.12) else 'h'
    rows.append(row)
print('\n'.join(rows))
