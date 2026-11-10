// Draws the puppets in real 3D. The painted PNGs are wrapped round shapes taken from their own outlines.

import * as THREE from 'three';
import { CONFIG } from './config';
import { NO_GPU } from './gpu';
import { FLOOR_Y, type Puppet } from './puppets';
import {
  paintLadyFace, paintManFace, paintManForearm, paintManSleeve, paintManVest, paintKurtaCloth, paintDhoti, paintSkirt, paintWaistband, paintCap,
  paintVeil, FACE_COLORS, MAN_VEST, type FaceArea,
} from './puppetArt';

const BASE = '/katputli body/';
const TAU = Math.PI * 2;
const CAMERA_DISTANCE = 4200;
const STRING_TOP_Y = 40;
const NOD_ANGLE = 0.55;
const BOW_ANGLE = 0.38;
const ARM_CLEARANCE = 30;
// Depth of the arms at the chest, close to the body so the hands stay with the shoulders
const ARM_CHEST_Z = 24;
// Extra depth an arm gets when it swings across the chest, so it comes forward round the body instead of through it
const ARM_CROSS_Z = 60;
// Tilts both faces up a little, so the lips show
const FACE_UP = 0.12;
const FLAT_Z = new THREE.Vector3(0, 0, 1);
const UP_VECTOR = new THREE.Vector3(0, 1, 0);
const armTurn = new THREE.Quaternion();
const armTilt = new THREE.Quaternion();
const armAxis = new THREE.Vector3();

const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

/* ---------- Geometry ---------- */

type SurfacePoint = [x: number, y: number, z: number, u: number, v: number];

// phi runs round the shape, with 0 at the front. t runs from top to bottom.
function surface(
  segments: number,
  rings: number,
  from: number,
  to: number,
  at: (phi: number, t: number) => SurfacePoint,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const E = 0.002;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();

  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    for (let s = 0; s <= segments; s++) {
      const phi = from + ((to - from) * s) / segments;
      const [x, y, z, u, v] = at(phi, t);
      positions.push(x, y, z);
      uvs.push(u, v);

      // Measured from the shape itself, so the two halves of a torso meet without a crease
      const p1 = at(phi - E, t);
      const p2 = at(phi + E, t);
      const q1 = at(phi, Math.max(t - E, 0));
      const q2 = at(phi, Math.min(t + E, 1));
      a.set(q2[0] - q1[0], q2[1] - q1[1], q2[2] - q1[2]);
      b.set(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]);
      a.cross(b);
      if (a.lengthSq() < 1e-12) a.set(0, t < 0.5 ? 1 : -1, 0);
      a.normalize();
      normals.push(a.x, a.y, a.z);
    }
  }
  const row = segments + 1;
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < segments; s++) {
      const p = r * row + s;
      indices.push(p, p + row, p + 1, p + 1, p + row, p + row + 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  return geometry;
}

function interpolate(table: [number, number][], y: number): number {
  if (y <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    if (y <= table[i][0]) {
      const [y0, r0] = table[i - 1];
      const [y1, r1] = table[i];
      return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
    }
  }
  return table[table.length - 1][1];
}

/* ---------- Turning painted art into shapes ---------- */

interface Outline { rows: { y: number; cx: number; half: number }[]; widest: { y: number; half: number }; width: number; height: number; }

function readOutline(canvas: HTMLCanvasElement): Outline {
  const { width, height } = canvas;
  const data = canvas.getContext('2d')!.getImageData(0, 0, width, height).data;
  const raw: { y: number; cx: number; half: number }[] = [];
  const stride = Math.max(1, Math.round(height / 90));
  for (let y = 0; y < height; y += stride) {
    let min = width;
    let max = -1;
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 120) {
        if (x < min) min = x;
        if (x > max) max = x;
      }
    }
    if (max >= 0) raw.push({ y, cx: (min + max + 1) / 2, half: (max - min + 1) / 2 });
  }
  const rows = raw.map((r, i) => {
    const near = raw.slice(Math.max(0, i - 1), i + 2);
    return { y: r.y, cx: near.reduce((s, n) => s + n.cx, 0) / near.length, half: near.reduce((s, n) => s + n.half, 0) / near.length };
  });
  const widest = rows.reduce((best, r) => (r.half > best.half ? r : best));
  return { rows, widest, width, height };
}

// Below the widest row, moves the width towards the widest by `fill` (0 keeps the art's taper, 1 makes the sides straight)
function filledHalf(o: Outline, y: number, half: number, fill: number): number {
  return y > o.widest.y ? half + (o.widest.half - half) * fill : half;
}

function sampleOutline(o: Outline, t: number): { y: number; cx: number; half: number } {
  const f = t * (o.rows.length - 1);
  const i = Math.min(Math.floor(f), o.rows.length - 2);
  const k = f - i;
  const a = o.rows[i];
  const b = o.rows[i + 1];
  return { y: a.y + (b.y - a.y) * k, cx: a.cx + (b.cx - a.cx) * k, half: a.half + (b.half - a.half) * k };
}

// Copies the art with its edge colour spread outwards, so no dark fringe shows at the outline.
function padded(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) ctx.drawImage(source, dx, dy);
  ctx.drawImage(source, 0, 0);
  return canvas;
}

