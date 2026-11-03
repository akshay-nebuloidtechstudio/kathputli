// Textures painted in code for the 3D puppets. Faces use the pixel space of the reference art.

const TAU = Math.PI * 2;
const GOLD = '#e0a526';
const GOLD_DARK = '#a8741a';
const KOHL = '#17100e';
const SKIN = '#f3c588';
const SKIN_EDGE = '#c98f52';
const LIPS = '#c8142c';
const SINDOOR = '#c0182e';
const HAIR = '#17100e';
const PEARL = '#fff7e6';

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

function lips(ctx: Ctx, y: number, half: number): void {
  ctx.fillStyle = LIPS;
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

  // Hair frames the temples; the turban covers the rest
  ctx.fillStyle = '#1c120e';
  ctx.beginPath();
  ctx.rect(-130, 150, 260, 150);
  ctx.moveTo(-88, 300);
  ctx.bezierCurveTo(-88, 165, 88, 165, 88, 300);
  ctx.closePath();
  ctx.fill('evenodd');

  for (const side of [-1, 1]) disc(ctx, side * 60, 322, 22, 13, 'rgba(226, 110, 90, 0.16)');

  ctx.beginPath();
  ctx.moveTo(0, 212);
  ctx.lineTo(0, 250);
  ctx.strokeStyle = SINDOOR;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.stroke();
  nose(ctx, 265, 318);
  lips(ctx, 348, 23);

  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 326);
    ctx.bezierCurveTo(side * 24, 318, side * 48, 346, side * 72, 322);
    ctx.quadraticCurveTo(side * 84, 304, side * 66, 303);
    ctx.strokeStyle = KOHL;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.stroke();
    eye(ctx, side * 50, 275, side, 37, 9);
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
  hem: string;
  mirrors: boolean;
  waistRadius: number;
  hemRadius: number;
  height: number;
}

function mirror(ctx: Ctx, x: number, y: number, r: number, stretchX: number, stretchY: number): void {
  const ring = 8;
  for (let i = 0; i < ring; i++) {
    const a = (i * TAU) / ring;
    disc(ctx, x + Math.cos(a) * r * 1.5 * stretchX, y + Math.sin(a) * r * 1.5 * stretchY, r * 0.26 * stretchX, r * 0.26 * stretchY, '#e6b53a');
  }
  disc(ctx, x, y, r * 1.2 * stretchX, r * 1.2 * stretchY, '#c99a2e');
  disc(ctx, x, y, r * stretchX, r * stretchY, '#aeb9c2');
  disc(ctx, x - r * 0.25 * stretchX, y - r * 0.25 * stretchY, r * 0.4 * stretchX, r * 0.4 * stretchY, '#f2f6f8');
}

function sprig(ctx: Ctx, x: number, y: number, size: number, stretchX: number, stretchY: number): void {
  ctx.fillStyle = '#c9952b';
  for (const [dx, dy, tilt] of [[0, -1, 0], [-0.75, -0.2, -0.8], [0.75, -0.2, 0.8], [-0.55, 0.65, -1.1], [0.55, 0.65, 1.1]]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * size * stretchX, y + dy * size * stretchY, size * 0.34 * stretchX, size * 0.72 * stretchY, tilt, 0, TAU);
    ctx.fill();
  }
}

