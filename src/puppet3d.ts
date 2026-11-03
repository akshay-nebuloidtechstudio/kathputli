// Draws the puppets in real 3D. The painted PNGs are wrapped round shapes taken from their own outlines.

import * as THREE from 'three';
import { CONFIG } from './config';
import { FLOOR_Y, type Puppet } from './puppets';
import {
  paintLadyFace, paintManFace, paintSkirt, paintWaistband, paintTurban, paintTurbanTail,
  paintFeather, paintVeil, FACE_COLORS, type FaceArea,
} from './puppetArt';

const BASE = '/katputli body/';
const TAU = Math.PI * 2;
const CAMERA_DISTANCE = 4200;
const STRING_TOP_Y = 40;
const NOD_ANGLE = 0.55;
const BOW_ANGLE = 0.38;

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

interface Outline { rows: { y: number; cx: number; half: number }[]; width: number; height: number; }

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
  return { rows, width, height };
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
}): THREE.BufferGeometry {
  const { originX, originY, scaleX, scaleY, depth, from = -Math.PI, to = Math.PI, rounded = true } = opts;
  const first = o.rows[0].y;
  const last = o.rows[o.rows.length - 1].y;
  return surface(20, Math.min(o.rows.length - 1, 48), from, to, (phi, t) => {
    const r = sampleOutline(o, t);
    let half = Math.max(r.half - 1, 0);
    if (rounded) {
      // Ends close like a rounded cap instead of a flat disc
      const cap = Math.min(half * 0.6, 16) || 1;
      const d = Math.min(r.y - first, last - r.y);
      if (d < cap) half *= Math.sqrt(Math.max(1 - (1 - d / cap) ** 2, 0.0001));
    }
    const px = r.cx + half * Math.sin(phi);
    return [
      (px - originX) * scaleX,
      -(r.y - originY) * scaleY,
      half * depth * Math.cos(phi) * scaleX,
      px / o.width,
      1 - r.y / o.height,
    ];
  });
}

interface BoneArt { file: string; scale: number; top: [number, number]; end: [number, number]; depth: number; }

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

  const outline = readOutline(canvas);
  const geometry = wrapOutline(outline, { originX: axisX, originY: topY, scaleX: art.scale, scaleY: art.scale, depth: art.depth });
  return { geometry, texture: toTexture(padded(canvas, size, size)), length: Math.hypot(dx, dy) * art.scale };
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

interface TorsoArt { file: string; scale: number; scaleY: number; ax: number; ay: number; y: number; depth: number; back: [string, number][]; }

