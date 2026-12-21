"""Paints the illustrations of taman-cahaya with https://github.com/cloveric/claude-drawing-skill (MIT).

python3 taman_cahaya.py <folder of the skill>
"""
import pathlib
import re
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, sys.argv[1] + '/lib')
from sunlitgreen import SunlitGreen

SKY = '#d8ecf8'

def path(d):
    """Samples an absolute M/L/C/Q path."""
    t = re.findall(r'[MLCQZ]|-?\d+\.?\d*', d); out = []; i = 0; cmd = None; cur = None
    while i < len(t):
        if t[i].isalpha(): cmd = t[i]; i += 1
        if cmd == 'Z': continue
        n = {'M': 2, 'L': 2, 'C': 6, 'Q': 4}[cmd]
        v = np.array([float(x) for x in t[i:i + n]]).reshape(-1, 2); i += n
        if cmd in 'ML': out.append(v[0])
        else:
            P = [cur, *v]
            for u in np.linspace(0, 1, 17)[1:]:
                Q = P
                while len(Q) > 1: Q = [a * (1 - u) + b * u for a, b in zip(Q, Q[1:])]
                out.append(Q[0])
        cur = v[-1]
    return np.array(out, np.float32)

class Pen:
    """Draws figure parts in their own units."""
    def __init__(s, g, x, y, k=1.0): s.g, s.x, s.y, s.k = g, x, y, k
    def at(s, P): return np.asarray(P, np.float32) * s.k + np.array([s.x, s.y], np.float32)
    def p(s, d, c, a=1.0): s.g.poly(s.at(path(d)), c, alpha=a)
    def e(s, cx, cy, rx, ry, c, rot=0, a=1.0):
        u = np.linspace(0, 2 * np.pi, 40, endpoint=False); X, Y = rx * np.cos(u), ry * np.sin(u)
        r = np.radians(rot)
        s.g.poly(s.at(np.stack([cx + X * np.cos(r) - Y * np.sin(r), cy + X * np.sin(r) + Y * np.cos(r)], 1)), c, alpha=a)
    def line(s, d, c, w, a=1.0):
        P = path(d); T = np.gradient(P, axis=0); N = np.stack([-T[:, 1], T[:, 0]], 1) / (np.linalg.norm(T, axis=1)[:, None] + 1e-6)
        ww = w / 2 * np.sin(np.linspace(0.35, np.pi - 0.35, len(P)))[:, None]
        s.g.poly(s.at(np.concatenate([P + N * ww, (P - N * ww)[::-1]])), c, alpha=a)
    def rose(s, x, y, r, c=('#e58fa0', '#f3b6bf', '#fbdcdd')):
        for i in range(6):
            a = i * 1.047 + x
            s.e(x + np.cos(a) * r * .5, y + np.sin(a) * r * .5, r * .62, r * .5, c[i % 2], rot=np.degrees(a))
        s.e(x - r * .1, y - r * .12, r * .55, r * .5, c[2]); s.e(x + r * .05, y + r * .05, r * .3, r * .26, c[0])

SKIN, SKIN2, BLUSH = '#f7cfae', '#e3a583', '#ee9a88'
HAIR, HAIR2 = '#5a3826', '#8a5a38'
SUIT, SUIT_L, SUIT_D = '#2f3f66', '#45598a', '#222e4e'
DRESS, DRESS_S, DRESS_D = '#fffaf0', '#d5def0', '#b3c1de'

