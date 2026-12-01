"""Clean the raw sketch trace into the gremlin's pixel map.
Codes: '.' empty  s skin  h hoodie  l hoodie line  c skin crease  k eye
       g eye glint  m mouth  t tooth  n claw  N claw tip"""
import subprocess, sys

raw = subprocess.run([sys.executable, 'trace.py', 'sketch.png', '0.108', '0.22', '0.12'],
                     capture_output=True, text=True).stdout.split('\n')
W, H = 48, 80
g = [list(r.ljust(W, '.')[:W]) for r in raw[:H]]
while len(g) < H:
    g.append(['.'] * W)

# skin outline strokes and hoodie strokes become plain fill; details are re-placed below
for y in range(H):
    for x in range(W):
        c = g[y][x]
        g[y][x] = {'w': 's', 'l': 'h', 'k': 's'}.get(c, c)

def fill(c, cells):
    for x, y in cells:
        if 0 <= x < W and 0 <= y < H:
            g[y][x] = c

def row(y, x0, x1, c):
    for x in range(x0, x1 + 1):
        g[y][x] = c

def clear(x0, y0, x1, y1):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            g[y][x] = '.'

# ---- head: tidy the dome and the far ear ----
row(3, 15, 22, 's'); g[3][23] = '.'
clear(0, 10, 10, 15)
row(11, 7, 9, 's')
row(12, 5, 10, 's')
row(13, 6, 10, 's')
row(14, 8, 10, 's')
# near ear: small, pointing up and out
clear(29, 8, 34, 13)
clear(29, 7, 37, 13)
fill('s', [(36, 7), (34, 8), (35, 8), (36, 8), (32, 9), (33, 9), (34, 9), (35, 9),
           (30, 10), (31, 10), (32, 10), (33, 10), (34, 10), (29, 11), (30, 11), (31, 11), (32, 11), (33, 11),
           (28, 12), (29, 12), (30, 12), (31, 12), (28, 13), (29, 13)])
fill('c', [(31, 11), (32, 10), (33, 9)])   # inside of the ear

# ---- hands: clear the blobs, re-place them clean ----
clear(0, 49, 17, 62)
clear(37, 50, 47, 62)
row(49, 8, 14, 'h')                       # bottom of the far cuff
row(50, 7, 11, 's')
row(51, 6, 11, 's')
row(52, 5, 11, 's')
row(53, 4, 11, 's')
fill('s', [(4, 54), (6, 54), (8, 54), (10, 54), (11, 54), (12, 54),
           (3, 55), (5, 55), (7, 55), (9, 55), (12, 55),
           (3, 56), (5, 56), (7, 56), (12, 56)])
fill('n', [(3, 57), (5, 57), (7, 57), (9, 56), (12, 57)])
fill('N', [(2, 58), (4, 58), (7, 58), (9, 57), (12, 58)])
# near hand, drooping off the right cuff
fill('h', [(40, 50), (41, 50), (42, 50), (43, 50), (44, 50)])
row(51, 40, 43, 's')
row(52, 39, 43, 's')
row(53, 39, 43, 's')
fill('s', [(38, 53), (38, 54), (39, 54), (41, 54), (43, 54), (39, 55), (41, 55), (43, 55)])
fill('n', [(38, 55), (39, 56), (41, 56), (43, 56)])
fill('N', [(38, 56), (39, 57), (41, 57), (44, 57)])

# ---- legs: thin but not twigs, 3 px, knobbly knees, a little bent ----
clear(14, 57, 40, 79)
for y in range(56, 79):
    if y <= 60: a = 19
    elif y <= 63: a = 20
    else: a = 21
    if y <= 62: b = 30
    elif y <= 66: b = 31
    else: b = 32
    for k in range(3):
        g[y][a + k] = 's'
        g[y][b + k] = 's'
fill('s', [(19, 61), (19, 62), (23, 62), (33, 62), (33, 63), (29, 63)])   # knees
fill('c', [(20, 63), (21, 63), (31, 64), (32, 64)])                       # creases under the knees
# put the hoodie hem back over the tops of the legs
for y in range(55, 58):
    for x, c in enumerate(raw[y].ljust(W, '.')[:W]):
        if c in 'hl' and 15 <= x <= 39:
            g[y][x] = 'h'

# tidy stray sketch strokes: left jaw edge, hem
fill('.', [(9, 16), (10, 16), (10, 17)])
row(56, 18, 38, 'h'); row(57, 18, 38, 'h')

# ---- hoodie lines: sleeves, cuffs, hood, pocket, hem ----
for y in range(31, 46): g[y][17] = 'l'
for y in range(31, 51):
    if g[y][39] == 'h': g[y][39] = 'l'
row(46, 8, 15, 'l')
fill('l', [(40, 49), (41, 49), (42, 49), (43, 49), (44, 49)])
row(26, 31, 40, 'l')
fill('l', [(29, 24), (30, 25)])
row(44, 22, 34, 'l'); row(51, 21, 35, 'l')
for y in range(44, 52): g[y][21] = 'l'; g[y][35] = 'l'
row(54, 18, 38, 'l')