interface Look {
  torso: TorsoArt;
  bones: [BoneArt, BoneArt, BoneArt];
  skirt: { panels: number; colorA: string; colorB: string; seam: string; hem: string; mirrors: boolean; bells: boolean };
  headTop: number;
  buildHead: (head: THREE.Group, neck: THREE.Group, veilBend: Bend) => void;
  buildWaist: (body: THREE.Group, skirt: THREE.Group, torsoHalfAt: (y: number) => number, depth: number, images: Map<string, HTMLImageElement>, spec: Puppet['spec'], skirtBend: Bend) => void;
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
const MAN_FACE: [number, number][] = [[170, 0], [180, 55], [200, 85], [240, 100], [280, 98], [320, 88], [350, 65], [375, 35], [388, 0]];

function buildManHead(head: THREE.Group): void {
  const S = MAN_HEAD_SCALE;
  const N = MAN_HEAD_NECK;
  const y = (ref: number): number => (N - ref) * S;
  const DEPTH = 0.88;

  head.add(neckMesh(N, 360, 450, 44, S));
  const collar = new THREE.Mesh(new THREE.TorusGeometry(47 * S, 7 * S, 10, 28), goldMaterial);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = y(438);
  head.add(collar);

  head.add(faceShell(paintManFace(), MAN_FACE, N, S, DEPTH));
  head.add(backShell(MAN_FACE, N, S, DEPTH, hairMaterial));

  for (const side of [-1, 1]) {
    head.add(ball(skinMaterial, side * 100 * S, y(296), 0, 12 * S, 28 * S, 18 * S));
    head.add(ball(goldMaterial, side * 104 * S, y(332), 6 * S, 11 * S));
  }

  // The turban's lower edge rises over the forehead and drops behind the head
  const brimAt = (phi: number): number => {
    const front = (Math.cos(phi) + 1) / 2;
    return 300 - 128 * front * front;
  };
  const turbanMap = toTexture(paintTurban());
  turbanMap.wrapS = THREE.RepeatWrapping;
  const dome = surface(48, 30, -Math.PI, Math.PI, (phi, t) => {
    const bottom = brimAt(phi);
    const refY = 70 + (bottom - 70) * t;
    const lift = Math.sin(Math.min(t * 2.2, 1) * Math.PI * 0.5);
    const bulge = 136 * lift * (1 - 0.1 * t);
    return [
      bulge * Math.sin(phi) * S,
      (N - refY) * S,
      bulge * 0.94 * Math.cos(phi) * S,
      (phi + Math.PI) / TAU,
      1 - t,
    ];
  });
  head.add(new THREE.Mesh(dome, cloth(turbanMap, { side: THREE.DoubleSide })));

  // Brooch on the front of the turban
  const pinY = y(143);
  const pinZ = 128 * S;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(22 * S, 24 * S, 8 * S, 24), goldMaterial);
  pin.rotation.x = Math.PI / 2 - 0.2;
  pin.position.set(0, pinY, pinZ);
  head.add(pin);
  head.add(ball(new THREE.MeshStandardMaterial({ color: FACE_COLORS.sindoor, roughness: 0.25 }), 0, pinY, pinZ + 6 * S, 12 * S));
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    head.add(ball(pearlMaterial, Math.cos(a) * 28 * S, pinY + Math.sin(a) * 28 * S, pinZ + 2 * S, 6.5 * S));
  }

  // Feather: two crossed cards, so it still has width when he turns side-on
  const featherMaterial = new THREE.MeshStandardMaterial({
    map: toTexture(paintFeather()), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9,
  });
  const card = new THREE.PlaneGeometry(240 * S, 190 * S);
  for (const turn of [0, Math.PI / 2]) {
    const feather = new THREE.Mesh(card, featherMaterial);
    feather.position.set(0, y(30), 26 * S);
    feather.rotation.y = turn;
    head.add(feather);
  }

  // Tails hang behind the ears down to the shoulders
  const tailMaterial = cloth(toTexture(paintTurbanTail()), { side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const tail = surface(6, 16, -1, 1, (w, t) => {
      const refY = 262 + 195 * t;
      const reach = 92 - 26 * t;
      return [side * (reach + w * 19) * S, (N - refY) * S, (-22 - 12 * t + Math.abs(w) * -4) * S, (w + 1) / 2, 1 - t];
    });
    head.add(new THREE.Mesh(tail, tailMaterial));
  }
}

const LADY_HEAD_NECK = 352;
const LADY_HEAD_SCALE = 0.414;
const LADY_FACE: [number, number][] = [[40, 0], [52, 55], [80, 85], [120, 94], [165, 92], [205, 80], [235, 62], [258, 40], [274, 18], [282, 0]];
const VEIL_SHAPE: [number, number][] = [[6, 0], [30, 72], [80, 110], [140, 122], [190, 128], [300, 152], [392, 205], [600, 300], [800, 322]];
const VEIL_OPENING: [number, number][] = [[6, 0], [34, 0.05], [70, 0.75], [120, 1.2], [300, 1.25], [800, 1.15]];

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
    const refY = 6 + (800 - 6) * t;
    const r = interpolate(VEIL_SHAPE, refY);
    const open = interpolate(VEIL_OPENING, refY);
    const phi = open + (TAU - 2 * open) * s;
    const depth = refY < 260 ? 1 : 1 - 0.45 * Math.min((refY - 260) / 200, 1);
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

