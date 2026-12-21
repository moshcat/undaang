"""Draws the ink illustrations of the landing page. Needs numpy and Pillow.

python3 landing_ink.py <output folder>
"""
import pathlib
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

SS = 2
SAGE, LEMON, SKY, ROSE, PEACH = (150, 186, 170), (226, 222, 104), (140, 196, 220), (238, 160, 160), (246, 196, 140)


def bez(*P, n=60):
    t = np.linspace(0, 1, n)[:, None]
    Q = [np.tile(np.asarray(p, float), (n, 1)) for p in P]
    while len(Q) > 1:
        Q = [a * (1 - t) + b * t for a, b in zip(Q, Q[1:])]
    return Q[0]


class Ink:
    def __init__(s, w, h, seed):
        s.w, s.h, s.r = w, h, np.random.default_rng(seed)
        s.ink = Image.new('L', (w * SS, h * SS), 255)
        s.wash = Image.new('RGB', (w * SS, h * SS), (255, 255, 255))
        s.d = ImageDraw.Draw(s.ink)

    def noise(s, n, k):
        k = max(int(k), 2)
        return np.interp(np.linspace(0, k, n), np.arange(k + 1), s.r.normal(0, 1, k + 1))

    def line(s, P, w=2.4, wob=1.2, taper=True):
        """A pen stroke: the width breathes and the hand is not quite steady."""
        P = np.asarray(P, float)
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(P, axis=0).T))]
        if d[-1] < 1:
            return
        n = max(int(d[-1] / 4), 4)
        u = np.linspace(0, d[-1], n)
        P = np.stack([np.interp(u, d, P[:, i]) for i in (0, 1)], 1)
        T = np.gradient(P, axis=0)
        N = np.stack([-T[:, 1], T[:, 0]], 1) / (np.linalg.norm(T, axis=1)[:, None] + 1e-6)
        P = P + N * (s.noise(n, d[-1] / 38) * wob)[:, None]
        ww = w / 2 * (1 + .28 * s.noise(n, d[-1] / 22)).clip(.35, 1.9)
        if taper:
            e = np.minimum(np.arange(n), np.arange(n)[::-1]) * 4 / 22
            ww = ww * np.clip(.35 + e, 0, 1)
        poly = np.concatenate([P + N * ww[:, None], (P - N * ww[:, None])[::-1]]) * SS
        s.d.polygon([tuple(p) for p in poly], fill=20)

    def path(s, *P, w=2.4, wob=1.2):
        s.line(np.array(P, float), w, wob)

    def clear(s, P):
        pts = [tuple(p) for p in np.asarray(P, float) * SS]
        s.d.polygon(pts, fill=255)
        ImageDraw.Draw(s.wash).polygon(pts, fill=(255, 255, 255))

    def solid(s, P):
        s.d.polygon([tuple(p) for p in np.asarray(P, float) * SS], fill=20)

    def shape(s, P, w=2.4, wob=1.0, fill=None, over=False):
        P = np.asarray(P, float)
        s.clear(P)
        if fill:
            s.paint(P, fill)
        Q = np.concatenate([P, P[:1]])
        for a, b in zip(Q, Q[1:]) if len(P) < 9 else [(None, None)]:
            if a is None:
                s.line(Q, w, wob)
            else:
                v = (b - a) / (np.hypot(*(b - a)) + 1e-6) * s.r.uniform(0, 5)
                s.line([a - v * over, b + v * over], w, wob)

    def paint(s, P, c, off=(5, 4), k=1.0):
        """Watercolour that does not quite follow the pen."""
        P = np.asarray(P, float)
        lo, hi = P.min(0) - 14, P.max(0) + 14
        W, H = (np.maximum(hi - lo, 4) * SS).astype(int)
        m = Image.new('L', (W, H), 0)
        ImageDraw.Draw(m).polygon([tuple(p) for p in (P - lo + s.r.normal(0, 1.5, P.shape) + off) * SS], fill=255)
        m = np.asarray(m.filter(ImageFilter.GaussianBlur(1.6 * SS)), float) / 255
        n1 = np.asarray(Image.fromarray(s.r.uniform(0, 1, (max(H // 60, 2), max(W // 60, 2))).astype(np.float32)).resize((W, H), Image.BICUBIC))
        n2 = np.asarray(Image.fromarray(s.r.uniform(0, 1, (max(H // 8, 2), max(W // 8, 2))).astype(np.float32)).resize((W, H), Image.BICUBIC))
        body = (m > .5 + (n2 - .5) * .35).astype(np.float32)
        soft = np.asarray(Image.fromarray((body * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(5 * SS)), float) / 255
        rim = body * np.clip(1.35 - soft, 0, 1)
        a = np.clip(body * (.5 + .42 * n1 + .12 * n2) + rim * .35, 0, 1) * k
        x, y = (lo * SS).astype(int)
        box = (x, y, x + W, y + H)
        old = np.asarray(s.wash.crop(box), float)
        new = old * (1 - a[..., None]) + old * np.array(c, float) / 255 * a[..., None]
        s.wash.paste(Image.fromarray(new.clip(0, 255).astype(np.uint8)), (x, y))

    def blob(s, x, y, r, c, k=1.0, flat=.85):
        n = 46
        t = np.linspace(0, 2 * np.pi, n, endpoint=False)
        q = r * (1 + .16 * np.sin(3 * t + s.r.uniform(0, 6)) + .1 * np.sin(5 * t + s.r.uniform(0, 6)) + s.r.normal(0, .045, n))
        s.paint(np.stack([x + np.cos(t) * q, y + np.sin(t) * q * flat], 1), c, k=k)

    def ell(s, x, y, rx, ry, a0=0, a1=360, w=2.4, fill=False, colour=None):
        t = np.radians(np.linspace(a0, a1, 40))
        P = np.stack([x + np.cos(t) * rx, y + np.sin(t) * ry], 1)
        if fill:
            s.clear(P)
            if colour:
                s.paint(P, colour, off=(3, 2))
        s.line(P, w, .8, taper=a1 - a0 < 350)

    def hatch(s, x0, y0, x1, y1, n, w=1.6):
        for i in range(n):
            t = (i + s.r.uniform(-.3, .3)) / n
            s.path((x0 + (x1 - x0) * t, y0), (x0 + (x1 - x0) * t + s.r.uniform(-2, 2), y0 + (y1 - y0) * s.r.uniform(.5, 1)), w=w)

    def limb(s, P, w0, w1, bark=5):
        n = len(P)
        T = np.gradient(P, axis=0)
        N = np.stack([-T[:, 1], T[:, 0]], 1) / (np.linalg.norm(T, axis=1)[:, None] + 1e-6)
        u = np.linspace(0, 1, n)
        w = (w0 * (1 - u) ** .8 + w1) / 2 + s.noise(n, 9) * w0 * .025
        L, R = P + N * w[:, None], P - N * w[:, None]
        s.clear(np.concatenate([L, R[::-1]]))
        s.line(L, 3.2)
        s.line(R, 4.2)
        for _ in range(int(bark * n / 14)):
            i = s.r.integers(0, n - 8)
            j = min(i + s.r.integers(6, 22), n)
            k = s.r.uniform(-.85, .85)
            s.line(P[i:j] + N[i:j] * (w[i:j] * k)[:, None], s.r.uniform(1.1, 2.4), 1.8)

    def leaves(s, x, y, r, n=60, size=11):
        for _ in range(n):
            a, q = s.r.uniform(0, 2 * np.pi), r * np.sqrt(s.r.uniform(0, 1))
            cx, cy = x + np.cos(a) * q, y + np.sin(a) * q * .85
            t = a + s.r.normal(0, .8)
            d = np.array([np.cos(t), np.sin(t)])
            e = np.array([-d[1], d[0]])
            l = size * s.r.uniform(.7, 1.5)
            c = np.array([cx, cy])
            A = bez(c, c + d * l * .5 + e * l * .42, c + d * l, n=9)
            B = bez(c, c + d * l * .5 - e * l * .42, c + d * l, n=9)
            if s.r.uniform() < .16:
                s.solid(np.concatenate([A, B[::-1]]))
            else:
                s.line(A, 1.7, .4)
                s.line(B, 1.7, .4)
                if s.r.uniform() < .4:
                    s.line([c, c + d * l * .8], 1.0, .2)

    def envelope(s, x, y, w, tilt=0, string=0, c=None):
        h = w * .66
        r = np.radians(tilt)
        R = lambda px, py: (x + px * np.cos(r) - py * np.sin(r), y + px * np.sin(r) + py * np.cos(r))
        if string:
            s.line(bez((x + 2, y - string), (x - 4, y - string * .5), R(0, 0)), 1.6)
        s.shape([R(-w / 2, 0), R(w / 2, 0), R(w / 2, h), R(-w / 2, h)], 2.8, .7, c)
        s.path(R(-w / 2, 0), R(0, h * .56), R(w / 2, 0), w=2.2, wob=.5)
        s.path(R(-w / 2, h), R(-w * .12, h * .46), w=1.6)
        s.path(R(w / 2, h), R(w * .12, h * .46), w=1.6)
        s.solid([R(np.cos(t) * w * .07, h * .52 + np.sin(t) * w * .07) for t in np.linspace(0, 6.28, 14)])

    def lantern(s, x, y, r, string, c):
        s.line(bez((x, y - string), (x + 3, y - string / 2), (x, y - r)), 1.6)
        s.ell(x, y, r, r * .9, fill=True, colour=c)
        for k in (.35, .72):
            s.ell(x, y, r * k, r * .9, w=1.3)
        s.path((x - r * .35, y - r * .86), (x + r * .35, y - r * .86), w=4)
        s.path((x - r * .3, y + r * .86), (x + r * .3, y + r * .86), w=4)
        s.path((x, y + r * .9), (x + 1, y + r * 1.5), w=1.6)

    def image(s):
        ink = s.ink.filter(ImageFilter.GaussianBlur(.5)).convert('RGB')
        return ImageChops.multiply(ink, s.wash).resize((s.w, s.h), Image.LANCZOS)


# --- buildings, standing on y

def meru(s, x, y, w, tiers, c=None):
    h = w * .34
    s.shape([(x - w * .46, y), (x - w * .4, y - h * .9), (x + w * .4, y - h * .9), (x + w * .46, y)], fill=c)
    s.hatch(x - w * .36, y - h * .8, x + w * .36, y - 4, 9)
    top = y - h * .9
    for i in range(tiers):
        k = w * (.62 - .4 * i / tiers)
        H = h * (.62 - .16 * i / tiers)
        P = np.concatenate([bez((x - k, top), (x - k * .5, top - H * .35), (x - k * .3, top - H), n=9), bez((x + k * .3, top - H), (x + k * .5, top - H * .35), (x + k, top), n=9)])
        s.shape(P, 2.6, .6, c)
        for j in range(7):
            q = (j - 3) / 3.4
            s.path((x + q * k * .32, top - H * .92), (x + q * k * .86, top - 4), w=1.5, wob=.6)
        s.path((x - k * .22, top - H), (x - k * .2, top - H - h * .16), w=2)
        s.path((x + k * .22, top - H), (x + k * .2, top - H - h * .16), w=2)
        top -= H + h * .15
    s.path((x, top + 6), (x, top - h * .5), w=3)


def gate(s, x, y, h, c=None):
    for f in (-1, 1):
        P = [(x + f * 14, y), (x + f * 14, y - h)]
        for i in range(6):
            q = 14 + (i + 1) * h * .075
            P += [(x + f * q, y - h + i * h * .15 + h * .05), (x + f * q, y - h + (i + 1) * h * .15)]
        P += [(x + f * h * .56, y)]
        s.shape(P, 2.6, .5, c)
        for i in range(6):
            s.path((x + f * 18, y - h * .1 - i * h * .14), (x + f * (20 + (6 - i) * h * .07), y - h * .1 - i * h * .14), w=1.7)


def mosque(s, x, y, w, c=None, d=None):
    s.shape([(x - w / 2, y), (x - w / 2, y - w * .42), (x + w / 2, y - w * .42), (x + w / 2, y)], fill=c)
    P = np.concatenate([bez((x - w * .3, y - w * .42), (x - w * .46, y - w * .78), (x - w * .1, y - w * .86), (x, y - w * 1.04), n=16), bez((x, y - w * 1.04), (x + w * .1, y - w * .86), (x + w * .46, y - w * .78), (x + w * .3, y - w * .42), n=16)])
    s.shape(P, fill=d)
    for k in (-.5, 0, .5):
        s.line(bez((x + k * w * .4, y - w * .44), (x + k * w * .55, y - w * .75), (x, y - w * .98)), 1.5)
    s.path((x, y - w * 1.04), (x, y - w * 1.2), w=2.4)
    s.ell(x + 2, y - w * 1.25, 7, 7, 40, 320, w=2.4)
    for k in (-.3, 0, .3):
        q = w * .085
        A = np.concatenate([[(x + k * w - q, y)], bez((x + k * w - q, y - w * .2), (x + k * w - q, y - w * .29), (x + k * w, y - w * .33), n=8), bez((x + k * w, y - w * .33), (x + k * w + q, y - w * .29), (x + k * w + q, y - w * .2), n=8), [(x + k * w + q, y)]])
        s.line(A, 2)
    for f in (-1, 1):
        m = x + f * w * .62
        s.shape([(m - 11, y), (m - 9, y - w * 1.02), (m + 9, y - w * 1.02), (m + 11, y)], fill=c)
        s.shape([(m - 15, y - w * 1.02), (m, y - w * 1.28), (m + 15, y - w * 1.02)], fill=d)
        for q in (.35, .7):
            s.path((m - 13, y - w * q), (m + 13, y - w * q), w=2.6)


def church(s, x, y, w, c=None, d=None):
    s.shape([(x, y), (x, y - w * .5), (x + w * .55, y - w * .86), (x + w * 1.1, y - w * .5), (x + w * 1.1, y)], fill=c)
    s.shape([(x - w * .34, y), (x - w * .34, y - w * 1.05), (x + w * .06, y - w * 1.05), (x + w * .06, y)], fill=c)
    s.shape([(x - w * .4, y - w * 1.05), (x - w * .14, y - w * 1.72), (x + w * .12, y - w * 1.05)], fill=d)
    s.path((x - w * .14, y - w * 1.72), (x - w * .14, y - w * 1.92), w=3)
    s.path((x - w * .2, y - w * 1.85), (x - w * .08, y - w * 1.85), w=3)
    s.ell(x - w * .14, y - w * .82, w * .09, w * .09)
    s.ell(x + w * .55, y - w * .5, w * .11, w * .11)
    for q in (.2, .55, .9):
        s.path((x + w * q - 8, y), (x + w * q - 8, y - w * .24), (x + w * q, y - w * .31), (x + w * q + 8, y - w * .24), (x + w * q + 8, y), w=2)


def joglo(s, x, y, w, c=None, d=None):
    for k in (-.42, -.2, .2, .42):
        s.shape([(x + k * w - 5, y), (x + k * w - 5, y - w * .3), (x + k * w + 5, y - w * .3), (x + k * w + 5, y)], fill=c)
    s.shape([(x - w * .6, y - w * .26), (x - w * .28, y - w * .46), (x + w * .28, y - w * .46), (x + w * .6, y - w * .26)], fill=d)
    s.shape([(x - w * .28, y - w * .46), (x - w * .16, y - w * .72), (x + w * .16, y - w * .72), (x + w * .28, y - w * .46)], fill=d)
    for j in range(15):
        q = (j - 7) / 7
        s.path((x + q * w * .26, y - w * .45), (x + q * w * .56, y - w * .275), w=1.4)
        s.path((x + q * w * .15, y - w * .71), (x + q * w * .26, y - w * .47), w=1.4)


def palm(s, x, y, h, lean, c):
    P = bez((x, y), (x + lean * .2, y - h * .5), (x + lean, y - h))
    s.line(P + [-4, 0], 2.6)
    s.line(P + [4, 0], 3)
    for p in P[3::4]:
        s.path(p + [-5, 2], p + [5, -1], w=1.6)
    s.blob(x + lean, y - h, h * .22, c, .8, .7)
    for a in np.linspace(-200, 20, 9):
        a = np.radians(a)
        l = h * .34
        Q = bez((x + lean, y - h), (x + lean + np.cos(a) * l * .7, y - h + np.sin(a) * l * .7 - 12), (x + lean + np.cos(a) * l, y - h + np.sin(a) * l * .7 + h * .12), n=22)
        s.line(Q, 2.4)
        for q in Q[4::2]:
            s.path(q, q + [np.cos(a) * 6, 15], w=1.5, wob=.3)


def house(s, x, y, w, h, c=None, floors=3):
    s.shape([(x, y), (x, y - h), (x + w, y - h), (x + w, y)], fill=c)
    for i in range(floors):
        for j in range(3):
            a, b = x + w * (.14 + .28 * j), y - h * (.9 - .86 * i / floors)
            if s.r.uniform() < .3:
                s.solid([(a, b), (a + w * .16, b), (a + w * .16, b + h * .16), (a, b + h * .16)])
            else:
                s.shape([(a, b), (a + w * .16, b), (a + w * .16, b + h * .16), (a, b + h * .16)], 1.7, .4)


def chair(s, x, y, k, f=1):
    q = lambda a, b: (x + a * f * k, y - b * k)
    s.path(q(0, 0), q(-3, 48), q(-8, 104), w=3)
    s.path(q(38, 0), q(37, 48), w=3)
    s.path(q(11, 6), q(9, 48), w=2)
    s.shape([q(-4, 48), q(40, 48), q(42, 54), q(-4, 54)], 2.6, .4)
    s.line(bez(q(-8, 104), q(2, 112), q(8, 100), q(4, 54)), 2.6)
    for b in (66, 78, 90):
        s.path(q(-5, b), q(5, b - 2), w=1.8)


def bouquet(s, x, y, k, c=(ROSE, LEMON)):
    s.shape([(x - 9 * k, y - 26 * k), (x - 12 * k, y - 8 * k), (x - 7 * k, y), (x + 7 * k, y), (x + 12 * k, y - 8 * k), (x + 9 * k, y - 26 * k)], 2.2, .4, SKY)
    for a, l in ((-125, 34), (-104, 44), (-88, 36), (-70, 46), (-50, 34)):
        a = np.radians(a)
        p = np.array([x + np.cos(a) * l * k, y - 26 * k + np.sin(a) * l * k])
        s.path((x, y - 26 * k), p, w=1.6)
        r = 8 * k
        s.ell(*p, r, r, w=2, fill=True, colour=c[int(s.r.integers(len(c)))])
        s.ell(*p, r * .45, r * .45, 0, 290, w=1.5)
    s.leaves(x, y - 34 * k, 18 * k, 8, 8 * k)


def bird(s, x, y, f):
    q = lambda a, b: np.array([x + a * f, y + b])
    B = np.concatenate([bez(q(-44, 6), q(-20, -18), q(10, -20), q(28, -6), n=14), bez(q(28, -6), q(22, 16), q(-10, 20), q(-44, 6), n=14)])
    s.shape(B, 2.6, .5, SKY)
    s.shape([q(-40, 4), q(-66, -6), q(-62, 6), q(-68, 14)], 2.2, .3, SKY)
    W = np.concatenate([bez(q(12, -12), q(4, -50), q(-34, -66), n=12), bez(q(-34, -66), q(-30, -30), q(-14, -8), n=12)])
    s.shape(W, 2.6, .4, None)
    for k in (.35, .6, .82):
        s.path(q(12 - 40 * k, -12 - 44 * k), q(-14 - 14 * k, -8 - 44 * k), w=1.6, wob=.3)
    s.path(q(28, -8), q(42, -3), q(27, 2), w=2.4)
    s.solid([q(18 + np.cos(t) * 2.6, -7 + np.sin(t) * 2.6) for t in np.linspace(0, 6.28, 10)])
    e = q(46, 4)
    s.envelope(e[0], e[1] + 4, 34, 8 * f)


def petals(s, e, r, turn):
    for k in range(8):
        b = k * np.pi / 4 + turn
        d = np.array([np.cos(b), np.sin(b)])
        n = np.array([-d[1], d[0]])
        s.line(np.concatenate([bez(e + d * r * .28, e + d * r * .8 + n * r * .46, e + d * r * 1.1, n=12), bez(e + d * r * 1.1, e + d * r * .8 - n * r * .46, e + d * r * .28, n=12)]), 2.6)
    s.ell(*e, r * .26, r * .26, w=2.6)


def tree():
    s = Ink(2000, 1420, 11)
    g = 1330
    # Town behind the tree
    house(s, 60, g, 74, 150, SKY)
    palm(s, 40, g, 250, -14, SAGE)
    meru(s, 230, g, 170, 5, SKY)
    house(s, 330, g, 84, 190, None, 4)
    church(s, 470, g, 130, None, SKY)
    house(s, 590, g, 66, 128, SAGE)
    house(s, 1330, g, 70, 150, LEMON)
    mosque(s, 1520, g, 170, None, LEMON)
    house(s, 1650, g, 70, 205, LEMON, 4)
    joglo(s, 1800, g, 210, None, LEMON)
    palm(s, 1950, g, 270, 12, SAGE)
    gate(s, 400, g, 130, SAGE)
    # Colour of the crown goes under the pen
    crown = [(300, 560, 120), (190, 420, 105), (270, 250, 110), (430, 150, 105), (640, 100, 85), (520, 380, 80), (860, 70, 80), (1090, 66, 85),
             (1330, 96, 92), (1540, 150, 108), (1700, 270, 110), (1790, 440, 105), (1690, 580, 115), (1470, 400, 82), (560, 640, 80), (1430, 660, 82)]
    for i, (x, y, r) in enumerate(crown):
        s.blob(x + 8, y + 6, r * 1.02, (SAGE, LEMON, SAGE, SKY, LEMON)[i % 5], .95)
    # Limbs, far to near
    c = (1000, 860)
    limbs = [
        ([(1000, 800), (860, 700), (700, 700), (560, 640)], 70), ([(1010, 800), (1160, 710), (1300, 720), (1430, 660)], 70),
        ([(420, 625), (300, 540), (230, 500), (190, 420)], 52), ([(330, 575), (200, 470), (170, 330), (270, 250)], 46),
        ([(235, 330), (260, 230), (330, 170), (430, 150)], 34), ([(380, 160), (470, 110), (560, 120), (640, 100)], 24), ([(610, 104), (700, 70), (780, 90), (860, 70)], 16),
        ([(560, 660), (600, 560), (560, 470), (520, 380)], 38),
        ([(1580, 645), (1700, 560), (1760, 520), (1790, 440)], 52), ([(1665, 595), (1800, 490), (1810, 350), (1700, 270)], 46),
        ([(1745, 335), (1720, 240), (1640, 180), (1540, 150)], 34), ([(1590, 165), (1500, 105), (1420, 120), (1330, 96)], 24), ([(1360, 102), (1270, 66), (1180, 90), (1090, 66)], 16),
        ([(1440, 680), (1400, 570), (1440, 490), (1470, 400)], 38),
    ]
    for P, w in limbs:
        s.limb(bez(*P, n=90), w, w * .22)
    # Twigs
    for P, w in limbs[2:]:
        Q = bez(*P, n=60)
        for i in range(14, 60, 7):
            a = s.r.uniform(0, 6.28)
            p = Q[i]
            s.line(bez(p, p + [np.cos(a) * 28, np.sin(a) * 28 - 8], p + [np.cos(a) * 60, np.sin(a) * 56]), 2.4)
    for x, y, r in crown:
        s.leaves(x, y, r, int(r * 1.05), 13)
        for a in np.linspace(0, 6.28, 7)[:-1] + s.r.uniform(0, 1):
            s.line(bez((x, y), (x + np.cos(a) * r * .4, y + np.sin(a) * r * .5), (x + np.cos(a) * r * .85, y + np.sin(a) * r * .72)), 1.9)
    # Trunk made of woven aerial roots
    for x0, x1, xm, w in ((700, 930, 860, 60), (1300, 1070, 1140, 60), (790, 950, 900, 74), (1210, 1050, 1100, 74), (900, 975, 960, 92), (1100, 1025, 1040, 92), (1000, 1000, 990, 120)):
        s.limb(bez((x0, g + 6), (xm, g - 60), (x1, 1080), (x1, 800), n=100), w, w * .62, 8)
    for P in ([(1040, 1010), (1010, 720), (640, 740), (300, 560)], [(960, 1010), (990, 720), (1360, 740), (1690, 580)]):
        s.limb(bez(*P, n=120), 112, 34, 7)
    # Bark that ties the limbs to the trunk
    s.clear([(912, 980), (1088, 980)] + [(1094 - i * 9.4, 1024 + s.r.uniform(0, 14) + (i % 2) * 56) for i in range(21)])
    for x in np.linspace(904, 1096, 34):
        k = (x - 1000) / 96
        y = s.r.uniform(890, 960)
        s.line(bez((x - k * 10, y), (x, 1000), (x + k * 14, 1070 + s.r.uniform(0, 60))), s.r.uniform(1.2, 3), 1.6)
    for f in (-1, 1):
        s.line(bez((1000 + f * 88, 930), (1000 + f * 92, 1000), (1000 + f * 112, 1110)), 3.8)
    for x in (760, 836, 1172, 1246, 664, 1340):
        s.line(bez((x, 700 + s.r.uniform(0, 30)), (x + 8, 900), (x - 6, 1100), (x + 4, g - s.r.uniform(150, 420))), 2.6)
    # Ladder on the trunk
    for d in (0, 44):
        s.path((1108 + d, g), (1040 + d * .8, 850), w=4.4)
    for i in range(11):
        t = i / 10.6
        s.path((1106 - 66 * t, g - 26 - 440 * t), (1150 - 72 * t, g - 26 - 440 * t), w=3.4)
    # What hangs from the tree
    for x, y, w, t, st, col in ((350, 700, 66, -6, 90, None), (470, 760, 78, 5, 96, ROSE), (610, 800, 60, -4, 110, None), (740, 770, 70, 6, 74, PEACH),
                                (1262, 780, 70, -5, 78, ROSE), (1390, 812, 62, 5, 116, None), (1530, 764, 78, -6, 84, PEACH), (1650, 716, 62, 4, 92, None), (150, 590, 52, 8, 80, PEACH), (1850, 610, 52, -8, 80, ROSE)):
        s.envelope(x, y, w, t, st, col)
    for x, y, r, st, col in ((410, 830, 30, 200, LEMON), (545, 905, 34, 250, PEACH), (690, 900, 26, 210, SKY), (1320, 905, 30, 210, SKY), (1460, 915, 34, 260, PEACH), (1596, 846, 28, 210, LEMON)):
        s.lantern(x, y, r, st, col)
    # Lunch under the crown, to the left and to the right
    for x0, x1 in ((330, 690), (1330, 1720)):
        y = g + 20
        n = 4
        for i in range(n):
            chair(s, x0 + 30 + i * (x1 - x0 - 70) / (n - 1), y - 14, .98, 1 if i < n / 2 else -1)
        P = np.concatenate([[(x0, y - 78), (x1, y - 78)], bez((x1, y - 78), (x1 + 4, y - 40), (x1 - 4, y - 24), n=6), [(x1 - (x1 - x0) * k / 9, y - 24 + (10 if k % 2 else 0)) for k in range(1, 9)], [(x0 + 4, y - 24)]])
        s.shape(P, 3, .8, ROSE if x0 < 900 else SKY)
        for k in range(1, 9):
            q = x0 + (x1 - x0) * k / 9
            s.line(bez((q, y - 74), (q + 4, y - 50), (q - 2, y - 26)), 1.6)
        for k in (.18, .5, .82):
            bouquet(s, x0 + (x1 - x0) * k, y - 78, .95)
        for k in (.34, .66):
            q = x0 + (x1 - x0) * k
            s.path((q - 14, y - 81), (q + 14, y - 81), w=3.4)
            s.path((q + 22, y - 80), (q + 22, y - 96), w=1.8)
            s.ell(q + 22, y - 102, 6, 8, 0, 180, w=2)
    # Birds with the post
    for x, y, f in ((640, 262, 1), (1392, 250, -1)):
        bird(s, x, y, f)
    # Ground
    s.line(bez((20, g + 24), (500, g + 34), (1500, g + 18), (1985, g + 26), n=200), 4, 3)
    for _ in range(170):
        x = s.r.uniform(30, 1975)
        h = s.r.uniform(8, 24)
        s.path((x, g + 26), (x + s.r.uniform(-7, 7), g + 26 - h), w=2, wob=.4)
    for _ in range(40):
        x = s.r.uniform(60, 1940)
        s.path((x, g + s.r.uniform(36, 60)), (x + s.r.uniform(20, 80), g + s.r.uniform(36, 60)), w=2)
    return s.image()


def table():
    """A laid table seen from one corner."""
    s = Ink(1300, 820, 5)
    A, B, C, D = map(np.array, ((210., 400.), (720., 190.), (1130., 330.), (640., 590.)))
    at = lambda u, v: A * (1 - u) * (1 - v) + B * (1 - v) * u + C * u * v + D * (1 - u) * v
    for u in (.2, .5, .8):
        p = at(u, 0)
        chair(s, p[0] - 60, p[1] + 60, 1.55, 1)
    for v in (.3, .7):
        p = at(1, v)
        chair(s, p[0] + 70, p[1] + 88, 1.55, -1)
    drop = np.array([0, 130.])
    s.shape([A, D, D + drop, A + drop], 3.4, 1, ROSE)
    s.shape([D, C, C + drop * .92, D + drop], 3.4, 1, PEACH)
    s.shape([A, B, C, D], 3.8, 1, None)
    s.paint([A, B, C, D], ROSE, k=.55)
    s.blob(610, 370, 190, PEACH, .8, .5)
    s.blob(790, 320, 130, SKY, .7, .5)
    for k in np.linspace(.08, .94, 12):
        for a, b in ((A, D), (D, C)):
            p = a * (1 - k) + b * k
            s.line(bez(p + [0, 6], p + [6, 60], p + [-3, 122]), 1.9)
    for u, v in ((.18, .2), (.5, .16), (.82, .2), (.2, .8), (.52, .82), (.84, .78)):
        x, y = at(u, v)
        s.ell(x, y, 54, 25, w=2.8, fill=True)
        s.ell(x, y, 36, 16, w=1.8)
        s.envelope(x, y - 17, 40, s.r.uniform(-12, 12), 0, None)
        s.path((x - 70, y - 12), (x - 64, y + 18), w=2.4)
        s.path((x + 66, y - 14), (x + 72, y + 14), w=2.4)
        s.path((x + 58, y - 26), (x + 58, y - 52), w=2)
        s.ell(x + 58, y - 66, 11, 16, 0, 180, w=2.4)
        s.ell(x + 58, y - 66, 11, 4, w=1.8)
    for u, k in ((.26, 1.6), (.52, 2.1), (.78, 1.6)):
        x, y = at(u, .5)
        bouquet(s, x, y + 8, k)
    for u in (.39, .65):
        x, y = at(u, .5)
        s.shape([(x - 5, y), (x - 4, y - 74), (x + 4, y - 74), (x + 5, y)], 2.4, .4, LEMON)
        s.line(bez((x, y - 76), (x - 8, y - 92), (x + 1, y - 108)), 2.2)
        s.line(bez((x, y - 76), (x + 9, y - 90), (x + 1, y - 108)), 2.2)
        s.blob(x, y - 94, 26, LEMON, .8)
    # Garland of lights
    P = bez((40, 60), (380, 210), (640, 62), n=80)
    Q = bez((640, 62), (930, 200), (1270, 40), n=80)
    s.line(np.concatenate([P, Q[1:]]), 2.4, .6)
    for R in (P, Q):
        for p in R[8::12]:
            s.blob(p[0], p[1] + 17, 19, LEMON, .9)
            s.path(p, p + [0, 8], w=3)
            s.ell(p[0], p[1] + 17, 8, 10, w=2, fill=False)
    chair(s, 330, 770, 1.75, 1)
    chair(s, 960, 760, 1.75, -1)
    for _ in range(26):
        x = s.r.uniform(120, 1180)
        y = 770 + s.r.uniform(-6, 30)
        s.path((x, y), (x + s.r.uniform(20, 90), y + s.r.uniform(-3, 3)), w=2)
    return s.image()


def letter():
    """An envelope the flowers have grown out of, for the dark footer."""
    s = Ink(900, 860, 3)
    for a, l, c, r in ((-128, 330, ROSE, 46), (-112, 420, LEMON, 54), (-97, 500, ROSE, 62), (-82, 440, SKY, 50), (-66, 470, LEMON, 58), (-50, 350, ROSE, 48), (-140, 230, SKY, 36), (-38, 240, LEMON, 36)):
        t = np.radians(a)
        e = np.array([450 + np.cos(t) * l, 560 + np.sin(t) * l])
        s.line(bez((450 + np.cos(t) * 60, 600), (450 + np.cos(t) * l * .3, 560 - l * .6), e), 3.6)
        s.blob(*e, r * 1.15, c, 1)
        petals(s, e, r, a)
        m = bez((450, 600), (450 + np.cos(t) * l * .3, 560 - l * .6), e)[34]
        s.leaves(*m, 34, 9, 34)
    w = [(150, 520), (450, 700), (750, 520), (750, 820), (150, 820)]
    s.shape(w, 4.6, 1.4, PEACH)
    s.path((150, 820), (400, 668), w=3.4)
    s.path((750, 820), (500, 668), w=3.4)
    s.path((150, 520), (190, 470), (300, 430), w=3)
    s.path((750, 520), (712, 470), (600, 430), w=3)
    for _ in range(26):
        x = s.r.uniform(170, 380)
        s.path((x, 806), (x + 22, 786 - s.r.uniform(0, 26)), w=2)
    return s.image()


def arch():
    """A flowered arch at the start of the aisle, for the sign-in pages."""
    s = Ink(1200, 1300, 21)
    g = 900
    # Far side: hills, palms and the pavilion
    s.blob(250, 850, 210, SAGE, .7, .5)
    s.blob(960, 850, 230, SKY, .7, .5)
    s.line(bez((0, 850), (200, 700), (420, 850), n=80), 2.4, 2)
    s.line(bez((780, 850), (980, 690), (1200, 840), n=80), 2.4, 2)
    palm(s, 150, g, 330, -26, SAGE)
    palm(s, 262, g, 230, 18, SAGE)
    palm(s, 1050, g, 350, 24, SAGE)
    palm(s, 950, g, 240, -16, SAGE)
    joglo(s, 600, g, 330, None, LEMON)
    for x in (520, 680):
        s.lantern(x, 836, 13, 24, PEACH)
    s.line(bez((0, g + 4), (600, g - 8), (1200, g + 6), n=160), 3, 2)
    # Aisle
    L, R = bez((556, g + 6), (560, 1060), (330, 1310), n=60), bez((644, g + 6), (640, 1060), (870, 1310), n=60)
    s.paint(np.concatenate([L, R[::-1]]), ROSE, k=.8)
    s.line(L, 3.2, 1.6)
    s.line(R, 3.2, 1.6)
    for t in (.2, .36, .5, .63, .75, .86):
        i = int(t * 59)
        s.line(bez(L[i], (L[i] + R[i]) / 2 + [0, 10 * t], R[i]), 1.7)
    # Chairs on both sides, near ones larger
    for y, k, seats in ((985, .95, (190,)), (1040, 1.15, (425, 355)), (1150, 1.5, (475, 372))):
        for d in seats:
            chair(s, 600 - d, y, k, 1)
            chair(s, 600 + d, y, k, -1)
    # Arch
    t = np.linspace(np.pi, 2 * np.pi, 60)
    foot = 1130
    for f in (-1, 1):
        s.clear([(600 + f * 270, 560), (600 + f * 296, 560), (600 + f * 296, foot), (600 + f * 270, foot)])
    for q in (296, 270):
        P = np.concatenate([[(600 - q, foot)], np.stack([600 + np.cos(t) * q, 540 + np.sin(t) * q], 1), [(600 + q, foot)]])
        s.line(P, 5, 1.4)
    for y in range(600, foot, 62):
        for f in (-1, 1):
            s.path((600 + f * 270, y), (600 + f * 296, y - 24), w=2.2)
    spots = [(600 + np.cos(a) * 283, 540 + np.sin(a) * 283) for a in np.linspace(np.pi * 1.0, np.pi * 2.0, 19)]
    spots += [(600 + f * 283, y) for f in (-1, 1) for y in (610, 676, 745)]
    for i, (x, y) in enumerate(spots):
        s.blob(x + s.r.uniform(-16, 16), y + s.r.uniform(-16, 16), 50, SAGE if i % 3 else LEMON, .9)
        s.leaves(x, y, 62, 24, 15)
    for i, (x, y) in enumerate(spots):
        r = s.r.uniform(25, 40) if i < 19 else s.r.uniform(20, 28)
        e = np.array([x + s.r.uniform(-14, 14), y + s.r.uniform(-14, 14)])
        a = np.linspace(0, 6.28, 24)
        s.clear(np.stack([e[0] + np.cos(a) * r, e[1] + np.sin(a) * r], 1))
        s.blob(*e, r * 1.12, (ROSE, PEACH, LEMON, ROSE, SKY)[i % 5], 1)
        petals(s, e, r, i)
    # What hangs in the arch
    for x, y, st, c in ((430, 440, 110, PEACH), (770, 440, 110, SKY), (515, 380, 95, LEMON), (685, 380, 95, ROSE)):
        s.lantern(x, y, 25, st, c)
    s.envelope(600, 395, 92, -3, 118, PEACH)
    # Strings of lights to both sides
    for P in (bez((-10, 170), (170, 400), (372, 356), n=70), bez((828, 356), (1030, 400), (1210, 170), n=70)):
        s.line(P, 2.4)
        for p in P[7:64:9]:
            s.blob(p[0], p[1] + 18, 19, LEMON, .9)
            s.path(p, p + [0, 8], w=3)
            s.ell(p[0], p[1] + 18, 8, 10, w=2)
    bird(s, 300, 170, 1)
    bird(s, 905, 120, -1)
    # Flower beds in the near corners
    for f in (-1, 1):
        for i, (d, h, r) in enumerate(((300, 70, 24), (356, 130, 30), (420, 96, 26), (480, 170, 36), (545, 118, 30), (590, 200, 30))):
            base, e = np.array([600 + f * (d + 20), 1310.]), np.array([600 + f * d, 1290. - h])
            s.line(bez(base, (base + e) / 2 + [f * 14, 0], e), 3)
            s.blob(*(base + [0, -30]), 44, SAGE, .9)
            s.leaves(base[0], 1262, 46, 14, 20)
            s.blob(*e, r * 1.12, (PEACH, ROSE, LEMON, SKY)[(i + (f > 0)) % 4], 1)
            petals(s, e, r, i)
    for _ in range(60):
        x, y = s.r.uniform(10, 1190), s.r.uniform(930, 1240)
        if abs(x - 600) > 60 + (y - 900) * .6:
            s.path((x, y), (x + s.r.uniform(-5, 5), y - s.r.uniform(8, 18)), w=1.8, wob=.4)
    return s.image()


def night(im):
    """White ink on black, colours kept."""
    a = np.asarray(im, float) / 255
    v = a.max(2, keepdims=True)
    hue = a / np.maximum(v, .02)
    colour = 1 - a.min(2, keepdims=True) / np.maximum(v, .02)
    line = 1 - v
    out = hue * np.clip(colour * 9, 0, 1) * (1 - line) * .92 + line
    return Image.fromarray((out.clip(0, 1) * 255).astype(np.uint8))


if __name__ == '__main__':
    out = pathlib.Path(sys.argv[1])
    with ProcessPoolExecutor(4) as pool:
        jobs = {n: pool.submit(f) for n, f in (('pohon', tree), ('meja', table), ('amplop', letter), ('gerbang', arch))}
        pohon = jobs['pohon'].result()
        pohon.save(out / 'pohon.webp', quality=74, method=6)
        pohon.resize((1100, 781), Image.LANCZOS).save(out / 'pohon-kecil.webp', quality=72, method=6)
        jobs['meja'].result().save(out / 'meja.webp', quality=78, method=6)
        night(jobs['amplop'].result()).save(out / 'amplop.webp', quality=78, method=6)
        jobs['gerbang'].result().save(out / 'gerbang.webp', quality=76, method=6)