// One texture wraps once round the skirt. The middle of the width is the front.
export function paintSkirt(p: SkirtPaint): HTMLCanvasElement {
  const W = 2048;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);
  const BAND = 0.905;
  const radiusAt = (t: number): number => p.waistRadius + (p.hemRadius - p.waistRadius) * Math.pow(t, 0.85);
  const stretchY = H / p.height;
  const stretchXAt = (t: number): number => W / (TAU * radiusAt(t));

  const panelW = W / p.panels;
  for (let k = 0; k < p.panels; k++) {
    ctx.fillStyle = k % 2 ? p.colorB : p.colorA;
    ctx.fillRect(k * panelW, 0, panelW + 1, H);
    ctx.fillStyle = p.seam;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(k * panelW - 1.5, 0, 3, H);
    ctx.globalAlpha = 1;
  }

  for (let k = 0; k < p.panels; k++) {
    const x = (k + 0.5) * panelW;
    const rows = p.mirrors ? [0.16, 0.37, 0.58, 0.79] : [0.12, 0.3, 0.48, 0.66, 0.82];
    rows.forEach((t, i) => {
      if (p.mirrors) {
        mirror(ctx, x, t * H, 4.5 + t * 7, stretchXAt(t), stretchY);
      } else if ((i + k) % 2 === 0) {
        sprig(ctx, x, t * H, 3 + t * 5, stretchXAt(t), stretchY);
      }
    });
  }

  ctx.fillStyle = p.hem;
  ctx.fillRect(0, BAND * H, W, H);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, BAND * H - 7, W, 14);
  ctx.fillRect(0, H - 12, W, 12);

  if (!p.mirrors) {
    // Gold flowers on his hem, and the strip that runs down the front
    const flowers = p.panels * 2;
    for (let k = 0; k < flowers; k++) {
      const x = ((k + 0.5) / flowers) * W;
      const y = ((BAND + 1) / 2) * H;
      const sx = stretchXAt(0.95);
      for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5;
        disc(ctx, x + Math.cos(a) * 4 * sx, y + Math.sin(a) * 4 * stretchY, 2.4 * sx, 2.4 * stretchY, '#f2c23a');
      }
    }
    ctx.fillStyle = GOLD;
    ctx.fillRect(W / 2 - 16, 0, 32, BAND * H);
    ctx.fillStyle = PEARL;
    for (let y = 16; y < BAND * H; y += 36) ctx.fillRect(W / 2 - 3, y, 6, 12);
  }
  return canvas;
}

// A band that wraps the waist: plain red for his sash, gold leaves on red for her waistband.
export function paintWaistband(leaves: boolean): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(1024, 128);
  ctx.fillStyle = '#c9182b';
  ctx.fillRect(0, 0, 1024, 128);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, 1024, 14);
  ctx.fillRect(0, 114, 1024, 14);
  if (leaves) {
    for (let x = 20; x < 1024; x += 42) disc(ctx, x, 64, 11, 26, GOLD);
  } else {
    ctx.fillStyle = 'rgba(120, 10, 20, 0.55)';
    for (let y = 40; y < 100; y += 26) ctx.fillRect(0, y, 1024, 5);
  }
  return canvas;
}

// Stripes run up to the front of the turban. The bottom of the texture is its gold brim.
export function paintTurban(): HTMLCanvasElement {
  const W = 1024;
  const H = 512;
  const BRIM = 0.84;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#f08a1c';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#c8202a';
  ctx.lineWidth = 34;
  for (let y = -700; y < H; y += 76) {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(W / 2, y);
      ctx.lineTo(W / 2 + side * W, y + 620);
      ctx.stroke();
    }
  }
  ctx.fillStyle = GOLD_DARK;
  ctx.fillRect(0, BRIM * H - 5, W, H);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, BRIM * H, W, H);
  for (let x = 10; x < W; x += 24) disc(ctx, x, ((BRIM + 1) / 2) * H, 6, 10, PEARL);
  return canvas;
}

export function paintTurbanTail(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(128, 512);
  ctx.fillStyle = '#f08a1c';
  ctx.fillRect(0, 0, 128, 512);
  ctx.fillStyle = '#c8202a';
  for (let y = 0; y < 512; y += 64) ctx.fillRect(0, y, 128, 30);
  return canvas;
}

export function paintFeather(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.lineCap = 'round';
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(128, 250);
    ctx.quadraticCurveTo(128 + i * 6, 130, 128 + i * 14, 20 + Math.abs(i) * 11);
    ctx.strokeStyle = i % 2 ? '#fbf5e6' : '#ddd2bd';
    ctx.lineWidth = 15;
    ctx.stroke();
  }
  return canvas;
}

// Her veil: gold along both front edges (the sides of the texture) and along the hem.
export function paintVeil(): HTMLCanvasElement {
  const W = 1024;
  const H = 1024;
  const [canvas, ctx] = makeCanvas(W, H);
  ctx.fillStyle = '#b8175c';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e0a526';
  for (let y = 40; y < H; y += 74) {
    for (let x = 60 + ((y / 74) % 2) * 40; x < W - 40; x += 80) {
      ctx.fillRect(x, y, 7, 11);
    }
  }
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 0, 26, H);
  ctx.fillRect(W - 26, 0, 26, H);
  ctx.fillRect(0, H - 26, W, 26);
  ctx.fillStyle = '#8f0f45';
  for (let y = 6; y < H; y += 26) {
    ctx.fillRect(10, y, 7, 12);
    ctx.fillRect(W - 17, y, 7, 12);
  }
  return canvas;
}

export const FACE_COLORS = { skin: SKIN, skinEdge: SKIN_EDGE, hair: HAIR, gold: GOLD, pearl: PEARL, sindoor: SINDOOR };