const MAN_LOOK: Look = {
  torso: { file: 'men upperbody.png', scale: 0.405, scaleY: 0.405, ax: 0.493, ay: 0.994, y: 5, depth: 0.66, back: [['#f6ecd0', 1]] },
  bones: [
    { file: 'men biceps.png', scale: 0.29, top: [0.57, 0.09], end: [0.34, 0.93], depth: 0.95 },
    { file: 'men forearm.png', scale: 0.38, top: [0.5, 0.09], end: [0.5, 0.92], depth: 0.95 },
    { file: 'men hand.png', scale: 0.31, top: [0.5, 0.1], end: [0.45, 0.95], depth: 0.4 },
  ],
  skirt: { panels: 18, colorA: '#f8eed2', colorB: '#f3e5c2', seam: '#c9a24a', hem: '#c9182b', mirrors: false, bells: false },
  headTop: (MAN_HEAD_NECK - 70) * MAN_HEAD_SCALE,
  buildHead: buildManHead,
  // The red sash goes all the way round, so it never disappears as he turns
  buildWaist: (body, skirt, torsoHalfAt, depth, images, spec, skirtBend) => {
    const half = Math.max(torsoHalfAt(-10) + 6, spec.waistHalf + 6);
    const ringDepth = Math.min(depth + 0.2, 0.95);
    body.add(waistRing(half, ringDepth, 36, -14, toTexture(paintWaistband(false))));

    const belt = images.get('men belt.png')!;
    const canvas = document.createElement('canvas');
    canvas.width = belt.naturalWidth;
    canvas.height = belt.naturalHeight;
    canvas.getContext('2d')!.drawImage(belt, 0, 0);

    const scale = 0.83;
    const w = belt.naturalWidth * scale;
    const h = belt.naturalHeight * scale;
    const KNOT_V = 0.343;
    const [left, right, top, bottom] = [0.3, 0.74, 0.32, 0.74];
    const geometry = surface(16, 30, 0, 1, (s, t) => {
      const fx = left + (right - left) * s;
      const fy = top + (bottom - top) * t;
      const x = (fx - 0.5) * w;
      const y = 14 - (fy - KNOT_V) * h;
      const onBand = half * ringDepth * Math.sqrt(Math.max(1 - (x / (half * 1.05)) ** 2, 0)) + 4;
      const skirtT = Math.max(-y, 0) / spec.hemY;
      const r = skirtRadius(spec, skirtT) * (1 + 0.03 * skirtT) + 5;
      const onSkirt = Math.sqrt(Math.max(r * r - x * x, 0));
      return [x, y, Math.max(onBand, y < 0 ? onSkirt : 0), fx, 1 - fy];
    });
    skirt.add(new THREE.Mesh(
      geometry,
      bendMaterial(
        new THREE.MeshStandardMaterial({ map: toTexture(canvas), alphaTest: 0.45, roughness: 0.82, side: THREE.DoubleSide }),
        skirtBend,
        skirtWeight(spec.hemY),
      ),
    ));
  },
  extraFiles: ['men belt.png'],
};

