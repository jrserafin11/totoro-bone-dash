import type { PowerUpId } from '../game/types';

// Totoro black-and-tan dachshund palette:
// - Coat: #1f1f24, Tan accents: #d98236, Comic ink: #18181b
const MAGNET_ICON_BODY = `
  <g stroke="#18181b" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18 19 L25 9 L31 15 L39 7 L43 17 L55 15 L47 24" fill="#ffd43b" stroke-width="3.2"/>
    <path d="M22 25 L26 16 C28 12 34 14 32 18 L28 28 Z" fill="#e2e8f0" stroke-width="3.8"/>
    <path d="M40 31 L44 21 C46 17 52 19 50 23 L46 34 Z" fill="#e2e8f0" stroke-width="3.8"/>
    <path d="M20 26 C15 39 20 51 31 54 C42 57 52 50 56 37 L46 34 C44 41 39 45 34 44 C29 42 27 36 29 29 Z" fill="#ef4444" stroke-width="4"/>
    <path d="M23.5 34 C22.5 39 24.5 44 28 46.5" stroke="#fff3e0" stroke-width="2.6"/>
    <path d="M6 46 C10 41 15 39 21 41 L19 52 C14 54 9 54 6 51 Z" fill="#1f1f24" stroke-width="3.8"/>
    <path d="M16 40 C21 37 28 38 30 43 C31 48 26 53 20 52 C16 51 14 45 16 40 Z" fill="#d98236" stroke-width="3.8"/>
    <path d="M23 43 L28 42 M23 47 L28 47" stroke-width="2.6"/>
  </g>
`;

const ZOOMIES_ICON_BODY = `
  <g stroke="#18181b" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7 22 H19 M5 32 H16 M9 42 H20" stroke="#ffd43b" stroke-width="4"/>
    <path d="M7 22 H19 M5 32 H16 M9 42 H20" stroke="#18181b" stroke-width="2.2"/>
    <ellipse cx="38" cy="34" rx="18" ry="16" fill="#38bdf8" stroke-width="4"/>
    <ellipse cx="39" cy="34" rx="11.5" ry="9.5" fill="#bae6fd" stroke-width="3.2"/>
    <path d="M27 25 C34 19 47 21 51 30 M28 44 C37 49 49 45 52 36" stroke="#18181b" stroke-width="3"/>
    <path d="M40 16 C43 11 49 11 52 15 L47 21 Z" fill="#1f1f24" stroke-width="3.5"/>
    <path d="M47 13 C52 12 57 16 55 21 C53 25 48 25 45 21 Z" fill="#d98236" stroke-width="3.5"/>
    <path d="M31 46 C33 52 39 55 44 52 L42 45 Z" fill="#1f1f24" stroke-width="3.5"/>
    <path d="M41 47 C46 46 50 50 48 54 C46 58 40 57 38 52 Z" fill="#d98236" stroke-width="3.5"/>
    <polygon points="33,12 20,31 30,31 23,49 41,27 31,27" fill="#ffd43b" stroke-width="3.6"/>
  </g>
`;

const BARK_ICON_BODY = `
  <g stroke="#18181b" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 18 C16 11 26 11 31 18 L39 21 C42 22 42 27 37 28 L26 29 L36 37 C37 41 33 45 27 44 L17 41 L14 50 L6 48 Z" fill="#1f1f24" stroke-width="3.8"/>
    <path d="M23 28 L35 37 C34 42 29 45 23 42 L17 38 Z" fill="#d98236" stroke-width="3.2"/>
    <path d="M25 27 L34 28 L31 35 Z" fill="#ef4444" stroke-width="2.6"/>
    <circle cx="38.5" cy="23.5" r="3" fill="#18181b" stroke-width="2.2"/>
    <ellipse cx="22.5" cy="20" rx="3.4" ry="3.8" fill="#ffffff" stroke-width="2.6"/>
    <circle cx="23.3" cy="20.2" r="1.4" fill="#18181b" stroke="none"/>
    <ellipse cx="21" cy="14.5" rx="2.4" ry="1.4" fill="#d98236" stroke-width="2"/>
    <path d="M12 19 C7 24 6 35 10 41 C14 44 19 39 19 31 C19 25 16 20 12 19 Z" fill="#1f1f24" stroke-width="3.6"/>
    <path d="M43 22 C47 26 47 35 43 39" stroke="#18181b" stroke-width="6.5"/>
    <path d="M43 22 C47 26 47 35 43 39" stroke="#ffd43b" stroke-width="3.4"/>
    <path d="M49 16 C55 23 55 38 49 45" stroke="#18181b" stroke-width="6.5"/>
    <path d="M49 16 C55 23 55 38 49 45" stroke="#38bdf8" stroke-width="3.4"/>
    <path d="M55 11 C61 20 61 41 55 50" stroke="#18181b" stroke-width="6.2"/>
    <path d="M55 11 C61 20 61 41 55 50" stroke="#ffd43b" stroke-width="3.2"/>
  </g>
`;

const POWER_ICON_BODIES: Record<PowerUpId, string> = {
  magnet: MAGNET_ICON_BODY,
  zoomies: ZOOMIES_ICON_BODY,
};

export type PreviewPowerIconId = PowerUpId | 'bark';

const ALL_POWER_ICON_BODIES: Record<PreviewPowerIconId, string> = {
  ...POWER_ICON_BODIES,
  bark: BARK_ICON_BODY,
};

function renderPowerSvg(body: string, className?: string): string {
  const cls = className ? `power-svg-icon ${className}` : 'power-svg-icon';
  return `<svg class="${cls}" viewBox="0 0 64 64" width="64" height="64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function getPowerIconSvg(id: PowerUpId, className?: string): string {
  return renderPowerSvg(POWER_ICON_BODIES[id], className);
}

export function getPreviewPowerIconSvg(id: PreviewPowerIconId, className?: string): string {
  return renderPowerSvg(ALL_POWER_ICON_BODIES[id], className);
}
