"""Genera los paisajes ilustrados (SVG en capas, sin costuras al repetir) para la portada "¿A dónde vas?".
Salida: src/scenes.js  (cada capa es el interior de un <svg viewBox="0 0 2400 600">). Uso: python3 tools/scenes.py
Clases de color (se definen en CSS): f1 (más claro) … f6 (más oscuro), w (blanco), y (amarillo), wa (agua).
"""
import math, random, json, os

TW, TH = 2400, 600
f = lambda v: ('%.1f' % v).rstrip('0').rstrip('.')


# ---------------- perfiles de terreno (periódicos en TW) ----------------
def hills(seed, base, amp, harmonics=(1, 2, 3, 5), rough=0.55):
    r = random.Random(seed)
    ph = [(k, r.uniform(0, math.tau), amp * (rough ** i) * r.uniform(0.7, 1.0)) for i, k in enumerate(harmonics)]
    return lambda x: base - sum(a * math.sin(math.tau * k * x / TW + p) for k, p, a in ph)


def jagged(seed, base, amp, step=70, jitter=0.6):
    r = random.Random(seed)
    n = TW // step
    ys = [base - amp * (0.25 + 0.75 * r.random()) * (1 if i % 2 else 0.45) for i in range(n)]
    env = hills(seed + 1, 0, amp * 0.45, (1, 2, 3))
    xs = [i * step + (r.uniform(-jitter, jitter) * step * 0.4 if i else 0) for i in range(n)]
    pts = [(xs[i], ys[i] + env(xs[i])) for i in range(n)] + [(TW, 0)]
    pts[-1] = (TW, pts[0][1])

    def at(x):
        x %= TW
        for i in range(len(pts) - 1):
            if pts[i][0] <= x <= pts[i + 1][0]:
                t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0] or 1)
                return pts[i][1] + t * (pts[i + 1][1] - pts[i][1])
        return pts[0][1]
    at.pts = pts
    return at


def land(fn, cls, step=20, bottom=TH, extra=''):
    if hasattr(fn, 'pts'):
        d = 'M0,%s ' % f(bottom) + ' '.join('L%s,%s' % (f(x), f(y)) for x, y in fn.pts) + ' L%d,%s Z' % (TW, f(bottom))
    else:
        d = 'M0,%s ' % f(bottom) + ' '.join('L%d,%s' % (x, f(fn(x))) for x in range(0, TW + 1, step)) + ' L%d,%s Z' % (TW, f(bottom))
    return '<path class="%s" d="%s"%s/>' % (cls, d, extra)


def band(y0, cls, y1=TH):
    return '<rect class="%s" x="0" y="%s" width="%d" height="%s"/>' % (cls, f(y0), TW, f(y1 - y0))


def g(x, y, s, inner, flip=False):
    return '<g transform="translate(%s %s) scale(%s %s)">%s</g>' % (f(x), f(y), f(-s if flip else s), f(s), inner)


# ---------------- sellos (dibujados con la base en 0,0 y hacia arriba) ----------------
def cristo(cls):
    return ('<path class="%s" d="M-9,0 L-7,-18 L7,-18 L9,0 Z M-5,-18 L-4,-52 L-30,-56 L-30,-62 L-4,-64 L-4,-67 a5.5,5.5 0 1 1 8,0 L4,-64 L30,-62 L30,-56 L4,-52 L5,-18 Z"/>' % cls)


def crosses(cls):
    out = ''
    for dx, h in ((-20, 30), (0, 42), (20, 30)):
        out += '<rect class="%s" x="%s" y="%s" width="3.4" height="%s"/><rect class="%s" x="%s" y="%s" width="16" height="3.4"/>' % (
            cls, f(dx - 1.7), f(-h), h, cls, f(dx - 8), f(-h * 0.74))
    return out