# ---- face, from the sketch: wrinkles, eyes, nose, mouth, tooth ----
# forehead: five wavy rows of wrinkles, plus a furrow between the brows
fill('c', [(16, 5), (17, 5), (20, 5), (21, 5), (22, 5), (25, 5),
           (14, 7), (15, 7), (16, 7), (19, 7), (20, 7), (21, 7), (24, 7), (25, 7), (26, 7),
           (13, 8), (17, 8), (18, 8), (22, 8), (23, 8), (27, 8),
           (13, 9), (14, 9), (15, 9), (18, 9), (19, 9), (22, 9), (23, 9), (24, 9), (26, 9),
           (12, 11), (13, 11), (14, 11), (19, 11), (20, 11), (21, 11), (22, 11),
           (16, 10), (17, 10), (16, 11)])
fill('c', [(7, 12), (8, 12), (9, 13)])                                                # inside of the far ear
# eyes
fill('k', [(12, 12), (12, 13), (13, 13), (20, 12), (20, 13), (21, 13)])
fill('g', [(13, 12), (21, 12)])
fill('c', [(11, 14), (12, 15), (13, 15), (19, 15), (20, 15), (21, 15), (22, 14)])      # tired under-eyes
fill('c', [(11, 16), (12, 16), (20, 16), (21, 16), (22, 16)])                         # second bag line
fill('c', [(23, 11), (23, 13), (24, 12), (24, 14)])                                   # crow's feet
# nose: longer and pointy, coming down to a tip that points down and to our left
for yy in range(16, 21):
    for xx in range(13, 19):
        if g[yy][xx] in 'cefqm': g[yy][xx] = 's'
fill('e', [(16, 13), (16, 14), (16, 15), (15, 16), (15, 17), (14, 18), (13, 19)])     # lit ridge down to the tip
fill('s', [(16, 16), (16, 17), (15, 18)])
fill('q', [(17, 13), (17, 14), (17, 15), (17, 16), (17, 17), (17, 18),               # shadow side
           (16, 19), (15, 19), (14, 19), (13, 20)])                                 # under the tip
fill('m', [(16, 18)])                                                               # nostril
# cheeks: gaunt lines and folds from the nose down to the mouth
fill('c', [(12, 17), (12, 18), (24, 16), (24, 17), (24, 18),
           (15, 20), (16, 21), (19, 18), (20, 19), (21, 19), (22, 20), (23, 21)])
# mouth, tiny yellow tooth, lip and chin wrinkles
row(21, 17, 22, 'm'); g[21][19] = 't'
fill('c', [(18, 22), (19, 22), (20, 22), (16, 22), (23, 22), (19, 23)])
fill('c', [(14, 22), (15, 23), (16, 24), (17, 24), (18, 24), (19, 24), (20, 24), (21, 24), (22, 23), (23, 22)])   # jaw
# neck: tendons and loose skin rings
fill('c', [(18, 26), (18, 27), (21, 26), (21, 27), (17, 25), (19, 25), (20, 25), (22, 25), (24, 26), (25, 26)])
# knuckle wrinkles
fill('c', [(6, 52), (8, 52), (10, 52), (40, 52), (42, 52)])

# ---- hunch: the head drops forward (down 2, left 1) and the back rises behind it ----
SKIN = 'scefqmtkg'
old = [r[:] for r in g]
for yy in range(0, 26):
    for xx in range(W):
        if old[yy][xx] in SKIN: g[yy][xx] = '.'
for yy in range(0, 26):
    for xx in range(W):
        if old[yy][xx] in SKIN and 0 <= xx - 1 and yy + 2 < H: g[yy + 2][xx - 1] = old[yy][xx]
for yy in range(18, 28):                     # close any gap the move left against the hoodie
    for xx in range(W):
        if g[yy][xx] == '.' and old[yy][xx] in SKIN:
            nb = [old[yy + dy][xx + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= xx + dx < W]
            g[yy][xx] = 'h' if any(c in 'hl' for c in nb) else 's'
for yy, x0, x1 in ((16, 31, 35), (17, 29, 37), (18, 28, 38), (19, 28, 39), (20, 28, 39)):
    for xx in range(x0, x1 + 1):
        if g[yy][xx] == '.': g[yy][xx] = 'h'
fill('l', [(28, 19), (28, 20), (27, 21)])    # where the hood meets the back of his head

# ---- hood up (from the second sketch): the hood wraps the head, the face shows through
# an opening, the ear tips poke out the sides, a seam runs over the top ----
gh = [r[:] for r in g]
for yy in range(0, 28):
    for xx in range(W):
        ox, oy = (xx + 0.5 - 19) / 12.5, (yy + 0.5 - 15.5) / 12.5
        if ox * ox + oy * oy > 1: continue                         # outside the hood
        fx, fy = (xx + 0.5 - 17.5) / 9.5, (yy + 0.5 - 20) / 8.5
        if abs(fx) ** 3 + abs(fy) ** 3 <= 1 and gh[yy][xx] != '.': continue   # the face shows through
        gh[yy][xx] = 'h'                                           # (empty bits of the opening: hood lining)
for yy in range(20, 28):                                           # stray cheek bits behind the hood edge
    for xx in range(26, 32):
        if gh[yy][xx] in 'scefq': gh[yy][xx] = 'h'
for yy in range(4, 11): gh[yy][19 if yy < 8 else 18] = 'l'         # centre seam over the top

out = [''.join(r) for r in g]
outh = [''.join(r) for r in gh]
if '--print' in sys.argv:
    show = outh if '--hood' in sys.argv else out
    print('\n'.join('%2d %s' % (i, r) for i, r in enumerate(show)))
else:
    print('\n'.join("    '%s'," % r for r in out))
    print('---')
    print('\n'.join("    '%s'," % r for r in outh))
