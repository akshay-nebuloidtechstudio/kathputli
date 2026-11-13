// Textures painted in code for the 3D puppets. Faces use the pixel space of the reference art.

const TAU = Math.PI * 2;
// Colours from the "Kathputli Models – Complete Blueprint" colour guide
// Jewellery and borders
const GOLD = '#d4af37';
const GOLD_DARK = '#a8741a';
// Gold / yellow cloth trim
export const GOLD_YELLOW = '#ffc21a';
export const GREEN = '#138b4e';
export const TEAL = '#0e7c86';
export const ORANGE = '#f57c00';
const KOHL = '#000000';
// The blueprint's cream / ivory face. The arm and hand art is recoloured to it at load time (recolourSkin, paintManHand)
const SKIN = '#ffedcc';
const SKIN_EDGE = '#d9b48a';
const LIPS = '#d71920';
const SINDOOR = '#d71920';
const HAIR = '#000000';
const PEARL = '#fff7e6';
// Base red: his kurta, turban band, skirt
export const MAN_VEST = '#d71920';
// Pink / magenta: her choli and ghagra; the deeper magenta is her veil
export const LADY_PINK = '#d81b60';
export const VEIL_MAGENTA = '#c2165b';

type Ctx = CanvasRenderingContext2D;

function makeCanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!];
}

function disc(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

/* ---------- Faces ---------- */

// The area of the reference art a face texture covers
export interface FaceArea { canvas: HTMLCanvasElement; left: number; top: number; size: number; }

function faceCanvas(left: number, top: number, size: number): [FaceArea, Ctx] {
  const scale = 4;
  const [canvas, ctx] = makeCanvas(size * scale, size * scale);
  ctx.scale(scale, scale);
  ctx.translate(-left, -top);
  return [{ canvas, left, top, size }, ctx];
}

function eye(ctx: Ctx, x: number, y: number, side: number, hw: number, brow: number): void {
  ctx.lineCap = 'round';
  ctx.strokeStyle = KOHL;

  ctx.beginPath();
  ctx.moveTo(x + side * hw, y);
  ctx.lineTo(x + side * (hw + 24), y - 11);
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - hw, y);
  ctx.quadraticCurveTo(x, y - 36, x + hw, y);
  ctx.quadraticCurveTo(x, y + 28, x - hw, y);
  ctx.fillStyle = '#fffaf0';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.stroke();

  disc(ctx, x, y - 1, 16, 16, '#2b1a12');
  disc(ctx, x, y - 1, 8, 8, KOHL);
  disc(ctx, x - 4, y - 6, 3.5, 3.5, '#ffffff');

  ctx.beginPath();
  ctx.moveTo(x - side * hw * 0.95, y - 31);
  ctx.quadraticCurveTo(x + side * hw * 0.15, y - 54, x + side * (hw + 8), y - 26);
  ctx.lineWidth = brow;
  ctx.stroke();
}

// A calm, open eye under a gently arched brow. The brow stays level and fairly thin, because a heavy one dropping to the nose looks angry.
function manEye(ctx: Ctx, x: number, y: number, side: number): void {
  const hw = 27;
  ctx.lineCap = 'round';
  ctx.strokeStyle = KOHL;

  ctx.beginPath();
  ctx.moveTo(x - hw, y + 2);
  ctx.quadraticCurveTo(x, y - 27, x + hw, y + 2);
  ctx.quadraticCurveTo(x, y + 19, x - hw, y + 2);
  ctx.fillStyle = '#fffaf0';
  ctx.fill();
  disc(ctx, x, y - 2, 10, 10, '#2b1a12');
  disc(ctx, x, y - 2, 5.5, 5.5, KOHL);
  disc(ctx, x - 3, y - 6, 2.6, 2.6, '#ffffff');
  ctx.lineWidth = 3.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x - side * (hw - 2), y - 26);
  ctx.quadraticCurveTo(x + side * 4, y - 38, x + side * (hw + 6), y - 26);
  ctx.lineWidth = 8;
  ctx.stroke();
}

