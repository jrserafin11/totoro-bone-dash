import './styles/main.css';
import { isDogSkinId } from './game/config';
import { GameEngine } from './game/GameEngine';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
const hudRoot = document.getElementById('hud-root');

if (!canvas || !hudRoot) {
  throw new Error('Missing #game-canvas or #hud-root element');
}

const engine = new GameEngine(canvas, hudRoot);

if (import.meta.env.DEV) {
  const params = new URLSearchParams(window.location.search);
  const devStageRaw = params.get('devMinigame');
  const devSkinRaw = params.get('devSkin');
  const devSkin = isDogSkinId(devSkinRaw) ? devSkinRaw : undefined;
  if (devStageRaw) {
    const [stagePart, mgSuffix] = devStageRaw.split(':');
    const devMgRaw = mgSuffix ?? params.get('mg');
    const resolvedMgId =
      devMgRaw === 'bazooka' || devMgRaw === 'bone_bazooka_blast'
        ? 'bone_bazooka_blast'
        : devMgRaw === 'snake' || devMgRaw === 'long_dog_snake'
          ? 'long_dog_snake'
          : stagePart === 'bazooka'
            ? 'bone_bazooka_blast'
            : undefined;
    if (
      stagePart === 'park' ||
      stagePart === 'canyon' ||
      stagePart === 'alley' ||
      stagePart === 'alps'
    ) {
      window.setTimeout(() => engine.triggerDevMinigame(stagePart, resolvedMgId, devSkin), 120);
    } else if (stagePart === 'bazooka') {
      window.setTimeout(() => engine.triggerDevMinigame('park', 'bone_bazooka_blast', devSkin), 120);
    }
  }
  const devContinue = params.get('devContinue');
  if (
    devContinue === 'net' ||
    devContinue === 'missed-turn' ||
    devContinue === 'anvil' ||
    devContinue === 'crash'
  ) {
    const devBonesRaw = params.get('devBones');
    const devBones = devBonesRaw !== null ? Number(devBonesRaw) : undefined;
    window.setTimeout(() => engine.triggerDevContinue(devContinue, devBones), 120);
  }
  const devCountdown = params.get('devCountdown');
  if (
    devCountdown === 'paused' ||
    devCountdown === 'pause' ||
    devCountdown === 'continue' ||
    devCountdown === 'minigame'
  ) {
    window.setTimeout(() => engine.triggerDevCountdown(devCountdown), 120);
  }
  const devDetour = params.get('devDetour');
  if (
    devDetour === 'park' ||
    devDetour === 'canyon' ||
    devDetour === 'alley' ||
    devDetour === 'alps'
  ) {
    const sideRaw = params.get('side');
    const side: -1 | 1 = sideRaw === '-1' ? -1 : 1;
    const play = params.get('play') === '1';
    window.setTimeout(() => engine.triggerDevDetour(devDetour, side, !play), 120);
  }
  const devPowerBonesRaw = params.get('devPowerBones');
  if (devPowerBonesRaw !== null && Number.isFinite(Number(devPowerBonesRaw))) {
    const seededBones = Number(devPowerBonesRaw);
    window.setTimeout(() => engine.triggerDevSeedBank(seededBones), 120);
  }
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {
      // Ignore registration failures in restricted/non-secure contexts
    });
  });
}
