import './styles/main.css';
import { GameEngine } from './game/GameEngine';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const hudRoot = document.getElementById('hud-root');

if (!canvas || !hudRoot) {
  throw new Error('Missing #game-canvas or #hud-root element');
}

const engine = new GameEngine(canvas, hudRoot);

if (import.meta.env.DEV) {
  const devStage = new URLSearchParams(window.location.search).get('devMinigame');
  if (devStage === 'park' || devStage === 'canyon') {
    window.setTimeout(() => engine.triggerDevMinigame(devStage), 120);
  }
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      // Ignore registration failures in restricted/non-secure contexts
    });
  });
}