function nose(ctx: Ctx, from: number, to: number): void {
  ctx.beginPath();
  ctx.moveTo(0, from);
  ctx.quadraticCurveTo(-9, to - 12, -3, to);
  ctx.quadraticCurveTo(5, to + 7, 11, to - 1);
  ctx.strokeStyle = '#9a5a2c';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function lips(ctx: Ctx, y: number, half: number, color = LIPS): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-half, y);
  ctx.quadraticCurveTo(-half * 0.45, y - half * 0.5, 0, y - half * 0.28);
  ctx.quadraticCurveTo(half * 0.45, y - half * 0.5, half, y);
  ctx.quadraticCurveTo(0, y + half * 0.7, -half, y);
  ctx.fill();
}

export function paintManFace(): FaceArea {
  const [area, ctx] = faceCanvas(-130, 150, 260);
  ctx.fillStyle = SKIN;
  ctx.fillRect(-130, 150, 260, 260);

  // Only thin sideburns show beside the eyes; the safa covers the rest of the hair.
  // Clean-shaven apart from the moustache, as in the blueprint (the beard made the face read as a dark mask).
  ctx.fillStyle = '#1c120e';
  ctx.beginPath();
  ctx.rect(-130, 150, 260, 135);
  ctx.moveTo(-96, 285);
  ctx.bezierCurveTo(-96, 165, 96, 165, 96, 285);
  ctx.closePath();
  ctx.fill('evenodd');

  // Soft shadow along the jaw, and the painted rosy cheeks of a wooden kathputli
  for (const side of [-1, 1]) {
    disc(ctx, side * 70, 345, 24, 38, 'rgba(96, 58, 34, 0.1)');
    disc(ctx, side * 74, 304, 17, 12, 'rgba(232, 90, 90, 0.3)');
  }

  ctx.beginPath();
  ctx.moveTo(0, 208);
  ctx.lineTo(0, 232);
  ctx.strokeStyle = SINDOOR;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.stroke();
  nose(ctx, 265, 318);
  lips(ctx, 352, 17);

  for (const side of [-1, 1]) {
    ctx.beginPath();
    // The blueprint's big black moustache: thick over the lip, sweeping out and curling up at the ends
    ctx.moveTo(0, 328);
    ctx.bezierCurveTo(side * 24, 318, side * 50, 346, side * 74, 326);
    ctx.quadraticCurveTo(side * 88, 308, side * 72, 298);
    ctx.strokeStyle = KOHL;
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.stroke();
    manEye(ctx, side * 50, 275, side);
  }
  return area;
}

export function paintLadyFace(): FaceArea {
  const [area, ctx] = faceCanvas(-130, 30, 260);
  ctx.fillStyle = SKIN;
  ctx.fillRect(-130, 30, 260, 260);

  ctx.fillStyle = HAIR;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 44);
    ctx.quadraticCurveTo(side * 38, 82, side * 92, 172);
    ctx.lineTo(side * 130, 172);
    ctx.lineTo(side * 130, 30);
    ctx.lineTo(0, 30);
    ctx.closePath();
    ctx.fill();
    disc(ctx, side * 66, 203, 25, 17, 'rgba(232, 90, 90, 0.3)');
    eye(ctx, side * 49, 157, side, 38, 6.5);
    ctx.fillStyle = HAIR;
  }

  disc(ctx, 0, 113, 7.5, 7.5, SINDOOR);
  nose(ctx, 160, 208);
  lips(ctx, 232, 27);
  return area;
}

/* ---------- Cloth ---------- */

export interface SkirtPaint {
  panels: number;
  colorA: string;
  colorB: string;
  seam: string;
  // The patterned band above the gold hem border
  band: string;
  mirrors: boolean;
  waistRadius: number;
  hemRadius: number;
  height: number;
}

// How the skirt widens from waist to hem: below 1 it bells out near the waist. skirtRadius() in puppet3d.ts uses it too.
export const SKIRT_CURVE = 0.8;

// The blueprint's embroidery colours, cycled across the motifs
const MOTIF_COLORS = [GOLD_YELLOW, GREEN, TEAL, ORANGE];

function mirror(ctx: Ctx, x: number, y: number, r: number, stretchX: number, stretchY: number): void {
  const ring = 8;
  for (let i = 0; i < ring; i++) {
    const a = (i * TAU) / ring;
    disc(ctx, x + Math.cos(a) * r * 1.5 * stretchX, y + Math.sin(a) * r * 1.5 * stretchY, r * 0.26 * stretchX, r * 0.26 * stretchY, GOLD_YELLOW);
  }
  disc(ctx, x, y, r * 1.2 * stretchX, r * 1.2 * stretchY, GOLD);
  disc(ctx, x, y, r * stretchX, r * stretchY, '#aeb9c2');
  disc(ctx, x - r * 0.25 * stretchX, y - r * 0.25 * stretchY, r * 0.4 * stretchX, r * 0.4 * stretchY, '#f2f6f8');
}