def couple(g, x, y, k):
    q = Pen(g, x, y, k)
    bq = Pen(g, x - 8 * k, y - 4 * k, k)
    # veil behind the bride
    bq.p('M358 118 C410 130 432 220 452 330 C470 430 500 540 505 640 L400 640 C410 480 380 300 350 160 Z', '#eef3fb', .8)
    bq.p('M372 140 C412 210 430 400 452 640 L420 640 C418 460 395 280 362 170 Z', '#c3d0e8', .6)
    # bride: skirt, bodice
    bq.p('M306 336 C284 420 262 520 238 640 L512 640 C478 540 420 420 384 330 Z', DRESS)
    bq.p('M384 330 C420 420 478 540 512 640 L420 640 C410 520 385 420 358 336 Z', DRESS_S)
    bq.p('M336 345 C335 440 326 560 310 640 L336 640 C350 540 350 430 344 345 Z', DRESS_S)
    bq.p('M306 338 C290 430 270 540 252 640 L262 640 C285 540 300 430 312 338 Z', DRESS_S)
    bq.p('M400 372 C432 450 468 550 490 640 L470 640 C452 560 420 450 394 376 Z', DRESS_D)
    # neck, shoulders
    bq.p('M322 150 C326 185 314 204 300 214 C292 226 292 250 296 268 L398 268 C408 244 402 216 384 208 C362 200 354 190 356 150 Z', SKIN)
    bq.p('M326 160 C334 182 348 188 362 202 C352 186 354 170 356 150 Z', SKIN2)
    bq.p('M384 208 C402 216 408 244 400 268 L376 268 C390 246 392 226 372 206 Z', SKIN2)
    bq.p('M292 250 C306 238 322 240 334 250 C352 238 380 234 404 246 C400 280 390 310 386 338 L306 340 C296 310 290 280 292 250 Z', DRESS)
    bq.p('M372 238 C384 236 396 240 404 246 C400 280 390 310 386 338 L358 338 C372 300 376 268 372 238 Z', DRESS_S)
    bq.p('M304 330 C330 338 360 338 387 328 L387 342 C360 350 330 350 304 342 Z', '#a9bfa0')
    # groom: body
    q.p('M108 420 C104 500 106 580 104 640 L252 640 C260 560 262 490 258 420 Z', '#3a4668')
    q.p('M180 440 C186 520 182 580 178 640 L252 640 C260 560 262 490 258 420 Z', '#2b3552')
    q.p('M108 420 C104 500 106 580 104 640 L128 640 C130 560 132 500 136 440 Z', '#56648c')
    q.p('M170 158 C150 176 112 178 98 214 C84 262 98 330 96 380 C95 412 88 440 86 468 C140 482 190 478 232 462 C256 446 266 420 266 380 C266 300 260 210 226 172 Z', SUIT)
    q.p('M98 214 C84 262 98 330 96 380 C95 412 88 440 86 468 C100 473 116 476 130 477 C138 440 130 400 132 360 C132 300 122 250 134 196 C118 198 104 202 98 214 Z', SUIT_L)
    q.p('M258 290 C268 340 268 390 264 410 C256 440 250 452 232 462 C216 468 206 471 196 473 C220 440 238 380 246 290 Z', SUIT_D)
    q.line('M214 412 L242 406', SUIT_D, 5)
    # shirt, lapels, bow tie
    q.p('M196 160 L234 158 C248 190 256 226 254 262 C236 244 212 206 196 160 Z', '#fffaf0')
    q.p('M188 156 C196 200 226 244 252 270 L248 292 C210 262 178 214 170 160 Z', SUIT_D)
    q.p('M232 166 C252 196 264 236 262 290 L252 270 C256 236 246 200 230 178 Z', SUIT_D)
    # neck and head of the groom
    q.p('M172 112 C176 140 172 158 178 172 C196 184 220 182 234 170 C228 158 228 148 230 138 Z', SKIN2)
    q.p('M176 154 C196 176 220 176 236 164 L238 176 C220 188 194 186 176 166 Z', '#fffaf0')
    q.p('M222 176 L244 164 L243 190 Z M222 176 Z', SUIT_D); q.p('M228 177 L206 170 L210 194 Z', SUIT_D); q.e(225, 178, 6, 6, SUIT)
    q.p('M236 52 C248 64 250 78 250 88 C256 96 264 106 270 114 C271 119 266 122 257 122 C259 127 261 129 258 132 C260 136 260 139 256 141 C258 150 254 160 240 161 C222 162 204 152 192 140 L176 104 L190 58 Z', SKIN)
    q.p('M192 140 C206 152 224 160 240 161 C248 160 254 157 256 150 C244 154 222 146 206 124 L190 112 Z', SKIN2, .75)
    q.e(236, 125, 11, 7, BLUSH, a=.6)
    q.line('M232 99 Q240 106 248 101', '#43291c', 3.4); q.line('M228 87 Q238 80 247 85', HAIR, 4)
    q.line('M250 135 Q255 137 259 133', '#b9614f', 2.6)
    q.e(194, 113, 10, 15, SKIN, rot=-10); q.line('M192 106 Q199 112 193 120', SKIN2, 3)
    q.p('M246 60 C262 48 252 22 226 18 C200 6 160 16 148 50 C138 84 154 118 174 142 C182 140 188 134 190 126 C184 118 184 104 192 99 C200 98 202 92 206 82 C222 76 236 70 246 60 Z', HAIR)
    q.p('M246 60 C262 48 252 22 226 18 C206 10 180 12 164 26 C188 20 212 28 226 46 C232 52 240 58 246 60 Z', HAIR2)
    q.line('M166 44 C186 34 208 44 222 60', HAIR2, 5); q.line('M156 70 C170 56 188 60 200 70', HAIR2, 4)
    # bride's head
    bq.p('M330 86 C304 84 292 98 290 114 C286 122 279 130 273 138 C272 143 277 146 285 146 C282 150 281 153 284 156 C281 159 282 163 286 165 C284 175 290 183 302 183 C320 183 340 174 350 156 L362 110 Z', SKIN)
    bq.p('M302 183 C320 183 340 174 350 156 L350 140 C340 160 318 176 290 178 C293 181 297 183 302 183 Z', SKIN2, .75)
    bq.e(309, 148, 11, 7, BLUSH, a=.65)
    bq.line('M293 124 Q301 131 311 123', '#43291c', 3.2); bq.line('M295 110 Q304 103 314 108', HAIR2, 3.4)
    bq.line('M311 123 L316 126', '#43291c', 2.4); bq.line('M285 159 Q290 162 294 158', '#c4544f', 3)
    bq.e(386, 140, 33, 31, '#744630'); bq.e(379, 130, 22, 18, '#a36a42'); bq.line('M366 152 Q386 168 408 150', '#4f3022', 4)
    bq.p('M294 104 C294 78 318 62 344 66 C378 70 396 104 384 136 C376 160 358 172 346 168 C340 158 342 146 338 138 C332 124 328 112 322 104 C312 112 302 110 294 104 Z', '#744630')
    bq.p('M294 104 C294 78 318 62 344 66 C364 68 378 80 384 98 C364 80 340 84 322 104 C312 112 302 110 294 104 Z', '#a36a42')
    bq.line('M334 96 C352 90 370 104 376 124', '#a36a42', 4)
    bq.e(336, 148, 7, 10, SKIN); bq.e(335, 163, 3.4, 4.4, '#fffaf0')
    for (a, b, r) in ((352, 92, 10), (366, 102, 12), (376, 116, 9)): bq.rose(a, b, r, ('#f2d5d8', '#ffffff', '#fff6e8'))
    # bride's near arm, sleeve
    bq.p('M374 262 C392 254 406 260 408 276 C412 310 408 346 392 366 C366 386 336 392 308 394 L300 376 C330 370 356 360 370 344 C376 320 374 290 374 262 Z', SKIN)
    bq.p('M404 268 C412 310 408 346 392 366 C366 386 336 392 308 394 L304 385 C334 380 366 370 382 354 C394 334 396 300 392 262 Z', SKIN2)
    bq.p('M366 246 C384 234 408 240 414 258 C416 274 410 284 402 288 C388 292 374 288 366 280 Z', DRESS)
    bq.p('M396 240 C410 244 416 258 414 270 C412 282 406 287 400 289 C406 272 404 254 396 240 Z', DRESS_S)
    # groom's near arm
    q.p('M110 210 C124 190 154 196 162 220 C174 262 184 310 198 338 C226 350 250 358 280 362 L276 398 C236 400 190 392 160 374 C134 346 106 262 110 210 Z', SUIT)
    q.p('M110 210 C118 196 134 194 146 200 C136 240 150 310 176 352 C206 374 244 382 277 384 L276 398 C236 400 190 392 160 374 C134 346 106 262 110 210 Z', SUIT_L, .55)
    q.line('M166 250 C172 290 182 320 196 340', SUIT_D, 4)
    q.p('M274 360 L288 362 L285 398 L271 398 Z', '#fffaf0')
    q.p('M286 365 C300 360 318 366 320 378 C320 392 304 398 285 395 Z', SKIN); q.line('M300 378 Q312 376 321 381', SKIN2, 2.5)
    q.rose(150 + 44, 236, 10)
    # bouquet
    for a, b, rot in ((280, 420, 120), (262, 400, 170), (318, 430, 70), (346, 412, 20), (270, 440, 135), (336, 440, 50), (300, 452, 92), (256, 420, 160), (350, 428, 30)):
        q.e(a, b, 30, 10, '#3f7d52' if rot % 20 else '#97c05a', rot=rot); q.e(a, b - 3, 24, 4, '#6fa850', rot=rot)
    for a, b, r, c in ((284, 404, 17, 0), (312, 398, 18, 1), (336, 412, 16, 0), (298, 424, 18, 2), (324, 430, 16, 1), (276, 426, 13, 1), (346, 426, 11, 2)):
        q.rose(a, b, r, (('#e0758b', '#ee9dab', '#f8ccd0'), ('#f3d3cf', '#fff3ea', '#ffffff'), ('#e9a566', '#f6c88f', '#fde6c2'))[c])

