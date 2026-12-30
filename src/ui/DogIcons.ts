import type { DogBreedId } from '../game/types';
import dachshundIconUrl from '../assets/icons/dog-dachshund.webp';
import corgiIconUrl from '../assets/icons/dog-corgi.webp';
import shibaIconUrl from '../assets/icons/dog-shiba.webp';
import frenchieIconUrl from '../assets/icons/dog-frenchie.webp';
import huskyIconUrl from '../assets/icons/dog-husky.webp';

export const DOG_ICON_URLS: Record<DogBreedId, string> = {
  dachshund: dachshundIconUrl,
  corgi: corgiIconUrl,
  shiba: shibaIconUrl,
  frenchie: frenchieIconUrl,
  husky: huskyIconUrl,
};

export function getDogIconUrl(id: DogBreedId): string {
  return DOG_ICON_URLS[id];
}

export function renderDogIcon(id: DogBreedId, className?: string): string {
  const cls = className ? `dog-badge-img ${className}` : 'dog-badge-img';
  return `<img class="${cls}" src="${DOG_ICON_URLS[id]}" alt="" aria-hidden="true" width="160" height="160" decoding="async" draggable="false" />`;
}