function diamond(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string): void {
  ctx.beginPath();
  ctx.moveTo(x, y - ry);
  ctx.lineTo(x + rx, y);
  ctx.lineTo(x, y + ry);
  ctx.lineTo(x - rx, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// One texture wraps once round the skirt. The middle of the width is the front, the top is the waist and the bottom the hem.
// From the waist down, as in the blueprint: a field of multicolour diamonds (and mirrors on hers), a gold line, a band of
// large gold and orange diamonds, a second gold line, a dotted stripe, and a broad gold border with scallops.
// Sizes are in stage units and stretched per row, because the cloth is much wider at the hem than at the waist.
export function paintSkirt(p: SkirtPaint): HTMLCanvasElement {
  const W = 2048;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);
  const radiusAt = (t: number): number => p.waistRadius + (p.hemRadius - p.waistRadius) * Math.pow(t, SKIRT_CURVE);
  const stretchY = H / p.height;
  const stretchXAt = (t: number): number => W / (TAU * radiusAt(t));
  // Draws at x, and again across the seam at the back when the shape would be cut off there
  const around = (x: number, half: number, draw: (x: number) => void): void => {
    draw(x);
    if (x - half < 0) draw(x + W);
    if (x + half > W) draw(x - W);
  };

  const panelW = W / p.panels;
  for (let k = 0; k < p.panels; k++) {
    ctx.fillStyle = k % 2 ? p.colorB : p.colorA;
    ctx.fillRect(k * panelW, 0, panelW + 1, H);
    ctx.fillStyle = p.seam;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(k * panelW - 1.5, 0, 3, H);
    ctx.globalAlpha = 1;
  }

  // The field: staggered rows of diamonds that grow towards the hem
  const cols = p.panels * 2;
  [0.09, 0.2, 0.31, 0.42, 0.53].forEach((t, row) => {
    const size = 5 + 9 * t;
    const sx = stretchXAt(t);
    for (let k = 0; k < cols; k++) {
      const x = ((k + 0.25 + (row % 2) / 2) / cols) * W;
      const y = t * H;
      around(x, size * 1.8 * sx, (at) => {
        if (p.mirrors && (k + row) % 2 === 0) {
          mirror(ctx, at, y, size * 0.6, sx, stretchY);
        } else {
          diamond(ctx, at, y, size * sx, size * 1.25 * stretchY, MOTIF_COLORS[(k + row) % MOTIF_COLORS.length]);
          diamond(ctx, at, y, size * 0.42 * sx, size * 0.52 * stretchY, p.colorA);
        }
      });
    }
  });

  const stripe = (from: number, to: number, fill: string): void => {
    ctx.fillStyle = fill;
    ctx.fillRect(0, from * H, W, (to - from) * H);
  };
  const goldLine = (from: number, to: number): void => {
    stripe(from, to, GOLD_YELLOW);
    ctx.fillStyle = GOLD_DARK;
    ctx.fillRect(0, from * H - 1.5, W, 3);
    ctx.fillRect(0, to * H - 1.5, W, 3);
  };

  // The band of large diamonds between two gold lines
  const BAND_TOP = 0.635;
  const BAND_END = 0.8;
  goldLine(0.6, BAND_TOP);
  stripe(BAND_TOP, BAND_END, p.band);
  const cellW = W / cols;
  const bandY = ((BAND_TOP + BAND_END) / 2) * H;
  const bandRy = ((BAND_END - BAND_TOP) / 2) * H * 0.86;
  for (let k = 0; k < cols; k++) {
    const x = (k + 0.5) * cellW;
    diamond(ctx, x, bandY, cellW * 0.46, bandRy, k % 2 ? ORANGE : GOLD_YELLOW);
    diamond(ctx, x, bandY, cellW * 0.22, bandRy * 0.48, p.colorA);
    disc(ctx, x, bandY, cellW * 0.07, bandRy * 0.15, GOLD_YELLOW);
  }
  goldLine(BAND_END, 0.835);

  // A dotted stripe of the base cloth, then the broad gold border with scallops hanging from its top edge
  const BORDER = 0.875;
  for (let k = 0; k < cols * 2; k++) disc(ctx, ((k + 0.5) / (cols * 2)) * W, 0.855 * H, cellW * 0.09, 0.011 * H, GOLD_YELLOW);
  stripe(BORDER, 1, GOLD_YELLOW);
  for (let k = 0; k < cols; k++) {
    const x = (k + 0.5) * cellW;
    ctx.beginPath();
    ctx.ellipse(x, BORDER * H, cellW * 0.4, 0.055 * H, 0, 0, Math.PI);
    ctx.fillStyle = p.colorA;
    ctx.fill();
    disc(ctx, x, (BORDER + 0.02) * H, cellW * 0.1, 0.012 * H, GOLD_YELLOW);
    disc(ctx, (k / cols) * W, 0.955 * H, cellW * 0.1, 0.014 * H, p.band);
  }
  ctx.fillStyle = GOLD_DARK;
  ctx.fillRect(0, BORDER * H - 2, W, 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, H - 14, W, 14);
  return canvas;
}

// The short flared hem of the jacket or choli below the belt (the peplum): the garment's colour, his with the jacket's
// gold print, and a gold border along the bottom.
export function paintPeplum(base: string, print: boolean): HTMLCanvasElement {
  const W = 1024;
  const H = 128;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, W, H);
  if (print) rosettePrint(ctx, W, 0, H * 0.7, 26, 2, 5, 6);
  ctx.fillStyle = GOLD_YELLOW;
  ctx.fillRect(0, H * 0.7, W, H * 0.3);
  ctx.fillStyle = GOLD_DARK;
  ctx.fillRect(0, H * 0.7 - 1.5, W, 3);
  for (let x = 10; x < W; x += 20) disc(ctx, x, H * 0.85, 4, 6, base);
  return canvas;
}

