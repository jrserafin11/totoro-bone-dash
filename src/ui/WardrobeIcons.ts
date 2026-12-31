import type { AccessoryId } from '../game/types';

export const WARDROBE_ICON_SVGS: Record<AccessoryId, string> = {
  none: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#fef3c7" stroke="#18181b" stroke-width="3.5"/>
    <ellipse cx="32" cy="39" rx="11" ry="9" fill="#d98236" stroke="#18181b" stroke-width="3"/>
    <circle cx="19" cy="27" r="5" fill="#d98236" stroke="#18181b" stroke-width="2.8"/>
    <circle cx="27" cy="21" r="5" fill="#d98236" stroke="#18181b" stroke-width="2.8"/>
    <circle cx="37" cy="21" r="5" fill="#d98236" stroke="#18181b" stroke-width="2.8"/>
    <circle cx="45" cy="27" r="5" fill="#d98236" stroke="#18181b" stroke-width="2.8"/>
  </svg>`,
  bandana: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#fde68a" stroke="#18181b" stroke-width="3.5"/>
    <path d="M12 22 C24 27 40 27 52 22 L32 51 Z" fill="#e63946" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M12 22 C24 18 40 18 52 22 C40 28 24 28 12 22 Z" fill="#ff595e" stroke="#18181b" stroke-width="3.2" stroke-linejoin="round"/>
    <circle cx="24" cy="31" r="2.8" fill="#fffdf5"/>
    <circle cx="39" cy="31" r="2.8" fill="#fffdf5"/>
    <circle cx="32" cy="40" r="2.8" fill="#fffdf5"/>
  </svg>`,
  goggles: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#bae6fd" stroke="#18181b" stroke-width="3.5"/>
    <path d="M8 31 H56" stroke="#6b3e1b" stroke-width="6" stroke-linecap="round"/>
    <path d="M8 31 H56" stroke="#18181b" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="21" cy="33" r="11" fill="#ffc93c" stroke="#18181b" stroke-width="3.2"/>
    <circle cx="43" cy="33" r="11" fill="#ffc93c" stroke="#18181b" stroke-width="3.2"/>
    <circle cx="21" cy="33" r="7.5" fill="#5ce1e6" stroke="#18181b" stroke-width="2.2"/>
    <circle cx="43" cy="33" r="7.5" fill="#5ce1e6" stroke="#18181b" stroke-width="2.2"/>
    <path d="M16 29 L21 26 M38 29 L43 26" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
  </svg>`,
  bowtie: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#fce7f3" stroke="#18181b" stroke-width="3.5"/>
    <path d="M32 32 L12 19 C9 26 9 38 12 45 Z" fill="#e63946" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M32 32 L52 19 C55 26 55 38 52 45 Z" fill="#e63946" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M23 32 L15 26 M41 32 L49 26" stroke="#ff8fa3" stroke-width="3" stroke-linecap="round"/>
    <circle cx="32" cy="32" r="7.2" fill="#ff595e" stroke="#18181b" stroke-width="3.2"/>
  </svg>`,
  propeller: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#dbeafe" stroke="#18181b" stroke-width="3.5"/>
    <path d="M14 42 C14 27 22 22 32 22 C42 22 50 27 50 42 Z" fill="#2f80ed" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M23 42 C23 27 27 22 32 22 C37 22 41 27 41 42 Z" fill="#ffd43b" stroke="#18181b" stroke-width="2.6"/>
    <path d="M32 22 C24 22 18 28 16 42 H23 C24 29 27 24 32 22 Z" fill="#e63946"/>
    <rect x="11" y="40" width="42" height="7" rx="3.5" fill="#2f80ed" stroke="#18181b" stroke-width="3.2"/>
    <rect x="29.5" y="14" width="5" height="9" rx="2" fill="#ffd43b" stroke="#18181b" stroke-width="2.5"/>
    <ellipse cx="20" cy="14" rx="10" ry="3.6" fill="#ffd43b" stroke="#18181b" stroke-width="2.8"/>
    <ellipse cx="44" cy="14" rx="10" ry="3.6" fill="#ffd43b" stroke="#18181b" stroke-width="2.8"/>
    <circle cx="32" cy="14" r="4" fill="#e63946" stroke="#18181b" stroke-width="2.6"/>
  </svg>`,
  crown: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#fef08a" stroke="#18181b" stroke-width="3.5"/>
    <path d="M12 45 L10 22 L22 32 L32 15 L42 32 L54 22 L52 45 Z" fill="#fbbf24" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="12" y="39" width="40" height="8" rx="3" fill="#f59e0b" stroke="#18181b" stroke-width="3"/>
    <circle cx="21" cy="43" r="2.6" fill="#e63946" stroke="#18181b" stroke-width="1.6"/>
    <circle cx="32" cy="43" r="3" fill="#38bdf8" stroke="#18181b" stroke-width="1.6"/>
    <circle cx="43" cy="43" r="2.6" fill="#e63946" stroke="#18181b" stroke-width="1.6"/>
  </svg>`,
  cowboy: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#fed7aa" stroke="#18181b" stroke-width="3.5"/>
    <path d="M18 37 L21 19 C22 15 27 15 32 19 C37 15 42 15 43 19 L46 37 Z" fill="#c68b59" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="19" y="31" width="26" height="7" rx="2" fill="#e63946" stroke="#18181b" stroke-width="2.8"/>
    <rect x="28" y="30" width="8" height="9" rx="2" fill="#ffd43b" stroke="#18181b" stroke-width="2.4"/>
    <path d="M6 34 C12 41 20 44 32 44 C44 44 52 41 58 34 C55 46 46 50 32 50 C18 50 9 46 6 34 Z" fill="#d99a5e" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
  </svg>`,
  fedora: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#c7d2fe" stroke="#18181b" stroke-width="3.5"/>
    <path d="M41 29 L53 16 L49 29 Z" fill="#38bdf8" stroke="#18181b" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M17 39 L21 19 C22 14 27 15 32 18 C37 15 42 14 43 19 L47 39 Z" fill="#312e81" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="18" y="31" width="28" height="7" rx="2" fill="#fbbf24" stroke="#18181b" stroke-width="2.8"/>
    <ellipse cx="32" cy="41" rx="25" ry="6.5" fill="#1e1b4b" stroke="#18181b" stroke-width="3.5"/>
  </svg>`,
  beanie: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#e0f2fe" stroke="#18181b" stroke-width="3.5"/>
    <circle cx="32" cy="14" r="7" fill="#ffffff" stroke="#18181b" stroke-width="3.2"/>
    <path d="M14 42 C14 24 22 17 32 17 C42 17 50 24 50 42 Z" fill="#e63946" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M16 30 H48" stroke="#ffffff" stroke-width="6"/>
    <path d="M14 42 C14 24 22 17 32 17 C42 17 50 24 50 42 Z" fill="none" stroke="#18181b" stroke-width="3.5"/>
    <rect x="11" y="37" width="42" height="11" rx="5.5" fill="#fffdf5" stroke="#18181b" stroke-width="3.5"/>
    <path d="M20 38 V47 M28 38 V47 M36 38 V47 M44 38 V47" stroke="#cbd5e1" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,
  shades: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#fde047" stroke="#18181b" stroke-width="3.5"/>
    <rect x="7" y="24" width="22" height="18" rx="6" fill="#18181b" stroke="#fbbf24" stroke-width="3"/>
    <rect x="35" y="24" width="22" height="18" rx="6" fill="#18181b" stroke="#fbbf24" stroke-width="3"/>
    <path d="M29 29 H35" stroke="#fbbf24" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M12 37 L18 28 M18 37 L22 31 M40 37 L46 28 M46 37 L50 31" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M7 24 H29 M35 24 H57" stroke="#18181b" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,
  chef: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">
    <circle cx="32" cy="32" r="26" fill="#d8f5a2" stroke="#18181b" stroke-width="3.5"/>
    <path d="M18 39 C10 38 9 26 18 23 C19 14 28 11 32 16 C36 11 45 14 46 23 C55 26 54 38 46 39 Z" fill="#ffffff" stroke="#18181b" stroke-width="3.5" stroke-linejoin="round"/>
    <rect x="17" y="36" width="30" height="14" rx="3" fill="#fffdf5" stroke="#18181b" stroke-width="3.5"/>
    <path d="M24 37 V49 M32 37 V49 M40 37 V49" stroke="#cbd5e1" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,
};

export function renderWardrobeIcon(id: AccessoryId, className?: string): string {
  const cls = className ? `wardrobe-svg-icon ${className}` : 'wardrobe-svg-icon';
  const svg = WARDROBE_ICON_SVGS[id] ?? WARDROBE_ICON_SVGS.none;
  return `<span class="${cls}" aria-hidden="true">${svg}</span>`;
}