def guest(g, x, y, k, hair, top, top2, flip=1, up=True, dress=False):
    q = Pen(g, x, y, k); f = lambda v: v * flip
    def p(pts, c, a=1): g.poly(q.at(path(' '.join((s if s.isalpha() else s) for s in pts.split()))) * 1, c, alpha=a)
    P = lambda d, c: g.poly(np.stack([(path(d)[:, 0] * flip) * k + x, path(d)[:, 1] * k + y], 1), c)
    if dress: P('M-24 -46 C-30 -90 -20 -104 0 -104 C20 -104 30 -90 24 -46 C34 0 44 60 54 150 L-54 150 C-44 60 -34 0 -24 -46 Z', top); P('M8 -104 C26 -100 30 -80 24 -46 C34 0 44 60 54 150 L24 150 C20 40 10 -40 8 -104 Z', top2)
    else: P('M-38 90 C-40 10 -42 -70 -34 -90 C-20 -106 20 -106 34 -90 C42 -70 40 10 38 150 L-38 150 Z', top); P('M10 -102 C28 -100 36 -90 38 -60 C42 0 40 40 38 150 L14 150 C16 20 14 -40 10 -102 Z', top2)
    P('M-9 -124 L9 -124 L10 -98 C4 -92 -4 -92 -10 -98 Z', SKIN2)
    if dress: P('M-28 -138 C-36 -186 36 -188 30 -136 C40 -110 34 -94 26 -86 L-26 -86 C-36 -100 -36 -120 -28 -138 Z', hair); q.e(f(0), -116, 8, 18, SKIN2)
    P('M-22 -146 C-24 -176 24 -176 23 -144 C22 -122 10 -112 1 -112 C-10 -112 -21 -124 -22 -146 Z', SKIN)
    P('M-26 -142 C-34 -188 34 -194 28 -140 C22 -152 18 -160 6 -164 C-6 -156 -20 -158 -26 -142 Z', hair)
    q.line(f'M{f(-11)} -140 Q{f(-7)} -146 {f(-3)} -140', '#43291c', 2.6); q.line(f'M{f(6)} -140 Q{f(10)} -146 {f(14)} -140', '#43291c', 2.6)
    q.e(f(-13), -131, 5, 3.4, BLUSH, a=.7); q.e(f(15), -131, 5, 3.4, BLUSH, a=.7)
    P('M-5 -129 C0 -126 6 -126 10 -129 C9 -118 -3 -118 -5 -129 Z', '#b9504a')
    P('M24 -94 C38 -92 50 -104 56 -124 C60 -138 62 -150 64 -158 L76 -154 C76 -130 70 -96 54 -80 C44 -68 32 -66 24 -70 Z', top if not dress else SKIN)
    P('M62 -150 L75 -147 L77 -162 C72 -170 64 -168 63 -160 Z', SKIN)
    P('M64 -196 L86 -192 C86 -178 80 -170 74 -169 C67 -171 63 -182 64 -196 Z', '#cfe2ec'); P('M65 -186 L85 -183 C84 -176 79 -171 74 -170 C68 -172 65 -178 65 -186 Z', '#f0bf52')
    q.line(f'M{f(74)} -170 L{f(71)} -152', '#b9d0dc', 4)

