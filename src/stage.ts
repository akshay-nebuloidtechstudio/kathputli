import { CONFIG } from './config';

async function loadLayer(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

// Cycles renders with the puppets between them: back, puppets, front
export async function createStage(
  root: HTMLElement,
  puppetCanvas: HTMLCanvasElement
): Promise<void> {
  const [back, front] = await Promise.all([
    loadLayer(CONFIG.layers.back),
    loadLayer(CONFIG.layers.front),
  ]);

  const { left, top, width, height } = CONFIG.puppetPanel;
  puppetCanvas.style.left = `${left}%`;
  puppetCanvas.style.top = `${top}%`;
  puppetCanvas.style.width = `${width}%`;
  puppetCanvas.style.height = `${height}%`;

  root.append(back, puppetCanvas, front);
}