// A rounded shape from an outline. Art wraps straight on from the front, like paint on a turned wooden puppet.
function wrapOutline(o: Outline, opts: {
  originX: number;
  originY: number;
  scaleX: number;
  scaleY: number;
  depth: number;
  from?: number;
  to?: number;
  rounded?: boolean;
  waistFill?: number;
  narrow?: (y: number) => number;
}): THREE.BufferGeometry {
  const { originX, originY, scaleX, scaleY, depth, from = -Math.PI, to = Math.PI, rounded = true, waistFill = 0, narrow } = opts;
  const first = o.rows[0].y;
  const last = o.rows[o.rows.length - 1].y;
  return surface(20, Math.min(o.rows.length - 1, 48), from, to, (phi, t) => {
    const r = sampleOutline(o, t);
    let half = Math.max(r.half - 1, 0);
    // The shape can be wider than the art; the art stretches to fit it
    let shape = Math.max(filledHalf(o, r.y, r.half, waistFill) - 1, 0);
    if (rounded) {
      // Ends close like a rounded cap instead of a flat disc
      const cap = Math.min(half * 0.6, 16) || 1;
      const d = Math.min(r.y - first, last - r.y);
      if (d < cap) {
        const k = Math.sqrt(Math.max(1 - (1 - d / cap) ** 2, 0.0001));
        half *= k;
        shape *= k;
      }
    }
    const y = -(r.y - originY) * scaleY;
    const k = narrow ? narrow(y) : 1;
    return [
      (r.cx + shape * Math.sin(phi) - originX) * scaleX * k,
      y,
      shape * depth * Math.cos(phi) * scaleX * k,
      (r.cx + half * Math.sin(phi)) / o.width,
      1 - r.y / o.height,
    ];
  });
}

// girth thickens the limb without changing its length; taper slims its far end by that share; overpaint repaints the upright art, given where the limb starts and how long it is
interface BoneArt { file: string; scale: number; top: [number, number]; end: [number, number]; depth: number; girth?: number; taper?: number; overpaint?: (ctx: CanvasRenderingContext2D, size: number, top: number, length: number) => void; }

interface Limb { geometry: THREE.BufferGeometry; texture: THREE.Texture; length: number; }

// Stands the art upright first, because the painted arms lean.
function limbFromArt(img: HTMLImageElement, art: BoneArt): Limb {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const size = Math.ceil(Math.hypot(w, h)) + 8;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const dx = (art.end[0] - art.top[0]) * w;
  const dy = (art.end[1] - art.top[1]) * h;
  const lean = Math.atan2(dx, dy);
  ctx.translate(size / 2, size / 2);
  ctx.rotate(lean);
  ctx.drawImage(img, -w / 2, -h / 2);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const cos = Math.cos(lean);
  const sin = Math.sin(lean);
  const tx = art.top[0] * w - w / 2;
  const ty = art.top[1] * h - h / 2;
  const axisX = size / 2 + tx * cos - ty * sin;
  const topY = size / 2 + tx * sin + ty * cos;

  const length = Math.hypot(dx, dy) * art.scale;
  const { taper } = art;
  const outline = readOutline(canvas);
  // Narrowed while the surface is built, so its lighting follows the slimmer shape
  const geometry = wrapOutline(outline, {
    originX: axisX, originY: topY, scaleX: art.scale * (art.girth ?? 1), scaleY: art.scale, depth: art.depth,
    ...(taper ? { narrow: (y: number) => 1 - taper * clamp(-y / length, 0, 1) ** 2 } : {}),
  });
  const painted = padded(canvas, size, size);
  art.overpaint?.(painted.getContext('2d')!, size, topY, Math.hypot(dx, dy));
  return { geometry, texture: toTexture(painted), length };
}

function toTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function loadImage(file: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = BASE + file;
  return img.decode().then(() => img);
}

function cloth(map: THREE.Texture, extra: THREE.MeshStandardMaterialParameters = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ map, roughness: 0.82, metalness: 0, ...extra });
}

interface Bend { z: { value: number }; x: { value: number }; }

const makeBend = (): Bend => ({ z: { value: 0 }, x: { value: 0 } });

// Rotates each vertex by the bend angles times a weight (a GLSL expression using position.y).
function bendMaterial<T extends THREE.Material>(material: T, bend: Bend, weight: string): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uBendZ = bend.z;
    shader.uniforms.uBendX = bend.x;
    shader.vertexShader = `uniform float uBendZ;\nuniform float uBendX;\n${shader.vertexShader}`
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float bendWeight = ${weight};
        float bendCz = cos(uBendZ * bendWeight);
        float bendSz = sin(uBendZ * bendWeight);
        float bendCx = cos(uBendX * bendWeight);
        float bendSx = sin(uBendX * bendWeight);
        mat3 bendRot = mat3(bendCz, bendSz, 0.0, -bendSz, bendCz, 0.0, 0.0, 0.0, 1.0)
                     * mat3(1.0, 0.0, 0.0, 0.0, bendCx, bendSx, 0.0, -bendSx, bendCx);
        objectNormal = bendRot * objectNormal;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = bendRot * transformed;');
  };
  material.customProgramCacheKey = () => weight;
  return material;
}

// Fully with the body at the waist, fading to straight down at the hem
const skirtWeight = (hemY: number): string => `pow(1.0 - clamp(-position.y / ${hemY.toFixed(1)}, 0.0, 1.0), 2.0)`;

const goldMaterial = new THREE.MeshStandardMaterial({ color: '#e8b13a', roughness: 0.38, metalness: 0.35 });
const jhumkaMaterial = new THREE.MeshStandardMaterial({ color: '#e8b13a', roughness: 0.38, metalness: 0.35, side: THREE.DoubleSide });
const pearlMaterial = new THREE.MeshStandardMaterial({ color: FACE_COLORS.pearl, roughness: 0.3 });
const skinMaterial = new THREE.MeshStandardMaterial({ color: FACE_COLORS.skin, roughness: 0.65 });
const hairMaterial = new THREE.MeshStandardMaterial({ color: FACE_COLORS.hair, roughness: 0.6 });
const sphere = new THREE.SphereGeometry(1, 16, 12);
const bellDome = new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2);