// Recolours the art's orange-tan skin to the blueprint's cream, pixel by pixel, each keeping its shade. Skin is told apart
// from the gold bangles and trim by its blue (skin b/r is 0.4 to 0.55, gold under 0.33) and from gold highlights by its
// green (g/r under 0.87). Outlines, cloth, nails and henna dots are left as they are.
function recolourSkin(ctx: Ctx, w: number, h: number): void {
  const image = ctx.getImageData(0, 0, w, h);
  const d = image.data;
  const skin = [parseInt(SKIN.slice(1, 3), 16), parseInt(SKIN.slice(3, 5), 16), parseInt(SKIN.slice(5, 7), 16)];
  const isSkin = (i: number): boolean => {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    return d[i + 3] > 0 && r > 170 && g > r * 0.68 && g < r * 0.87 && b > r * 0.36 && b < r * 0.64;
  };
  let sum = 0;
  let count = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (isSkin(i)) {
      sum += d[i];
      count++;
    }
  }
  const usual = count > 0 ? sum / count : 255;
  for (let i = 0; i < d.length; i += 4) {
    if (!isSkin(i)) continue;
    const shade = Math.max(0.8, Math.min(1.05, d[i] / usual));
    d[i] = Math.min(255, skin[0] * shade);
    d[i + 1] = Math.min(255, skin[1] * shade);
    d[i + 2] = Math.min(255, skin[2] * shade);
  }
  ctx.putImageData(image, 0, 0);
}

// Her arms and hands (the art is drawn on a square canvas) and her torso art, with the skin made cream like her face
export function paintLadyLimb(ctx: Ctx, size: number): void {
  recolourSkin(ctx, size, size);
}

export function paintLadyTorso(ctx: Ctx, w: number, h: number): void {
  recolourSkin(ctx, w, h);
}

