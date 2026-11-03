# Finishes the Cycles layers: dims the fair painting and paints the night scene around the theatre.
# Everything is baked into back.png and front.png, so it costs nothing at run time.
# Usage: python post_stage.py <dir with raw back.png, front.png, 3891.png> <outdir>
# Needs numpy, pillow, opencv-python-headless, scipy. Run it again after render_layers.py.
import sys, random, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

src, out = sys.argv[1], sys.argv[2]
PAINTING_OPACITY = 0.30
NIGHT = np.array([16, 8, 10], np.float32)        # BGR, what the painting fades into
SCALE, OX, OY = 1.088, 1047.8, 757.3             # the painting's place in back.png, from template matching
K = 1.92                                         # layout below is in 2000 x 1125 units

back = cv2.imread(f'{src}/back.png', cv2.IMREAD_COLOR)
front = cv2.imread(f'{src}/front.png', cv2.IMREAD_UNCHANGED)
art = cv2.imread(f'{src}/3891.png', cv2.IMREAD_COLOR)
H, W = back.shape[:2]


def painting_mask() -> np.ndarray:
    """1 where back.png shows the painting, 0 on the arch, lanterns and rope."""
    warped = cv2.warpAffine(art, np.array([[SCALE, 0, OX], [0, SCALE, OY]], np.float32), (W, H), flags=cv2.INTER_CUBIC)
    roi = np.zeros((H, W), np.uint8)
    roi[1250:1650, 1400:2450] = 255
    grey = lambda im: cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 1.5).astype(np.float32)
    N = np.array([[1, 0, 0], [0, 1, 0]], np.float32)
    _, N = cv2.findTransformECC(grey(warped), grey(back), N, cv2.MOTION_AFFINE,
                                (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), roi, 5)
    warped = cv2.warpAffine(warped, N, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP)

    # The render tints and tone-maps the painting: learn that as one curve per channel
    pred = np.zeros_like(back, np.float32)
    for c in range(3):
        a = warped[1000:1650, 1400:2450, c].ravel()
        b = back[1000:1650, 1400:2450, c].ravel().astype(np.float32)
        lut = np.array([np.median(b[a == v]) if (a == v).sum() > 20 else np.nan for v in range(256)])
        ok = ~np.isnan(lut)
        pred[..., c] = np.interp(np.arange(256), np.arange(256)[ok], lut[ok])[warped[..., c]]
    err = np.abs(cv2.GaussianBlur(pred, (0, 0), 2) - cv2.GaussianBlur(back.astype(np.float32), (0, 0), 2)).max(axis=2)

    # Painting errors are thin lines along its edges; the set pieces are solid blobs
    disk = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19))
    solid = cv2.morphologyEx((err > 35).astype(np.uint8), cv2.MORPH_OPEN, disk) > 0

    # Crop offset of the hand-measured shapes below
    cx, cy = 1200, 700
    box = np.zeros((H, W), bool)
    box[780:cy + 1004, cx + 128:cx + 1313] = True
    lab, _ = ndi.label(box & ~solid)
    main = lab == lab[1400, 1900]
    specks, count = ndi.label(box & ~main)
    sizes = ndi.sum(box & ~main, specks, range(1, count + 1))
    keep = main.copy()
    for i, s in enumerate(sizes):
        if s < 700:
            keep[specks == i + 1] = True

    # Whole lantern strings, whose thin tips the blob test misses
    lanterns = np.zeros((H, W), np.uint8)
    for x, top in [(422, 165), (608, 140), (830, 140), (1017, 165), (1168, 232), (270, 232), (165, 328), (1273, 328)]:
        for dy, rx, ry in [(28, 19, 27), (68, 13, 17), (96, 14, 17)]:
            cv2.ellipse(lanterns, (cx + x, cy + top + dy), (rx, ry), 0, 0, 360, 1, -1)

    # The big wheel's bright spokes read as solid near the right of the arch, so trust the arch's measured edge there
    wheel = np.zeros((H, W), np.uint8)
    pts = np.array([(1000, 170), (1055, 205), (1125, 212), (1205, 270), (1270, 345), (1300, 410), (1313, 440), (1313, 500), (1000, 500)]) + (cx, cy)
    cv2.fillPoly(wheel, [pts.astype(np.int32)], 1)
    cv2.ellipse(wheel, (cx + 1248, cy + 358), (38, 20), 35, 0, 360, 0, -1)
    keep |= wheel > 0
    # The sand runs on under the lumpy edge of the cushions, which are much greyer
    band = np.zeros((H, W), bool)
    band[cy + 985:cy + 1022, cx + 128:cx + 1313] = True
    keep |= band & (back[..., 2].astype(int) - back[..., 0].astype(int) > 45)
    keep &= lanterns == 0

    # The scrap of sky above the left rope
    patch = np.zeros((H, W), np.uint8)
    pts = np.array([(150, 360), (190, 285), (255, 235), (300, 215), (290, 232), (165, 382)]) + (cx, cy)
    cv2.fillPoly(patch, [pts.astype(np.int32)], 1)
    keep |= (patch > 0) & (back[..., 0].astype(int) > back[..., 2].astype(int) + 8) & (back.max(axis=2) < 110)

    keep = cv2.morphologyEx(keep.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    return cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 1.5)