function ball(material: THREE.Material, x: number, y: number, z: number, rx: number, ry = rx, rz = rx): THREE.Mesh {
  const mesh = new THREE.Mesh(sphere, material);
  mesh.position.set(x, y, z);
  mesh.scale.set(rx, ry, rz);
  return mesh;
}

function skirtRadius(spec: Puppet['spec'], t: number): number {
  return spec.waistHalf + (spec.hemRadius - spec.waistHalf) * Math.pow(t, 0.85);
}

/* ---------- What makes each puppet different ---------- */

interface TorsoArt { file: string; scale: number; scaleY: number; ax: number; ay: number; y: number; depth: number; waistFill?: number; overpaint?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; back: [string, number][]; }

interface Look {
  torso: TorsoArt;
  bones: [BoneArt, BoneArt, BoneArt];
  // Without a skirt the puppet wears baggy pants
  skirt?: { panels: number; colorA: string; colorB: string; seam: string; hem: string; mirrors: boolean; bells: boolean };
  headTop: number;
  buildHead: (head: THREE.Group, neck: THREE.Group, veilBend: Bend) => void;
  shoulderBall: number;
  // A plain colour for the shoulder ball. Without one it wears the torso art, whose empty areas show as dark lines on a sphere.
  shoulderColor?: string;
  buildWaist: (body: THREE.Group, skirt: THREE.Group, torsoHalfAt: (y: number) => number, depth: number, images: Map<string, HTMLImageElement>, spec: Puppet['spec'], skirtBend: Bend) => ((below: number) => number) | void;
  extraFiles: string[];
}

function faceShell(area: FaceArea, table: [number, number][], neckY: number, scale: number, depth: number): THREE.Mesh {
  const top = table[0][0];
  const bottom = table[table.length - 1][0];
  const geometry = surface(28, 36, -Math.PI / 2, Math.PI / 2, (phi, t) => {
    const refY = top + (bottom - top) * t;
    const r = interpolate(table, refY);
    const x = r * Math.sin(phi);
    return [
      x * scale,
      (neckY - refY) * scale,
      r * depth * Math.cos(phi) * scale,
      (x - area.left) / area.size,
      1 - (refY - area.top) / area.size,
    ];
  });
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: toTexture(area.canvas), roughness: 0.6 }));
}

function backShell(table: [number, number][], neckY: number, scale: number, depth: number, material: THREE.Material): THREE.Mesh {
  const top = table[0][0];
  const bottom = table[table.length - 1][0];
  const geometry = surface(20, 24, Math.PI / 2, Math.PI * 1.5, (phi, t) => {
    const refY = top + (bottom - top) * t;
    const r = interpolate(table, refY);
    return [r * Math.sin(phi) * scale, (neckY - refY) * scale, r * depth * Math.cos(phi) * scale, 0, 0];
  });
  return new THREE.Mesh(geometry, material);
}

function neckMesh(neckY: number, fromY: number, toY: number, radius: number, scale: number): THREE.Mesh {
  const geometry = new THREE.CylinderGeometry(radius * scale, radius * 1.1 * scale, (toY - fromY) * scale, 20);
  const mesh = new THREE.Mesh(geometry, skinMaterial);
  mesh.position.y = (neckY - (fromY + toY) / 2) * scale;
  return mesh;
}

const MAN_HEAD_NECK = 428;
const MAN_HEAD_SCALE = 0.45;
const MAN_FACE: [number, number][] = [[186, 0], [192, 55], [208, 85], [240, 100], [280, 102], [318, 104], [345, 100], [366, 76], [382, 0]];

function buildManHead(head: THREE.Group, neck: THREE.Group): void {
  const S = MAN_HEAD_SCALE;
  const N = MAN_HEAD_NECK;
  const y = (ref: number): number => (N - ref) * S;
  const DEPTH = 0.88;

  // Runs down into the chest so there is no gap, and the collar sits on its lower edge
  head.add(neckMesh(N, 360, 440, 62, S));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(66 * S, 7 * S, 10, 28), goldMaterial);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = y(436);
  head.add(collar);

  head.add(faceShell(paintManFace(), MAN_FACE, N, S, DEPTH));
  head.add(backShell(MAN_FACE, N, S, DEPTH, hairMaterial));

  for (const side of [-1, 1]) {
    head.add(ball(skinMaterial, side * 104 * S, y(296), 0, 12 * S, 28 * S, 18 * S));
  }

  // A white bead necklace on the chest. It hangs from the neck group, so it stays put when he nods.
  // The head group tilts up by FACE_UP and the neck group doesn't, so the tilt is built in to keep the beads in the same place.
  const necklaceZ = 86 * S;
  const upCos = Math.cos(FACE_UP);
  const upSin = Math.sin(FACE_UP);
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14 - 0.5) * 1.7;
    const beadY = y(470) - Math.cos(a) * 18 * S;
    neck.add(ball(pearlMaterial, Math.sin(a) * 60 * S, beadY * upCos + necklaceZ * upSin, necklaceZ * upCos - beadY * upSin, 6.5 * S));
  }

  // A fitted cap, snug to the head with only a slight rise over the forehead (not a tall turban)
  const brimAt = (phi: number): number => {
    const front = (Math.cos(phi) + 1) / 2;
    return 250 - 50 * front * front;
  };
  const capMap = toTexture(paintCap());
  capMap.wrapS = THREE.RepeatWrapping;
  const dome = surface(40, 20, -Math.PI, Math.PI, (phi, t) => {
    const bottom = brimAt(phi);
    const refY = 90 + (bottom - 90) * t;
    const lift = Math.sin(Math.min(t * 2.2, 1) * Math.PI * 0.5);
    // The rim sits just outside the head all the way round, whatever height it reaches there
    const rim = interpolate(MAN_FACE, bottom) + 4;
    const bulge = lift * (88 + (rim - 88) * t * t);
    return [
      bulge * Math.sin(phi) * S,
      (N - refY) * S,
      bulge * DEPTH * Math.cos(phi) * S,
      (phi + Math.PI) / TAU,
      1 - t,
    ];
  });
  head.add(new THREE.Mesh(dome, cloth(capMap, { side: THREE.DoubleSide })));

  // Small gold emblem on the front of the cap
  head.add(ball(goldMaterial, 0, y(170), 72 * S, 10 * S, 10 * S, 4 * S));
}