// The kurta's rosette print, one routine for the torso and sleeves. rx and ry are the rosette's size in canvas pixels, set per texture so it looks the same size on the body.
// Gold rosettes on a faint gold diamond lattice, like the blueprint's gold-on-red jacket print. Columns -1 and cols are drawn too,
// so a texture that wraps round has no half-pattern at its seam.
function rosettePrint(ctx: Ctx, w: number, top: number, span: number, cols: number, rows: number, rx: number, ry: number): void {
  const cellW = w / cols;
  const cellH = span / rows;
  ctx.strokeStyle = 'rgba(255, 194, 26, 0.35)';
  ctx.lineWidth = Math.max(rx * 0.22, 1);
  ctx.beginPath();
  for (let row = 0; row < rows; row++) {
    for (let col = -1; col <= cols; col++) {
      const x = (col + 0.5 + (row % 2) / 2) * cellW;
      const y = top + (row + 0.5) * cellH;
      ctx.moveTo(x, y - cellH);
      ctx.lineTo(x + cellW / 2, y);
      ctx.lineTo(x, y + cellH);
      ctx.lineTo(x - cellW / 2, y);
      ctx.closePath();
    }
  }
  ctx.stroke();

  ctx.fillStyle = GOLD_YELLOW;
  const dotW = rx * 0.44;
  const dotH = ry * 0.44;
  for (let row = 0; row < rows; row++) {
    for (let col = -1; col <= cols; col++) {
      const x = ((col + 0.5 + (row % 2) / 2) / cols) * w;
      const y = top + span * ((row + 0.5) / rows);
      for (let i = 0; i < 8; i++) {
        const angle = (i * TAU) / 8;
        ctx.fillRect(x + Math.cos(angle) * rx - dotW / 2, y + Math.sin(angle) * ry - dotH / 2, dotW, dotH);
      }
    }
  }
}

// Paints over his torso art, inside its outline: the blueprint's red jacket with a gold all-over print, no sash. Hides the art's pearl necklace.
export function paintManVest(ctx: Ctx, w: number, h: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = MAN_VEST;
  ctx.fillRect(0, 0, w, h);
  rosettePrint(ctx, w, 0, h, 8, 10, w * 0.018, h * 0.016);
  ctx.restore();
}

// The front of his jacket only: a gold-trimmed placket down from the collar with gold buttons, as in the blueprint
export function paintManPlacket(ctx: Ctx, w: number, h: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const x = w * 0.493;
  const half = w * 0.022;
  const length = h * 0.4;
  ctx.fillStyle = MAN_VEST;
  ctx.fillRect(x - half, 0, half * 2, length);
  ctx.fillStyle = GOLD_YELLOW;
  ctx.fillRect(x - half - 2, 0, 4, length);
  ctx.fillRect(x + half - 2, 0, 4, length);
  ctx.fillRect(x - half - 2, length - 2, half * 2 + 4, 4);
  for (let i = 0; i < 3; i++) {
    const y = length * (0.25 + i * 0.25);
    disc(ctx, x, y, w * 0.013, w * 0.011, GOLD_DARK);
    disc(ctx, x, y, w * 0.009, w * 0.0075, GOLD);
  }
  ctx.restore();
}

// His upper arm: a red sleeve matching the kurta's print. It carries on past the elbow, so the gold hem is on the forearm. Hides the art's sprigs and bangle.
export function paintManSleeve(ctx: Ctx, size: number, top: number, length: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = MAN_VEST;
  ctx.fillRect(0, 0, size, size);
  rosettePrint(ctx, size, top, length, 6, 7, size * 0.03, length * 0.025);
  ctx.restore();
}

// Where the gathered cuff starts on the forearm, as a share of its length. It runs on over the wrist and onto the top of the hand.
const FOREARM_CUFF = 0.84;
// Where the hand art's gold bangles end, as a share of the hand's length from the wrist. That part becomes the end of his cuff.
const HAND_CUFF = 0.27;

// The gathered cuff, from y `from` to `to`: a gold band in small pleats (the blueprint's gold sleeve trim), with a darker gold seam along its `seamAt` edge
function gatheredCuff(ctx: Ctx, size: number, from: number, to: number, seamAt: number, seam: number): void {
  ctx.fillStyle = GOLD_YELLOW;
  ctx.fillRect(0, from, size, to - from);
  ctx.fillStyle = 'rgba(255, 245, 200, 0.35)';
  for (let x = 0; x < size; x += size * 0.035) ctx.fillRect(x, from, size * 0.012, to - from);
  ctx.fillStyle = GOLD_DARK;
  ctx.fillRect(0, seamAt - seam / 2, size, seam);
}

