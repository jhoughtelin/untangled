import { Application } from 'pixi.js';

async function init() {
  const app = new Application();
  await app.init({
    background: '#1a1a2e',
    resizeTo: window,
    antialias: true,
    resolution: window.devicePixelRatio || 1,
    autoDensity: true,
  });

  const container = document.getElementById('game-canvas');
  if (!container) throw new Error('Missing #game-canvas element');
  container.appendChild(app.canvas);

  console.log('Connect the Dots initialized');
}

init().catch(console.error);