const LADY_HEAD_NECK = 352;
const LADY_HEAD_SCALE = 0.414;
const LADY_FACE: [number, number][] = [[48, 0], [58, 55], [84, 85], [120, 94], [165, 92], [205, 80], [235, 62], [258, 40], [266, 18], [274, 0]];
// Narrowest at the shoulders, then widens down past the waist so the bottom clears the ghagra
const VEIL_BOTTOM = 700;
const VEIL_SHAPE: [number, number][] = [[6, 0], [30, 72], [80, 110], [140, 122], [190, 128], [300, 140], [388, 150], [470, 160], [562, 175], [700, 190], [800, 200]];
// Below the chin the opening passes the sides of the body, so the drape only ever hangs behind her
const VEIL_OPENING: [number, number][] = [[6, 0], [34, 0.05], [70, 0.75], [120, 1.2], [220, 1.35], [300, 1.75], [800, 1.75]];

function buildLadyHead(head: THREE.Group, neck: THREE.Group, veilBend: Bend): void {
  const S = LADY_HEAD_SCALE;
  const N = LADY_HEAD_NECK;
  const y = (ref: number): number => (N - ref) * S;
  const DEPTH = 0.86;

  head.add(neckMesh(N, 240, 372, 40, S));
  head.add(faceShell(paintLadyFace(), LADY_FACE, N, S, DEPTH));
  head.add(backShell(LADY_FACE, N, S, DEPTH, hairMaterial));

  // The veil covers her hair and falls past her shoulders, open at the front round her face
  const veil = surface(40, 44, 0, 1, (s, t) => {
    const refY = 6 + (VEIL_BOTTOM - 6) * t;
    const r = interpolate(VEIL_SHAPE, refY);
    const open = interpolate(VEIL_OPENING, refY);
    const phi = open + (TAU - 2 * open) * s;
    const depth = refY < 260 ? 1 : 1 - 0.2 * Math.min((refY - 260) / 200, 1);
    return [r * Math.sin(phi) * S, (N - refY) * S, r * depth * Math.cos(phi) * S, s, 1 - t];
  });
  // Hung from the head alone, its long drape would sweep across her body whenever the head moved
  const crownOfNeck = ((N - 200) * S).toFixed(1);
  neck.add(new THREE.Mesh(veil, bendMaterial(
    cloth(toTexture(paintVeil()), { side: THREE.DoubleSide }),
    veilBend,
    `smoothstep(0.0, ${crownOfNeck}, position.y)`,
  )));

  for (const side of [-1, 1]) {
    const x = side * 96 * S;
    head.add(ball(goldMaterial, x, y(215), 8 * S, 12 * S));
    const dome = new THREE.Mesh(bellDome, jhumkaMaterial);
    dome.scale.set(30 * S, 42 * S, 30 * S);
    dome.position.set(x, y(272), 8 * S);
    head.add(dome);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      head.add(ball(pearlMaterial, x + Math.cos(a) * 28 * S, y(275), 8 * S + Math.sin(a) * 28 * S, 7 * S));
    }
  }

  const noseZ = 76 * S;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(19 * S, 2 * S, 8, 24), goldMaterial);
  ring.position.set(24 * S, y(208), noseZ);
  head.add(ring);
  head.add(ball(pearlMaterial, 24 * S, y(228), noseZ, 6 * S));
}

function waistRing(half: number, depth: number, topY: number, bottomY: number, map: THREE.Texture): THREE.Mesh {
  const geometry = surface(40, 6, -Math.PI, Math.PI, (phi, t) => {
    const r = half * (1 + 0.05 * Math.sin(t * Math.PI));
    return [r * Math.sin(phi), topY + (bottomY - topY) * t, r * depth * Math.cos(phi), (phi + Math.PI) / TAU, 1 - t];
  });
  return new THREE.Mesh(geometry, cloth(map));
}

const PANTS_CUFF = 16;
const PANTS_PUFF = 24;
const PANTS_HIP = 10;
const PANTS_HIP_X = 28;
const PANTS_SPREAD = 38;
const PANTS_FOOT_ROOM = 16;
const SHOE_SPLAY = 0.55;
const shoeMaterial = new THREE.MeshStandardMaterial({ color: '#6e1420', roughness: 0.55 });
const shoeToe = new THREE.CylinderGeometry(0, 7, 20, 12);

// A jutti with a pointed, upturned toe. Its origin is at the ankle and the toe points along +z.
function makeShoe(): THREE.Group {
  const shoe = new THREE.Group();
  shoe.add(ball(shoeMaterial, 0, 0, 12, 16, 10, 30));
  shoe.add(ball(goldMaterial, 0, -6, 12, 17.5, 3, 31));
  const toe = new THREE.Mesh(shoeToe, shoeMaterial);
  toe.position.set(0, 1, 44);
  toe.rotation.x = 1;
  shoe.add(toe);
  shoe.add(ball(goldMaterial, 0, 6.4, 52.4, 2.5));
  return shoe;
}