# ---------- drawing, in 2000 x 1125 units at twice the final size ----------

SS = 2


class Layer:
    def __init__(self) -> None:
        self.im = Image.new('RGBA', (W * SS, H * SS), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def p(self, x: float, y: float) -> tuple[float, float]:
        return (x * K * SS, y * K * SS)

    def poly(self, pts, fill) -> None:
        self.d.polygon([self.p(x, y) for x, y in pts], fill=fill)

    def oval(self, x, y, rx, ry, fill) -> None:
        self.d.ellipse([self.p(x - rx, y - ry), self.p(x + rx, y + ry)], fill=fill)

    def line(self, pts, fill, width) -> None:
        self.d.line([self.p(x, y) for x, y in pts], fill=fill, width=max(1, round(width * K * SS)), joint='curve')

    def final(self) -> np.ndarray:
        return np.array(self.im.resize((W, H), Image.LANCZOS)).astype(np.float32)


def shade(c, f):
    return tuple(min(255, round(v * f)) for v in c[:3]) + tuple(c[3:])


def tent(L, G, x, base, w, h, c):
    """A striped mela tent, lit from inside."""
    wall = base - h * .5
    L.poly([(x - w / 2, wall), (x + w / 2, wall), (x + w / 2, base), (x - w / 2, base)], (214, 150, 74, 255))
    L.poly([(x - w * .16, wall), (x + w * .16, wall), (x + w * .16, base), (x - w * .16, base)], (252, 206, 120, 255))
    n = 6
    for i in range(n):
        a, b = -.62 + 1.24 * i / n, -.62 + 1.24 * (i + 1) / n
        L.poly([(x, base - h), (x + a * w, wall), (x + b * w, wall)], shade(c, 1.0) + (255,) if i % 2 else (232, 208, 164, 255))
    L.line([(x, base - h), (x, base - h - h * .12)], (60, 40, 30, 255), 1.2)
    L.poly([(x, base - h - h * .12), (x + w * .13, base - h - h * .07), (x, base - h - h * .03)], (214, 60, 50, 255))
    G.oval(x, base - h * .3, w * .85, h * .6, (255, 150, 60, 150))


def tree(L, x, base, h, c=(16, 14, 16, 255)):
    """A khejri, the thorny tree of the Thar: forked trunk, flat crown."""
    L.poly([(x - h * .035, base), (x + h * .035, base), (x + h * .02, base - h * .5), (x - h * .02, base - h * .5)], c)
    L.line([(x, base - h * .45), (x - h * .22, base - h * .72)], c, h * .025)
    L.line([(x, base - h * .45), (x + h * .24, base - h * .75)], c, h * .025)
    r = random.Random(int(x))
    for _ in range(26):
        L.oval(x + r.uniform(-.42, .42) * h, base - h * r.uniform(.68, .98), h * r.uniform(.05, .11), h * r.uniform(.03, .06), c)


def camel(L, x, base, h, d, c=(0, 0, 0, 255)):
    """Black camel silhouette against the night. d = +1 faces right."""
    X = lambda v: x + d * v * h
    Y = lambda v: base - v * h
    L.poly([(X(-.4), Y(.55)), (X(-.3), Y(.74)), (X(-.13), Y(.78)), (X(-.03), Y(1.0)), (X(.12), Y(.76)), (X(.32), Y(.72)),
            (X(.42), Y(.6)), (X(.5), Y(.95)), (X(.6), Y(1.1)), (X(.84), Y(1.06)), (X(.83), Y(.98)), (X(.62), Y(.96)), (X(.56), Y(.56)), (X(.36), Y(.42)), (X(-.34), Y(.42))], c)
    for a in (-.32, -.2, .22, .34):
        L.line([(X(a), Y(.5)), (X(a + .02), Y(.03))], c, h * .035)


def fort(L, G, x, base, w, h, r):
    """A hill fort on the horizon, a few windows still lit."""
    wallc = (24, 18, 26, 255)
    L.poly([(x - w * .62, base), (x - w * .42, base - h * .32), (x - w * .12, base - h * .42), (x + w * .3, base - h * .36), (x + w * .62, base)], (20, 14, 22, 255))
    n = 7
    for i in range(n):
        a = x - w * .42 + w * .84 * i / (n - 1)
        tw = w * .09
        th = h * (.62 + .3 * math.sin(i * 1.9) ** 2)
        L.poly([(a - tw, base - h * .3), (a - tw, base - th), (a + tw, base - th), (a + tw, base - h * .3)], wallc)
        L.oval(a, base - th, tw * .95, tw * .85, wallc)
        L.line([(a, base - th - tw * .7), (a, base - th - tw * 1.5)], wallc, .8)
        for _ in range(2):
            wx, wy = a + r.uniform(-.55, .55) * tw, base - r.uniform(.36, .92) * th
            if wy > base - th + 3:
                L.oval(wx, wy, 1.3, 1.8, (255, 190, 90, 255))
                G.oval(wx, wy, 7, 7, (255, 150, 60, 70))
    L.poly([(x - w * .5, base - h * .36), (x + w * .5, base - h * .36), (x + w * .5, base - h * .22), (x - w * .5, base - h * .22)], wallc)


def lights(L, G, a, b, sag, n, r):
    """A string of fair lights between two points."""
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t)))
    L.line(pts, (20, 14, 14, 255), .7)
    for x, y in pts[1:-1]:
        L.oval(x, y + 2, 1.9, 2.2, r.choice([(255, 214, 120, 255), (255, 170, 90, 255), (255, 240, 190, 255)]))
        G.oval(x, y + 2, 8, 8, (255, 170, 70, 80))


