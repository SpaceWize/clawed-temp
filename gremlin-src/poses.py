"""Extra poses for the hood-up gremlin, built from the traced standing map.
Prints a JS object literal: { name: { map: [...rows], shoes: [[x, y], ...] }, ... }
Poses: crouch, type1, type2, type3, enter (crouched over a laptop), walk1..walk4 (walking left)."""
import subprocess, sys, json, math, copy

raw = subprocess.run([sys.executable, 'clean.py'], capture_output=True, text=True, check=True).stdout
up = raw.split('---')[1]
STAND = [list(l.strip().rstrip(',').strip("'")) for l in up.strip().split('\n')]
W, H = 48, 80
SKIN = 'scefqmtkg'


def blank():
    return [['.'] * W for _ in range(H)]


def put(g, x, y, c):
    if 0 <= x < W and 0 <= y < H:
        g[y][x] = c


def ellipse(g, c, cx, cy, rx, ry, maxy=99):
    for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
        for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
            if y > maxy: continue
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1: put(g, x, y, c)


def capsule(g, c, pts, r, mask=None):
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        vx, vy = x2 - x1, y2 - y1
        L2 = vx * vx + vy * vy or 1
        for y in range(int(min(y1, y2) - r) - 1, int(max(y1, y2) + r) + 2):
            for x in range(int(min(x1, x2) - r) - 1, int(max(x1, x2) + r) + 2):
                px, py = x + .5, y + .5
                t = max(0, min(1, ((px - x1) * vx + (py - y1) * vy) / L2))
                if math.hypot(px - (x1 + vx * t), py - (y1 + vy * t)) <= r:
                    put(g, x, y, c)
                    if mask is not None: mask.add((x, y))


def outline_mask(g, mask):
    """Seam line where a sleeve sits over the hoodie, so arms read as separate."""
    for (x, y) in mask:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            n = (x + dx, y + dy)
            if n not in mask and 0 <= n[0] < W and 0 <= n[1] < H and g[n[1]][n[0]] == 'h':
                g[y][x] = 'l'; break


def paste(g, src, rows, dx, dy, keep=lambda c: True):
    for y in rows:
        for x in range(W):
            c = src[y][x]
            if c != '.' and keep(c): put(g, x + dx, y + dy, c)


def hand(g, x, y, lifts):
    """A small clawed hand on the keys. lifts: per finger, how far it's raised (0 = on the keys)."""
    for xx in range(x, x + 5):
        put(g, xx, y, 's'); put(g, xx, y + 1, 's')
    for i, fx in enumerate((x, x + 2, x + 4)):
        top = y + 2 - lifts[i]
        bot = y + 3 - lifts[i]
        for yy in range(y + 2, bot + 1):
            put(g, fx, yy, 's')
        put(g, fx, bot + 1, 'n'); put(g, fx, bot + 2, 'N')
    put(g, x + 1, y + 2, 'c'); put(g, x + 3, y + 2, 'c')


def look_down(g):
    """Half-lidded eyes looking down at the screen."""
    for y in range(H - 1):
        for x in range(W):
            if g[y][x] == 'g': g[y][x] = 'c'
            elif g[y][x] == 'k' and g[y + 1][x] == 'k': g[y][x] = 'c'


# ---------------- crouched over the laptop ----------------
def crouch(lift_far, lift_near, near_up=0):
    g = blank()
    ellipse(g, 'h', 26, 62, 15, 12, maxy=73)      # hoodie draped over the knees
    ellipse(g, 'h', 32, 50, 10, 9)                # hunched back
    ellipse(g, 'h', 16, 66, 8, 7, maxy=73)        # knees under the hoodie, out front
    for x in range(12, 41):                       # hem
        if g[73][x] == 'h': g[73][x] = 'l'
    paste(g, STAND, range(0, 27), -6, 21)         # head and hood, dropped low and forward
    look_down(g)
    far, near = set(), set()
    capsule(g, 'h', [(20, 50), (11, 62), (8, 67)], 2.8, far)
    outline_mask(g, far)
    capsule(g, 'h', [(29, 52), (20, 63), (15, 67)], 2.9, near)
    outline_mask(g, near)
    for y in (67, 68):                            # cuff ribs
        for x in range(4, 20):
            if (x, y) in far or (x, y) in near: g[y][x] = 'l' if x % 2 else 'h'
    hand(g, 4, 68, lift_far)
    hand(g, 12, 68 - near_up, lift_near)
    return g


# ---------------- walking left, laptop under his arm ----------------
def leg(g, hip, knee, ankle):
    capsule(g, 's', [hip, knee, ankle], 1.5)
    put(g, knee[0] - 1, knee[1], 's')            # knobbly knee