def table(g, x, y):
    q = Pen(g, x, y)
    q.p('M-10 70 C80 52 220 52 320 70 L330 240 L-30 240 Z', DRESS); q.p('M-10 70 C80 52 220 52 320 70 C220 84 80 84 -10 70 Z', '#ffffff')
    for a in (24, 84, 150, 214): q.p(f'M{a} 80 L{a+20} 80 L{a+30} 240 L{a-8} 240 Z', DRESS_S)
    # cake
    q.p('M128 66 L212 66 L212 24 L128 24 Z', '#fff6ea'); q.p('M184 66 L212 66 L212 24 L184 24 Z', DRESS_S); q.e(170, 24, 42, 8, '#ffffff')
    q.p('M144 22 L196 22 L196 -14 L144 -14 Z', '#f7d3cf'); q.p('M180 22 L196 22 L196 -14 L180 -14 Z', '#e3aaae'); q.e(170, -14, 26, 6, '#fff0ec')
    for a in range(130, 214, 12): q.e(a, 64, 7, 5, '#ffffff')
    for a, r in ((158, 9), (172, 11), (184, 8)): q.rose(a, -20, r)
    # candles
    for a, h in ((92, 70), (112, 50)):
        q.p(f'M{a-4} 64 L{a+4} 64 L{a+4} {64-h} L{a-4} {64-h} Z', '#f6e3c4'); q.e(a, 64, 10, 4, '#d9a93a'); q.p(f'M{a} {64-h-22} C{a+8} {64-h-8} {a+5} {64-h-2} {a} {64-h-2} C{a-5} {64-h-2} {a-8} {64-h-8} {a} {64-h-22} Z', '#f6b83f')
    # vase of flowers
    q.p('M24 66 C10 50 16 34 26 26 L54 26 C66 34 70 50 56 66 Z', '#5b86c4'); q.p('M44 26 L54 26 C66 34 70 50 56 66 L40 66 C54 52 54 38 44 26 Z', '#2e5aa8')
    for a, b, rot in ((10, 4, 200), (70, 2, -20), (26, -28, 250), (56, -26, -70), (40, -40, 270), (4, -18, 220), (78, -18, -40)): q.e(a, b, 26, 8, '#55924f', rot=rot)
    for a, b, r, c in ((18, -4, 16, 0), (44, -18, 20, 1), (68, -4, 16, 2), (30, -44, 14, 2), (60, -42, 13, 0), (40, 10, 16, 1), (2, -26, 10, 1), (84, -24, 10, 0)):
        q.rose(a, b, r, (('#e0758b', '#ee9dab', '#f8ccd0'), ('#f3d3cf', '#fff3ea', '#ffffff'), ('#e9a566', '#f6c88f', '#fde6c2'))[c])