// Narrow at the hip, ballooning above the knee, gathered at the ankle
const pantsRadius = (t: number): number => PANTS_CUFF + PANTS_PUFF * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.7) + PANTS_HIP * (1 - t) ** 4;

// Enough for the kurta to stay outside the pant legs all the way down, including the folds in the cloth
const KURTA_FLARE = 21;

const MAN_LOOK: Look = {
  torso: { file: 'men upperbody.png', scale: 0.66, scaleY: 0.4455, ax: 0.493, ay: 0.994, y: 5, depth: 0.68, waistFill: 0.2, overpaint: paintManVest, back: [[MAN_VEST, 1]] },
  bones: [
    { file: 'men biceps.png', scale: 0.29, top: [0.57, 0.09], end: [0.34, 0.93], depth: 0.95, girth: 1.3, taper: 0.15, overpaint: paintManSleeve },
    { file: 'men forearm.png', scale: 0.38, top: [0.5, 0.09], end: [0.5, 0.92], depth: 0.95, overpaint: paintManForearm },
    { file: 'men hand.png', scale: 0.35, top: [0.5, 0.1], end: [0.45, 0.95], depth: 0.4, girth: 1.15 },
  ],
  headTop: (MAN_HEAD_NECK - 70) * MAN_HEAD_SCALE,
  shoulderBall: 13,
  shoulderColor: MAN_VEST,
  buildHead: buildManHead,
  // No belt/sash ring: a visible band there made the kurta read as two separate pieces instead of one long garment
  buildWaist: (_body, skirt, torsoHalfAt, depth, _images, spec, skirtBend) => {
    // Measured where the torso ends, so the kurta hem below picks up at the same width, with no gap or step
    const half = Math.max(torsoHalfAt(20) + 1, spec.waistHalf + 6);

    // The kurta runs long over the dhoti, down to about mid-thigh — same cloth texture as the torso, so it's one garment
    const kurtaMap = toTexture(paintKurtaCloth());
    kurtaMap.wrapS = THREE.RepeatWrapping;
    const kurtaMaterial = bendMaterial(cloth(kurtaMap, { side: THREE.DoubleSide }), skirtBend, skirtWeight(spec.hemY));
    const kurtaLength = spec.hemY * 0.42;
    // At the waist (t=0) the kurta must be at least as wide as the two pant legs starting right under it,
    // or a sliver of white dhoti shows through right at the seam
    const kurtaBase = Math.max(half + 4, PANTS_HIP_X + pantsRadius(0) + 6);
    // The kurta is rounder and wider than the flat torso, so its top slopes in and ends inside the torso.
    // Left open, the camera looks down into that gap and sees the white dhoti as a thin line across the waist.
    const kurtaAt = (below: number): number => kurtaBase + (KURTA_FLARE * Math.max(below, 0)) / kurtaLength;
    const JOIN = 0.15;
    const JOIN_Y = 16;
    const joinHalf = torsoHalfAt(JOIN_Y) - 2;
    const kurtaGeometry = surface(40, 14, -Math.PI, Math.PI, (phi, t) => {
      if (t < JOIN) {
        const u = Math.max(t / JOIN, 0);
        const rx = joinHalf + (kurtaBase - joinHalf) * u;
        const rz = joinHalf * depth + (kurtaBase - joinHalf * depth) * u;
        return [rx * Math.sin(phi), JOIN_Y * (1 - u), rz * Math.cos(phi), (phi + Math.PI) / TAU, 1];
      }
      const u = (t - JOIN) / (1 - JOIN);
      const r = kurtaAt(kurtaLength * u);
      return [r * Math.sin(phi), -kurtaLength * u, r * Math.cos(phi), (phi + Math.PI) / TAU, 1 - u];
    });
    skirt.add(new THREE.Mesh(kurtaGeometry, kurtaMaterial));
    // So a hand brought in low stays in front of the kurta
    return (below) => (below > kurtaLength ? 0 : kurtaAt(below));
  },
  extraFiles: [],
};

const LADY_LOOK: Look = {
  torso: { file: 'lady upperbody.png', scale: 1.8, scaleY: 1.56, ax: 0.5, ay: 0.98, y: 4, depth: 0.6, back: [['#15703f', 0.74], ['#f3c588', 1]] },
  bones: [
    { file: 'lady arm biceps.png', scale: 0.315, top: [0.7, 0.1], end: [0.42, 0.93], depth: 0.95 },
    { file: 'lady arm forearms.png', scale: 0.37, top: [0.45, 0.15], end: [0.5, 0.95], depth: 0.95 },
    { file: 'lady hands.png', scale: 0.335, top: [0.5, 0.1], end: [0.45, 0.9], depth: 0.4 },
  ],
  skirt: { panels: 14, colorA: '#f6a51c', colorB: '#c9142e', seam: '#7c0f1c', hem: '#14713f', mirrors: true, bells: true },
  headTop: (LADY_HEAD_NECK - 6) * LADY_HEAD_SCALE,
  shoulderBall: 14,
  buildHead: buildLadyHead,
  buildWaist: (body, _skirt, _torsoHalfAt, _depth, _images, spec) => {
    body.add(waistRing(spec.waistHalf + 2, 0.8, 8, -14, toTexture(paintWaistband())));
  },
  extraFiles: [],
};

