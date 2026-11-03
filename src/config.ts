export interface KioskConfig {
    stageFile: string;
    cameraName: string;
    puppetMarker: string;
    puppetFallback: [number, number, number];
    floorMaterial: string;
    layers: { back: string; front: string };
    puppetPanel: { left: number; top: number; width: number; height: number };
    backdrop: { file: string; width: number; bottom: number; z: number };
    camera: { position: [number, number, number]; target: [number, number, number]; fov: number; aspect: number };
    panelWidth: number;
    puppetCanvas: { width: number; height: number};
}

export const CONFIG: KioskConfig = {
    stageFile: '/models/stage.glb',
    cameraName: "KioskCam",
    puppetMarker: "PuppetStage",
    puppetFallback: [0, 0.2, -9.365],   // centre of the rug
    floorMaterial: 'Material.014',
    layers: { back: '/stage/back.png', front: '/stage/front.png' },
    // Percent of the 16:9 frame. Reaches the top of the frame so strings vanish behind the front layer
    puppetPanel: { left: 26.5, top: 0, width: 47, height: 88.78 },
    backdrop: { file: '/artwork/3891.png', width: 25.7, bottom: 0.2, z: -23 },
    camera: { position: [0, 9.1, 46], target: [0, 8.6, 0], fov: 25.5, aspect: 16 / 9 },
    panelWidth: 3.0,
    puppetCanvas: { width: 1600, height: 1700 }
}