def sky_lantern(L, G, x, y, s):
    L.poly([(x - s * .55, y - s), (x + s * .55, y - s), (x + s * .36, y + s * .7), (x - s * .36, y + s * .7)], (252, 170, 80, 255))
    L.poly([(x - s * .2, y - s), (x + s * .2, y - s), (x + s * .13, y + s * .7), (x - s * .13, y + s * .7)], (255, 226, 150, 255))
    G.oval(x, y, s * 1.3, s * 1.3, (255, 140, 50, 90))


def kite(L, x, y, s, c, r):
    L.poly([(x, y - s), (x + s * .75, y), (x, y + s), (x - s * .75, y)], c + (255,))
    L.poly([(x, y - s), (x + s * .75, y), (x, y)], shade(c, 1.25) + (255,))
    pts = [(x, y + s)]
    for i in range(1, 7):
        pts.append((x + math.sin(i * .9) * s * .3, y + s + i * s * .34))
    L.line(pts, (150, 130, 110, 255), .5)


# ---------- the far scene, in back.png behind the theatre ----------

r = random.Random(1857)
far, glow = Layer(), Layer()

for x, y, s in [(70, 92, 13), (150, 52, 9), (1880, 74, 13), (1955, 138, 9), (1815, 34, 7), (46, 160, 7)]:
    sky_lantern(far, glow, x, y, s)