def walk(far_leg, near_leg, bob, far_hand_dx, near_hand_dx):
    g = blank()
    body = [r[:] for r in STAND]
    for y in range(57, H):                        # drop the standing legs
        for x in range(14, 40):
            if body[y][x] in SKIN: body[y][x] = '.'
    leg(g, *far_leg)
    leg(g, *near_leg)
    for y in range(0, 58):
        for x in range(W):
            c = body[y][x]
            if c == '.': continue
            dx = 0
            if y >= 48 and c in SKIN + 'nN':      # hands swing a little
                dx = far_hand_dx if x < 24 else near_hand_dx
            put(g, x + dx, y - bob, c)
    return g


def shoe_at(ankle, lift=0):
    return [ankle[0] - 9, ankle[1] - 1 - lift]


POSES = {}
POSES['crouch'] = (crouch((0, 0, 0), (0, 0, 0)), [[8, 69], [18, 69]])
POSES['type1'] = (crouch((1, 0, 1), (0, 1, 0)), [[8, 69], [18, 69]])
POSES['type2'] = (crouch((0, 1, 0), (1, 0, 1)), [[8, 69], [18, 69]])
POSES['type3'] = (crouch((0, 0, 1), (1, 1, 0)), [[8, 69], [18, 69]])
POSES['enter'] = (crouch((0, 0, 0), (2, 2, 2), near_up=2), [[8, 69], [18, 69]])

steps = [
    # far leg (hip, knee, ankle), near leg, body bob, hand swing, far shoe lift, near shoe lift
    (((21, 57), (17, 63), (14, 69)), ((31, 57), (33, 63), (36, 67)), 0, 1, -1, 0, 2),
    (((21, 56), (21, 62), (21, 68)), ((31, 56), (29, 62), (28, 66)), 1, 0, 0, 0, 2),
    (((21, 57), (25, 63), (28, 67)), ((31, 57), (27, 63), (24, 69)), 0, -1, 1, 2, 0),
    (((21, 56), (20, 62), (19, 66)), ((31, 56), (31, 62), (31, 68)), 1, 0, 0, 2, 0),
]
for i, (fl, nl, bob, fdx, ndx, flift, nlift) in enumerate(steps):
    POSES['walk%d' % (i + 1)] = (walk(fl, nl, bob, fdx, ndx),
                                 [shoe_at(fl[2], flift), shoe_at(nl[2], nlift)])

# ---------------- side view: walking off to the left, laptop under his arm ----------------
def poly(g, c, pts):
    ys = [p[1] for p in pts]
    for y in range(int(min(ys)), int(max(ys)) + 1):
        for x in range(W):
            px, py, inside = x + .5, y + .5, False
            for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
                if (y1 > py) != (y2 > py) and px < (x2 - x1) * (py - y1) / (y2 - y1) + x1: inside = not inside
            if inside: put(g, x, y, c)


def taper(g, c, a, ra, b, rb):
    """capsule that narrows from radius ra at a to rb at b"""
    n = 12
    for i in range(n + 1):
        t = i / n
        ellipse(g, c, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t,
                ra + (rb - ra) * t, ra + (rb - ra) * t)


def knee_of(h, a, L1=6.3, L2=6.3):
    dx, dy = a[0] - h[0], a[1] - h[1]
    d = math.hypot(dx, dy) or 1
    ux, uy = dx / d, dy / d
    px, py = -uy, ux                      # bend the knee forward (to the left)
    if px > 0: px, py = -px, -py
    along = (L1 * L1 - L2 * L2 + d * d) / (2 * d)
    off = math.sqrt(max(0, L1 * L1 - along * along))
    return (h[0] + ux * along + px * off, h[1] + uy * along + py * off)


# where a foot is in its cycle (8 phases): x offset from the hip, and how high it's lifted
FOOT = [(-6, 0), (-3, 0), (0, 0), (3, 0), (6, 1), (3, 2), (-1, 3), (-4, 1)]
BOB = [0, 1, 0, -1]                         # down just after the foot lands, up while passing


