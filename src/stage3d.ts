import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { CONFIG } from './config';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface Stage {
  render(): void;
}

function findCamera(gltf: GLTF): THREE.PerspectiveCamera {
  const named = gltf.scene.getObjectByName(CONFIG.cameraName);
  if (named instanceof THREE.PerspectiveCamera) return named;

  const first = gltf.cameras.find(
    (c): c is THREE.PerspectiveCamera => c instanceof THREE.PerspectiveCamera
  );
  if (first) return first;

  console.warn(`No ${CONFIG.cameraName} in stage.glb, using a default camera`);
  const { position, target, fov, aspect } = CONFIG.camera;
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 1000);
  cam.position.set(...position);
  cam.lookAt(...target);
  return cam;
}

// Faint plaster blotches, standing in for the floor's Blender material
function mottledTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('2D canvas not available');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 500; i++) {
    const x = Math.random() * c.width;
    const y = Math.random() * c.height;
    const r = 30 + Math.random() * 110;
    const blotch = ctx.createRadialGradient(x, y, 0, x, y, r);
    blotch.addColorStop(0, 'rgba(120, 80, 60, 0.025)');
    blotch.addColorStop(1, 'rgba(120, 80, 60, 0)');
    ctx.fillStyle = blotch;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export async function createStage(
  canvas: HTMLCanvasElement,
  puppetCanvas: HTMLCanvasElement
): Promise<Stage> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;   // keeps the contrast of the Blender render
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  scene.fog = new THREE.Fog('#000000', 72, 130);   // far sand fades into the dark

  // A little soft fill, so the shadowed parts of the arch keep their colour
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.2;

  // Warm stage lamp in front of the arch, leaving the far sand in the dark
  const key = new THREE.SpotLight(0xffcfa6, 6500, 0, 0.36, 1, 2);
  key.position.set(0, 30, 42);
  key.target.position.set(0, -3, -4);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  key.shadow.camera.near = 10;
  key.shadow.camera.far = 120;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.05;
  scene.add(key, key.target);

  // Smaller lamp on the arch, for the sheen on the curtains and the blue of the paint
  const archLamp = new THREE.SpotLight(0xffe0c8, 500, 0, 0.4, 1, 2);
  archLamp.position.set(0, 14, 26);
  archLamp.target.position.set(0, 9, 0);
  scene.add(archLamp, archLamp.target);

  // Nothing in the set moves, so the shadows only need drawing once
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;

  const gltf = await new GLTFLoader().loadAsync(CONFIG.stageFile);
    gltf.scene.traverse((o) => console.log(o.type, o.name));
  gltf.scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    // The sand's Blender material doesn't export to glTF, it arrives plain white
    const isSand = o.material.name.startsWith('sand');
    const isFloor = o.material.name === CONFIG.floorMaterial;
    if (isSand) o.material.color.set('#c08a66');
    if (isFloor) {
      o.material.color.set('#f2bd9a');
      o.material.map = mottledTexture();
    }
    // Curtains export as see-through, which lets the painted arch show through them
    if (o.material.name.startsWith('rajasthan curtains')) {
      o.material.transparent = false;
      o.material.depthWrite = true;
    }
    // Painted decals would cast solid rectangles of shadow
    o.castShadow = !o.material.transparent;
    o.receiveShadow = true;
    // Gloss on flat paint catches the lamp and greys it out; curtains and trim keep their sheen
    if (isSand || isFloor || o.material.transparent) {
      o.material.metalness = 0;
      o.material.roughness = 1;
    }
    // Keeps the rug and floor borders sharp at this low viewing angle
    if (o.material.map) o.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  });
  scene.add(gltf.scene);
  const camera = findCamera(gltf);

  // Painted backdrop, seen through the arch; unlit so the fair lights stay bright
  const backdropMap = await new THREE.TextureLoader().loadAsync(CONFIG.backdrop.file);
  backdropMap.colorSpace = THREE.SRGBColorSpace;
  backdropMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const backdropHeight = (CONFIG.backdrop.width * backdropMap.image.height) / backdropMap.image.width;
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(CONFIG.backdrop.width, backdropHeight),
    new THREE.MeshBasicMaterial({ map: backdropMap, toneMapped: false, fog: false })
  );
  backdrop.position.set(0, CONFIG.backdrop.bottom + backdropHeight / 2, CONFIG.backdrop.z);
  scene.add(backdrop);

  // The puppets are drawn on a 2D canvas, shown on a flat panel inside the arch
  const texture = new THREE.CanvasTexture(puppetCanvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const w = CONFIG.panelWidth;
  const h = (w * puppetCanvas.height) / puppetCanvas.width;
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
  );

  const marker = gltf.scene.getObjectByName(CONFIG.puppetMarker);
  if (marker) marker.getWorldPosition(panel.position);
  else {
    console.warn(`No ${CONFIG.puppetMarker} empty in stage.glb, panel placed on the rug`);
    panel.position.set(...CONFIG.puppetFallback);
  }
  panel.position.y += h / 2;   // stand the panel on the rug
  scene.add(panel);

  const baseFov = camera.fov;
  const resize = (): void => {
    const cw = window.innerWidth;
    const ch = window.innerHeight;
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch;
    // Windows narrower than the framing widen the view, so the arch is never cropped
    const squeeze = Math.max(1, CONFIG.camera.aspect / camera.aspect);
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(baseFov) / 2) * squeeze));
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', resize);
  resize();

  return {
    render(): void {
      texture.needsUpdate = true;
      renderer.render(scene, camera);
    },
  };
}