// His forearm: the long kurta sleeve runs down to a gathered cuff at the wrist, as in the blueprint.
// The cuff carries on past the wrist (under the top of the hand), so no skin shows between sleeve and hand.
export function paintManForearm(ctx: Ctx, size: number, top: number, length: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const cuffTop = top + length * FOREARM_CUFF;
  ctx.fillStyle = MAN_VEST;
  ctx.fillRect(0, 0, size, cuffTop);
  rosettePrint(ctx, size, top, cuffTop - top, 5, 6, size * 0.03, length * 0.025);
  gatheredCuff(ctx, size, cuffTop, size, cuffTop, length * 0.03);
  ctx.restore();
}

// His hand, in the same skin colour as his face. The art's own shading, dark outline and red nails stay; its more orange
// skin is recoloured, keeping each pixel's brightness relative to the art's usual skin. The art's gold bangles are
// wider than the wrist, so their place is painted as the end of his cuff.
export function paintManHand(ctx: Ctx, size: number, top: number, length: number): void {
  const cuffEnd = Math.min(Math.round(top + length * HAND_CUFF), size);
  const image = ctx.getImageData(0, 0, size, size);
  const d = image.data;
  const skin = [parseInt(SKIN.slice(1, 3), 16), parseInt(SKIN.slice(3, 5), 16), parseInt(SKIN.slice(5, 7), 16)];
  const brightness = (i: number): number => (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
  // Nails are red, the outline is dark; both are left as they are
  const isSkin = (i: number): boolean => d[i + 3] > 0 && brightness(i) >= 0.3 && !(d[i + 1] < d[i] * 0.5 && d[i + 2] < d[i] * 0.5);

  let sum = 0;
  let count = 0;
  for (let i = cuffEnd * size * 4; i < d.length; i += 4) {
    if (d[i + 3] > 128 && isSkin(i)) {
      sum += brightness(i);
      count++;
    }
  }
  const usual = count > 0 ? sum / count : 1;
  for (let i = cuffEnd * size * 4; i < d.length; i += 4) {
    if (!isSkin(i)) continue;
    const shade = Math.max(0.75, Math.min(1.1, brightness(i) / usual));
    d[i] = Math.min(255, skin[0] * shade);
    d[i + 1] = Math.min(255, skin[1] * shade);
    d[i + 2] = Math.min(255, skin[2] * shade);
  }
  ctx.putImageData(image, 0, 0);

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  gatheredCuff(ctx, size, 0, cuffEnd, cuffEnd, length * 0.025);
  ctx.restore();
}

// A waistband that wraps the waist: gold edges and gold leaves on the costume's base colour (his red, her pink)
// His kurta, as in the reference: red cloth with staggered rows of multicolour diamonds (gold, green, teal, orange) that
// grow a little towards the hem, then a gold line, a band of teal with gold and orange diamonds, and a gold border at the hem.
// The texture wraps all the way round, the top of the canvas is the waist and the bottom the hem.
// beltTop and beltBottom are where the belt sits on the canvas, as shares of its height from the top (the jacket's hem).
export function paintKurtaCloth(belt: string, beltTop: number, beltBottom: number): HTMLCanvasElement {
  const W = 1024;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = MAN_VEST;
  ctx.fillRect(0, 0, W, H);

  const cols = 24;
  const cellW = W / cols;
  // The field starts under the belt
  for (let row = 0; row < 6; row++) {
    const y = (0.31 + row * 0.085) * H;
    const rx = cellW * (0.36 + row * 0.02);
    const ry = H * (0.034 + row * 0.002);
    for (let k = 0; k < cols; k++) {
      const x = (k + 0.5 + (row % 2) / 2) * cellW;
      diamond(ctx, x, y, rx, ry, MOTIF_COLORS[(k + row) % MOTIF_COLORS.length]);
      diamond(ctx, x, y, rx * 0.42, ry * 0.5, MAN_VEST);
    }
  }

  // Gold line, then the band of teal with large gold and orange diamonds
  ctx.fillStyle = GOLD_YELLOW;
  ctx.fillRect(0, 0.8 * H, W, 10);
  ctx.fillStyle = TEAL;
  ctx.fillRect(0, 0.8 * H + 10, W, 0.1 * H);
  for (let k = 0; k < cols; k++) {
    const x = (k + 0.5) * cellW;
    diamond(ctx, x, 0.85 * H, cellW * 0.46, 0.045 * H, k % 2 ? ORANGE : GOLD_YELLOW);
    diamond(ctx, x, 0.85 * H, cellW * 0.22, 0.02 * H, TEAL);
  }
  // Gold border with a dotted line above it, and the hem
  ctx.fillStyle = GOLD_DARK;
  ctx.fillRect(0, 0.9 * H, W, 4);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0.92 * H, W, 0.08 * H);

  // The belt is part of this cloth, round the waist (the top of the canvas), so the kurta and belt are one mesh
  const top = beltTop * H;
  const bottom = beltBottom * H;
  ctx.fillStyle = belt;
  ctx.fillRect(0, top, W, bottom - top);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, top, W, 10);
  ctx.fillRect(0, bottom - 10, W, 10);
  for (let x = 16; x < W; x += 40) disc(ctx, x, (top + bottom) / 2, 9, 14, GOLD_YELLOW);
  return canvas;
}