PINK = ['#b85a72', '#d97f95', '#eda3b1', '#f8c8cf', '#fde6e6']

def cover(W=1040, H=1500):
    g = SunlitGreen(W, H, seed=33, keep_stages=False, light=(-0.5, -0.75, 0.45))
    _c = g.canopy
    g.canopy = lambda cl, **kw: _c([(*c, 0)[:5] for c in cl], **kw)
    g.finish(lift=0.0, bloom=.12)
    g.C[:] = np.array([int(SKY[i:i+2], 16) for i in (1, 3, 5)]) / 255
    yy = np.clip((np.arange(H) - 500) / 800, 0, 1)[:, None]; g.fill(np.repeat(yy, W, 1), '#fdf6e4', .9)
    g.cloud(650, 700, 230, 90, seed=3)
    g.canopy([(i * 90 - 20, 1250 + (i * 37 % 40), 100, 120) for i in range(14)], leaf=8, far=.5, seed=5, holes=0)
    # house
    q = Pen(g, 690, 950, 1.15)
    q.p('M20 120 L190 120 L190 420 L20 420 Z', '#f7e3c2'); q.p('M130 120 L190 120 L190 420 L130 420 Z', '#dcc0a8')
    q.p('M0 128 L50 40 L170 40 L214 128 Z', '#d98a5c'); q.p('M110 40 L170 40 L214 128 L130 128 Z', '#b8664a'); q.p('M0 122 L214 122 L214 134 L0 134 Z', '#9a5a4a', .7)
    for a in (40, 88):
        q.p(f'M{a} 168 L{a+30} 168 L{a+30} 220 L{a} 220 Z', '#fffaf0'); q.p(f'M{a+4} 172 L{a+26} 172 L{a+26} 216 L{a+4} 216 Z', '#6f9fc4'); q.p(f'M{a+13} 172 L{a+17} 172 L{a+17} 216 L{a+13} 216 Z', '#fffaf0')
        q.p(f'M{a-12} 168 L{a-2} 168 L{a-2} 220 L{a-12} 220 Z', '#4f8a6a')
    # lawn
    lawn = g.face([(-10, 1345), (300, 1325), (700, 1330), (1050, 1350), (1050, 1510), (-10, 1510)], '#8fbd58', wobble=2)
    g.gradient(lawn, '#a9cf6a', '#6fa850', axis=0, p0=1320, p1=1500)
    g.dapple(lawn, cover=.4, leaf=16, squash=.4, seed=14, tint=(.66, .8, .84))
    # right hedge with blossoms
    g.canopy([(1010, 800, 130, 130), (960, 930, 110, 110), (1030, 1050, 140, 150), (940, 1170, 130, 110), (1000, 1260, 180, 130), (860, 1300, 100, 70, .06), (740, 1325, 70, 40, .06)], leaf=16, seed=21, holes=0.1, fill=.5, glint=.5, airy=.3, hole_colour='#3e7a52')
    g.canopy([(930, 1110, 50, 40), (1000, 1070, 60, 46), (1010, 1180, 60, 46), (900, 1210, 50, 34), (960, 1150, 40, 30), (1015, 930, 34, 28), (960, 1000, 24, 20)], tones=PINK, leaf=13, seed=9, holes=0, fill=.1, airy=1.3)
    # left tree
    g.canopy([(60, 1230, 170, 110, .06), (230, 1270, 110, 70, .06)], leaf=13, seed=44, holes=0.1, fill=.6, hole_colour='#3e7a52')
    for pth, a, b in (([(96, 1440), (110, 1200), (70, 980), (90, 700)], 96, 50), ([(98, 1120), (190, 980), (290, 900)], 46, 16), ([(90, 960), (30, 820), (-20, 740)], 40, 16)):
        g.limb(pth, a, b, colour='#6a5f54', lit='#a8977f', bark=.8, seed=71)
    g.canopy([(40, 440, 130, 90), (150, 520, 120, 80), (250, 620, 110, 70), (30, 620, 130, 90, .05), (340, 730, 95, 60, .03), (180, 740, 130, 80, .05), (40, 800, 130, 80, .08), (330, 870, 100, 54, .08), (190, 900, 110, 56, .1), (20, 950, 90, 60, .1)],
             leaf=20, seed=26, holes=1, fill=.15, sub=2.4, glint=.6, mottle=.3, twigs=14, airy=1.1, levels=(0, .36, .5, .63, .76), hole_colour='#dfeef3')
    # people
    guest(g, 44, 1392, .78, '#3d2a22', '#d9825c', '#b8664a', 1)
    guest(g, 128, 1402, .78, '#7a4a30', '#e7b5b0', '#cf8e90', 1, dress=True)
    guest(g, 286, 1392, .78, '#2c2430', '#7a9a6a', '#567a56', -1)
    guest(g, 212, 1410, .78, '#a36a42', '#6f93c4', '#4c70a6', -1, dress=True)
    for a, b, h, n in ((-10, 400, 34, 170),): g.grass(a, b, 1500, h, n=n, seed=4)
    table(g, 790, 1330)
    couple(g, 270, 872, 1.02)
    g.grass(0, W, H + 4, 58, n=560, seed=23)
    return g.composite()