def tower(cls, w, h, win='f3', antenna=0, r=None):
    r = r or random.Random(w * 31 + h)
    out = '<rect class="%s" x="%s" y="%s" width="%s" height="%s"/>' % (cls, f(-w / 2), f(-h), f(w), f(h))
    if antenna:
        out += '<rect class="%s" x="%s" y="%s" width="%s" height="%s"/><rect class="%s" x="-0.8" y="%s" width="1.6" height="%s"/>' % (
            cls, f(-w / 4), f(-h - 10), f(w / 2), 10, cls, f(-h - 10 - antenna), antenna)
    cols = max(2, int(w // 8)); rows = max(3, int(h // 11))
    for i in range(cols):
        for j in range(rows):
            if r.random() < 0.55:
                out += '<rect class="%s" x="%s" y="%s" width="3" height="4.5"/>' % (win, f(-w / 2 + 3 + i * (w - 6) / cols), f(-h + 6 + j * 11))
    return out


def skyline(seed, cls, win, n=14, wmin=22, wmax=44, hmin=40, hmax=130):
    r = random.Random(seed); x = 0; out = ''
    for i in range(n):
        w = r.uniform(wmin, wmax); h = r.uniform(hmin, hmax)
        out += '<g transform="translate(%s 0)">%s</g>' % (f(x + w / 2), tower(cls, w, h, win, r=r))
        x += w + r.uniform(-4, 10)
    return out, x


def ermita(cls):
    return ('<path class="%s" d="M-34,0 L-34,-46 L-28,-78 L-22,-46 L-12,-46 L-12,-60 L0,-118 L12,-60 L12,-46 L22,-46 L28,-78 L34,-46 L34,0 Z"/>'
            '<path class="f2" d="M-5,0 L-5,-18 a5,6 0 0 1 10,0 L5,0 Z"/><circle class="f2" cx="0" cy="-48" r="5"/>') % cls


def palm(cls, h=90, lean=10, r=None):
    r = r or random.Random(h)
    out = '<path class="%s" d="M-3,0 Q%s,%s %s,%s L%s,%s Q%s,%s 3,0 Z"/>' % (cls, f(lean * 0.2 - 3), f(-h * 0.5), f(lean - 1.6), f(-h), f(lean + 1.6), f(-h), f(lean * 0.2 + 3), f(-h * 0.5))
    for a in (-160, -130, -100, -75, -50, -20, 10, 35):
        L = r.uniform(30, 44); a2 = math.radians(a)
        ex, ey = L * math.cos(a2), L * math.sin(a2) * 0.75 + 10
        mx, my = L * 0.5 * math.cos(a2), L * 0.5 * math.sin(a2) * 0.75 - 12
        out += '<path class="%s" d="M0,0 Q%s,%s %s,%s Q%s,%s 0,0 Z" transform="translate(%s %s)"/>' % (cls, f(mx), f(my), f(ex), f(ey), f(mx * 0.9), f(my + 9), f(lean), f(-h))
    return out


def waxpalm(cls, h=200):
    out = '<rect class="%s" x="-1.6" y="%s" width="3.2" height="%s"/>' % (cls, f(-h), h)
    for a in range(-170, 0, 24):
        a2 = math.radians(a); L = 20
        out += '<path class="%s" d="M0,0 Q%s,%s %s,%s Q%s,%s 0,0 Z" transform="translate(0 %s)"/>' % (
            cls, f(L * 0.5 * math.cos(a2)), f(L * 0.5 * math.sin(a2) - 7), f(L * math.cos(a2)), f(L * math.sin(a2) * 0.7 + 6), f(L * 0.5 * math.cos(a2)), f(L * 0.5 * math.sin(a2)), f(-h))
    return out


def saman(cls, w=120, h=70):
    return ('<path class="%s" d="M-4,0 L-3,%s L-22,%s L-19,%s L-1,%s L0,%s L4,%s L22,%s L25,%s L5,%s L5,0 Z"/>'
            '<ellipse class="%s" cx="0" cy="%s" rx="%s" ry="%s"/><ellipse class="%s" cx="%s" cy="%s" rx="%s" ry="%s"/><ellipse class="%s" cx="%s" cy="%s" rx="%s" ry="%s"/>') % (
        cls, f(-h * 0.45), f(-h * 0.75), f(-h * 0.78), f(-h * 0.55), f(-h * 0.8), f(-h * 0.55), f(-h * 0.78), f(-h * 0.74), f(-h * 0.42),
        cls, f(-h * 0.92), f(w * 0.5), f(h * 0.3), cls, f(-w * 0.28), f(-h * 0.8), f(w * 0.3), f(h * 0.22), cls, f(w * 0.3), f(-h * 0.82), f(w * 0.28), f(h * 0.2))


def pine(cls, h=80):
    w = h * 0.36
    return '<path class="%s" d="M0,%s L%s,%s L%s,%s L%s,%s L%s,%s L%s,0 L%s,0 L%s,%s L%s,%s L%s,%s L%s,%s Z"/>' % (
        cls, f(-h), f(w * 0.45), f(-h * 0.62), f(w * 0.2), f(-h * 0.62), f(w * 0.75), f(-h * 0.3), f(w * 0.35), f(-h * 0.3), f(w), f(-w),
        f(-w * 0.35), f(-h * 0.3), f(-w * 0.75), f(-h * 0.3), f(-w * 0.2), f(-h * 0.62), f(-w * 0.45), f(-h * 0.62))


def bush(cls, w=40, h=22, r=None):
    r = r or random.Random(w)
    return ''.join('<ellipse class="%s" cx="%s" cy="%s" rx="%s" ry="%s"/>' % (cls, f(dx * w), f(-h * r.uniform(0.35, 0.6)), f(w * r.uniform(0.3, 0.42)), f(h * r.uniform(0.5, 0.7))) for dx in (-0.4, 0, 0.4))


def banana(cls, h=70):
    out = '<rect class="%s" x="-2.5" y="%s" width="5" height="%s"/>' % (cls, f(-h * 0.6), f(h * 0.6))
    for a, L in ((-150, 0.62), (-120, 0.72), (-90, 0.75), (-60, 0.72), (-30, 0.62)):
        out += '<ellipse class="%s" cx="%s" cy="0" rx="%s" ry="%s" transform="translate(0 %s) rotate(%d)"/>' % (cls, f(h * L * 0.5), f(h * L * 0.5), f(h * 0.11), f(-h * 0.58), a)
    return out


def sailboat(sail='w', hull='f5'):
    return ('<path class="%s" d="M-16,0 L16,0 L11,7 L-12,7 Z"/><path class="%s" d="M0,-2 L0,-40 L15,-4 Z"/><path class="%s" d="M-2,-2 L-2,-30 L-13,-4 Z"/>') % (hull, sail, sail)


def kite(cls='y'):
    return '<path class="%s" d="M-16,6 Q0,-16 16,6 Q0,-6 -16,6 Z"/><path d="M-12,5 L-2,58 M12,5 L2,58" stroke="#fff" stroke-opacity="0.55" stroke-width="0.6" fill="none"/><ellipse class="f6" cx="0" cy="62" rx="4" ry="1.6"/>' % cls


def finca(wall='w', roof='f5', post='f5'):
    out = '<path class="%s" d="M-52,-34 L-40,-52 L40,-52 L52,-34 Z"/><rect class="%s" x="-44" y="-34" width="88" height="34"/>' % (roof, wall)
    out += ''.join('<rect class="%s" x="%s" y="-34" width="2.4" height="34"/>' % (post, f(x)) for x in (-46, -24, -2, 20, 43.6))
    out += '<rect class="%s" x="-46" y="-12" width="92" height="2"/>' % post
    out += ''.join('<rect class="%s" x="%s" y="-28" width="9" height="12"/>' % (post, f(x)) for x in (-36, -14, 9, 30))
    return out


def palafito(body='f5', roof='f6'):
    return ('<path class="%s" d="M-30,-38 L0,-58 L30,-38 Z"/><rect class="%s" x="-24" y="-38" width="48" height="22"/><rect class="f2" x="-16" y="-32" width="9" height="9"/><rect class="f2" x="6" y="-32" width="9" height="14"/>'
            '<rect class="%s" x="-30" y="-16" width="60" height="2.6"/>' % (roof, body, roof)
            + ''.join('<rect class="%s" x="%s" y="-14" width="2.2" height="30"/>' % (roof, f(x)) for x in (-26, -9, 8, 24)))


def canoe(cls='f6'):
    return '<path class="%s" d="M-26,-3 Q0,6 26,-3 L22,4 Q0,9 -22,4 Z"/><rect class="%s" x="2" y="-18" width="1.6" height="18"/><circle class="%s" cx="2.8" cy="-21" r="3.2"/>' % (cls, cls, cls)


def colonial(seed, n=9, wall='w', roof='f4', door='f5'):
    r = random.Random(seed); x = 0; out = ''
    for i in range(n):
        w = r.uniform(52, 86); h = r.uniform(36, 52)
        out += '<rect class="%s" x="%s" y="%s" width="%s" height="%s"/><path class="%s" d="M%s,%s L%s,%s L%s,%s L%s,%s Z"/>' % (
            wall, f(x), f(-h), f(w), f(h), roof, f(x - 3), f(-h), f(x + 5), f(-h - 9), f(x + w - 5), f(-h - 9), f(x + w + 3), f(-h))
        k = int(w // 20)
        for j in range(k):
            cx = x + (j + 0.5) * w / k
            if r.random() < 0.3:
                out += '<path class="%s" d="M%s,0 L%s,-18 a5,5 0 0 1 10,0 L%s,0 Z"/>' % (door, f(cx - 5), f(cx - 5), f(cx + 5))
            else:
                out += '<rect class="%s" x="%s" y="%s" width="6" height="11"/>' % (door, f(cx - 3), f(-h * 0.62))
        x += w
    return out, x


def clocktower(wall='w', roof='f4', door='f5'):
    return ('<rect class="%s" x="-17" y="-92" width="34" height="92"/><path class="%s" d="M-20,-92 L0,-118 L20,-92 Z"/><rect class="%s" x="-20" y="-64" width="40" height="3"/>'
            '<circle class="%s" cx="0" cy="-78" r="7.5"/><circle class="%s" cx="0" cy="-78" r="5.5"/><path class="%s" d="M-5,0 L-5,-20 a5,5 0 0 1 10,0 L5,0 Z"/>' % (wall, roof, roof, door, wall, door))


def church(wall='w', roof='f4', door='f5'):
    return ('<rect class="%s" x="-46" y="-56" width="92" height="56"/><path class="%s" d="M-46,-56 L0,-80 L46,-56 Z"/>'
            '<path class="%s" d="M-22,-70 a22,24 0 0 1 44,0 Z" transform="translate(0 -6)"/><rect class="%s" x="-1.2" y="-112" width="2.4" height="14"/><rect class="%s" x="-5" y="-108" width="10" height="2.4"/>'
            '<rect class="%s" x="50" y="-104" width="26" height="104"/><path class="%s" d="M48,-104 L63,-124 L78,-104 Z"/><rect class="%s" x="58" y="-96" width="10" height="16"/>'
            '<path class="%s" d="M-9,0 L-9,-26 a9,9 0 0 1 18,0 L9,0 Z"/><circle class="%s" cx="0" cy="-46" r="6"/>') % (
        wall, wall, roof, roof, roof, wall, roof, door, door, door)


def arches(cls='f4', n=9, w=46, h=46):
    d = 'M0,0 L0,%s L%s,%s L%s,0 ' % (f(-h), f(n * w), f(-h), f(n * w))
    for i in range(n):
        x = i * w + w * 0.18; x2 = (i + 1) * w - w * 0.18; rr = (x2 - x) / 2
        d += 'L%s,0 L%s,%s A%s,%s 0 0 0 %s,%s L%s,0 ' % (f(x2), f(x2), f(-h * 0.45), f(rr), f(rr), f(x), f(-h * 0.45), f(x))
    return '<path class="%s" fill-rule="evenodd" d="%sZ"/><rect class="%s" x="-6" y="%s" width="%s" height="5"/>' % (cls, d, cls, f(-h - 5), f(n * w + 12))


def lamp(cls='f6', h=74):
    return '<rect class="%s" x="-1.5" y="%s" width="3" height="%s"/><path class="%s" d="M-1.5,%s q12,-10 26,-2 l0,3 q-12,-6 -23,2 Z"/><ellipse class="y" cx="23" cy="%s" rx="5" ry="2.2"/>' % (cls, f(-h), h, cls, f(-h), f(-h + 3))


def cloud(seed=1):
    r = random.Random(seed)
    return '<g class="w" opacity="0.9"><rect x="-60" y="-10" width="120" height="14" rx="7"/>' + ''.join(
        '<ellipse cx="%s" cy="-12" rx="%s" ry="%s"/>' % (f(dx), f(r.uniform(18, 30)), f(r.uniform(11, 18))) for dx in (-30, -4, 26)) + '</g>'


def birds(seed, n=5, cls='f5'):
    r = random.Random(seed); out = ''
    for i in range(n):
        x, y, s = r.uniform(-60, 60), r.uniform(-25, 25), r.uniform(0.7, 1.2)
        out += '<path d="M%s,%s q%s,%s %s,0 q%s,%s %s,0" fill="none" class="s-%s" stroke-width="1.6" stroke-linecap="round"/>' % (
            f(x), f(y), f(5 * s), f(-6 * s), f(10 * s), f(5 * s), f(-6 * s), f(10 * s), cls)
    return out


def ripples(seed, y0, y1, n=38, cls='w', op=0.5):
    r = random.Random(seed); out = ''
    for i in range(n):
        x, y, w = r.uniform(0, TW - 120), r.uniform(y0, y1), r.uniform(30, 110)
        out += '<rect class="%s" opacity="%s" x="%s" y="%s" width="%s" height="1.6" rx="0.8"/>' % (cls, op, f(x), f(y), f(w))
    return out


def cane(seed, y, cls, x0=0, x1=TW, h=34):
    r = random.Random(seed); d = 'M%s,%s ' % (f(x0), f(y + 6)); x = x0
    while x < x1:
        hh = h * r.uniform(0.6, 1.0); d += 'L%s,%s L%s,%s ' % (f(x + 3 + r.uniform(-4, 4)), f(y - hh), f(x + 7), f(y)); x += 7
    return '<path class="%s" d="%sL%s,%s Z"/>' % (cls, d, f(x1), f(y + 6))


def scatter(seed, fn, stamp, n, smin=0.7, smax=1.1, margin=60, sink=3, avoid=()):
    r = random.Random(seed); out = ''; xs = []
    tries = 0
    while len(xs) < n and tries < 400:
        tries += 1
        x = r.uniform(margin, TW - margin)
        if any(abs(x - q) < 46 for q in xs) or any(a <= x <= b for a, b in avoid): continue
        xs.append(x)
    for x in sorted(xs):
        out += g(x, fn(x) + sink, r.uniform(smin, smax), stamp(r), flip=r.random() < 0.5)
    return out


# ---------------- escenas ----------------
def cali():
    far = land(jagged(3, 330, 190, 80), 'f2') + land(jagged(8, 400, 150, 60), 'f3')
    far += g(420, -130, 1.3, cloud(1)) + g(1500, -170, 1.7, cloud(2)) + g(2080, -100, 1.1, cloud(3)) + g(1100, -30, 1, birds(4))
    hm = hills(11, 452, 46, (1, 2, 3, 4))
    # dos cerros: Cristo Rey y Tres Cruces
    def peak(fn, cx, hgt, wid):
        return lambda x: fn(x) - hgt * math.exp(-(((x - cx + TW / 2) % TW - TW / 2) / wid) ** 2)
    hm2 = peak(peak(hm, 560, 110, 170), 1820, 95, 150)
    mid = land(hm2, 'f4', 12) + g(560, hm2(560) + 2, 1.15, cristo('f4')) + g(1820, hm2(1820) + 2, 1.0, crosses('f4'))
    sk, w = skyline(5, 'f5', 'f3', 17)
    mid += g(890, 600, 1.0, '<g transform="translate(0 -62)">%s</g>' % sk)
    mid += g(1180, 538, 1.0, tower('f5', 34, 190, 'f3', antenna=34)) + g(1560, 540, 0.9, ermita('f5'))
    sk2, w2 = skyline(9, 'f5', 'f3', 8, hmax=90)
    mid += g(2010, 600, 1.0, '<g transform="translate(0 -62)">%s</g>' % sk2) + g(120, 600, 1.0, '<g transform="translate(0 -62)">%s</g>' % skyline(13, 'f5', 'f3', 7, hmax=80)[0])
    mid += band(538, 'f5')
    gn = hills(21, 574, 8, (2, 3, 5))
    near = land(gn, 'f6', 16)
    near += scatter(31, gn, lambda r: palm('f6', r.uniform(120, 170), r.uniform(-14, 14), r), 7, 0.9, 1.15)
    near += g(700, gn(700) + 3, 1.5, saman('f6')) + g(1900, gn(1900) + 3, 1.25, saman('f6'))
    near += ''.join(g(x, gn(x) + 2, 1.15, lamp()) for x in (380, 1180, 1580, 2260))
    return [far, mid, near]


def calima():
    far = land(hills(41, 300, 80, (1, 2, 3)), 'f2') + land(hills(42, 368, 60, (2, 3, 4)), 'f3')
    far += g(600, -140, 1.6, cloud(5)) + g(1700, -100, 1.2, cloud(6)) + g(2200, -160, 1.4, cloud(7))
    far += ''.join(g(x, y, s, kite(c)) for x, y, s, c in ((520, 250, 1.5, 'y'), (840, 205, 1.2, 'w'), (1420, 240, 1.6, 'y'), (1980, 215, 1.3, 'w'), (2250, 265, 1.1, 'y')))
    shore = hills(43, 420, 22, (1, 3, 4))
    mid = land(shore, 'f4', 14) + band(446, 'wa') + ripples(44, 456, 590, 60)
    mid += scatter(45, lambda x: 0, lambda r: pine('f4', r.uniform(40, 60)), 0)
    mid += ''.join(g(x, shore(x) + 4, s, pine('f4', 52)) for x, s in ((150, 1), (190, 0.8), (980, 1.1), (1020, 0.85), (1060, 1), (1650, 0.9), (2300, 1.1), (2340, 0.8)))
    mid += ''.join(g(x, y, s, sailboat(), fl) for x, y, s, fl in ((360, 500, 1.3, False), (760, 478, 0.9, True), (1250, 520, 1.6, False), (1540, 484, 1.0, True), (2060, 506, 1.3, False)))
    gn = hills(46, 566, 12, (1, 2, 5))
    near = land(gn, 'f6', 16)
    near += scatter(47, gn, lambda r: pine('f6', r.uniform(110, 170)), 9, 0.9, 1.2, avoid=((1100, 1420),))
    # muelle
    near += '<rect class="f6" x="1120" y="548" width="270" height="6"/>' + ''.join('<rect class="f6" x="%d" y="548" width="5" height="40"/>' % x for x in range(1130, 1390, 50))
    near += scatter(48, gn, lambda r: bush('f6', r.uniform(34, 60), r.uniform(18, 30), r), 9)
    return [far, mid, near]


def eje():
    far = land(jagged(51, 290, 150, 120, 0.3), 'f1') + land(hills(52, 340, 70, (1, 2, 3)), 'f2') + land(hills(53, 400, 55, (2, 3, 5)), 'f3')
    far += g(980, -130, 1.3, cloud(8)) + g(2050, -150, 1.5, cloud(9)) + g(1650, -20, 1, birds(10))
    hm = hills(54, 470, 52, (1, 2, 3, 4))
    mid = land(hm, 'f4', 12)
    mid += scatter(55, hm, lambda r: waxpalm('f4', r.uniform(150, 250)), 15, 0.8, 1.1, avoid=((1240, 1460),))
    # surcos de café
    r = random.Random(56); rows = ''
    for k in range(4):
        for x in range(0, TW, 22):
            rows += '<circle class="f5" cx="%d" cy="%s" r="%s"/>' % (x + (k % 2) * 11, f(hm(x) + 26 + k * 22), f(5 + k * 0.8))
    mid += rows + g(1350, hm(1350) + 6, 1.25, finca())
    gn = hills(57, 566, 12, (1, 3, 4))
    near = land(gn, 'f6', 16)
    near += scatter(58, gn, lambda r: banana('f6', r.uniform(90, 130)), 7, 0.9, 1.2)
    near += scatter(59, gn, lambda r: bush('f6', r.uniform(40, 70), r.uniform(24, 36), r), 12)
    near += scatter(60, gn, lambda r: waxpalm('f6', r.uniform(300, 380)), 3, 1, 1.15)
    return [far, mid, near]


def pacifico():
    far = land(hills(61, 372, 34, (1, 2, 3)), 'f3') + band(408, 'wa') + ripples(62, 414, 470, 40, op=0.55)
    far += g(500, -120, 1.6, cloud(11)) + g(1300, -160, 1.3, cloud(12)) + g(2000, -90, 1.5, cloud(13)) + g(820, 10, 1.2, birds(14, 7)) + g(1750, 50, 1, birds(15, 4))
    far += g(1620, 400, 1, '<path class="f4" d="M-90,10 Q-60,-34 -20,-30 Q10,-58 40,-28 Q70,-22 90,10 Z"/>') + g(1640, 372, 0.6, palm('f4', 60, 8))
    mid = ripples(63, 478, 592, 46, op=0.6)
    mid += ''.join(g(x, y, s, palafito(), fl) for x, y, s, fl in ((420, 500, 1.5, False), (560, 508, 1.2, True), (1380, 498, 1.4, False), (1500, 510, 1.1, True), (2140, 502, 1.3, False)))
    mid += '<rect class="f6" x="380" y="484" width="240" height="3.5"/><rect class="f6" x="1340" y="484" width="210" height="3.5"/>'
    mid += ''.join(g(x, y, s, canoe()) for x, y, s in ((880, 540, 1.5), (1840, 528, 1.2), (130, 548, 1.3)))
    gn = hills(64, 568, 10, (1, 2, 4))
    near = land(gn, 'f1', 16)  # playa clara
    near += land(lambda x: gn(x) + 16 + 3 * math.sin(x / 40), 'f6', 16)
    near += scatter(65, gn, lambda r: palm('f6', r.uniform(140, 210), r.uniform(18, 46), r), 9, 0.9, 1.2)
    near += scatter(66, gn, lambda r: bush('f6', r.uniform(40, 80), r.uniform(20, 34), r), 8, sink=10)
    return [far, mid, near]


def popayan():
    vol = lambda x: 420 - 250 * math.exp(-(((x - 1500) / 330) ** 2)) - 14 * math.sin(x / 90)
    far = land(vol, 'f2', 10)
    far += '<path class="w" d="M1420,190 L1452,176 L1478,186 L1500,170 L1524,186 L1552,178 L1590,196 L1560,214 L1532,202 L1502,222 L1476,204 L1448,216 Z"/>'
    far += '<g class="w" opacity="0.8"><ellipse cx="1520" cy="140" rx="26" ry="13"/><ellipse cx="1556" cy="118" rx="34" ry="16"/><ellipse cx="1606" cy="96" rx="44" ry="18"/></g>'
    far += land(hills(72, 400, 60, (1, 2, 3)), 'f3') + g(500, -130, 1.5, cloud(16)) + g(2150, -100, 1.2, cloud(17)) + g(900, 0, 1, birds(18))
    hm = hills(73, 486, 14, (1, 2, 3))
    mid = land(hm, 'f4', 14) + band(540, 'f4')
    c1, w1 = colonial(74, 8); c2, w2 = colonial(75, 7); c3, w3 = colonial(76, 6)
    mid += g(60, 542, 1.1, c1) + g(60 + w1 * 1.1 + 60, 542, 1.3, clocktower()) + g(930, 542, 1.2, church()) + g(1140, 542, 1.1, c2)
    mid += g(1140 + w2 * 1.1 + 40, 542, 1.0, arches()) + g(1140 + w2 * 1.1 + 40 + 9 * 46 + 30, 542, 1.1, c3)
    gn = hills(77, 572, 8, (1, 3, 4))
    near = land(gn, 'f6', 16)
    near += ''.join(g(x, gn(x) + 2, 1.2, lamp('f6', 80)) for x in (260, 760, 1320, 1820, 2300))
    near += g(520, gn(520) + 3, 1.3, saman('f6')) + g(1560, gn(1560) + 3, 1.45, saman('f6')) + g(2080, gn(2080) + 3, 1.1, saman('f6'))
    near += scatter(78, gn, lambda r: bush('f6', r.uniform(36, 60), r.uniform(18, 28), r), 8)
    return [far, mid, near]


SCENES = {'cali': cali(), 'calima': calima(), 'eje': eje(), 'pacifico': pacifico(), 'popayan': popayan()}
out = '// Generado por tools/scenes.py. No editar a mano.\nexport const TILE = [%d, %d];\nexport const SCENES = %s;\n' % (TW, TH, json.dumps(SCENES, ensure_ascii=False))
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'scenes.js'), 'w').write(out)
print({k: [len(l) // 1024 for l in v] for k, v in SCENES.items()}, 'KB total', len(out) // 1024)