/* ---------- One puppet on stage ---------- */

class PuppetView {
  private puppet: Puppet;
  private look: Look;
  private root = new THREE.Group();
  private body = new THREE.Group();
  private head = new THREE.Group();
  private skirt = new THREE.Group();
  private neck = new THREE.Group();
  private overPants: ((below: number) => number) | null = null;
  private skirtBend = makeBend();
  private veilBend = makeBend();
  private arms: { pieces: THREE.Mesh[]; joint: THREE.Mesh; lengths: number[]; shoulder: 'ls' | 'rs'; elbow: 'le' | 're'; wrist: 'lh' | 'rh'; mirror: number }[] = [];
  private strings: THREE.Mesh[] = [];
  private shadow: THREE.Mesh;
  private torsoHalf: (y: number) => number = () => 0;
  private torsoMap!: THREE.Texture;

  // Reused every frame in update() so it does not allocate at 60fps
  private attach = new THREE.Vector3();
  private stringTop = new THREE.Vector3();
  private stringLine = new THREE.Vector3();

  constructor(scene: THREE.Scene, puppet: Puppet, look: Look) {
    this.puppet = puppet;
    this.look = look;
    this.root.add(this.body, this.head, this.skirt, this.neck);
    scene.add(this.root);

    this.shadow = new THREE.Mesh(
      new THREE.CircleGeometry(1, 40),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    scene.add(this.shadow);

    const thread = new THREE.CylinderGeometry(1.1, 1.1, 1, 6);
    const threadMaterial = new THREE.MeshBasicMaterial({ color: '#efe4cc', transparent: true, opacity: 0.8 });
    for (let i = 0; i < 4; i++) {
      const string = new THREE.Mesh(thread, threadMaterial);
      this.strings.push(string);
      scene.add(string);
    }
  }

  async build(): Promise<void> {
    const { look } = this;
    const { spec } = this.puppet;
    const files = [look.torso.file, ...look.bones.map((b) => b.file), ...look.extraFiles];
    const images = new Map<string, HTMLImageElement>();
    await Promise.all(files.map(async (f) => { images.set(f, await loadImage(f)); }));

    const torsoHalfAt = this.buildTorso(images.get(look.torso.file)!);
    this.torsoHalf = torsoHalfAt;
    this.overPants = look.buildWaist(this.body, this.skirt, torsoHalfAt, look.torso.depth, images, spec, this.skirtBend) || null;
    this.buildSkirt();
    look.buildHead(this.head, this.neck, this.veilBend);

    const limbs = look.bones.map((b) => limbFromArt(images.get(b.file)!, b));
    for (const [shoulder, elbow, wrist, mirror] of [['ls', 'le', 'lh', 1], ['rs', 're', 'rh', -1]] as const) {
      const pieces = limbs.map((limb) => {
        const mesh = new THREE.Mesh(limb.geometry, cloth(limb.texture, { roughness: 0.7 }));
        this.root.add(mesh);
        return mesh;
      });
      // A ball at the shoulder joint, so there is no gap between the arm and the chest
      const jointMaterial = look.shoulderColor
        ? new THREE.MeshStandardMaterial({ color: look.shoulderColor, roughness: 0.7, metalness: 0 })
        : cloth(this.torsoMap, { roughness: 0.7 });
      const joint = ball(jointMaterial, 0, 0, 0, look.shoulderBall);
      this.root.add(joint);
      this.arms.push({ pieces, joint, lengths: limbs.map((l) => l.length), shoulder, elbow, wrist, mirror });
    }
  }

  private buildTorso(img: HTMLImageElement): (y: number) => number {
    const art = this.look.torso;
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0);
    const outline = readOutline(canvas);

    const originX = art.ax * w;
    const originY = art.ay * h - art.y / art.scaleY;
    const half = (from: number, to: number): THREE.BufferGeometry => wrapOutline(outline, {
      originX, originY, scaleX: art.scale, scaleY: art.scaleY, depth: art.depth, from, to, waistFill: art.waistFill,
    });

    const front = padded(img, w, h);
    art.overpaint?.(front.getContext('2d')!, w, h);
    this.torsoMap = toTexture(front);
    this.body.add(new THREE.Mesh(half(-Math.PI / 2, Math.PI / 2), cloth(this.torsoMap)));

    // From behind: the same outline, then the same overpaint (e.g. the kurta's print) so front and back read as one cloth
    const back = padded(img, w, h);
    const g = back.getContext('2d')!;
    g.globalCompositeOperation = 'source-atop';
    let from = 0;
    for (const [color, to] of art.back) {
      g.fillStyle = color;
      g.fillRect(0, from * h, w, (to - from) * h);
      from = to;
    }
    art.overpaint?.(g, w, h);
    this.body.add(new THREE.Mesh(half(Math.PI / 2, Math.PI * 1.5), cloth(toTexture(back))));

    return (y: number): number => {
      const row = originY - y / art.scaleY;
      let best = outline.rows[0];
      for (const r of outline.rows) {
        if (Math.abs(r.y - row) < Math.abs(best.y - row)) best = r;
      }
      return filledHalf(outline, best.y, best.half, art.waistFill ?? 0) * art.scale;
    };
  }