OUT = pathlib.Path(__file__).parent.parent / 'taman-cahaya'

def cut(W, H, draw):
    """Paints on white and on black; the difference is the transparency."""
    r = []
    for v in (1.0, 0.0):
        g = SunlitGreen(W, H, seed=12, keep_stages=False, light=(-0.5, -0.75, 0.45))
        c = g.canopy
        g.canopy = lambda cl, **kw: c([(*q, 0)[:5] for q in cl], **kw)
        g.C[:] = v; draw(g); r.append(np.clip(g.C, 0, 1))
    a = np.clip(1 - (r[0] - r[1]).mean(-1), 0, 1)
    rgb = np.where(a[..., None] > 0.01, r[1] / np.maximum(a, .01)[..., None], 0)
    return Image.fromarray((np.clip(np.dstack([rgb, a]), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')

def ranting(g):
    g.k = 1
    g.spray([[(-10, 60), (120, 70), (260, 110), (400, 190)], [(60, 60), (120, 160), (150, 270), (140, 380)], [(-10, 150), (60, 260), (60, 400)], [(180, 80), (300, 70), (440, 60)], [(0, 10), (200, 10), (330, 10)]],
            leaf=96, width=.42, rosette=(5, 7), along=.5, seed=91, bend=.06)
    q = Pen(g, 0, 0)
    for x, y, r, c in ((70, 90, 46, 0), (140, 60, 34, 1), (60, 170, 30, 1), (210, 110, 22, 0)):
        q.rose(x, y, r, (('#e0758b', '#ee9dab', '#f8ccd0'), ('#f3d3cf', '#fff3ea', '#ffffff'))[c])

def semak(g):
    g.k = 1
    c = [(60, 280, 130, 130), (220, 340, 130, 90), (390, 370, 110, 60), (540, 380, 120, 50), (690, 365, 110, 70), (840, 320, 130, 110), (990, 260, 130, 140)]
    g.canopy(c, leaf=17, seed=21, holes=0, fill=.6, glint=.5)
    g.canopy([(110, 310, 70, 36), (30, 250, 44, 34), (900, 310, 80, 40), (1000, 240, 50, 40), (640, 380, 50, 20)], tones=PINK, leaf=14, seed=9, holes=0, fill=.1, airy=1.2)
    g.grass(0, g.W, g.H + 4, 56, n=520, seed=3)

def tamu(g):
    k = 1.5
    guest(g, 90, 330, k, '#3d2a22', '#d9825c', '#b8664a', 1)
    guest(g, 262, 346, k, '#7a4a30', '#e7b5b0', '#cf8e90', 1, dress=True)
    guest(g, 620, 330, k, '#2c2430', '#7a9a6a', '#567a56', -1)
    guest(g, 450, 350, k, '#a36a42', '#6f93c4', '#4c70a6', -1, dress=True)

def meja(g): table(g, 35, 130)

im = cover().resize((920, 1327), Image.LANCZOS); im.save(OUT / 'taman.webp', quality=86, method=6)
for f, W, H, d, w in (('ranting', 560, 560, ranting, 420), ('semak', 1040, 420, semak, 900), ('tamu', 710, 440, tamu, 520), ('meja', 400, 290, meja, 400)):
    im = cut(W, H, d); im = im.resize((w, H * w // W), Image.LANCZOS); im.save(OUT / f'{f}.webp', quality=84, alpha_quality=85, method=6)
