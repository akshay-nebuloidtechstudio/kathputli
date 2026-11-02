import './style.css';
import { CONFIG } from './config';
import { createStage } from './stage';

async function main(): Promise<void> {
  const stageRoot = document.getElementById('stage') as HTMLElement;

  const puppetCanvas = document.createElement('canvas');
  puppetCanvas.width = CONFIG.puppetCanvas.width;
  puppetCanvas.height = CONFIG.puppetCanvas.height;
  const ctx = puppetCanvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas not available');

  await createStage(stageRoot, puppetCanvas);

  const frame = (t: number): void => {
    // Test puppet: a ball swinging on a string, until puppets.ts is moved in
    ctx.clearRect(0, 0, puppetCanvas.width, puppetCanvas.height);
    const x = puppetCanvas.width / 2 + Math.sin(t / 600) * 300;
    ctx.strokeStyle = '#efe4cc';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 600); ctx.stroke();
    ctx.fillStyle = '#d6336c';
    ctx.beginPath(); ctx.arc(x, 650, 50, 0, Math.PI * 2); ctx.fill();

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

main().catch((err: unknown) => console.error('Stage failed to load:', err));