  // The legs overlap down to the crotch and part below it. They hang in the skirt group, so they sway and twirl the same way.
  private buildPants(): void {
    const { hemY } = this.puppet.spec;
    const length = hemY - PANTS_FOOT_ROOM;
    // Only the man reaches buildPants (the lady's buildSkirt takes the skirt branch instead)
    const material = bendMaterial(cloth(toTexture(paintDhoti()), { side: THREE.DoubleSide }), this.skirtBend, skirtWeight(hemY));
    for (const side of [-1, 1]) {
      const leg = surface(56, 32, -Math.PI, Math.PI, (phi, t) => {
        const r = pantsRadius(t) * (1 + 0.035 * Math.sin(Math.PI * t) * Math.cos(phi * 9));
        const x = side * (PANTS_HIP_X + PANTS_SPREAD * t);
        return [x + r * Math.sin(phi), -length * t, r * Math.cos(phi), (phi + Math.PI) / TAU, 1 - t];
      });
      this.skirt.add(new THREE.Mesh(leg, material));
      const shoe = makeShoe();
      shoe.position.set(side * (PANTS_HIP_X + PANTS_SPREAD), -hemY + 9, 2);
      shoe.rotation.y = side * SHOE_SPLAY;
      this.skirt.add(shoe);
    }
  }

  private buildSkirt(): void {
    const { spec } = this.puppet;
    const style = this.look.skirt;
    if (!style) {
      this.buildPants();
      return;
    }
    const map = toTexture(paintSkirt({
      ...style, waistRadius: spec.waistHalf, hemRadius: spec.hemRadius, height: spec.hemY,
    }));
    map.wrapS = THREE.RepeatWrapping;

    // Real pleats that catch the light, growing towards the hem
    const pleats = style.panels;
    const geometry = surface(pleats * 8, 24, -Math.PI, Math.PI, (phi, t) => {
      const r = skirtRadius(spec, t) * (1 + 0.03 * t * Math.cos(phi * pleats + Math.PI));
      return [r * Math.sin(phi), -spec.hemY * t, r * Math.cos(phi), (phi + Math.PI) / TAU, 1 - t];
    });
    this.skirt.add(new THREE.Mesh(geometry, bendMaterial(cloth(map, { side: THREE.DoubleSide }), this.skirtBend, skirtWeight(spec.hemY))));

    if (style.bells) {
      const bellMaterial = goldMaterial;
      for (let i = 0; i < 18; i++) {
        const a = (i * TAU) / 18;
        this.skirt.add(ball(bellMaterial, Math.sin(a) * spec.hemRadius, -spec.hemY - 7, Math.cos(a) * spec.hemRadius, 7));
      }
    }
  }

  update(): void {
    const { puppet, look } = this;
    const J = puppet.joints;
    const { waist, neck, crown } = J;
    const local = (p: { x: number; y: number }): [number, number] => [p.x - waist.x, waist.y - p.y];

    this.root.position.set(waist.x, -waist.y, 0);
    this.root.rotation.y = puppet.facing + puppet.yaw;

    const lean = Math.atan2(neck.x - waist.x, waist.y - neck.y);
    const bow = puppet.bow * BOW_ANGLE;
    this.body.rotation.set(bow, 0, -lean);

    // Shoulders and head travel with the body as it bows forward
    const forward = (y: number): number => Math.sin(bow) * y;
    const [nx, ny] = local(neck);
    this.head.position.set(nx, ny * Math.cos(bow), forward(ny));
    const headLean = Math.atan2(crown.x - neck.x, neck.y - crown.y);
    this.head.rotation.set(bow + puppet.nod * NOD_ANGLE - FACE_UP, 0, -headLean);
    this.neck.position.copy(this.head.position);
    this.neck.rotation.set(bow, 0, -lean);
    this.veilBend.z.value = lean - headLean;
    this.veilBend.x.value = puppet.nod * NOD_ANGLE;

    const floorRoom = clamp((FLOOR_Y - waist.y) / puppet.spec.hemY, 0.5, 1);
    // Only a skirt flares and swings while walking; pants keep their shape.
    const flare = look.skirt ? puppet.flare : 0;
    this.skirt.scale.set(1 + 0.3 * flare, Math.min(floorRoom, 1 - 0.12 * flare), 1 + 0.3 * flare);
    const sway = look.skirt ? Math.atan2(puppet.hemX - waist.x, puppet.spec.hemY) : 0;
    this.skirt.rotation.set(0, -flare * 0.9, sway);
    // The top of the ghagra stays square to the waist, so it can't step out from under the body
    this.skirtBend.z.value = -lean - sway;
    this.skirtBend.x.value = bow;

    // Above the waist the arms sit against the chest; below it they hang in front of the ghagra.
    // They blend across the waist so the arm doesn't jump in depth there.
    // An arm that swings across the chest comes forward, so it stays in front of the body instead of going through it
    const armZ = (x: number, y: number): number => {
      const t = clamp(-y / puppet.spec.hemY, 0, 1);
      const over = this.overPants ? this.overPants(-y) : 0;
      // The kurta only matters where the arm is in front of it, not hanging beside it
      const lowerRadius = look.skirt
        ? skirtRadius(puppet.spec, t) * 1.03 * (1 + 0.3 * flare)
        : Math.max(pantsRadius(t), Math.sqrt(Math.max(over * over - x * x, 0)));
      const skirtZ = lowerRadius + ARM_CLEARANCE;
      const chest = clamp((y + 40) / 80, 0, 1);
      const across = clamp(1 - Math.abs(x) / Math.max(this.torsoHalf(y), 1), 0, 1);
      return skirtZ + (ARM_CHEST_Z + ARM_CROSS_Z * across - skirtZ) * chest + forward(Math.max(y, 0));
    };

    for (const arm of this.arms) {
      const points = [local(J[arm.shoulder]), local(J[arm.elbow]), local(J[arm.wrist])];
      arm.pieces.forEach((piece, i) => {
        const [x, y] = points[i];
        const z = armZ(x, y);
        let stretch = 1;
        if (i < 2) {
          const [nextX, nextY] = points[i + 1];
          const dx = nextX - x;
          const dy = nextY - y;
          const dz = armZ(nextX, nextY) - z;
          const flat = Math.hypot(dx, dy) || 1e-6;
          stretch = Math.hypot(flat, dz) / arm.lengths[i];
          // Swing in the picture plane, then tip forward towards the next joint
          armTurn.setFromAxisAngle(FLAT_Z, Math.atan2(dx, -dy));
          armAxis.set(dy / flat, -dx / flat, 0);
          armTilt.setFromAxisAngle(armAxis, Math.atan2(dz, flat));
          piece.quaternion.multiplyQuaternions(armTilt, armTurn);
        } else {
          piece.quaternion.copy(arm.pieces[1].quaternion);
        }
        piece.position.set(x, y, z);
        piece.scale.set(arm.mirror, stretch, 1);
      });
      const [sx, sy] = points[0];
      arm.joint.position.set(sx, sy, armZ(sx, sy));
    }

    this.root.updateMatrixWorld(true);
    const { attach, stringTop: top, stringLine: line } = this;
    for (let i = 0; i < 4; i++) {
      let anchor: 'head' | 'left' | 'right' | 'waist';
      if (i === 0) {
        anchor = 'head';
        this.head.localToWorld(attach.set(0, look.headTop, 0));
      } else if (i === 1 || i === 2) {
        anchor = i === 1 ? 'left' : 'right';
        const [lx, ly] = local(J[i === 1 ? 'lh' : 'rh']);
        this.root.localToWorld(attach.set(lx, ly, armZ(lx, ly)));
      } else {
        anchor = 'waist';
        this.body.localToWorld(attach.set(0, 30, -50));
      }
      top.set(puppet.anchors[anchor].x, -STRING_TOP_Y, 0);
      line.subVectors(top, attach);
      const string = this.strings[i];
      string.position.copy(attach).addScaledVector(line, 0.5);
      string.scale.set(1, line.length(), 1);
      string.quaternion.setFromUnitVectors(UP_VECTOR, line.normalize());
    }

    const lift = clamp((FLOOR_Y - puppet.spec.hemY - waist.y) / 500, 0, 1);
    const size = puppet.spec.hemRadius * (1 + 0.3 * flare) * (1 + lift * 0.4);
    this.shadow.position.set(puppet.hemX, -FLOOR_Y, 0);
    this.shadow.scale.set(size * 1.1, size * 0.9, 1);
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - lift * 0.7);
  }
}

