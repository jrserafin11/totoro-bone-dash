import type { PowerUpId } from '../game/types';
import magnetIconUrl from '../assets/icons/power-magnet.webp';
import zoomiesIconUrl from '../assets/icons/power-zoomies.webp';
import barkIconUrl from '../assets/icons/power-bark.webp';
import bubbleIconUrl from '../assets/icons/power-bubble.webp';
import slowmoIconUrl from '../assets/icons/power-slowmo.webp';
import glideIconUrl from '../assets/icons/power-glide.webp';
import burrowIconUrl from '../assets/icons/power-burrow.webp';

export const POWER_ICON_URLS: Record<PowerUpId, string> = {
  magnet: magnetIconUrl,
  zoomies: zoomiesIconUrl,
  bark: barkIconUrl,
  bubble: bubbleIconUrl,
  slowmo: slowmoIconUrl,
  glide: glideIconUrl,
  burrow: burrowIconUrl,
};

export function getPowerIconUrl(id: PowerUpId): string {
  return POWER_ICON_URLS[id];
}

export function renderPowerIcon(id: PowerUpId, className?: string): string {
  const cls = className ? `power-badge-img ${className}` : 'power-badge-img';
  return `<img class="${cls}" src="${POWER_ICON_URLS[id]}" alt="" aria-hidden="true" width="160" height="160" decoding="async" draggable="false" />`;
}
