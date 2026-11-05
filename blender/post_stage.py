# Finishes the Cycles layers: dims the fair painting and paints the night scene around the theatre.
# Everything is baked into back.png and front.png, so it costs nothing at run time.
# Usage: python post_stage.py <dir with raw back.png, front.png, 3891.png> <outdir> <keep dir with the old baked back.png, front.png>
# Needs numpy, pillow, opencv-python-headless, scipy. Run it again after render_layers.py.
import sys, random, math, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

src, out, keep = sys.argv[1], sys.argv[2], sys.argv[3]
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
# The forts, trees, tents, camels and light strings are real 3D objects in the render now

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

# Dim the upper side props (tents, camels, shelf pots). Runs before the sky, so empty sky (black) is untouched
SIDE_DARK = 0.15                                         # how bright the lower side props stay (camels, shelf pots)
SIDE_TOP_DARK = 0.5                                      # how bright the tents stay, so their tops and lights show
SIDE_SPLIT = (975, 1085)                                 # rows where the tents' brightness fades into the camels' dark
SIDE_BOXES = [(0, 560, 300, 1500), (3100, W, 300, 1700)]  # x0, x1, y0, y1 in 3840 x 2160, soft-edged


def side_shade(img: np.ndarray, protect=1.0) -> np.ndarray:
    d = np.zeros((H, W), np.float32)
    for x0, x1, y0, y1 in SIDE_BOXES:
        d[y0:y1, x0:x1] = 1
    d = cv2.GaussianBlur(d, (0, 0), 90) * protect
    luma = img[..., 0] * .114 + img[..., 1] * .587 + img[..., 2] * .299
    lamp = np.clip((luma - 190) / 55, 0, 1)                # bulbs and lantern glass stay bright
    s = np.clip((SIDE_SPLIT[1] - np.arange(H, dtype=np.float32)) / (SIDE_SPLIT[1] - SIDE_SPLIT[0]), 0, 1)
    dark = (SIDE_DARK + (SIDE_TOP_DARK - SIDE_DARK) * s * s * (3 - 2 * s))[:, None]
    return img * (1 - d * (1 - dark) * (1 - lamp))[..., None]


b = side_shade(b)

# Only outside the theatre: never inside the arch opening, never where front.png covers the set
outside = 1 - front[..., 3].astype(np.float32) / 255
outside[int(350 * K):, int(565 * K):int(1435 * K)] = 0
# Only on empty night (the render's world is pure black), so no stars land on the 3D side objects
empty = (back.max(axis=2) <= 2).astype(np.float32)
outside *= cv2.GaussianBlur(empty, (0, 0), 1.5)
outside = outside[..., None]
b = b * (1 - outside) + np.maximum(b, sky) * outside

fl, gl = far.final(), glow.final()
gmask = gl[..., 3:] / 255
gl_blur = cv2.GaussianBlur(gl[..., :3][..., ::-1] * gmask, (0, 0), 22)
b += gl_blur * outside * .5  # Reduced from .9 to .5 to darken the glow
fa = fl[..., 3:] / 255 * outside
# Dusk light: the far scene sits back in the dark, much dimmer
b = b * (1 - fa) + fl[..., :3][..., ::-1] * .35 * fa  # Reduced from .62 to .35

# ---------- paste the old centre back, so the theatre stays pixel for pixel ----------

keep_back = cv2.imread(f'{keep}/back.png', cv2.IMREAD_COLOR).astype(np.float32)
keep_front = cv2.imread(f'{keep}/front.png', cv2.IMREAD_UNCHANGED)
PANEL = (1018, 2822, 1918)   # puppet canvas x0, x1, y1 (puppetPanel in src/config.ts): always fully old
FOOT = 1680                  # below this row the front alpha also holds sand, so the curtains' last width is used