// The dhoti: plain off-white cloth with pleat lines, and a gold border at the cuff
export function paintDhoti(): HTMLCanvasElement {
  const W = 1024;
  const H = 1024;
  const CUFF = 0.93;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#f5efe0';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(180, 160, 130, 0.25)';
  ctx.lineWidth = 3;
  for (let x = 20; x < W; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CUFF * H);
    ctx.stroke();
  }
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, CUFF * H, W, H);
  return canvas;
}

export function paintWaistband(base: string): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(1024, 128);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = GOLD_YELLOW;
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 114, 1024, 14);
  for (let x = 20; x < 1024; x += 42) disc(ctx, x, 64, 11, 26, GOLD_YELLOW);
  return canvas;
}

// The turban's wrap colours, in the blueprint's order: red, yellow, green, blue
const TURBAN_WRAPS = [MAN_VEST, GOLD_YELLOW, GREEN, TEAL];

// His turban: a multicolour safa (red, yellow, green, blue) wrapped round the head, as in the blueprint. Across the canvas is round the head
// (the front in the middle), the bottom of the canvas is the edge over the forehead and the top is the crown.
// Each wrap is one coloured band. The folds run on a slant, lowest at the front, so they cross there in a V.
export function paintPagri(): HTMLCanvasElement {
  const W = 1024;
  const H = 512;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = MAN_VEST;
  ctx.fillRect(0, 0, W, H);
  // Steep, so the wraps read as diagonal from the front and not as flat rings
  const rise = H * 1.6;
  const gap = H / 5.5;
  const fold = (y: number, color: string, width: number): void => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(0, y - rise);
    ctx.lineTo(W / 2, y);
    ctx.lineTo(W, y - rise);
    ctx.stroke();
  };
  let band = 0;
  for (let y = 0; y <= H + rise + gap; y += gap) fold(y, TURBAN_WRAPS[band++ % TURBAN_WRAPS.length], gap);
  // A dark crease and a pale highlight along each wrap's edge, so the bands read as rolled cloth
  for (let y = 0; y <= H + rise + gap; y += gap) {
    fold(y - gap / 2, 'rgba(40, 0, 10, 0.45)', 8);
    fold(y - gap / 2 - 9, 'rgba(255, 240, 200, 0.3)', 5);
  }
  ctx.fillStyle = 'rgba(60, 0, 8, 0.5)';
  ctx.fillRect(0, H * 0.95, W, H * 0.05);
  return canvas;
}

// Her veil, the blueprint's magenta: gold along both front edges (the sides of the texture) and along the hem.
export function paintVeil(): HTMLCanvasElement {
  const W = 1024;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = VEIL_MAGENTA;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = GOLD_YELLOW;
  for (let y = 40; y < H; y += 74) {
    for (let x = 60 + ((y / 74) % 2) * 40; x < W - 40; x += 80) {
      ctx.fillRect(x, y, 7, 11);
    }
  }
  ctx.fillStyle = GOLD_YELLOW;
  ctx.fillRect(0, 0, 26, H);
  ctx.fillRect(W - 26, 0, 26, H);
  ctx.fillRect(0, H - 26, W, 26);
  ctx.fillStyle = GOLD;
  for (let y = 6; y < H; y += 26) {
    ctx.fillRect(10, y, 7, 12);
    ctx.fillRect(W - 17, y, 7, 12);
  }
  return canvas;
}

export const FACE_COLORS = { skin: SKIN, skinEdge: SKIN_EDGE, hair: HAIR, gold: GOLD, pearl: PEARL, sindoor: SINDOOR };