kite(far, 190, 118, 15, (190, 50, 70), r)
kite(far, 1925, 40, 13, (226, 160, 40), r)

fort(far, glow, 1840, 935, 300, 200, r)
fort(far, glow, 110, 960, 210, 110, r)
tree(far, 1985, 950, 190)
tree(far, 1705, 955, 120)
tree(far, 22, 985, 150)
tree(far, 285, 985, 100)
tent(far, glow, 1785, 955, 94, 92, (176, 50, 60))
tent(far, glow, 1905, 948, 112, 108, (190, 120, 40))
tent(far, glow, 68, 985, 84, 76, (150, 50, 90))
tent(far, glow, 215, 985, 92, 82, (60, 110, 110))
# A caravan on the crest of the sand, facing the theatre
camel(far, 1782, 954, 92, -1)
camel(far, 1958, 936, 108, -1)
camel(far, 168, 984, 100, 1)
camel(far, 38, 972, 84, 1)
lights(far, glow, (1690, 800), (1840, 815), 18, 13, r)
lights(far, glow, (1840, 815), (2000, 790), 20, 13, r)
lights(far, glow, (0, 880), (150, 892), 12, 12, r)
lights(far, glow, (150, 892), (312, 870), 14, 13, r)

# Stars and a night sky, kept off the ground by "lighten" below
sky = np.zeros((H, W, 3), np.float32)
ramp = np.clip(np.arange(H) / (H * .78), 0, 1)[:, None]
sky[..., 0] = 34 * (1 - ramp) + 40 * ramp
sky[..., 1] = 12 * (1 - ramp) + 16 * ramp
sky[..., 2] = 10 * (1 - ramp) + 34 * ramp
fade = np.clip((H * .86 - np.arange(H)) / (H * .1), 0, 1)[:, None, None]
sky *= fade
rs = np.random.default_rng(7)
stars = np.zeros((H, W), np.float32)
for _ in range(1500):
    sx, sy = int(rs.uniform(0, W)), int(rs.uniform(0, H * .72))
    cv2.circle(stars, (sx, sy), int(rs.choice([1, 1, 1, 2])), float(rs.uniform(50, 215)), -1, cv2.LINE_AA)
sky += stars[..., None] * np.array([.95, .95, 1.0], np.float32)[None, None]

# ---------- compose ----------

m = painting_mask()[..., None]
b = back.astype(np.float32)
dimmed = b * PAINTING_OPACITY + NIGHT * (1 - PAINTING_OPACITY)
b = b * (1 - m) + dimmed * m

# Only outside the theatre: never inside the arch opening, never where front.png covers the set
outside = 1 - front[..., 3].astype(np.float32) / 255
outside[int(350 * K):, int(565 * K):int(1435 * K)] = 0
outside = outside[..., None]
b = b * (1 - outside) + np.maximum(b, sky) * outside

fl, gl = far.final(), glow.final()
gmask = gl[..., 3:] / 255
gl_blur = cv2.GaussianBlur(gl[..., :3][..., ::-1] * gmask, (0, 0), 22)
b += gl_blur * outside * .5  # Reduced from .9 to .5 to darken the glow
fa = fl[..., 3:] / 255 * outside
# Dusk light: the far scene sits back in the dark, much dimmer
b = b * (1 - fa) + fl[..., :3][..., ::-1] * .35 * fa  # Reduced from .62 to .35
cv2.imwrite(f'{out}/back.png', np.clip(b, 0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 9])

# The front layer is kept as-is: raw original, with only the holdout at the puppet line
res = front.copy()
cv2.imwrite(f'{out}/front.png', res, [cv2.IMWRITE_PNG_COMPRESSION, 9])
print('done')