const LADY_LOOK: Look = {
  torso: { file: 'lady upperbody.png', scale: 2, scaleY: 1.56, ax: 0.5, ay: 0.98, y: 4, depth: 0.6, back: [['#15703f', 0.74], ['#f3c588', 1]] },
  bones: [
    { file: 'lady arm biceps.png', scale: 0.315, top: [0.7, 0.1], end: [0.42, 0.93], depth: 0.95 },
    { file: 'lady arm forearms.png', scale: 0.37, top: [0.45, 0.15], end: [0.5, 0.95], depth: 0.95 },
    { file: 'lady hands.png', scale: 0.335, top: [0.5, 0.1], end: [0.45, 0.9], depth: 0.4 },
  ],
  skirt: { panels: 14, colorA: '#f6a51c', colorB: '#c9142e', seam: '#7c0f1c', hem: '#14713f', mirrors: true, bells: true },
  headTop: (LADY_HEAD_NECK - 6) * LADY_HEAD_SCALE,
  buildHead: buildLadyHead,
  buildWaist: (body, _skirt, _torsoHalfAt, _depth, _images, spec) => {
    body.add(waistRing(spec.waistHalf + 2, 0.8, 8, -14, toTexture(paintWaistband(true))));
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
  private skirtBend = makeBend();
  private veilBend = makeBend();
  private arms: { pieces: THREE.Mesh[]; lengths: number[]; shoulder: 'ls' | 'rs'; elbow: 'le' | 're'; wrist: 'lh' | 'rh'; mirror: number }[] = [];
  private strings: THREE.Mesh[] = [];
  private shadow: THREE.Mesh;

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
    look.buildWaist(this.body, this.skirt, torsoHalfAt, look.torso.depth, images, spec, this.skirtBend);
    this.buildSkirt();
    look.buildHead(this.head, this.neck, this.veilBend);

    const limbs = look.bones.map((b) => limbFromArt(images.get(b.file)!, b));
    for (const [shoulder, elbow, wrist, mirror] of [['ls', 'le', 'lh', 1], ['rs', 're', 'rh', -1]] as const) {
      const pieces = limbs.map((limb) => {
        const mesh = new THREE.Mesh(limb.geometry, cloth(limb.texture, { roughness: 0.7 }));
        this.root.add(mesh);
        return mesh;
      });
      this.arms.push({ pieces, lengths: limbs.map((l) => l.length), shoulder, elbow, wrist, mirror });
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
      originX, originY, scaleX: art.scale, scaleY: art.scaleY, depth: art.depth, from, to,
    });

    this.body.add(new THREE.Mesh(half(-Math.PI / 2, Math.PI / 2), cloth(toTexture(padded(img, w, h)))));

    // From behind: the same outline in plain cloth
    const back = padded(img, w, h);
    const g = back.getContext('2d')!;
    g.globalCompositeOperation = 'source-atop';
    let from = 0;
    for (const [color, to] of art.back) {
      g.fillStyle = color;
      g.fillRect(0, from * h, w, (to - from) * h);
      from = to;
    }
    this.body.add(new THREE.Mesh(half(Math.PI / 2, Math.PI * 1.5), cloth(toTexture(back))));

    return (y: number): number => {
      const row = originY - y / art.scaleY;
      let best = outline.rows[0];
      for (const r of outline.rows) {
        if (Math.abs(r.y - row) < Math.abs(best.y - row)) best = r;
      }
      return best.half * art.scale;
    };
  }

  private buildSkirt(): void {
    const { spec } = this.puppet;
    const style = this.look.skirt;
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
    this.head.rotation.set(bow + puppet.nod * NOD_ANGLE, 0, -headLean);
    this.neck.position.copy(this.head.position);
    this.neck.rotation.set(bow, 0, -lean);
    this.veilBend.z.value = lean - headLean;
    this.veilBend.x.value = puppet.nod * NOD_ANGLE;

    const floorRoom = clamp((FLOOR_Y - waist.y) / puppet.spec.hemY, 0.5, 1);
    const flare = puppet.flare;
    this.skirt.scale.set(1 + 0.3 * flare, Math.min(floorRoom, 1 - 0.12 * flare), 1 + 0.3 * flare);
    const sway = Math.atan2(puppet.hemX - waist.x, puppet.spec.hemY);
    this.skirt.rotation.set(0, -flare * 0.9, sway);
    // The top of the ghagra stays square to the waist, so it can't step out from under the body
    this.skirtBend.z.value = -lean - sway;
    this.skirtBend.x.value = bow;

    for (const arm of this.arms) {
      const points = [local(J[arm.shoulder]), local(J[arm.elbow]), local(J[arm.wrist])];
      let angle = 0;
      arm.pieces.forEach((piece, i) => {
        const [x, y] = points[i];
        let stretch = 1;
        if (i < 2) {
          const [nextX, nextY] = points[i + 1];
          const dx = nextX - x;
          const dy = nextY - y;
          angle = Math.atan2(dx, -dy);
          stretch = Math.hypot(dx, dy) / arm.lengths[i];
        }
        piece.position.set(x, y, forward(Math.max(y, 0)));
        piece.rotation.set(0, 0, angle);
        piece.scale.set(arm.mirror, stretch, 1);
      });
    }

    this.root.updateMatrixWorld(true);
    const attach = new THREE.Vector3();
    const top = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const line = new THREE.Vector3();
    const ends: { from: () => void; anchor: 'head' | 'left' | 'right' | 'waist' }[] = [
      { from: () => this.head.localToWorld(attach.set(0, look.headTop, 0)), anchor: 'head' },
      { from: () => this.root.localToWorld(attach.set(...local(J.lh), 0)), anchor: 'left' },
      { from: () => this.root.localToWorld(attach.set(...local(J.rh), 0)), anchor: 'right' },
      { from: () => this.body.localToWorld(attach.set(0, 30, -50)), anchor: 'waist' },
    ];
    ends.forEach(({ from, anchor }, i) => {
      from();
      top.set(puppet.anchors[anchor].x, -STRING_TOP_Y, 0);
      line.subVectors(top, attach);
      const string = this.strings[i];
      string.position.copy(attach).addScaledVector(line, 0.5);
      string.scale.set(1, line.length(), 1);
      string.quaternion.setFromUnitVectors(up, line.normalize());
    });

    const lift = clamp((FLOOR_Y - puppet.spec.hemY - waist.y) / 500, 0, 1);
    const size = puppet.spec.hemRadius * (1 + 0.3 * flare) * (1 + lift * 0.4);
    this.shadow.position.set(puppet.hemX, -FLOOR_Y, 0);
    this.shadow.scale.set(size * 1.1, size * 0.9, 1);
    (this.shadow.material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - lift * 0.7);
  }
}

/* ---------- The stage's 3D layer ---------- */

export class PuppetRenderer {
  readonly canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private views: PuppetView[] = [];

  constructor() {
    const { width, height } = CONFIG.puppetCanvas;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.renderer.setClearColor(0x000000, 0);
    this.canvas = this.renderer.domElement;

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

  render(): void {
    for (const view of this.views) view.update();
    this.renderer.render(this.scene, this.camera);
  }
}