def side(i):
    g = blank()
    bob = BOB[i % 4]
    hipy = 56 + bob
    near_k, far_k = i % 8, (i + 4) % 8

    # far arm (mostly behind him), swinging opposite the far leg
    sw = -5 * math.cos(2 * math.pi * i / 8)
    capsule(g, 'h', [(26, 30 + bob), (26 + sw * .5, 38 + bob), (25 + sw, 45 + bob)], 2.3)
    ellipse(g, 'c', 25 + sw, 47 + bob, 1.6, 1.6)
    put(g, int(24 + sw), 49 + bob, 'n'); put(g, int(26 + sw), 49 + bob, 'n')

    # legs: far leg one tone darker, so they read as two
    feet = []
    for k, hipx, code in ((far_k, 25, 'c'), (near_k, 23, 's')):
        fx, lift = FOOT[k]
        ankle = (hipx + fx, 67 - lift)
        kn = knee_of((hipx, hipy), ankle)
        capsule(g, code, [(hipx, hipy), kn, ankle], 1.25)
        put(g, int(round(kn[0])) - 1, int(round(kn[1])), code)        # knobbly knee
        feet.append([int(round(ankle[0])) - 9, int(round(ankle[1])) - 1 - (1 if k == 4 else 0)])

    # hoodie, side on: hunched back, belly pocket, long hem
    b = bob
    poly(g, 'h', [(21, 26 + b), (18, 33 + b), (16.5, 42 + b), (17, 50 + b), (18, 57.5 + b),
                  (31.5, 57.5 + b), (32.5, 48 + b), (34, 38 + b), (35, 30 + b), (32, 24 + b), (26, 23 + b)])
    ellipse(g, 'h', 29.5, 29.5 + b, 6, 6)                               # the hunch
    for x in range(17, 33):
        if g[57 + b][x] == 'h': g[57 + b][x] = 'l'                       # hem
    for y in range(44, 52): put(g, 18, y + b, 'l')                       # pocket edge

    # head: bald dome and narrow jaw, hood over the top and back
    ellipse(g, 's', 19, 15.5 + b, 7.5, 8)
    ellipse(g, 's', 15, 21 + b, 6, 4.5)
    for y in range(0, 30):
        for x in range(W):
            if ((x + .5 - 22) / 9.6) ** 2 + ((y - b + .5 - 14.5) / 10.6) ** 2 > 1: continue
            yy = y - b
            if yy >= 7 and x < 16.5 + max(0, yy - 11) * .35: continue      # the face opening
            g[y][x] = 'h'
    # ear tip poking out through the hood
    taper(g, 's', (24, 10 + b), 1.6, (29, 4 + b), .45)
    put(g, 25, 9 + b, 'c'); put(g, 26, 8 + b, 'c'); put(g, 27, 7 + b, 'c')
    # long pointy nose
    taper(g, 's', (14.5, 15 + b), 1.5, (6.5, 19.5 + b), .45)
    for x, y in ((13, 14), (12, 15), (11, 15), (10, 16), (9, 17)): put(g, x, y + b, 'e')
    for x, y in ((12, 17), (11, 18), (10, 18), (9, 19), (8, 20), (13, 18)): put(g, x, y + b, 'q')
    # eye, wrinkles, mouth, tiny yellow tooth
    for x, y in ((13, 12), (14, 12), (15, 12)): put(g, x, y + b, 'c')
    put(g, 14, 13 + b, 'k'); put(g, 14, 14 + b, 'k'); put(g, 15, 14 + b, 'k'); put(g, 15, 13 + b, 'g')
    for x, y in ((14, 9), (15, 9), (13, 10), (16, 10), (14, 16), (15, 16), (16, 15),
                 (17, 18), (17, 19), (16, 20), (15, 24), (14, 24)):
        put(g, x, y + b, 'c')
    for x in (11, 12, 13, 14): put(g, x, 22 + b, 'm')
    put(g, 12, 23 + b, 't')

    # closed laptop under his near arm (a little claw sticker on the lid)
    for y in range(36, 46):
        for x in range(17, 32):
            put(g, x, y + b, 'E' if (y == 36 or x == 17) else 'L')
    for x, y in ((27, 39), (28, 39), (27, 40), (28, 40)): put(g, x, y + b, 'K')

    # near arm wrapped over it, hand gripping the front edge
    arm = set()
    capsule(g, 'h', [(27, 30 + b), (29, 38 + b), (22, 44 + b)], 2.5, arm)
    outline_mask(g, arm)
    for x, y in ((17, 43), (18, 43), (19, 43), (20, 43), (17, 44), (18, 44), (19, 44), (20, 44), (17, 45), (19, 45)):
        put(g, x, y + b, 's')
    put(g, 18, 44 + b, 'c')
    put(g, 16, 45 + b, 'n'); put(g, 16, 46 + b, 'N'); put(g, 18, 46 + b, 'n')
    return g, feet


for i in range(8):
    g, feet = side(i)
    far, near = feet
    POSES['side%d' % (i + 1)] = (g, [far + [1], near])   # far shoe drawn a shade darker

out = {k: {'map': [''.join(r) for r in g], 'shoes': s} for k, (g, s) in POSES.items()}
if '--print' in sys.argv:
    for k, v in out.items():
        if sys.argv[-1] in (k, '--print'):
            print(k); print('\n'.join('%2d %s' % (i, r) for i, r in enumerate(v['map'])))
else:
    print(json.dumps(out, indent=1))