/* ---------- The stage's 3D layer ---------- */

// Resolution steps the renderer falls back through when frames run long (software rendering is slow)
const RENDER_SCALES = [1, 0.85, 0.7, 0.5];
const NO_GPU_START_LEVEL = 2;
const SLOW_FRAME_MS = 24;
const SLOW_FRAMES_BEFORE_DROP = 30;

export class PuppetRenderer {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private views: PuppetView[] = [];
  private level = NO_GPU ? NO_GPU_START_LEVEL : 0;
  private slowFrames = 0;
  private sizeStale = false;

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !NO_GPU, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.resize();
    this.renderer.setClearColor(0x000000, 0);
    this.canvas = this.renderer.domElement;
    // Applied in render(), because changing the buffer size blanks the canvas until the next draw
    new ResizeObserver(() => { this.sizeStale = true; }).observe(this.canvas);
    const { width, height } = CONFIG.puppetCanvas;

    // Sees the z = 0 plane exactly as the old flat canvas, so the physics' pixel positions still line up with the stage
    const fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / 2 / CAMERA_DISTANCE));
    this.camera = new THREE.PerspectiveCamera(fov, width / height, 100, 9000);
    this.camera.position.set(width / 2, -height / 2, CAMERA_DISTANCE);

    this.scene.add(new THREE.HemisphereLight('#fff3df', '#7a5238', 2.1));
    const key = new THREE.DirectionalLight('#fff0d8', 2.3);
    key.position.set(-500, 800, 1600);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#ffb070', 0.9);
    rim.position.set(900, 300, -700);
    this.scene.add(rim);
  }

  async add(puppet: Puppet, kind: 'man' | 'lady'): Promise<void> {
    const view = new PuppetView(this.scene, puppet, kind === 'man' ? MAN_LOOK : LADY_LOOK);
    await view.build();
    this.views.push(view);
  }

  // The CSS size stays put; only the drawing buffer shrinks, so the stage layout does not move.
  // Draws no more pixels than the screen shows: 1600 wide fills only a 4K display
  private resize(): void {
    const { width, height } = CONFIG.puppetCanvas;
    const shown = this.renderer.domElement.clientWidth * window.devicePixelRatio;
    const fit = shown > 0 ? Math.min(1, shown / width) : 1;
    const scale = fit * RENDER_SCALES[this.level];
    this.renderer.setSize(Math.round(width * scale), Math.round(height * scale), false);
  }

  // Called once per frame with the time since the last one. Drops resolution after sustained slow frames.
  adapt(frameMs: number): void {
    if (frameMs < SLOW_FRAME_MS) {
      this.slowFrames = Math.max(0, this.slowFrames - 1);
      return;
    }
    if (++this.slowFrames < SLOW_FRAMES_BEFORE_DROP || this.level === RENDER_SCALES.length - 1) return;
    this.slowFrames = 0;
    this.level++;
    this.resize();
  }

  render(): void {
    if (this.sizeStale) {
      this.sizeStale = false;
      this.resize();
    }
    for (const view of this.views) view.update();
    this.renderer.render(this.scene, this.camera);
  }
}