def centre_mask() -> np.ndarray:
    """1 on the theatre, 0 on the sides, feathered only at the theatre's outline."""
    a = keep_front[..., 3] > 0
    hard = np.zeros((H, W), np.uint8)
    lo = hi = None
    for y in range(H):
        xs = np.where(a[y])[0] if y < FOOT else ()
        if len(xs):
            lo, hi = xs.min(), xs.max()
        if lo is not None and (y >= FOOT or len(xs)):
            hard[y, lo:hi + 1] = 1
    # New 3D objects standing in front of the theatre's edge (the sign, a cart wheel) win over the old pixels
    diff = np.abs(keep_front.astype(int) - front.astype(int)).max(axis=2) > 24
    diff = cv2.morphologyEx(diff.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    diff = cv2.dilate(diff, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    diff[:PANEL[2], PANEL[0]:PANEL[1]] = 0
    hard &= 1 - diff
    hard[:PANEL[2], PANEL[0]:PANEL[1]] = 1
    disk = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    soft = cv2.GaussianBlur(cv2.erode(hard, disk(25)).astype(np.float32), (0, 0), 6)
    soft[cv2.erode(hard, disk(61)) > 0] = 1
    soft[:PANEL[2], PANEL[0]:PANEL[1]] = 1
    return soft


# ---------- the side lights: lit lantern panes and a warm glow round every light ----------

PANES = [(493, 535, 612, 686), (550, 576, 614, 690), (3264, 3291, 612, 686), (3304, 3349, 612, 686)]  # x0, x1, y0, y1
BULBS = [(5, 866), (243, 866), (117, 934), (365, 934), (506, 938), (542, 876), (578, 944),
         (3287, 904), (3343, 894), (3368, 892), (3431, 885), (3505, 876), (3401, 948), (3465, 944),
         (3546, 938), (3318, 958), (3256, 963), (3691, 934), (3814, 866)]
LANTERNS = [(530, 650), (3310, 650)]
GLOW_COLOUR = np.array([70, 158, 255], np.float32) / 255   # BGR


def light_up(img: np.ndarray, where=1.0) -> np.ndarray:
    """Lights the panes, then adds the glow. where = 0 keeps a pixel as it is."""
    img = img.copy()
    for x0, x1, y0, y1 in PANES:
        pane = img[y0:y1, x0:x1]
        warm = (pane[..., 2] - pane[..., 0] >= 6)[..., None]
        v = 1 - np.abs((np.arange(y0, y1, dtype=np.float32) - (y0 + y1) / 2) / ((y1 - y0) / 2))
        lit = np.stack([40 + 70 * v, 125 + 85 * v, 235 + 20 * v], axis=1)[:, None, :]
        img[y0:y1, x0:x1] = pane * (1 - warm * .7) + lit * warm * .7
    yy, xx = np.mgrid[:H, :W].astype(np.float32)
    g = np.zeros((H, W), np.float32)
    for lights, s1, a1, s2, a2 in ((BULBS, 9, .55, 42, .075), (LANTERNS, 48, .3, 135, .09)):
        for cx, cy in lights:
            dd = (xx - cx) ** 2 + (yy - cy) ** 2
            g += a1 * np.exp(-dd / (2 * s1 * s1)) + a2 * np.exp(-dd / (2 * s2 * s2))
    q = np.clip(g, 0, 1)[..., None] * where
    return img + (255 - img) * q * GLOW_COLOUR


cm = centre_mask()
np.save(f'{out}/centre_mask.npy', cm)
b = keep_back * cm[..., None] + b * (1 - cm[..., None])
b = light_up(b)
cv2.imwrite(f'{out}/back.png', np.clip(np.rint(b), 0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 9])

# The front layer is the raw render (holdout at the puppet line), with the old centre pasted back
theatre = cv2.dilate((keep_front[..., 3] > 0).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
shaded = front.astype(np.float32)
shaded[..., :3] = side_shade(shaded[..., :3], 1 - cv2.GaussianBlur(theatre.astype(np.float32), (0, 0), 2))
res = keep_front.astype(np.float32) * cm[..., None] + shaded * (1 - cm[..., None])
# The glow falls on side objects in this layer, never on the theatre itself
res[..., :3] = light_up(res[..., :3], (keep_front[..., 3:] == 0).astype(np.float32))
cv2.imwrite(f'{out}/front.png', np.clip(np.rint(res), 0, 255).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 9])
print('done')
