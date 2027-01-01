import * as THREE from 'three';
import {
  SHOWCASE_EMOTE_DURATION_SEC,
  WARDROBE_FIDGET_DURATIONS,
  WARDROBE_TRYON_SPIN_DUR,
  clamp,
  lerp,
  smoothBlend,
} from '../game/config';
import type {
  AccessoryEarMode,
  AccessoryId,
  DogBreedId,
  DogSkinId,
  WardrobeFidgetKind,
} from '../game/types';
import {
  addCartoonOutline,
  createContactShadowTexture,
  createSweaterKnitTexture,
  createTotoroBlackFurTexture,
  createTotoroTanFurTexture,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonMaterial,
} from '../rendering/ToonMaterials';

export type TotoroMood = 'happy' | 'excited' | 'nervous' | 'panicked';

type BreedEarStyle = 'floppy' | 'upright' | 'bat';
type BreedTailStyle = 'rat' | 'nub' | 'donut' | 'stub' | 'plume';
type NonNoneAccessoryId = Exclude<AccessoryId, 'none'>;
type OverlaySkinId = Exclude<DogSkinId, 'classic' | 'golden'>;

interface AccessoryFitTransform {
  pos: [number, number, number];
  scale: [number, number, number];
  rot?: [number, number, number];
}

interface SkinFitTransform {
  pos: [number, number, number];
  scale: [number, number, number];
  rot?: [number, number, number];
}

interface BroodingFaceFit {
  browPos: [number, number, number];
  browSpreadX: number;
  browScale: number;
  mouthPos: [number, number, number];
  mouthScale: number;
}

export function resolveBreedAccessoryEarMode(
  breedId: DogBreedId,
  accessoryId: AccessoryId
): AccessoryEarMode {
  if (accessoryId === 'cowboy' || accessoryId === 'fedora') {
    return breedId === 'husky' || breedId === 'shiba' ? 'cutout' : 'tucked';
  }
  if (accessoryId === 'beanie' || accessoryId === 'chef') {
    return 'tucked';
  }
  return 'normal';
}

interface Breed3DSpec {
  earStyle: BreedEarStyle;
  tailStyle: BreedTailStyle;
  primaryHex: number;
  secondaryHex: number;
  innerEarHex: number;
  useDachshundFurTextures: boolean;
  muzzleUsesDarkMask?: boolean;
  showCorgiAnatomy?: boolean;
  showShibaAnatomy?: boolean;
  showFrenchieAnatomy?: boolean;
  showHuskyAnatomy?: boolean;
  showSnoutBridge: boolean;
  torsoPos: [number, number, number];
  torsoScale: [number, number, number];
  chestPos: [number, number, number];
  chestScale: [number, number, number];
  rumpPos: [number, number, number];
  rumpScale: [number, number, number];
  chestLobeY: number;
  chestLobeZ: number;
  throatY: number;
  throatZ: number;
  thighY: number;
  thighZ: number;
  legX: number;
  backLegX?: number;
  frontLegZ: number;
  backLegZ: number;
  legY: number;
  legScale: [number, number, number];
  headPos: [number, number, number];
  headScale: number;
  skullScale: [number, number, number];
  muzzlePos: [number, number, number];
  muzzleScale: [number, number, number];
  nosePos: [number, number, number];
  noseScale: [number, number, number];
  noseGlintPos: [number, number, number];
  earOffset: [number, number, number];
  earScale: [number, number, number];
  tuckedEarOffset: [number, number, number];
  tuckedFoldZ: number;
  cutoutEarOffset: [number, number, number];
  cutoutHolePos: {
    cowboy: [number, number, number];
    fedora: [number, number, number];
  };
  tailPos: [number, number, number];
  accessoryFits: Record<NonNoneAccessoryId, AccessoryFitTransform>;
  rocketPos: [number, number, number];
  rocketScale: [number, number, number];
  skinFits: Record<OverlaySkinId, SkinFitTransform>;
  nightswatchCloakScale: [number, number, number];
  superheroCapeScale: [number, number, number];
  broodingFaceFit: BroodingFaceFit;
  bubbleCenterY: number;
}

const BREED_3D_SPECS: Record<DogBreedId, Breed3DSpec> = {
  dachshund: {
    earStyle: 'floppy',
    tailStyle: 'rat',
    primaryHex: 0xffffff,
    secondaryHex: 0xffffff,
    innerEarHex: 0xc57d47,
    useDachshundFurTextures: true,
    showSnoutBridge: true,
    torsoPos: [0, 0.42, 0.05],
    torsoScale: [1, 1, 1],
    chestPos: [0, 0.44, -0.36],
    chestScale: [0.98, 1.02, 1.06],
    rumpPos: [0, 0.41, 0.48],
    rumpScale: [0.98, 0.96, 1.05],
    chestLobeY: 0.36,
    chestLobeZ: -0.50,
    throatY: 0.48,
    throatZ: -0.49,
    thighY: 0.28,
    thighZ: 0.34,
    legX: 0.18,
    frontLegZ: -0.32,
    backLegZ: 0.38,
    legY: 0.27,
    legScale: [1, 1, 1],
    headPos: [0, 0.69, -0.54],
    headScale: 1.07,
    skullScale: [0.96, 0.96, 1.06],
    muzzlePos: [0, -0.055, -0.27],
    muzzleScale: [1.06, 0.85, 1.0],
    nosePos: [0, -0.005, -0.47],
    noseScale: [1.18, 0.86, 0.92],
    noseGlintPos: [-0.022, 0.022, -0.525],
    earOffset: [0.22, 0.12, 0.03],
    earScale: [1, 1, 1],
    tuckedEarOffset: [0.028, -0.032, 0.008],
    tuckedFoldZ: 0.26,
    cutoutEarOffset: [0, 0, 0],
    cutoutHolePos: {
      cowboy: [0.16, 0.02, 0.03],
      fedora: [0.16, 0.02, 0.03],
    },
    tailPos: [0, 0.46, 0.63],
    accessoryFits: {
      bandana: { pos: [0, 0.56, -0.39], scale: [1.0, 1.0, 1.0] },
      bowtie: { pos: [0, 0.45, -0.585], scale: [1.0, 1.0, 1.0] },
      goggles: { pos: [0, 0.0, -0.01], scale: [1.02, 1.0, 1.02] },
      propeller: { pos: [0, 0.215, -0.02], scale: [1.0, 1.0, 1.0] },
      crown: { pos: [0.025, 0.24, -0.018], scale: [1.0, 1.0, 1.0], rot: [0, 0, -0.14] },
      cowboy: { pos: [0, 0.228, -0.012], scale: [1.02, 0.98, 1.02], rot: [0.05, 0, 0] },
      fedora: { pos: [0, 0.224, -0.012], scale: [1.02, 0.98, 1.02], rot: [0.06, 0, 0] },
      beanie: { pos: [0, 0.205, -0.008], scale: [1.02, 0.98, 1.04], rot: [0.07, 0, 0] },
      shades: { pos: [0, 0.074, -0.308], scale: [1.06, 1.02, 1.0] },
      chef: { pos: [0, 0.218, -0.010], scale: [1.02, 0.98, 1.02], rot: [0.05, 0, 0] },
    },
    rocketPos: [0, 0, 0],
    rocketScale: [1, 1, 1],
    skinFits: {
      dappled: { pos: [0, 0.43, 0.05], scale: [1.02, 1.04, 1.10] },
      sweater: { pos: [0, 0.43, -0.01], scale: [1.02, 1.04, 1.20] },
      tuxedo: { pos: [0, 0.43, -0.02], scale: [1.02, 1.04, 1.24] },
      hotdog: { pos: [0, 0.42, 0.04], scale: [1.04, 1.06, 1.10] },
      nightswatch: { pos: [0, 0.52, -0.35], scale: [1.06, 1.02, 1.06] },
      superhero: { pos: [0, 0.43, 0.01], scale: [1.02, 1.05, 1.14] },
    },
    nightswatchCloakScale: [1.04, 1.0, 0.98],
    superheroCapeScale: [1.04, 1.0, 0.94],
    broodingFaceFit: {
      browPos: [0, 0.156, -0.258],
      browSpreadX: 0.105,
      browScale: 1.0,
      mouthPos: [0, -0.105, -0.285],
      mouthScale: 1.0,
    },
    bubbleCenterY: 0.48,
  },
  corgi: {
    earStyle: 'upright',
    tailStyle: 'nub',
    primaryHex: 0xe0812c,
    secondaryHex: 0xfffaf0,
    innerEarHex: 0xf4a8a8,
    useDachshundFurTextures: false,
    showCorgiAnatomy: true,
    showSnoutBridge: true,
    torsoPos: [0, 0.40, 0.03],
    torsoScale: [1.26, 0.82, 1.06],
    chestPos: [0, 0.42, -0.29],
    chestScale: [1.18, 1.04, 1.04],
    rumpPos: [0, 0.42, 0.37],
    rumpScale: [1.26, 1.08, 1.10],
    chestLobeY: 0.37,
    chestLobeZ: -0.45,
    throatY: 0.49,
    throatZ: -0.43,
    thighY: 0.28,
    thighZ: 0.26,
    legX: 0.21,
    frontLegZ: -0.26,
    backLegZ: 0.31,
    legY: 0.20,
    legScale: [1.12, 0.74, 1.12],
    headPos: [0, 0.67, -0.45],
    headScale: 1.09,
    skullScale: [1.09, 0.96, 1.00],
    muzzlePos: [0, -0.052, -0.22],
    muzzleScale: [0.96, 0.64, 0.88],
    nosePos: [0, -0.008, -0.385],
    noseScale: [1.10, 0.80, 0.86],
    noseGlintPos: [-0.018, 0.016, -0.435],
    earOffset: [0.18, 0.17, 0.02],
    earScale: [1.18, 1.16, 1.06],
    tuckedEarOffset: [0.075, -0.058, 0.005],
    tuckedFoldZ: 1.06,
    cutoutEarOffset: [0, 0, 0],
    cutoutHolePos: {
      cowboy: [0.16, 0.02, 0.03],
      fedora: [0.16, 0.02, 0.03],
    },
    tailPos: [0, 0.46, 0.56],
    accessoryFits: {
      bandana: { pos: [0, 0.55, -0.38], scale: [1.24, 1.06, 1.24] },
      bowtie: { pos: [0, 0.46, -0.638], scale: [1.06, 1.04, 1.04] },
      goggles: { pos: [0, 0.008, -0.012], scale: [1.08, 1.02, 1.02] },
      propeller: { pos: [0, 0.215, -0.026], scale: [0.80, 0.90, 0.82] },
      crown: { pos: [0, 0.238, -0.014], scale: [0.84, 0.92, 0.84], rot: [0, 0, 0] },
      cowboy: { pos: [0, 0.228, -0.008], scale: [1.06, 0.96, 1.00], rot: [0.06, 0, 0] },
      fedora: { pos: [0, 0.226, -0.008], scale: [1.06, 0.96, 1.00], rot: [0.07, 0, 0] },
      beanie: { pos: [0, 0.206, -0.006], scale: [1.08, 0.96, 1.02], rot: [0.07, 0, 0] },
      shades: { pos: [0, 0.075, -0.304], scale: [1.14, 1.02, 1.0] },
      chef: { pos: [0, 0.218, -0.006], scale: [1.06, 0.96, 1.00], rot: [0.05, 0, 0] },
    },
    rocketPos: [0, 0.05, 0.02],
    rocketScale: [1.16, 1.0, 0.90],
    skinFits: {
      dappled: { pos: [0, 0.41, 0.03], scale: [1.28, 1.09, 0.94] },
      sweater: { pos: [0, 0.42, -0.04], scale: [1.34, 1.10, 1.16] },
      tuxedo: { pos: [0, 0.42, -0.04], scale: [1.34, 1.10, 1.20] },
      hotdog: { pos: [0, 0.41, 0.03], scale: [1.34, 1.12, 0.98] },
      nightswatch: { pos: [0, 0.52, -0.32], scale: [1.22, 1.05, 1.14] },
      superhero: { pos: [0, 0.42, -0.02], scale: [1.34, 1.12, 1.06] },
    },
    nightswatchCloakScale: [1.10, 1.0, 0.92],
    superheroCapeScale: [1.06, 1.0, 1.04],
    broodingFaceFit: {
      browPos: [0, 0.158, -0.256],
      browSpreadX: 0.112,
      browScale: 1.04,
      mouthPos: [0, -0.102, -0.262],
      mouthScale: 0.96,
    },
    bubbleCenterY: 0.48,
  },
  shiba: {
    earStyle: 'upright',
    tailStyle: 'donut',
    primaryHex: 0xdc6b20,
    secondaryHex: 0xfff5e0,
    innerEarHex: 0xf4c8a2,
    useDachshundFurTextures: false,
    showShibaAnatomy: true,
    showSnoutBridge: true,
    torsoPos: [0, 0.53, 0.02],
    torsoScale: [0.98, 0.70, 0.96],
    chestPos: [0, 0.54, -0.25],
    chestScale: [1.00, 1.04, 0.96],
    rumpPos: [0, 0.52, 0.28],
    rumpScale: [0.94, 0.96, 0.94],
    chestLobeY: 0.48,
    chestLobeZ: -0.38,
    throatY: 0.58,
    throatZ: -0.38,
    thighY: 0.38,
    thighZ: 0.21,
    legX: 0.17,
    frontLegZ: -0.23,
    backLegZ: 0.27,
    legY: 0.36,
    legScale: [0.96, 1.24, 0.96],
    headPos: [0, 0.80, -0.38],
    headScale: 1.08,
    skullScale: [1.08, 0.96, 0.96],
    muzzlePos: [0, -0.055, -0.22],
    muzzleScale: [0.84, 0.66, 0.86],
    nosePos: [0, -0.014, -0.395],
    noseScale: [1.00, 0.78, 0.84],
    noseGlintPos: [-0.016, 0.010, -0.445],
    earOffset: [0.165, 0.18, 0.03],
    earScale: [1.00, 1.00, 1.00],
    tuckedEarOffset: [0.068, -0.048, 0.005],
    tuckedFoldZ: 1.22,
    cutoutEarOffset: [0.022, 0.016, 0.000],
    cutoutHolePos: {
      cowboy: [0.184, 0.022, 0.026],
      fedora: [0.180, 0.022, 0.022],
    },
    tailPos: [0, 0.60, 0.46],
    accessoryFits: {
      bandana: { pos: [0, 0.65, -0.31], scale: [1.08, 1.02, 1.12] },
      bowtie: { pos: [0, 0.55, -0.548], scale: [1.0, 1.0, 1.0] },
      goggles: { pos: [0, 0.008, -0.010], scale: [1.08, 1.02, 0.98] },
      propeller: { pos: [0, 0.224, -0.026], scale: [0.80, 0.88, 0.82] },
      crown: { pos: [0, 0.244, -0.016], scale: [0.84, 0.90, 0.84], rot: [0, 0, 0] },
      cowboy: { pos: [0, 0.228, -0.012], scale: [1.04, 0.94, 0.96], rot: [0.06, 0, 0] },
      fedora: { pos: [0, 0.226, -0.010], scale: [1.04, 0.94, 0.98], rot: [0.06, 0, 0] },
      beanie: { pos: [0, 0.205, -0.006], scale: [1.06, 0.96, 1.00], rot: [0.07, 0, 0] },
      shades: { pos: [0, 0.075, -0.304], scale: [1.14, 1.02, 1.0] },
      chef: { pos: [0, 0.218, -0.008], scale: [1.05, 0.96, 0.98], rot: [0.05, 0, 0] },
    },
    rocketPos: [0, 0.10, 0.02],
    rocketScale: [0.98, 1.0, 0.80],
    skinFits: {
      dappled: { pos: [0, 0.53, 0.01], scale: [1.02, 1.08, 0.84] },
      sweater: { pos: [0, 0.54, -0.02], scale: [1.04, 1.08, 1.00] },
      tuxedo: { pos: [0, 0.54, -0.02], scale: [1.04, 1.08, 1.04] },
      hotdog: { pos: [0, 0.53, 0.00], scale: [1.06, 1.10, 0.84] },
      nightswatch: { pos: [0, 0.64, -0.26], scale: [1.06, 1.04, 1.06] },
      superhero: { pos: [0, 0.54, -0.01], scale: [1.04, 1.09, 0.96] },
    },
    nightswatchCloakScale: [1.02, 1.0, 0.80],
    superheroCapeScale: [1.04, 1.0, 0.98],
    broodingFaceFit: {
      browPos: [0, 0.160, -0.266],
      browSpreadX: 0.108,
      browScale: 1.02,
      mouthPos: [0, -0.102, -0.262],
      mouthScale: 0.95,
    },
    bubbleCenterY: 0.56,
  },
  frenchie: {
    earStyle: 'bat',
    tailStyle: 'stub',
    primaryHex: 0xdcc098,
    secondaryHex: 0xfaf4e8,
    innerEarHex: 0xf2a7b4,
    useDachshundFurTextures: false,
    muzzleUsesDarkMask: true,
    showFrenchieAnatomy: true,
    showSnoutBridge: false,
    torsoPos: [0, 0.45, 0.02],
    torsoScale: [1.34, 0.56, 1.16],
    chestPos: [0, 0.48, -0.22],
    chestScale: [1.32, 1.12, 0.98],
    rumpPos: [0, 0.45, 0.26],
    rumpScale: [1.04, 0.92, 0.88],
    chestLobeY: 0.42,
    chestLobeZ: -0.37,
    throatY: 0.52,
    throatZ: -0.36,
    thighY: 0.30,
    thighZ: 0.20,
    legX: 0.25,
    backLegX: 0.20,
    frontLegZ: -0.19,
    backLegZ: 0.21,
    legY: 0.26,
    legScale: [1.20, 0.92, 1.14],
    headPos: [0, 0.72, -0.30],
    headScale: 1.16,
    skullScale: [1.22, 1.04, 0.90],
    muzzlePos: [0, -0.070, -0.175],
    muzzleScale: [1.28, 0.36, 0.86],
    nosePos: [0, -0.018, -0.285],
    noseScale: [1.36, 0.82, 0.66],
    noseGlintPos: [-0.022, 0.008, -0.332],
    earOffset: [0.22, 0.19, 0.02],
    earScale: [1.26, 1.24, 1.08],
    tuckedEarOffset: [0.068, -0.068, 0.005],
    tuckedFoldZ: 1.20,
    cutoutEarOffset: [0, 0, 0],
    cutoutHolePos: {
      cowboy: [0.16, 0.02, 0.03],
      fedora: [0.16, 0.02, 0.03],
    },
    tailPos: [0, 0.46, 0.42],
    accessoryFits: {
      bandana: { pos: [0, 0.58, -0.26], scale: [1.34, 1.06, 1.20] },
      bowtie: { pos: [0, 0.49, -0.515], scale: [1.08, 1.06, 1.04] },
      goggles: { pos: [0, 0.025, -0.02], scale: [1.14, 1.02, 0.96] },
      propeller: { pos: [0, 0.242, -0.022], scale: [0.90, 0.94, 0.86] },
      crown: { pos: [0, 0.262, -0.012], scale: [0.92, 0.94, 0.86], rot: [0, 0, 0] },
      cowboy: { pos: [0, 0.252, -0.006], scale: [1.10, 0.96, 0.96], rot: [0.05, 0, 0] },
      fedora: { pos: [0, 0.248, -0.006], scale: [1.10, 0.96, 0.96], rot: [0.06, 0, 0] },
      beanie: { pos: [0, 0.244, -0.004], scale: [1.16, 0.96, 1.04], rot: [0.05, 0, 0] },
      shades: { pos: [0, 0.082, -0.302], scale: [1.26, 1.04, 0.98] },
      chef: { pos: [0, 0.242, -0.005], scale: [1.10, 0.96, 0.96], rot: [0.04, 0, 0] },
    },
    rocketPos: [0, 0.07, 0.03],
    rocketScale: [1.24, 1.0, 0.74],
    skinFits: {
      dappled: { pos: [0, 0.46, 0.01], scale: [1.36, 1.16, 0.74] },
      sweater: { pos: [0, 0.47, -0.02], scale: [1.44, 1.16, 0.96] },
      tuxedo: { pos: [0, 0.47, -0.02], scale: [1.44, 1.16, 0.98] },
      hotdog: { pos: [0, 0.46, 0.00], scale: [1.46, 1.18, 0.80] },
      nightswatch: { pos: [0, 0.58, -0.21], scale: [1.28, 1.06, 1.08] },
      superhero: { pos: [0, 0.47, -0.01], scale: [1.44, 1.18, 0.92] },
    },
    nightswatchCloakScale: [1.08, 1.0, 0.80],
    superheroCapeScale: [1.04, 1.0, 0.98],
    broodingFaceFit: {
      browPos: [0, 0.166, -0.258],
      browSpreadX: 0.122,
      browScale: 1.12,
      mouthPos: [0, -0.108, -0.232],
      mouthScale: 1.02,
    },
    bubbleCenterY: 0.50,
  },
  husky: {
    earStyle: 'upright',
    tailStyle: 'plume',
    primaryHex: 0x5a6878,
    secondaryHex: 0xf8fafc,
    innerEarHex: 0xeeeff2,
    useDachshundFurTextures: false,
    showHuskyAnatomy: true,
    showSnoutBridge: true,
    torsoPos: [0, 0.55, 0.03],
    torsoScale: [1.04, 0.86, 1.06],
    chestPos: [0, 0.57, -0.31],
    chestScale: [1.08, 1.08, 1.04],
    rumpPos: [0, 0.53, 0.36],
    rumpScale: [0.98, 1.00, 1.00],
    chestLobeY: 0.50,
    chestLobeZ: -0.45,
    throatY: 0.62,
    throatZ: -0.44,
    thighY: 0.39,
    thighZ: 0.26,
    legX: 0.19,
    frontLegZ: -0.29,
    backLegZ: 0.35,
    legY: 0.38,
    legScale: [1.0, 1.32, 1.02],
    headPos: [0, 0.84, -0.45],
    headScale: 1.10,
    skullScale: [1.02, 0.99, 1.04],
    muzzlePos: [0, -0.055, -0.25],
    muzzleScale: [0.92, 0.78, 0.92],
    nosePos: [0, -0.006, -0.435],
    noseScale: [1.10, 0.82, 0.88],
    noseGlintPos: [-0.020, 0.016, -0.488],
    earOffset: [0.145, 0.21, 0.03],
    earScale: [1.02, 1.24, 1.02],
    tuckedEarOffset: [0.088, -0.078, 0.005],
    tuckedFoldZ: 1.38,
    cutoutEarOffset: [0.036, -0.012, -0.008],
    cutoutHolePos: {
      cowboy: [0.186, 0.022, 0.020],
      fedora: [0.184, 0.022, 0.018],
    },
    tailPos: [0, 0.61, 0.56],
    accessoryFits: {
      bandana: { pos: [0, 0.68, -0.38], scale: [1.22, 1.08, 1.26] },
      bowtie: { pos: [0, 0.59, -0.638], scale: [1.04, 1.04, 1.04] },
      goggles: { pos: [0, 0.010, -0.014], scale: [1.05, 1.02, 1.04] },
      propeller: { pos: [0, 0.236, -0.034], scale: [0.74, 0.84, 0.78] },
      crown: { pos: [0, 0.258, -0.018], scale: [0.76, 0.86, 0.78], rot: [0, 0, 0] },
      cowboy: { pos: [0, 0.238, -0.015], scale: [1.02, 0.96, 1.04], rot: [0.06, 0, 0] },
      fedora: { pos: [0, 0.234, -0.012], scale: [1.02, 0.96, 1.04], rot: [0.07, 0, 0] },
      beanie: { pos: [0, 0.214, -0.008], scale: [1.05, 0.98, 1.04], rot: [0.08, 0, 0] },
      shades: { pos: [0, 0.076, -0.308], scale: [1.10, 1.02, 1.0] },
      chef: { pos: [0, 0.226, -0.010], scale: [1.03, 0.96, 1.04], rot: [0.06, 0, 0] },
    },
    rocketPos: [0, 0.14, 0.02],
    rocketScale: [1.04, 1.0, 0.90],
    skinFits: {
      dappled: { pos: [0, 0.55, 0.03], scale: [1.10, 1.14, 0.96] },
      sweater: { pos: [0, 0.56, -0.03], scale: [1.26, 1.14, 1.16] },
      tuxedo: { pos: [0, 0.56, -0.03], scale: [1.26, 1.14, 1.20] },
      hotdog: { pos: [0, 0.55, 0.01], scale: [1.24, 1.16, 1.02] },
      nightswatch: { pos: [0, 0.65, -0.34], scale: [1.20, 1.08, 1.14] },
      superhero: { pos: [0, 0.56, -0.02], scale: [1.26, 1.16, 1.10] },
    },
    nightswatchCloakScale: [1.08, 1.0, 0.86],
    superheroCapeScale: [1.08, 1.0, 1.08],
    broodingFaceFit: {
      browPos: [0, 0.160, -0.264],
      browSpreadX: 0.106,
      browScale: 1.04,
      mouthPos: [0, -0.104, -0.275],
      mouthScale: 0.98,
    },
    bubbleCenterY: 0.58,
  },
};

export class Totoro {
  public readonly root: THREE.Group;
  public readonly squashPivot: THREE.Group;
  public readonly bodyGroup: THREE.Group;

  private readonly headGroup: THREE.Group;
  private readonly leftEarPivot: THREE.Group;
  private readonly rightEarPivot: THREE.Group;
  private readonly earBreedGroups: Record<DogBreedId, THREE.Group[]> = {
    dachshund: [],
    corgi: [],
    shiba: [],
    frenchie: [],
    husky: [],
  };
  private readonly tailPivot: THREE.Group;
  private readonly tailTipPivot: THREE.Group;
  private readonly tailStyleGroups: Record<BreedTailStyle, THREE.Group>;
  private readonly burrowTailStyleGroups: Record<BreedTailStyle, THREE.Group>;
  private readonly frontLeftLeg: THREE.Group;
  private readonly frontRightLeg: THREE.Group;
  private readonly backLeftLeg: THREE.Group;
  private readonly backRightLeg: THREE.Group;

  // Swappable breed coat references
  private readonly primaryCoatMeshes: THREE.Mesh[] = [];
  private readonly secondaryCoatMeshes: THREE.Mesh[] = [];
  private readonly innerEarMeshes: THREE.Mesh[] = [];
  private readonly eyeIrisMeshes: THREE.Mesh[] = [];
  private readonly huskyEyelinerMeshes: THREE.Mesh[] = [];
  private readonly torsoMesh: THREE.Mesh;
  private readonly chestBarrelMesh: THREE.Mesh;
  private readonly rumpMesh: THREE.Mesh;
  private readonly chestLobeMeshes: THREE.Mesh[] = [];
  private readonly throatPatchMesh: THREE.Mesh;
  private readonly thighTanMeshes: THREE.Mesh[] = [];
  private readonly skullMesh: THREE.Mesh;
  private readonly muzzleLowerMesh: THREE.Mesh;
  private readonly snoutBridgeMesh: THREE.Mesh;
  private readonly corgiBodyGroup: THREE.Group;
  private readonly corgiFaceGroup: THREE.Group;
  private readonly shibaBodyGroup: THREE.Group;
  private readonly shibaFaceGroup: THREE.Group;
  private readonly frenchieBodyGroup: THREE.Group;
  private readonly frenchieFaceGroup: THREE.Group;
  private readonly huskyBodyGroup: THREE.Group;
  private readonly huskyFaceGroup: THREE.Group;
  private readonly dachshundBlackMat: THREE.Material;
  private readonly dachshundTanMat: THREE.Material;
  private readonly darkMaskMat: THREE.Material;
  private readonly breedPrimaryMats: Record<DogBreedId, THREE.Material>;
  private readonly breedSecondaryMats: Record<DogBreedId, THREE.Material>;
  private readonly breedInnerEarMats: Record<DogBreedId, THREE.Material>;

  private currentBreed: DogBreedId = 'dachshund';
  private earAnimMode: BreedEarStyle = 'floppy';
  private readonly breedHeadPos = new THREE.Vector3(0, 0.69, -0.54);
  private readonly breedNosePos = new THREE.Vector3(0, -0.005, -0.47);
  private readonly breedNoseScale = new THREE.Vector3(1.18, 0.86, 0.92);
  private readonly breedNoseGlintPos = new THREE.Vector3(-0.022, 0.022, -0.525);

  private readonly leftEyeSclera: THREE.Mesh;
  private readonly rightEyeSclera: THREE.Mesh;
  private readonly eyeHolders: THREE.Group[] = [];
  private blinkCooldown = 3.1;
  private blinkTimer = 0;
  private blinkFactor = 0;
  private lastBlinkClock = -1;
  private readonly leftPupilGroup: THREE.Group;
  private readonly rightPupilGroup: THREE.Group;
  private readonly leftBrow: THREE.Mesh;
  private readonly rightBrow: THREE.Mesh;
  private readonly leftBlush: THREE.Mesh;
  private readonly rightBlush: THREE.Mesh;

  private readonly happyMouthGroup: THREE.Group;
  private readonly happyTongue: THREE.Mesh;
  private readonly shockedMouthGroup: THREE.Group;
  private readonly surpriseBrowsGroup: THREE.Group;
  private readonly sweatDropsGroup: THREE.Group;

  private readonly exclamationGroup: THREE.Group;
  private readonly starHaloGroup: THREE.Group;
  private readonly auraRing: THREE.Mesh;
  private readonly bubbleShieldGroup: THREE.Group;
  private readonly bubbleShellMat: THREE.MeshBasicMaterial;
  private readonly bubbleRimMat: THREE.MeshBasicMaterial;
  private readonly bubbleGlossMat: THREE.MeshBasicMaterial;
  private readonly groundShadow: THREE.Mesh;
  private readonly noseMesh: THREE.Mesh;
  private readonly noseGlint: THREE.Mesh;
  private readonly burrowMoundGroup: THREE.Group;
  private readonly burrowLumps: THREE.Mesh[] = [];
  private readonly burrowClods: THREE.Mesh[] = [];
  private readonly burrowTailPivot: THREE.Group;
  private readonly acmeRocketGroup: THREE.Group;
  private readonly rocketFlameOuter: THREE.Mesh;
  private readonly rocketFlameCore: THREE.Mesh;

  // 3D Cosmetic Accessories
  private readonly accessoryGroups = new Map<AccessoryId, THREE.Group>();
  private readonly hatEarCutoutGroups: Partial<Record<'cowboy' | 'fedora', THREE.Group>> = {};
  private readonly hatEarCutoutHolders: Partial<
    Record<'cowboy' | 'fedora', [THREE.Group, THREE.Group]>
  > = {};
  private readonly propellerRotor: THREE.Group;
  private currentAccessory: AccessoryId = 'none';
  private currentEarMode: AccessoryEarMode = 'normal';

  // 3D Universal Dog Skins (mix-and-matchable with all 5 breeds & 11 hats)
  private readonly skinGroups = new Map<DogSkinId, THREE.Group>();
  private currentSkin: DogSkinId = 'classic';
  private readonly goldenPrimaryMat: THREE.MeshToonMaterial;
  private readonly goldenSecondaryMat: THREE.MeshToonMaterial;
  private readonly goldenAccentMat: THREE.MeshToonMaterial;
  private readonly breedExtraCoatMeshes: Array<{
    mesh: THREE.Mesh;
    origMat: THREE.Material;
    tier: 'primary' | 'secondary' | 'innerEar';
  }> = [];
  private nightswatchCollarGroup!: THREE.Group;
  private nightswatchCloakPivot!: THREE.Group;
  private nightswatchCloakMeshGroup!: THREE.Group;
  private superheroCapePivot!: THREE.Group;
  private superheroCapeMeshGroup!: THREE.Group;
  private readonly broodingBrowsGroup: THREE.Group;
  private readonly broodingBrowHolders: THREE.Group[] = [];
  private readonly broodingMouthGroup: THREE.Group;
  private broodingFaceActive = false;
  private capePhase = 0;

  private runPhase = 0;
  private earLag = 0;
  private sniffPhase = 0;
  private glideFlapPhase = 0;
  private burrowPhase = 0;
  private rocketPhase = 0;
  private iceSkatePhase = 0;
  private isIceSkatingVisual = false;
  private squashScale = new THREE.Vector3(1, 1, 1);
  private squashVel = new THREE.Vector3(0, 0, 0);
  private bankRoll = 0;
  private bankYaw = 0;
  private earSwayLag = 0;
  private tailSwayLag = 0;
  private turnDriftTimer = 0;
  private turnDriftDir: -1 | 0 | 1 = 0;

  constructor() {
    this.root = new THREE.Group();
    this.squashPivot = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.squashPivot);
    this.squashPivot.add(this.bodyGroup);

    const blackMat = getToonMaterial(0xffffff, { map: createTotoroBlackFurTexture() });
    const tanMat = getToonMaterial(0xffffff, { map: createTotoroTanFurTexture() });
    const innerEarMat = getToonMaterial(0xc57d47);
    this.goldenPrimaryMat = getToonMaterial(0xffcf26, { emissive: 0x8f5b00, emissiveIntensity: 0.24 });
    this.goldenSecondaryMat = getToonMaterial(0xfff08a, { emissive: 0x805500, emissiveIntensity: 0.20 });
    this.goldenAccentMat = getToonMaterial(0xe68a00, { emissive: 0x6b3a00, emissiveIntensity: 0.18 });
    this.dachshundBlackMat = blackMat;
    this.dachshundTanMat = tanMat;
    this.darkMaskMat = getToonMaterial(0x25232b);
    this.breedPrimaryMats = {
      dachshund: blackMat,
      corgi: getToonMaterial(BREED_3D_SPECS.corgi.primaryHex),
      shiba: getToonMaterial(BREED_3D_SPECS.shiba.primaryHex),
      frenchie: getToonMaterial(BREED_3D_SPECS.frenchie.primaryHex),
      husky: getToonMaterial(BREED_3D_SPECS.husky.primaryHex),
    };
    this.breedSecondaryMats = {
      dachshund: tanMat,
      corgi: getToonMaterial(BREED_3D_SPECS.corgi.secondaryHex),
      shiba: getToonMaterial(BREED_3D_SPECS.shiba.secondaryHex),
      frenchie: getToonMaterial(BREED_3D_SPECS.frenchie.secondaryHex),
      husky: getToonMaterial(BREED_3D_SPECS.husky.secondaryHex),
    };
    this.breedInnerEarMats = {
      dachshund: innerEarMat,
      corgi: getToonMaterial(BREED_3D_SPECS.corgi.innerEarHex),
      shiba: getToonMaterial(BREED_3D_SPECS.shiba.innerEarHex),
      frenchie: getToonMaterial(BREED_3D_SPECS.frenchie.innerEarHex),
      husky: getToonMaterial(BREED_3D_SPECS.husky.innerEarHex),
    };
    const darkPadMat = getToonMaterial(0x14121c);
    const blushMat = getToonMaterial(0xf26b7a);
    const whiteMat = getToonMaterial(0xffffff);
    const noseMat = getToonMaterial(0x110f17);
    const mouthInteriorMat = getToonMaterial(0x7a1622);
    const tongueMat = getToonMaterial(0xff6b8b);
    const dropMat = getToonMaterial(0xbef0ff, { emissive: 0x7bdff2, emissiveIntensity: 0.25 });
    const inkLineMat = getToonMaterial(0x161221);
    const iceBlueMat = getSharedBasicMaterial({ color: 0x38bdf8 });

    // Height-responsive soft radial contact shadow disc beneath Totoro (pinned flush to ground/support surface)
    this.groundShadow = new THREE.Mesh(
      getSharedGeometry('shared:totoro_contact_shadow', () => new THREE.PlaneGeometry(1.55, 1.95)),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      })
    );
    this.groundShadow.rotation.x = -Math.PI / 2;
    this.groundShadow.position.set(0, 0.025, 0.04);
    this.root.add(this.groundShadow);

    // Sleek, long low-slung black miniature dachshund torso (NO collar)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 1.02, 14, 24), blackMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.42, 0.05);
    torso.castShadow = true;
    addCartoonOutline(torso, 1.07);
    this.bodyGroup.add(torso);
    this.torsoMesh = torso;
    this.primaryCoatMeshes.push(torso);

    // Sculpted chest barrel & rounded hindquarters
    const chestBarrel = new THREE.Mesh(new THREE.SphereGeometry(0.258, 20, 16), blackMat);
    chestBarrel.scale.set(0.98, 1.02, 1.06);
    chestBarrel.position.set(0, 0.44, -0.36);
    chestBarrel.castShadow = true;
    addCartoonOutline(chestBarrel, 1.06);
    this.bodyGroup.add(chestBarrel);
    this.chestBarrelMesh = chestBarrel;
    this.primaryCoatMeshes.push(chestBarrel);

    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.25, 20, 16), blackMat);
    rump.scale.set(0.98, 0.96, 1.05);
    rump.position.set(0, 0.41, 0.48);
    rump.castShadow = true;
    addCartoonOutline(rump, 1.06);
    this.bodyGroup.add(rump);
    this.rumpMesh = rump;
    this.primaryCoatMeshes.push(rump);

    // Distinct caramel-tan two-lobe chest V-patch sweeping up to throat
    for (const side of [-1, 1]) {
      const chestLobe = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 12), tanMat);
      chestLobe.scale.set(0.95, 1.15, 0.78);
      chestLobe.position.set(side * 0.10, 0.36, -0.50);
      chestLobe.rotation.z = side * -0.22;
      this.bodyGroup.add(chestLobe);
      this.chestLobeMeshes.push(chestLobe);
      this.secondaryCoatMeshes.push(chestLobe);
    }
    const throatPatch = new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.20, 10, 14), tanMat);
    throatPatch.rotation.x = 0.42;
    throatPatch.position.set(0, 0.48, -0.49);
    this.bodyGroup.add(throatPatch);
    this.throatPatchMesh = throatPatch;
    this.secondaryCoatMeshes.push(throatPatch);

    // Subtle caramel-tan underside highlights on inner thighs
    for (const side of [-1, 1]) {
      const thighTan = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), tanMat);
      thighTan.scale.set(0.7, 0.9, 1.1);
      thighTan.position.set(side * 0.12, 0.28, 0.34);
      this.bodyGroup.add(thighTan);
      this.thighTanMeshes.push(thighTan);
      this.secondaryCoatMeshes.push(thighTan);
    }

    // Shared anatomy puff/disc/tooth geometries (pre-allocated once -> 0 per-switch GPU leaks)
    const puffGeo = getSharedGeometry('totoro:breed_puff', () => new THREE.SphereGeometry(0.16, 16, 12));
    const maskGeo = getSharedGeometry('totoro:breed_mask_blob', () => new THREE.SphereGeometry(0.145, 16, 12));
    const wrinkleGeo = getSharedGeometry('totoro:frenchie_wrinkle', () => new THREE.TorusGeometry(0.095, 0.011, 5, 10, Math.PI * 0.72));
    const fangGeo = getSharedGeometry('totoro:frenchie_fang', () => new THREE.ConeGeometry(0.018, 0.048, 5));
    const maroGeo = getSharedGeometry('totoro:shiba_maro', () => new THREE.SphereGeometry(0.044, 8, 6));

    // --- 1. CORGI (Biscuit) BODY: plush white belly skirt, thick chest mane & plump peach-butt pants! ---
    this.corgiBodyGroup = new THREE.Group();
    this.corgiBodyGroup.visible = false;
    const corgiCreamMat = this.breedSecondaryMats.corgi;
    for (const [rx, ry, rz, sx, sy, sz] of [
      // Lush white chest bib / mane
      [0, 0.45, -0.46, 1.56, 1.18, 0.90],
      [-0.19, 0.43, -0.39, 1.02, 1.04, 0.98],
      [0.19, 0.43, -0.39, 1.02, 1.04, 0.98],
      [0, 0.56, -0.36, 1.25, 0.58, 0.85], // white collar ruff
      // Fluffy white belly skirt underneath the bread-loaf torso
      [0, 0.28, 0.02, 1.48, 0.54, 2.35],
      // Iconic plump white Corgi "peach butt" fluffy pants!
      [-0.16, 0.41, 0.54, 1.08, 1.12, 0.94],
      [0.16, 0.41, 0.54, 1.08, 1.12, 0.94],
      [0, 0.37, 0.57, 1.26, 0.86, 0.78],
    ] as Array<[number, number, number, number, number, number]>) {
      const puff = new THREE.Mesh(puffGeo, corgiCreamMat);
      puff.position.set(rx, ry, rz);
      puff.scale.set(sx, sy, sz);
      puff.castShadow = true;
      addCartoonOutline(puff, 1.07);
      this.corgiBodyGroup.add(puff);
    }
    this.bodyGroup.add(this.corgiBodyGroup);

    // --- 2. SHIBA INU (Mochi) BODY: crisp cream urajiro chest apron & slim belly ---
    this.shibaBodyGroup = new THREE.Group();
    this.shibaBodyGroup.visible = false;
    const shibaCreamMat = this.breedSecondaryMats.shiba;
    for (const [rx, ry, rz, sx, sy, sz] of [
      [0, 0.53, -0.38, 1.22, 1.18, 0.82],
      [0, 0.42, 0.02, 1.08, 0.48, 1.88],
      [-0.12, 0.48, 0.32, 0.76, 0.84, 0.78],
      [0.12, 0.48, 0.32, 0.76, 0.84, 0.78],
    ] as Array<[number, number, number, number, number, number]>) {
      const puff = new THREE.Mesh(puffGeo, shibaCreamMat);
      puff.position.set(rx, ry, rz);
      puff.scale.set(sx, sy, sz);
      addCartoonOutline(puff, 1.07);
      this.shibaBodyGroup.add(puff);
    }
    this.bodyGroup.add(this.shibaBodyGroup);

    // --- 3. FRENCH BULLDOG (Puddles) BODY: crisp white tuxedo chest vest & stocky shoulder humps ---
    this.frenchieBodyGroup = new THREE.Group();
    this.frenchieBodyGroup.visible = false;
    const frenchieCreamMat = this.breedSecondaryMats.frenchie;
    const frenchieFawnMat = this.breedPrimaryMats.frenchie;
    const vest = new THREE.Mesh(puffGeo, frenchieCreamMat);
    vest.position.set(0, 0.46, -0.36);
    vest.scale.set(1.22, 1.12, 0.72);
    addCartoonOutline(vest, 1.07);
    this.frenchieBodyGroup.add(vest);
    for (const side of [-1, 1]) {
      const shoulder = new THREE.Mesh(puffGeo, frenchieFawnMat);
      shoulder.position.set(side * 0.25, 0.49, -0.20);
      shoulder.scale.set(0.84, 0.88, 0.94);
      addCartoonOutline(shoulder, 1.07);
      this.frenchieBodyGroup.add(shoulder);
    }
    this.bodyGroup.add(this.frenchieBodyGroup);

    // --- 4. SIBERIAN HUSKY (Luna) BODY: lush snow-white wolf mane, fluffy belly & snow hips ---
    this.huskyBodyGroup = new THREE.Group();
    this.huskyBodyGroup.visible = false;
    const huskyWhiteMat = this.breedSecondaryMats.husky;
    for (const [rx, ry, rz, sx, sy, sz] of [
      // Lush snow-white chest mane ruff
      [0, 0.57, -0.45, 1.48, 1.32, 0.94],
      [-0.18, 0.56, -0.37, 1.02, 1.10, 0.96],
      [0.18, 0.56, -0.37, 1.02, 1.10, 0.96],
      [0, 0.68, -0.36, 1.24, 0.62, 0.88],
      // Snow-white fluffy belly & breeches
      [0, 0.41, 0.03, 1.22, 0.58, 2.25],
      [-0.14, 0.49, 0.38, 0.88, 0.96, 0.86],
      [0.14, 0.49, 0.38, 0.88, 0.96, 0.86],
    ] as Array<[number, number, number, number, number, number]>) {
      const puff = new THREE.Mesh(puffGeo, huskyWhiteMat);
      puff.position.set(rx, ry, rz);
      puff.scale.set(sx, sy, sz);
      puff.castShadow = true;
      addCartoonOutline(puff, 1.07);
      this.huskyBodyGroup.add(puff);
    }
    this.bodyGroup.add(this.huskyBodyGroup);

    // Head assembly (slightly larger expressive cartoon proportions matching reference art)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.69, -0.54);
    this.headGroup.scale.setScalar(1.07);
    this.bodyGroup.add(this.headGroup);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 22, 18), blackMat);
    skull.scale.set(0.96, 0.96, 1.06);
    skull.castShadow = true;
    addCartoonOutline(skull, 1.07);
    this.headGroup.add(skull);
    this.skullMesh = skull;
    this.primaryCoatMeshes.push(skull);

    // Elongated dachshund snout: caramel-tan muzzle with a black bridge along the top
    const muzzleLower = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.27, 12, 18), tanMat);
    muzzleLower.rotation.x = Math.PI * 0.49;
    muzzleLower.scale.set(1.06, 0.85, 1.0);
    muzzleLower.position.set(0, -0.055, -0.27);
    muzzleLower.castShadow = true;
    addCartoonOutline(muzzleLower, 1.07);
    this.headGroup.add(muzzleLower);
    this.muzzleLowerMesh = muzzleLower;

    const snoutBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.25, 10, 16), blackMat);
    snoutBridge.rotation.x = Math.PI * 0.50;
    snoutBridge.scale.set(1.05, 0.65, 1.0);
    snoutBridge.position.set(0, 0.008, -0.27);
    addCartoonOutline(snoutBridge, 1.08);
    this.headGroup.add(snoutBridge);
    this.snoutBridgeMesh = snoutBridge;
    this.primaryCoatMeshes.push(snoutBridge);

    // --- CORGI FACE: crisp white forehead blaze + fluffy white side cheeks ---
    this.corgiFaceGroup = new THREE.Group();
    this.corgiFaceGroup.visible = false;
    const corgiBlaze = new THREE.Mesh(maskGeo, corgiCreamMat);
    corgiBlaze.position.set(0, 0.11, -0.195);
    corgiBlaze.scale.set(0.28, 1.05, 0.68);
    this.corgiFaceGroup.add(corgiBlaze);
    for (const side of [-1, 1]) {
      const puffCheek = new THREE.Mesh(maskGeo, corgiCreamMat);
      puffCheek.position.set(side * 0.165, -0.06, -0.12);
      puffCheek.scale.set(0.95, 0.78, 0.86);
      this.corgiFaceGroup.add(puffCheek);
    }
    this.headGroup.add(this.corgiFaceGroup);

    // --- SHIBA FACE: chubby puffy cream-white cheeks + cream "maro" eyebrow dots ---
    this.shibaFaceGroup = new THREE.Group();
    this.shibaFaceGroup.visible = false;
    for (const side of [-1, 1]) {
      const chubbyCheek = new THREE.Mesh(maskGeo, shibaCreamMat);
      chubbyCheek.position.set(side * 0.185, -0.072, -0.11);
      chubbyCheek.scale.set(1.02, 0.76, 0.90);
      addCartoonOutline(chubbyCheek, 1.06);
      this.shibaFaceGroup.add(chubbyCheek);

      const maro = new THREE.Mesh(maroGeo, shibaCreamMat);
      maro.position.set(side * 0.10, 0.168, -0.22);
      maro.scale.set(1.1, 0.88, 0.65);
      this.shibaFaceGroup.add(maro);
    }
    this.headGroup.add(this.shibaFaceGroup);

    // --- FRENCH BULLDOG FACE: dark masked drooping jowls, forehead wrinkles & cute underbite fang! ---
    this.frenchieFaceGroup = new THREE.Group();
    this.frenchieFaceGroup.visible = false;
    for (const wy of [0.162, 0.194, 0.222]) {
      const wrinkle = new THREE.Mesh(wrinkleGeo, inkLineMat);
      wrinkle.position.set(0, wy, -0.215);
      wrinkle.rotation.x = 0.26;
      wrinkle.rotation.z = Math.PI * 0.14;
      this.frenchieFaceGroup.add(wrinkle);
    }
    for (const side of [-1, 1]) {
      const jowl = new THREE.Mesh(maskGeo, this.darkMaskMat);
      jowl.position.set(side * 0.108, -0.095, -0.215);
      jowl.scale.set(0.76, 0.68, 0.62);
      addCartoonOutline(jowl, 1.08);
      this.frenchieFaceGroup.add(jowl);

      // Cute peeking lower underbite fang!
      const fang = new THREE.Mesh(fangGeo, whiteMat);
      fang.position.set(side * 0.068, -0.10, -0.285);
      fang.rotation.x = -0.18;
      fang.rotation.z = side * -0.12;
      addCartoonOutline(fang, 1.12);
      this.frenchieFaceGroup.add(fang);
    }
    this.headGroup.add(this.frenchieFaceGroup);

    // --- SIBERIAN HUSKY FACE: iconic 3-point charcoal widow's-peak cap & snow-white wolf mask! ---
    this.huskyFaceGroup = new THREE.Group();
    this.huskyFaceGroup.visible = false;
    const huskySlateMat = this.breedPrimaryMats.husky;
    const huskyBlaze = new THREE.Mesh(maskGeo, huskyWhiteMat);
    huskyBlaze.position.set(0, 0.09, -0.19);
    huskyBlaze.scale.set(0.24, 0.92, 0.72);
    this.huskyFaceGroup.add(huskyBlaze);
    const widowsPeak = new THREE.Mesh(maskGeo, huskySlateMat);
    widowsPeak.position.set(0, 0.155, -0.22);
    widowsPeak.scale.set(0.32, 0.56, 0.45);
    this.huskyFaceGroup.add(widowsPeak);
    for (const side of [-1, 1]) {
      const maskCheek = new THREE.Mesh(maskGeo, huskyWhiteMat);
      maskCheek.position.set(side * 0.12, -0.012, -0.178);
      maskCheek.scale.set(0.95, 1.02, 0.78);
      this.huskyFaceGroup.add(maskCheek);

      const cheekFluff = new THREE.Mesh(maskGeo, huskyWhiteMat);
      cheekFluff.position.set(side * 0.21, -0.055, -0.07);
      cheekFluff.scale.set(0.75, 0.76, 0.85);
      this.huskyFaceGroup.add(cheekFluff);
    }
    this.headGroup.add(this.huskyFaceGroup);

    // Unlit sparkling highlight material (shared -> 0 GPU leaks) for glossy wet nose & dual eye catchlights
    const sparkleWhiteMat = getSharedBasicMaterial({ color: 0xffffff });
    const glintMainGeo = getSharedGeometry('totoro:eye_glint_main', () => new THREE.SphereGeometry(0.019, 8, 8));
    const glintMiniGeo = getSharedGeometry('totoro:eye_glint_mini', () => new THREE.SphereGeometry(0.0095, 8, 8));

    // Glossy rounded black button nose + crisp wet-nose dual shine
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 14), noseMat);
    nose.scale.set(1.18, 0.86, 0.92);
    nose.position.set(0, -0.005, -0.47);
    addCartoonOutline(nose, 1.08);
    this.headGroup.add(nose);
    this.noseMesh = nose;

    const noseGlint = new THREE.Mesh(glintMainGeo, sparkleWhiteMat);
    noseGlint.scale.set(1.22, 0.85, 0.75);
    noseGlint.position.set(-0.022, 0.022, -0.525);
    this.headGroup.add(noseGlint);
    this.noseGlint = noseGlint;

    const noseGlintSub = new THREE.Mesh(glintMiniGeo, sparkleWhiteMat);
    noseGlintSub.position.set(0.036, 0.014, -0.01);
    noseGlint.add(noseGlintSub);

    // Tan cheeks, rosy blush spots, whiskers, & caramel-tan eyebrow pips
    const makeCheekBlush = (side: number) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), tanMat);
      cheek.scale.set(0.95, 0.95, 1.1);
      cheek.position.set(side * 0.14, -0.08, -0.14);
      this.headGroup.add(cheek);
      this.secondaryCoatMeshes.push(cheek);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), blushMat);
      blush.scale.set(0.55, 0.72, 1.0);
      blush.position.set(side * 0.188, -0.06, -0.17);
      this.headGroup.add(blush);

      // Curved cartoon smile crease on cheek
      const smileCrease = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 4, 8, Math.PI * 0.8), inkLineMat);
      smileCrease.position.set(side * 0.148, -0.092, -0.22);
      smileCrease.rotation.y = side * 0.55;
      this.headGroup.add(smileCrease);

      for (let w = -1; w <= 1; w++) {
        const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.16, 4), inkLineMat);
        whisker.rotation.z = Math.PI / 2 + side * (w * 0.14);
        whisker.rotation.y = side * -0.22;
        whisker.position.set(side * 0.16, -0.055 + w * 0.022, -0.34);
        this.headGroup.add(whisker);
      }
      return blush;
    };

    this.leftBlush = makeCheekBlush(-1);
    this.rightBlush = makeCheekBlush(1);

    const makeBrowPip = (side: number) => {
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), tanMat);
      brow.scale.set(1.12, 0.72, 0.75);
      brow.position.set(side * 0.098, 0.175, -0.21);
      brow.rotation.z = side * -0.16;
      this.headGroup.add(brow);
      this.secondaryCoatMeshes.push(brow);
      return brow;
    };
    this.leftBrow = makeBrowPip(-1);
    this.rightBrow = makeBrowPip(1);

    // Oversized expressive cartoon eyes (with dual sparkling catchlights & optional bright ice-blue iris ring for Husky)
    const irisGeo = getSharedGeometry('totoro:husky_eye_iris', () => new THREE.SphereGeometry(0.062, 14, 12));
    const eyelinerGeo = getSharedGeometry('totoro:husky_eyeliner', () => new THREE.TorusGeometry(0.088, 0.015, 8, 20));
    const makeEye = (side: number): { sclera: THREE.Mesh; pupilGroup: THREE.Group } => {
      const holder = new THREE.Group();
      holder.position.set(side * 0.112, 0.072, -0.215);
      this.eyeHolders.push(holder);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.084, 16, 14), whiteMat);
      sclera.scale.set(0.95, 1.24, 0.62);
      addCartoonOutline(sclera, 1.11);
      holder.add(sclera);

      const eyeliner = new THREE.Mesh(eyelinerGeo, inkLineMat);
      eyeliner.scale.set(0.98, 1.24, 0.72);
      eyeliner.position.set(0, 0.002, -0.014);
      eyeliner.visible = false;
      holder.add(eyeliner);
      this.huskyEyelinerMeshes.push(eyeliner);

      const pupilGroup = new THREE.Group();
      pupilGroup.position.set(side * -0.008, -0.004, -0.042);

      const iris = new THREE.Mesh(irisGeo, iceBlueMat);
      iris.scale.set(0.98, 1.20, 0.56);
      iris.position.set(0, 0, 0.01);
      iris.visible = false;
      pupilGroup.add(iris);
      this.eyeIrisMeshes.push(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 14, 12), noseMat);
      pupil.scale.set(0.95, 1.18, 0.65);
      pupilGroup.add(pupil);

      const glint = new THREE.Mesh(glintMainGeo, sparkleWhiteMat);
      glint.position.set(side * 0.015, 0.021, -0.024);
      pupilGroup.add(glint);

      const miniGlint = new THREE.Mesh(glintMiniGeo, sparkleWhiteMat);
      miniGlint.position.set(side * -0.012, -0.018, -0.024);
      pupilGroup.add(miniGlint);

      holder.add(pupilGroup);
      this.headGroup.add(holder);
      return { sclera, pupilGroup };
    };

    const leftEye = makeEye(-1);
    const rightEye = makeEye(1);
    this.leftEyeSclera = leftEye.sclera;
    this.rightEyeSclera = rightEye.sclera;
    this.leftPupilGroup = leftEye.pupilGroup;
    this.rightPupilGroup = rightEye.pupilGroup;

    // HAPPY MOUTH (joyful wide vintage smile + upper teeth strip + bouncy pink tongue)
    this.happyMouthGroup = new THREE.Group();
    this.happyMouthGroup.position.set(0, -0.105, -0.255);
    const smileGap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), mouthInteriorMat);
    smileGap.scale.set(1.22, 0.72, 1.05);
    smileGap.position.set(0, -0.012, -0.02);
    addCartoonOutline(smileGap, 1.08);
    this.happyMouthGroup.add(smileGap);

    const upperTeethStrip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.05), whiteMat);
    upperTeethStrip.position.set(0, 0.028, -0.09);
    this.happyMouthGroup.add(upperTeethStrip);

    this.happyTongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.10, 6, 8), tongueMat);
    this.happyTongue.rotation.x = 0.85;
    this.happyTongue.rotation.z = -0.18;
    this.happyTongue.scale.set(1.15, 1.0, 0.42);
    this.happyTongue.position.set(0.02, -0.06, -0.07);
    addCartoonOutline(this.happyTongue, 1.12);
    this.happyMouthGroup.add(this.happyTongue);
    this.headGroup.add(this.happyMouthGroup);

    // SHOCKED MOUTH (wide-open screaming jaw + cartoon teeth + curled tongue)
    this.shockedMouthGroup = new THREE.Group();
    this.shockedMouthGroup.position.set(0, -0.115, -0.24);
    this.shockedMouthGroup.visible = false;

    const openJaw = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), mouthInteriorMat);
    openJaw.scale.set(0.98, 1.18, 1.25);
    addCartoonOutline(openJaw, 1.10);
    this.shockedMouthGroup.add(openJaw);

    const shockedTongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.08, 6, 8), tongueMat);
    shockedTongue.rotation.x = 1.05;
    shockedTongue.scale.set(1.0, 1.0, 0.5);
    shockedTongue.position.set(0, -0.045, -0.08);
    this.shockedMouthGroup.add(shockedTongue);

    for (const side of [-1, 1]) {
      const upperTooth = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.042, 5), whiteMat);
      upperTooth.rotation.x = Math.PI;
      upperTooth.position.set(side * 0.052, 0.055, -0.10);
      this.shockedMouthGroup.add(upperTooth);

      const lowerTooth = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.036, 5), whiteMat);
      lowerTooth.position.set(side * 0.048, -0.075, -0.09);
      this.shockedMouthGroup.add(lowerTooth);
    }
    this.headGroup.add(this.shockedMouthGroup);

    // Night's Watch dead-serious brooding eyebrows & frown mouth (shared cached geometries)
    this.broodingBrowsGroup = new THREE.Group();
    this.broodingBrowsGroup.name = 'broodingBrowsGroup';
    this.broodingBrowsGroup.visible = false;
    const broodBrowGeo = getSharedGeometry(
      'totoro:brood_brow_v2',
      () => new THREE.BoxGeometry(0.15, 0.036, 0.034)
    );
    const broodBrowMat = getToonMaterial(0x18181b);
    const broodTrimGeo = getSharedGeometry(
      'totoro:brood_brow_trim_v2',
      () => new THREE.BoxGeometry(0.14, 0.014, 0.038)
    );
    const broodTrimMat = getToonMaterial(0x475569);
    for (const side of [-1, 1]) {
      const holder = new THREE.Group();
      holder.position.set(side * 0.105, 0.156, -0.258);
      holder.rotation.z = side * 0.40;
      const bar = new THREE.Mesh(broodBrowGeo, broodBrowMat);
      bar.receiveShadow = false;
      const trim = new THREE.Mesh(broodTrimGeo, broodTrimMat);
      trim.position.set(0, 0.015, -0.003);
      trim.receiveShadow = false;
      holder.add(bar, trim);
      this.broodingBrowHolders.push(holder);
      this.broodingBrowsGroup.add(holder);
    }
    this.headGroup.add(this.broodingBrowsGroup);

    this.broodingMouthGroup = new THREE.Group();
    this.broodingMouthGroup.name = 'broodingMouthGroup';
    this.broodingMouthGroup.position.set(0, -0.104, -0.278);
    this.broodingMouthGroup.visible = false;
    const broodMouthBarGeo = getSharedGeometry(
      'totoro:brood_mouth_bar',
      () => new THREE.BoxGeometry(0.15, 0.028, 0.042)
    );
    const broodMouthCornerGeo = getSharedGeometry(
      'totoro:brood_mouth_corner',
      () => new THREE.BoxGeometry(0.05, 0.024, 0.042)
    );
    const broodBar = new THREE.Mesh(broodMouthBarGeo, broodBrowMat);
    broodBar.receiveShadow = false;
    this.broodingMouthGroup.add(broodBar);
    for (const side of [-1, 1]) {
      const corner = new THREE.Mesh(broodMouthCornerGeo, broodBrowMat);
      corner.position.set(side * 0.082, -0.012, 0.002);
      corner.rotation.z = side * -0.45;
      corner.receiveShadow = false;
      this.broodingMouthGroup.add(corner);
    }
    this.headGroup.add(this.broodingMouthGroup);

    // Floating arched comic surprise brows & sweat/motion drops
    this.surpriseBrowsGroup = new THREE.Group();
    this.surpriseBrowsGroup.position.set(0, 0.30, -0.14);
    this.surpriseBrowsGroup.visible = false;
    for (const side of [-1, 1]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 6, 10, Math.PI), inkLineMat);
      arch.position.set(side * 0.11, 0, 0);
      arch.rotation.z = side * -0.25;
      this.surpriseBrowsGroup.add(arch);
    }
    this.headGroup.add(this.surpriseBrowsGroup);

    this.sweatDropsGroup = new THREE.Group();
    this.sweatDropsGroup.visible = false;
    const dropPositions: [number, number, number, number][] = [
      [-0.36, 0.22, -0.1, -0.6],
      [0.36, 0.24, -0.1, 0.6],
      [-0.32, -0.02, -0.16, -1.1],
      [0.32, -0.02, -0.16, 1.1],
    ];
    for (const [dx, dy, dz, rz] of dropPositions) {
      const drop = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 6), dropMat);
      drop.position.set(dx, dy, dz);
      drop.rotation.z = rz;
      addCartoonOutline(drop, 1.14);
      this.sweatDropsGroup.add(drop);
    }
    this.headGroup.add(this.sweatDropsGroup);

    // 5 dedicated breed ear silhouettes per pivot (zero GPU leaks via shared cached geometries)
    const corgiEarOuterGeo = getSharedGeometry('totoro:ear_corgi_outer', () => new THREE.SphereGeometry(0.165, 16, 14));
    const corgiEarInnerGeo = getSharedGeometry('totoro:ear_corgi_inner', () => new THREE.SphereGeometry(0.125, 14, 12));
    const corgiTuftGeo = getSharedGeometry('totoro:ear_corgi_tuft', () => new THREE.SphereGeometry(0.068, 10, 10));
    const shibaEarOuterGeo = getSharedGeometry('totoro:ear_shiba_outer', () => new THREE.ConeGeometry(0.125, 0.25, 12));
    const shibaEarInnerGeo = getSharedGeometry('totoro:ear_shiba_inner', () => new THREE.ConeGeometry(0.078, 0.16, 12));
    const huskyEarOuterGeo = getSharedGeometry('totoro:ear_husky_outer', () => new THREE.ConeGeometry(0.118, 0.36, 12));
    const huskyEarInnerGeo = getSharedGeometry('totoro:ear_husky_inner', () => new THREE.ConeGeometry(0.076, 0.25, 12));
    const batOuterGeo = getSharedGeometry('totoro:ear_bat_outer', () => new THREE.SphereGeometry(0.16, 16, 14));
    const batInnerGeo = getSharedGeometry('totoro:ear_bat_inner', () => new THREE.SphereGeometry(0.118, 14, 12));

    const makeEar = (side: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.22, 0.12, 0.03);

      // 1. Dachshund (Totoro): classic long sweeping floppy ears
      const floppyGroup = new THREE.Group();
      const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 12), blackMat);
      earOuter.scale.set(0.32, 1.72, 1.05);
      earOuter.position.set(side * 0.08, -0.25, 0.05);
      earOuter.rotation.z = side * 0.28;
      earOuter.castShadow = true;
      addCartoonOutline(earOuter, [1.14, 1.06, 1.08]);
      floppyGroup.add(earOuter);
      this.primaryCoatMeshes.push(earOuter);

      const earTip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), blackMat);
      earTip.scale.set(0.30, 1.08, 1.12);
      earTip.position.set(side * 0.125, -0.43, 0.09);
      addCartoonOutline(earTip, 1.1);
      floppyGroup.add(earTip);
      this.primaryCoatMeshes.push(earTip);

      const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 10), innerEarMat);
      earInner.scale.set(0.19, 1.50, 0.84);
      earInner.position.set(side * 0.048, -0.25, 0.05);
      earInner.rotation.z = side * 0.28;
      floppyGroup.add(earInner);
      this.innerEarMeshes.push(earInner);

      pivot.add(floppyGroup);
      this.earBreedGroups.dachshund.push(floppyGroup);

      // 2. Corgi (Biscuit): huge wide rounded-tip fox ears angled outward + fluffy white base tufts!
      const corgiEarGroup = new THREE.Group();
      corgiEarGroup.visible = false;
      const cOuter = new THREE.Mesh(corgiEarOuterGeo, this.breedPrimaryMats.corgi);
      cOuter.scale.set(0.86, 1.48, 0.34);
      cOuter.position.set(side * 0.075, 0.16, 0.0);
      cOuter.rotation.z = side * -0.44;
      cOuter.rotation.x = 0.05;
      cOuter.castShadow = true;
      addCartoonOutline(cOuter, 1.09);
      corgiEarGroup.add(cOuter);

      const cInner = new THREE.Mesh(corgiEarInnerGeo, this.breedInnerEarMats.corgi);
      cInner.scale.set(0.74, 1.24, 0.22);
      cInner.position.set(side * 0.07, 0.155, -0.044);
      cInner.rotation.z = side * -0.44;
      cInner.rotation.x = 0.05;
      corgiEarGroup.add(cInner);

      const cTuft = new THREE.Mesh(corgiTuftGeo, corgiCreamMat);
      cTuft.scale.set(0.95, 1.15, 0.65);
      cTuft.position.set(side * 0.032, 0.06, -0.048);
      corgiEarGroup.add(cTuft);

      pivot.add(corgiEarGroup);
      this.earBreedGroups.corgi.push(corgiEarGroup);

      // 3. Shiba Inu (Mochi): compact thick plush forward-tilted fox triangles!
      const shibaEarGroup = new THREE.Group();
      shibaEarGroup.visible = false;
      const sOuter = new THREE.Mesh(shibaEarOuterGeo, this.breedPrimaryMats.shiba);
      sOuter.scale.set(1.02, 1.0, 0.56);
      sOuter.position.set(side * 0.03, 0.105, -0.015);
      sOuter.rotation.z = side * -0.22;
      sOuter.rotation.x = -0.14;
      sOuter.castShadow = true;
      addCartoonOutline(sOuter, 1.11);
      shibaEarGroup.add(sOuter);

      const sInner = new THREE.Mesh(shibaEarInnerGeo, this.breedInnerEarMats.shiba);
      sInner.scale.set(0.86, 0.90, 0.30);
      sInner.position.set(side * 0.032, 0.095, -0.062);
      sInner.rotation.z = side * -0.22;
      sInner.rotation.x = -0.14;
      shibaEarGroup.add(sInner);

      pivot.add(shibaEarGroup);
      this.earBreedGroups.shiba.push(shibaEarGroup);

      // 4. French Bulldog (Puddles): huge iconic wide rounded bat ears high on square head corners!
      const batGroup = new THREE.Group();
      batGroup.visible = false;
      const batOuter = new THREE.Mesh(batOuterGeo, this.breedPrimaryMats.frenchie);
      batOuter.scale.set(0.98, 1.44, 0.34);
      batOuter.position.set(side * 0.068, 0.155, 0.01);
      batOuter.rotation.z = side * -0.30;
      batOuter.rotation.x = 0.06;
      batOuter.castShadow = true;
      addCartoonOutline(batOuter, 1.09);
      batGroup.add(batOuter);

      const batInner = new THREE.Mesh(batInnerGeo, this.breedInnerEarMats.frenchie);
      batInner.scale.set(0.82, 1.24, 0.22);
      batInner.position.set(side * 0.066, 0.15, -0.044);
      batInner.rotation.z = side * -0.30;
      batInner.rotation.x = 0.06;
      batGroup.add(batInner);

      pivot.add(batGroup);
      this.earBreedGroups.frenchie.push(batGroup);

      // 5. Siberian Husky (Luna): tall narrow close-set upright pointed wolf ears!
      const huskyEarGroup = new THREE.Group();
      huskyEarGroup.visible = false;
      const hOuter = new THREE.Mesh(huskyEarOuterGeo, this.breedPrimaryMats.husky);
      hOuter.scale.set(0.88, 1.04, 0.44);
      hOuter.position.set(side * 0.016, 0.16, 0.01);
      hOuter.rotation.z = side * -0.10;
      hOuter.rotation.x = 0.04;
      hOuter.castShadow = true;
      addCartoonOutline(hOuter, 1.1);
      huskyEarGroup.add(hOuter);

      const hInner = new THREE.Mesh(huskyEarInnerGeo, huskyWhiteMat);
      hInner.scale.set(0.76, 0.94, 0.26);
      hInner.position.set(side * 0.016, 0.145, -0.042);
      hInner.rotation.z = side * -0.10;
      hInner.rotation.x = 0.04;
      huskyEarGroup.add(hInner);

      pivot.add(huskyEarGroup);
      this.earBreedGroups.husky.push(huskyEarGroup);

      return pivot;
    };

    this.leftEarPivot = makeEar(-1);
    this.rightEarPivot = makeEar(1);
    this.headGroup.add(this.leftEarPivot, this.rightEarPivot);

    // 5 distinct tail silhouettes on tailPivot (all pre-allocated shared geometries -> 0 GPU leaks)
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.46, 0.63);

    const ratTailGroup = new THREE.Group();
    const tailBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.072, 0.46, 10),
      blackMat
    );
    tailBase.position.set(0, 0.15, 0.17);
    tailBase.rotation.x = 0.84;
    tailBase.castShadow = true;
    addCartoonOutline(tailBase, 1.15);
    ratTailGroup.add(tailBase);
    this.primaryCoatMeshes.push(tailBase);

    // Subtle caramel-tan underside/base accent hugging the lower curve
    const tailTanUnder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.048, 0.30, 8),
      tanMat
    );
    tailTanUnder.position.set(0, 0.068, 0.129);
    tailTanUnder.rotation.x = 0.84;
    ratTailGroup.add(tailTanUnder);
    this.secondaryCoatMeshes.push(tailTanUnder);

    this.tailTipPivot = new THREE.Group();
    this.tailTipPivot.position.set(0, 0.30, 0.34);

    const tailBaseJoint = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), blackMat);
    addCartoonOutline(tailBaseJoint, 1.15);
    this.tailTipPivot.add(tailBaseJoint);
    this.primaryCoatMeshes.push(tailBaseJoint);

    const tailMid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.044, 0.30, 8),
      blackMat
    );
    tailMid.position.set(0, 0.13, 0.075);
    tailMid.rotation.x = 0.52;
    tailMid.castShadow = true;
    addCartoonOutline(tailMid, 1.17);
    this.tailTipPivot.add(tailMid);
    this.primaryCoatMeshes.push(tailMid);

    const tailMidJoint = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), blackMat);
    tailMidJoint.position.set(0, 0.26, 0.149);
    addCartoonOutline(tailMidJoint, 1.16);
    this.tailTipPivot.add(tailMidJoint);
    this.primaryCoatMeshes.push(tailMidJoint);

    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.28, 8), blackMat);
    tailTip.position.set(0, 0.397, 0.180);
    tailTip.rotation.x = 0.22;
    tailTip.castShadow = true;
    addCartoonOutline(tailTip, 1.2);
    this.tailTipPivot.add(tailTip);
    this.primaryCoatMeshes.push(tailTip);

    ratTailGroup.add(this.tailTipPivot);
    this.tailPivot.add(ratTailGroup);

    // Shared tail geometries for Corgi nub, Shiba donut, Frenchie stub, and Husky plume
    const nubGeo = getSharedGeometry('totoro:tail_nub', () => new THREE.SphereGeometry(0.115, 10, 10));
    const donutGeo = getSharedGeometry('totoro:tail_donut', () => new THREE.TorusGeometry(0.18, 0.078, 8, 16, Math.PI * 1.48));
    const donutTipGeo = getSharedGeometry('totoro:tail_donut_tip', () => new THREE.SphereGeometry(0.09, 8, 8));
    const stubGeo = getSharedGeometry('totoro:tail_stub', () => new THREE.CapsuleGeometry(0.068, 0.07, 6, 8));
    const plumeBaseGeo = getSharedGeometry('totoro:tail_plume_base', () => new THREE.CapsuleGeometry(0.105, 0.36, 8, 10));
    const plumeTipGeo = getSharedGeometry('totoro:tail_plume_tip', () => new THREE.SphereGeometry(0.145, 10, 10));

    // Corgi fluffy ginger-and-white nub
    const corgiNubTailGroup = new THREE.Group();
    corgiNubTailGroup.visible = false;
    const corgiNub = new THREE.Mesh(nubGeo, this.breedPrimaryMats.corgi);
    corgiNub.scale.set(1.05, 0.92, 1.18);
    corgiNub.position.set(0, 0.03, 0.06);
    addCartoonOutline(corgiNub, 1.1);
    const corgiNubTip = new THREE.Mesh(nubGeo, this.breedSecondaryMats.corgi);
    corgiNubTip.scale.set(0.66, 0.60, 0.72);
    corgiNubTip.position.set(0, 0.04, 0.14);
    corgiNubTailGroup.add(corgiNub, corgiNubTip);
    this.tailPivot.add(corgiNubTailGroup);

    // Shiba high-set curled donut tail
    const shibaDonutTailGroup = new THREE.Group();
    shibaDonutTailGroup.visible = false;
    const donutArc = new THREE.Mesh(donutGeo, this.breedPrimaryMats.shiba);
    donutArc.rotation.set(Math.PI * 0.08, Math.PI * 0.5, 0.55);
    donutArc.position.set(0, 0.24, -0.02);
    donutArc.castShadow = true;
    addCartoonOutline(donutArc, 1.1);
    const donutCream = new THREE.Mesh(donutTipGeo, this.breedSecondaryMats.shiba);
    donutCream.scale.set(1.02, 1.1, 1.25);
    donutCream.position.set(0, 0.34, -0.14);
    addCartoonOutline(donutCream, 1.09);
    shibaDonutTailGroup.add(donutArc, donutCream);
    this.tailPivot.add(shibaDonutTailGroup);

    // Frenchie tiny stubby wiggle tail
    const frenchieStubTailGroup = new THREE.Group();
    frenchieStubTailGroup.visible = false;
    const frenchieStub = new THREE.Mesh(stubGeo, this.breedPrimaryMats.frenchie);
    frenchieStub.rotation.x = 0.85;
    frenchieStub.position.set(0, 0.01, 0.05);
    addCartoonOutline(frenchieStub, 1.12);
    frenchieStubTailGroup.add(frenchieStub);
    this.tailPivot.add(frenchieStubTailGroup);

    // Husky big dramatic curved fluffy plume tail
    const huskyPlumeTailGroup = new THREE.Group();
    huskyPlumeTailGroup.visible = false;
    const plumeLower = new THREE.Mesh(plumeBaseGeo, this.breedPrimaryMats.husky);
    plumeLower.position.set(0, 0.20, 0.14);
    plumeLower.rotation.x = 0.52;
    plumeLower.castShadow = true;
    addCartoonOutline(plumeLower, 1.09);
    const plumeUnder = new THREE.Mesh(plumeBaseGeo, this.breedSecondaryMats.husky);
    plumeUnder.scale.set(0.76, 0.88, 0.65);
    plumeUnder.position.set(0, 0.16, 0.18);
    plumeUnder.rotation.x = 0.52;
    const plumeCurl = new THREE.Mesh(plumeTipGeo, this.breedSecondaryMats.husky);
    plumeCurl.scale.set(0.95, 1.15, 1.38);
    plumeCurl.position.set(0, 0.43, 0.20);
    plumeCurl.rotation.x = -0.32;
    addCartoonOutline(plumeCurl, 1.09);
    const plumeTipCap = new THREE.Mesh(plumeTipGeo, this.breedPrimaryMats.husky);
    plumeTipCap.scale.set(0.72, 0.68, 0.88);
    plumeTipCap.position.set(0, 0.48, 0.10);
    huskyPlumeTailGroup.add(plumeLower, plumeUnder, plumeCurl, plumeTipCap);
    this.tailPivot.add(huskyPlumeTailGroup);

    this.tailStyleGroups = {
      rat: ratTailGroup,
      nub: corgiNubTailGroup,
      donut: shibaDonutTailGroup,
      stub: frenchieStubTailGroup,
      plume: huskyPlumeTailGroup,
    };
    this.bodyGroup.add(this.tailPivot);

    // Four short legs with coat-swappable uppers, lowers, and paws
    const makeLeg = (x: number, z: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.27, z);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.08, 6, 8), blackMat);
      upper.position.set(0, -0.05, 0);
      upper.castShadow = true;
      addCartoonOutline(upper, 1.1);
      pivot.add(upper);
      this.primaryCoatMeshes.push(upper);

      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.10, 6, 8), tanMat);
      lower.position.set(0, -0.15, -0.01);
      lower.castShadow = true;
      addCartoonOutline(lower, 1.1);
      pivot.add(lower);
      this.secondaryCoatMeshes.push(lower);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), tanMat);
      paw.scale.set(1.02, 0.68, 1.35);
      paw.position.set(0, -0.23, -0.045);
      addCartoonOutline(paw, 1.09);
      pivot.add(paw);
      this.secondaryCoatMeshes.push(paw);

      const mainPad = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), darkPadMat);
      mainPad.scale.set(1.0, 0.32, 1.05);
      mainPad.position.set(0, -0.282, -0.025);
      pivot.add(mainPad);

      for (let t = -1; t <= 1; t++) {
        const toeBean = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), darkPadMat);
        toeBean.scale.set(0.95, 0.4, 1.0);
        toeBean.position.set(t * 0.036, -0.282, -0.095);
        pivot.add(toeBean);

        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.035, 5), darkPadMat);
        claw.rotation.x = -Math.PI * 0.45;
        claw.position.set(t * 0.038, -0.245, -0.165);
        pivot.add(claw);
      }

      return pivot;
    };

    this.frontLeftLeg = makeLeg(-0.18, -0.32);
    this.frontRightLeg = makeLeg(0.18, -0.32);
    this.backLeftLeg = makeLeg(-0.18, 0.38);
    this.backRightLeg = makeLeg(0.18, 0.38);
    this.bodyGroup.add(
      this.frontLeftLeg,
      this.frontRightLeg,
      this.backLeftLeg,
      this.backRightLeg
    );

    // 3D COSMETIC ACCESSORIES
    this.propellerRotor = new THREE.Group();
    this.buildAccessories();

    // Looney Tunes "!" exclamation mark for double-take
    this.exclamationGroup = new THREE.Group();
    this.exclamationGroup.position.set(0, 1.62, -0.52);
    this.exclamationGroup.visible = false;
    const excMat = getToonMaterial(0xffd43b, { emissive: 0xff595e, emissiveIntensity: 0.45 });
    const excBar = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), excMat);
    excBar.rotation.x = Math.PI;
    excBar.position.y = 0.28;
    addCartoonOutline(excBar, 1.12);
    const excDot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), excMat);
    excDot.position.y = 0.0;
    addCartoonOutline(excDot, 1.12);
    this.exclamationGroup.add(excBar, excDot);
    this.bodyGroup.add(this.exclamationGroup);

    // Stumble dizzy stars halo
    this.starHaloGroup = new THREE.Group();
    this.starHaloGroup.position.set(0, 1.34, -0.48);
    this.starHaloGroup.visible = false;
    const starMat = getToonMaterial(0xffe066, { emissive: 0xffaa00, emissiveIntensity: 0.45 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 0), starMat);
      star.position.set(Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44);
      addCartoonOutline(star, 1.14);
      this.starHaloGroup.add(star);
    }
    this.bodyGroup.add(this.starHaloGroup);

    // Power-up ground aura ring
    const auraGeo = new THREE.RingGeometry(0.55, 0.78, 24);
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xffd43b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    this.auraRing = new THREE.Mesh(auraGeo, auraMat);
    this.auraRing.rotation.x = -Math.PI / 2;
    this.auraRing.position.set(0, 0.05, 0);
    this.auraRing.visible = false;
    this.root.add(this.auraRing);

    // Pre-allocated translucent cartoon Bubble Guard shield (zero per-cast GPU allocations)
    this.bubbleShieldGroup = new THREE.Group();
    this.bubbleShieldGroup.position.set(0, 0.56, -0.08);
    this.bubbleShieldGroup.scale.set(1.02, 0.94, 1.24);
    this.bubbleShieldGroup.visible = false;

    this.bubbleShellMat = new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const bubbleShell = new THREE.Mesh(new THREE.SphereGeometry(0.92, 20, 16), this.bubbleShellMat);

    this.bubbleRimMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    const bubbleRim = new THREE.Mesh(new THREE.SphereGeometry(0.955, 20, 16), this.bubbleRimMat);

    const pinkSheenMat = new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const pinkSheen = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.032, 6, 20), pinkSheenMat);
    pinkSheen.rotation.set(Math.PI * 0.32, Math.PI * 0.18, 0);

    this.bubbleGlossMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const glossBig = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), this.bubbleGlossMat);
    glossBig.position.set(-0.42, 0.48, 0.52);
    glossBig.scale.set(1.15, 0.55, 0.7);
    const glossSmall = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), this.bubbleGlossMat);
    glossSmall.position.set(-0.24, 0.68, 0.44);

    this.bubbleShieldGroup.add(bubbleRim, bubbleShell, pinkSheen, glossBig, glossSmall);
    this.root.add(this.bubbleShieldGroup);

    // Pre-allocated cartoon Looney Tunes underground tunnel mound (zero per-cast GPU allocations)
    this.burrowMoundGroup = new THREE.Group();
    this.burrowMoundGroup.visible = false;

    const soilDarkMat = getToonMaterial(0x5c3317);
    const soilMidMat = getToonMaterial(0x8b5a2b);
    const soilWarmMat = getToonMaterial(0xc68b59);

    const lumpSpecs: Array<[number, number, number, number, number, number, THREE.Material]> = [
      [0, 0.14, -0.34, 0.44, 0.34, 0.56, soilDarkMat],
      [-0.36, 0.10, -0.02, 0.34, 0.25, 0.42, soilMidMat],
      [0.36, 0.10, 0.02, 0.35, 0.26, 0.40, soilMidMat],
      [0, 0.16, 0.24, 0.50, 0.36, 0.58, soilMidMat],
      [-0.24, 0.09, 0.58, 0.32, 0.24, 0.36, soilWarmMat],
      [0.24, 0.09, 0.62, 0.30, 0.22, 0.36, soilWarmMat],
    ];
    const lumpGeo = new THREE.SphereGeometry(1, 10, 8);
    for (const [lx, ly, lz, sx, sy, sz, mat] of lumpSpecs) {
      const lump = new THREE.Mesh(lumpGeo, mat);
      lump.position.set(lx, ly, lz);
      lump.scale.set(sx, sy, sz);
      lump.castShadow = true;
      addCartoonOutline(lump, 1.09);
      this.burrowMoundGroup.add(lump);
      this.burrowLumps.push(lump);
    }

    const clodGeo = new THREE.DodecahedronGeometry(0.11, 0);
    for (let i = 0; i < 6; i++) {
      const clod = new THREE.Mesh(clodGeo, i % 2 === 0 ? soilDarkMat : soilWarmMat);
      clod.scale.set(1.15, 0.85, 0.95);
      addCartoonOutline(clod, 1.12);
      this.burrowMoundGroup.add(clod);
      this.burrowClods.push(clod);
    }

    // 5 breed peeking tails on burrowTailPivot (shared cached geometries -> 0 GPU leaks)
    this.burrowTailPivot = new THREE.Group();
    this.burrowTailPivot.position.set(0, 0.36, 0.33);

    const burrowRatTailGroup = new THREE.Group();
    const peekBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.040, 0.064, 0.38, 10),
      blackMat
    );
    peekBase.position.set(0, 0.183, 0.052);
    peekBase.rotation.x = 0.28;
    peekBase.castShadow = true;
    addCartoonOutline(peekBase, 1.15);

    const peekTan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.020, 0.044, 0.24, 8),
      tanMat
    );
    peekTan.position.set(0, 0.106, 0.063);
    peekTan.rotation.x = 0.28;

    const peekJoint = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 8), blackMat);
    peekJoint.position.set(0, 0.365, 0.105);
    addCartoonOutline(peekJoint, 1.15);

    const peekMid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.040, 0.26, 8),
      blackMat
    );
    peekMid.position.set(0, 0.495, 0.108);
    peekMid.rotation.x = 0.02;
    peekMid.castShadow = true;
    addCartoonOutline(peekMid, 1.17);

    const peekMidJoint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), blackMat);
    peekMidJoint.position.set(0, 0.625, 0.110);
    addCartoonOutline(peekMidJoint, 1.16);

    const peekTip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.24, 8), blackMat);
    peekTip.position.set(0, 0.740, 0.077);
    peekTip.rotation.x = -0.28;
    peekTip.castShadow = true;
    addCartoonOutline(peekTip, 1.2);

    burrowRatTailGroup.add(peekBase, peekTan, peekJoint, peekMid, peekMidJoint, peekTip);
    this.burrowTailPivot.add(burrowRatTailGroup);

    // Peeking Corgi nub
    const burrowNubGroup = new THREE.Group();
    burrowNubGroup.visible = false;
    const bNub = new THREE.Mesh(nubGeo, this.breedPrimaryMats.corgi);
    bNub.scale.set(1.12, 1.18, 1.05);
    bNub.position.set(0, 0.10, 0.02);
    addCartoonOutline(bNub, 1.1);
    const bNubTip = new THREE.Mesh(nubGeo, this.breedSecondaryMats.corgi);
    bNubTip.scale.set(0.72, 0.72, 0.72);
    bNubTip.position.set(0, 0.21, 0.04);
    burrowNubGroup.add(bNub, bNubTip);
    this.burrowTailPivot.add(burrowNubGroup);

    // Peeking Shiba donut tail
    const burrowDonutGroup = new THREE.Group();
    burrowDonutGroup.visible = false;
    const bDonut = new THREE.Mesh(donutGeo, this.breedPrimaryMats.shiba);
    bDonut.rotation.set(Math.PI * 0.08, Math.PI * 0.5, 0.55);
    bDonut.position.set(0, 0.24, 0.02);
    addCartoonOutline(bDonut, 1.1);
    const bDonutTip = new THREE.Mesh(donutTipGeo, this.breedSecondaryMats.shiba);
    bDonutTip.scale.set(1.02, 1.1, 1.2);
    bDonutTip.position.set(0, 0.34, -0.09);
    addCartoonOutline(bDonutTip, 1.09);
    burrowDonutGroup.add(bDonut, bDonutTip);
    this.burrowTailPivot.add(burrowDonutGroup);

    // Peeking Frenchie stub tail
    const burrowStubGroup = new THREE.Group();
    burrowStubGroup.visible = false;
    const bStub = new THREE.Mesh(stubGeo, this.breedPrimaryMats.frenchie);
    bStub.rotation.x = 0.24;
    bStub.position.set(0, 0.11, 0.02);
    addCartoonOutline(bStub, 1.12);
    burrowStubGroup.add(bStub);
    this.burrowTailPivot.add(burrowStubGroup);

    // Peeking Husky fluffy plume tail
    const burrowPlumeGroup = new THREE.Group();
    burrowPlumeGroup.visible = false;
    const bPlume = new THREE.Mesh(plumeBaseGeo, this.breedPrimaryMats.husky);
    bPlume.position.set(0, 0.24, 0.04);
    bPlume.rotation.x = 0.18;
    addCartoonOutline(bPlume, 1.09);
    const bPlumeUnder = new THREE.Mesh(plumeBaseGeo, this.breedSecondaryMats.husky);
    bPlumeUnder.scale.set(0.74, 0.88, 0.65);
    bPlumeUnder.position.set(0, 0.24, 0.08);
    bPlumeUnder.rotation.x = 0.18;
    const bPlumeCurl = new THREE.Mesh(plumeTipGeo, this.breedSecondaryMats.husky);
    bPlumeCurl.scale.set(0.95, 1.18, 1.25);
    bPlumeCurl.position.set(0, 0.48, 0.06);
    addCartoonOutline(bPlumeCurl, 1.09);
    burrowPlumeGroup.add(bPlume, bPlumeUnder, bPlumeCurl);
    this.burrowTailPivot.add(burrowPlumeGroup);

    this.burrowTailStyleGroups = {
      rat: burrowRatTailGroup,
      nub: burrowNubGroup,
      donut: burrowDonutGroup,
      stub: burrowStubGroup,
      plume: burrowPlumeGroup,
    };
    this.burrowMoundGroup.add(this.burrowTailPivot);

    this.root.add(this.burrowMoundGroup);

    // Pre-allocated Looney Tunes ACME Rocket Backpack (shared cached geometries/materials -> 0 GPU leaks)
    this.acmeRocketGroup = new THREE.Group();
    this.acmeRocketGroup.name = 'acmeRocketGroup';
    this.acmeRocketGroup.visible = false;

    const rocketRedMat = getToonMaterial(0xe63946);
    const rocketYellowMat = getToonMaterial(0xffd43b);
    const rocketStrapMat = getToonMaterial(0x5c3317);
    const rocketNozzleMat = getToonMaterial(0x3f3f46);
    const rocketFlameOuterMat = getSharedBasicMaterial({
      color: 0xff6b00,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const rocketFlameCoreMat = getSharedBasicMaterial({
      color: 0xfff3bf,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });

    const strapGeo = getSharedGeometry('totoro:rocket_strap', () => {
      const g = new THREE.TorusGeometry(0.262, 0.032, 6, 18);
      return g;
    });
    for (const sz of [-0.14, 0.22]) {
      const strap = new THREE.Mesh(strapGeo, rocketStrapMat);
      strap.position.set(0, 0.43, sz);
      addCartoonOutline(strap, 1.09);
      this.acmeRocketGroup.add(strap);
    }

    const rocketBodyGeo = getSharedGeometry('totoro:rocket_body', () => {
      const g = new THREE.CylinderGeometry(0.185, 0.195, 1.08, 16);
      g.rotateX(Math.PI / 2);
      return g;
    });
    const rocketBody = new THREE.Mesh(rocketBodyGeo, rocketRedMat);
    rocketBody.position.set(0, 0.78, 0.06);
    rocketBody.castShadow = true;
    addCartoonOutline(rocketBody, 1.07);
    this.acmeRocketGroup.add(rocketBody);

    const stripeGeo = getSharedGeometry('totoro:rocket_stripe', () => {
      const g = new THREE.CylinderGeometry(0.194, 0.198, 0.11, 16);
      g.rotateX(Math.PI / 2);
      return g;
    });
    for (const sz of [-0.22, 0.20]) {
      const stripe = new THREE.Mesh(stripeGeo, rocketYellowMat);
      stripe.position.set(0, 0.78, sz);
      this.acmeRocketGroup.add(stripe);
    }

    const noseGeo = getSharedGeometry('totoro:rocket_nose', () => {
      const g = new THREE.ConeGeometry(0.188, 0.42, 16);
      g.rotateX(-Math.PI / 2);
      return g;
    });
    const rocketNose = new THREE.Mesh(noseGeo, rocketYellowMat);
    rocketNose.position.set(0, 0.78, -0.69);
    rocketNose.castShadow = true;
    addCartoonOutline(rocketNose, 1.07);
    this.acmeRocketGroup.add(rocketNose);

    const finGeo = getSharedGeometry('totoro:rocket_fin', () => new THREE.BoxGeometry(0.055, 0.28, 0.34));
    for (const side of [-1, 1] as const) {
      const fin = new THREE.Mesh(finGeo, rocketRedMat);
      fin.position.set(side * 0.23, 0.80, 0.44);
      fin.rotation.z = side * -0.52;
      fin.rotation.x = 0.12;
      addCartoonOutline(fin, 1.08);
      this.acmeRocketGroup.add(fin);
    }

    const nozzleGeo = getSharedGeometry('totoro:rocket_nozzle', () => {
      const g = new THREE.ConeGeometry(0.165, 0.24, 14);
      g.rotateX(Math.PI / 2);
      return g;
    });
    const nozzle = new THREE.Mesh(nozzleGeo, rocketNozzleMat);
    nozzle.position.set(0, 0.78, 0.66);
    addCartoonOutline(nozzle, 1.08);
    this.acmeRocketGroup.add(nozzle);

    const flameOuterGeo = getSharedGeometry('totoro:rocket_flame_outer', () => {
      const g = new THREE.ConeGeometry(0.18, 0.88, 12);
      g.translate(0, 0.44, 0);
      g.rotateX(Math.PI / 2);
      return g;
    });
    this.rocketFlameOuter = new THREE.Mesh(flameOuterGeo, rocketFlameOuterMat);
    this.rocketFlameOuter.position.set(0, 0.78, 0.76);
    this.acmeRocketGroup.add(this.rocketFlameOuter);

    const flameCoreGeo = getSharedGeometry('totoro:rocket_flame_core', () => {
      const g = new THREE.ConeGeometry(0.105, 0.56, 10);
      g.translate(0, 0.28, 0);
      g.rotateX(Math.PI / 2);
      return g;
    });
    this.rocketFlameCore = new THREE.Mesh(flameCoreGeo, rocketFlameCoreMat);
    this.rocketFlameCore.position.set(0, 0.78, 0.76);
    this.acmeRocketGroup.add(this.rocketFlameCore);

    this.bodyGroup.add(this.acmeRocketGroup);

    // Collect breed-specific coat/ear/tail/burrow-tail meshes so Solid Gold Legend swaps every breed completely
    const primaryMatSet = new Set<THREE.Material>([
      this.dachshundBlackMat,
      ...Object.values(this.breedPrimaryMats),
    ]);
    const secondaryMatSet = new Set<THREE.Material>([
      this.dachshundTanMat,
      this.darkMaskMat,
      ...Object.values(this.breedSecondaryMats),
    ]);
    const innerEarMatSet = new Set<THREE.Material>(Object.values(this.breedInnerEarMats));
    const registerCoatGroup = (grp: THREE.Object3D): void => {
      grp.traverse((obj) => {
        if (!(obj as THREE.Mesh).isMesh) return;
        const mesh = obj as THREE.Mesh;
        const mat = mesh.material;
        if (Array.isArray(mat)) return;
        // Skip BackSide ink outlines and already-tracked meshes
        if (mat.side === THREE.BackSide) return;
        if (
          this.primaryCoatMeshes.includes(mesh) ||
          this.secondaryCoatMeshes.includes(mesh) ||
          this.innerEarMeshes.includes(mesh)
        ) {
          return;
        }
        if (innerEarMatSet.has(mat)) {
          this.breedExtraCoatMeshes.push({ mesh, origMat: mat, tier: 'innerEar' });
        } else if (primaryMatSet.has(mat)) {
          this.breedExtraCoatMeshes.push({ mesh, origMat: mat, tier: 'primary' });
        } else if (secondaryMatSet.has(mat)) {
          this.breedExtraCoatMeshes.push({ mesh, origMat: mat, tier: 'secondary' });
        }
      });
    };
    registerCoatGroup(this.corgiBodyGroup);
    registerCoatGroup(this.corgiFaceGroup);
    registerCoatGroup(this.shibaBodyGroup);
    registerCoatGroup(this.shibaFaceGroup);
    registerCoatGroup(this.frenchieBodyGroup);
    registerCoatGroup(this.frenchieFaceGroup);
    registerCoatGroup(this.huskyBodyGroup);
    registerCoatGroup(this.huskyFaceGroup);
    for (const id of ['dachshund', 'corgi', 'shiba', 'frenchie', 'husky'] as const) {
      for (const grp of this.earBreedGroups[id]) registerCoatGroup(grp);
    }
    for (const style of ['rat', 'nub', 'donut', 'stub', 'plume'] as const) {
      registerCoatGroup(this.tailStyleGroups[style]);
      registerCoatGroup(this.burrowTailStyleGroups[style]);
    }

    this.buildSkinCostumes();

    // Ensure curved toon fur meshes & costumes never self-shadow (zero showcase shadow acne while keeping castShadow + contact shadow)
    this.bodyGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.receiveShadow = false;
      }
    });
    this.burrowMoundGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.receiveShadow = false;
      }
    });
  }

  private buildAccessories(): void {
    const redMat = getToonMaterial(0xe63946);
    const whiteMat = getToonMaterial(0xffffff);
    const leatherMat = getToonMaterial(0x6b3e1b);
    const brassMat = getToonMaterial(0xffc93c);
    const lensMat = getToonMaterial(0x5ce1e6, { emissive: 0x1aa7ec, emissiveIntensity: 0.25 });
    const blueMat = getToonMaterial(0x2f80ed);
    const greenMat = getToonMaterial(0x38b000);
    const goldMat = getToonMaterial(0xffd43b, { emissive: 0x664400, emissiveIntensity: 0.22 });
    const inkOutlineBackMat = getSharedBasicMaterial({ color: 0x161221, side: THREE.BackSide });
    const holeRecessMat = getToonMaterial(0x161221);
    const cowboyHoleRimMat = getToonMaterial(0x7c4a21);
    const fedoraHoleRimMat = getToonMaterial(0x161333);

    // Helper for tailored dark-rimmed oval ear-hole cutouts on cowboy & fedora (Husky & Shiba only)
    const holeRecessGeo = getSharedGeometry(
      'totoro:ear_hole_recess',
      () => new THREE.CylinderGeometry(0.068, 0.068, 0.022, 14)
    );
    const holeRimGeo = getSharedGeometry(
      'totoro:ear_hole_rim',
      () => new THREE.TorusGeometry(0.072, 0.017, 8, 16)
    );
    const holeTrimGeo = getSharedGeometry(
      'totoro:ear_hole_trim',
      () => new THREE.TorusGeometry(0.082, 0.008, 6, 16)
    );
    const createEarCutouts = (
      hatId: 'cowboy' | 'fedora',
      rimMat: THREE.Material,
      accentMat: THREE.Material | null
    ): THREE.Group => {
      const grp = new THREE.Group();
      grp.name = `ear_cutouts_${hatId}`;
      grp.visible = false;
      const holders: THREE.Group[] = [];
      for (const side of [-1, 1] as const) {
        const holder = new THREE.Group();
        holder.position.set(side * 0.16, 0.022, 0.032);
        holder.rotation.set(0.06, 0, side * -0.18);

        const recess = new THREE.Mesh(holeRecessGeo, holeRecessMat);
        recess.scale.set(0.95, 1.0, 1.24);
        recess.position.y = 0.002;
        recess.castShadow = false;
        holder.add(recess);

        const rim = new THREE.Mesh(holeRimGeo, rimMat);
        rim.rotation.x = Math.PI / 2;
        rim.scale.set(0.95, 1.24, 1.0);
        rim.position.y = 0.012;
        rim.castShadow = true;
        addCartoonOutline(rim, 1.12);
        holder.add(rim);

        if (accentMat) {
          const trim = new THREE.Mesh(holeTrimGeo, accentMat);
          trim.rotation.x = Math.PI / 2;
          trim.scale.set(0.95, 1.24, 0.8);
          trim.position.y = 0.016;
          holder.add(trim);
        }

        grp.add(holder);
        holders.push(holder);
      }
      this.hatEarCutoutGroups[hatId] = grp;
      this.hatEarCutoutHolders[hatId] = [holders[0], holders[1]];
      return grp;
    };

    // 1. Red Polka-Dot Bandana (recentered around collar center (0,0,0) for exact per-breed chest clearance!)
    const bandanaGroup = new THREE.Group();
    bandanaGroup.name = 'acc_bandana';
    const wrapGeo = getSharedGeometry(
      'totoro:acc_bandana_wrap',
      () => new THREE.TorusGeometry(0.24, 0.048, 8, 18)
    );
    const wrap = new THREE.Mesh(wrapGeo, redMat);
    wrap.rotation.x = Math.PI * 0.36;
    wrap.castShadow = true;
    addCartoonOutline(wrap, 1.09);
    bandanaGroup.add(wrap);

    const bibGeo = getSharedGeometry(
      'totoro:acc_bandana_bib',
      () => new THREE.ConeGeometry(0.18, 0.25, 4)
    );
    const bib = new THREE.Mesh(bibGeo, redMat);
    bib.rotation.x = Math.PI * 0.96;
    bib.rotation.y = Math.PI / 4;
    bib.scale.set(1.18, 1.04, 0.42);
    bib.position.set(0, -0.18, -0.26);
    bib.castShadow = true;
    addCartoonOutline(bib, 1.08);
    bandanaGroup.add(bib);

    const dotGeo = getSharedGeometry(
      'totoro:acc_bandana_dot',
      () => new THREE.SphereGeometry(0.022, 6, 6)
    );
    for (const [dx, dy, dz] of [
      [-0.055, -0.16, -0.305],
      [0.055, -0.17, -0.305],
      [0, -0.24, -0.292],
    ]) {
      const dot = new THREE.Mesh(dotGeo, whiteMat);
      dot.position.set(dx, dy, dz);
      bandanaGroup.add(dot);
    }

    const knotGeo = getSharedGeometry(
      'totoro:acc_bandana_knot',
      () => new THREE.ConeGeometry(0.056, 0.16, 5)
    );
    const knot = new THREE.Mesh(knotGeo, redMat);
    knot.position.set(0, 0.06, 0.265);
    knot.rotation.x = -0.95;
    knot.castShadow = true;
    addCartoonOutline(knot, 1.1);
    bandanaGroup.add(knot);
    bandanaGroup.visible = false;
    this.bodyGroup.add(bandanaGroup);
    this.accessoryGroups.set('bandana', bandanaGroup);

    // 2. Vintage Aviator Goggles (on headGroup!)
    const gogglesGroup = new THREE.Group();
    gogglesGroup.name = 'acc_goggles';
    const strapGeo = getSharedGeometry(
      'totoro:acc_goggles_strap',
      () => new THREE.TorusGeometry(0.258, 0.028, 6, 18)
    );
    const strap = new THREE.Mesh(strapGeo, leatherMat);
    strap.rotation.x = Math.PI * 0.44;
    strap.position.set(0, 0.18, -0.018);
    strap.castShadow = true;
    gogglesGroup.add(strap);

    const rimGeo = getSharedGeometry(
      'totoro:acc_goggles_rim',
      () => new THREE.CylinderGeometry(0.072, 0.072, 0.048, 12)
    );
    const lensGeo = getSharedGeometry(
      'totoro:acc_goggles_lens',
      () => new THREE.CylinderGeometry(0.056, 0.056, 0.054, 10)
    );
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(rimGeo, brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(side * 0.095, 0.21, -0.228);
      rim.castShadow = true;
      addCartoonOutline(rim, 1.1);
      gogglesGroup.add(rim);

      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(side * 0.095, 0.21, -0.230);
      gogglesGroup.add(lens);
    }
    gogglesGroup.visible = false;
    this.headGroup.add(gogglesGroup);
    this.accessoryGroups.set('goggles', gogglesGroup);

    // 3. Dapper Red Cartoon Bowtie (at chest)
    const bowtieGroup = new THREE.Group();
    bowtieGroup.name = 'acc_bowtie';
    bowtieGroup.position.set(0, 0.45, -0.585);
    const bowCenterGeo = getSharedGeometry(
      'totoro:acc_bow_center',
      () => new THREE.SphereGeometry(0.055, 8, 8)
    );
    const bowCenter = new THREE.Mesh(bowCenterGeo, redMat);
    bowCenter.castShadow = true;
    addCartoonOutline(bowCenter, 1.12);
    bowtieGroup.add(bowCenter);

    const bowWingGeo = getSharedGeometry(
      'totoro:acc_bow_wing',
      () => new THREE.ConeGeometry(0.095, 0.16, 4)
    );
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(bowWingGeo, redMat);
      wing.rotation.z = side * (Math.PI / 2);
      wing.scale.set(1.0, 1.0, 0.45);
      wing.position.set(side * 0.095, 0, 0);
      wing.castShadow = true;
      addCartoonOutline(wing, 1.1);
      bowtieGroup.add(wing);
    }
    bowtieGroup.visible = false;
    this.bodyGroup.add(bowtieGroup);
    this.accessoryGroups.set('bowtie', bowtieGroup);

    // 4. Spinning Propeller Cap (on headGroup)
    const propGroup = new THREE.Group();
    propGroup.name = 'acc_propeller';
    propGroup.position.set(0, 0.215, -0.02);
    const domeColors = [redMat, blueMat, brassMat, greenMat];
    for (let i = 0; i < 4; i++) {
      const panelGeo = getSharedGeometry(
        `totoro:acc_prop_panel_${i}`,
        () => new THREE.SphereGeometry(0.17, 10, 8, (i * Math.PI) / 2, Math.PI / 2, 0, Math.PI / 2)
      );
      const panel = new THREE.Mesh(panelGeo, domeColors[i]);
      panel.castShadow = true;
      propGroup.add(panel);
    }
    const capOutlineGeo = getSharedGeometry(
      'totoro:acc_prop_outline',
      () => new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)
    );
    const capOutline = new THREE.Mesh(capOutlineGeo, inkOutlineBackMat);
    capOutline.scale.setScalar(1.09);
    propGroup.add(capOutline);

    const visorGeo = getSharedGeometry(
      'totoro:acc_prop_visor',
      () => new THREE.CylinderGeometry(0.16, 0.16, 0.024, 12, 1, false, -0.9, 1.8)
    );
    const visor = new THREE.Mesh(visorGeo, blueMat);
    visor.position.set(0, 0.015, -0.08);
    visor.rotation.y = Math.PI;
    visor.castShadow = true;
    addCartoonOutline(visor, 1.08);
    propGroup.add(visor);

    const stemGeo = getSharedGeometry(
      'totoro:acc_prop_stem',
      () => new THREE.CylinderGeometry(0.018, 0.018, 0.07, 6)
    );
    const stem = new THREE.Mesh(stemGeo, brassMat);
    stem.position.y = 0.19;
    propGroup.add(stem);

    this.propellerRotor.position.y = 0.22;
    const bladeGeo = getSharedGeometry(
      'totoro:acc_prop_blade',
      () => new THREE.BoxGeometry(0.32, 0.016, 0.045)
    );
    const blade = new THREE.Mesh(bladeGeo, brassMat);
    blade.castShadow = true;
    addCartoonOutline(blade, 1.1);
    const hubGeo = getSharedGeometry(
      'totoro:acc_prop_hub',
      () => new THREE.SphereGeometry(0.032, 8, 8)
    );
    const hub = new THREE.Mesh(hubGeo, redMat);
    this.propellerRotor.add(blade, hub);
    propGroup.add(this.propellerRotor);

    propGroup.visible = false;
    this.headGroup.add(propGroup);
    this.accessoryGroups.set('propeller', propGroup);

    // 5. Golden Crown (on headGroup — jaunty tilt on Dachshund, centered between upright ears on other breeds)
    const crownGroup = new THREE.Group();
    crownGroup.name = 'acc_crown';
    crownGroup.position.set(0.025, 0.24, -0.018);
    crownGroup.rotation.z = -0.14;
    const crownBandGeo = getSharedGeometry(
      'totoro:acc_crown_band',
      () => new THREE.CylinderGeometry(0.135, 0.11, 0.09, 10)
    );
    const band = new THREE.Mesh(crownBandGeo, goldMat);
    band.castShadow = true;
    addCartoonOutline(band, 1.09);
    crownGroup.add(band);

    const crownSpikeGeo = getSharedGeometry(
      'totoro:acc_crown_spike',
      () => new THREE.ConeGeometry(0.036, 0.09, 5)
    );
    const crownJewelGeo = getSharedGeometry(
      'totoro:acc_crown_jewel',
      () => new THREE.SphereGeometry(0.02, 6, 6)
    );
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(crownSpikeGeo, goldMat);
      spike.position.set(Math.cos(a) * 0.115, 0.08, Math.sin(a) * 0.115);
      spike.castShadow = true;
      addCartoonOutline(spike, 1.12);
      crownGroup.add(spike);

      const jewel = new THREE.Mesh(crownJewelGeo, redMat);
      jewel.position.set(Math.cos(a) * 0.128, 0.01, Math.sin(a) * 0.128);
      crownGroup.add(jewel);
    }
    crownGroup.visible = false;
    this.headGroup.add(crownGroup);
    this.accessoryGroups.set('crown', crownGroup);

    // 6. Canyon Stetson Cowboy Hat (tan w/ red hatband, upturned wings & tailored ear-hole cutouts for Husky/Shiba)
    const cowboyTanMat = getToonMaterial(0xd49a5a);
    const cowboyDarkMat = getToonMaterial(0x9a6434);
    const cowboyGroup = new THREE.Group();
    cowboyGroup.name = 'acc_cowboy';
    const cbBrimGeo = getSharedGeometry('totoro:cb_brim', () => new THREE.CylinderGeometry(0.285, 0.295, 0.028, 18));
    const cbBrim = new THREE.Mesh(cbBrimGeo, cowboyTanMat);
    cbBrim.scale.set(1.06, 1.0, 1.18);
    cbBrim.castShadow = true;
    addCartoonOutline(cbBrim, [1.06, 1.24, 1.06]);
    cowboyGroup.add(cbBrim);

    const cbWingGeo = getSharedGeometry('totoro:cb_wing', () => new THREE.BoxGeometry(0.085, 0.026, 0.36));
    for (const side of [-1, 1] as const) {
      const wing = new THREE.Mesh(cbWingGeo, cowboyTanMat);
      wing.position.set(side * 0.275, 0.038, 0.0);
      wing.rotation.z = side * 0.56;
      wing.castShadow = true;
      addCartoonOutline(wing, [1.08, 1.25, 1.06]);
      cowboyGroup.add(wing);
    }

    const cbCrownGeo = getSharedGeometry('totoro:cb_crown', () => new THREE.CylinderGeometry(0.125, 0.165, 0.19, 14));
    const cbCrown = new THREE.Mesh(cbCrownGeo, cowboyTanMat);
    cbCrown.position.y = 0.095;
    cbCrown.castShadow = true;
    addCartoonOutline(cbCrown, 1.08);
    cowboyGroup.add(cbCrown);

    const cbPinchGeo = getSharedGeometry('totoro:cb_pinch', () => new THREE.SphereGeometry(0.115, 10, 8));
    const cbPinch = new THREE.Mesh(cbPinchGeo, cowboyDarkMat);
    cbPinch.scale.set(0.68, 0.22, 1.1);
    cbPinch.position.y = 0.185;
    cowboyGroup.add(cbPinch);

    const cbBandGeo = getSharedGeometry('totoro:cb_band', () => new THREE.CylinderGeometry(0.16, 0.172, 0.044, 16));
    const cbBand = new THREE.Mesh(cbBandGeo, redMat);
    cbBand.position.y = 0.034;
    addCartoonOutline(cbBand, [1.06, 1.15, 1.06]);
    cowboyGroup.add(cbBand);

    const cbBuckleGeo = getSharedGeometry('totoro:cb_buckle', () => new THREE.BoxGeometry(0.064, 0.05, 0.025));
    const cbBuckle = new THREE.Mesh(cbBuckleGeo, goldMat);
    cbBuckle.position.set(0, 0.034, -0.172);
    addCartoonOutline(cbBuckle, 1.12);
    cowboyGroup.add(cbBuckle);

    cowboyGroup.add(createEarCutouts('cowboy', cowboyHoleRimMat, null));

    cowboyGroup.visible = false;
    this.headGroup.add(cowboyGroup);
    this.accessoryGroups.set('cowboy', cowboyGroup);

    // 7. Noir Detective Fedora (dark indigo w/ gold ribbon, sky-blue feather & tailored ear-hole cutouts for Husky/Shiba)
    const fedoraMat = getToonMaterial(0x28245a);
    const fedoraDarkMat = getToonMaterial(0x1b1840);
    const featherMat = getToonMaterial(0x38bdf8);
    const fedoraGroup = new THREE.Group();
    fedoraGroup.name = 'acc_fedora';

    const fdBrimGeo = getSharedGeometry('totoro:fd_brim', () => new THREE.CylinderGeometry(0.255, 0.268, 0.026, 18));
    const fdBrim = new THREE.Mesh(fdBrimGeo, fedoraDarkMat);
    fdBrim.scale.set(1.04, 1.0, 1.16);
    fdBrim.rotation.x = 0.08;
    fdBrim.castShadow = true;
    addCartoonOutline(fdBrim, [1.06, 1.24, 1.06]);
    fedoraGroup.add(fdBrim);

    const fdCrownGeo = getSharedGeometry('totoro:fd_crown', () => new THREE.CylinderGeometry(0.118, 0.158, 0.165, 14));
    const fdCrown = new THREE.Mesh(fdCrownGeo, fedoraMat);
    fdCrown.position.y = 0.088;
    fdCrown.rotation.x = 0.06;
    fdCrown.castShadow = true;
    addCartoonOutline(fdCrown, 1.08);
    fedoraGroup.add(fdCrown);

    const fdCreaseGeo = getSharedGeometry('totoro:fd_crease', () => new THREE.BoxGeometry(0.065, 0.028, 0.18));
    const fdCrease = new THREE.Mesh(fdCreaseGeo, fedoraDarkMat);
    fdCrease.position.set(0, 0.168, -0.01);
    fdCrease.rotation.x = 0.06;
    fedoraGroup.add(fdCrease);

    const fdRibbonGeo = getSharedGeometry('totoro:fd_ribbon', () => new THREE.CylinderGeometry(0.156, 0.164, 0.042, 16));
    const fdRibbon = new THREE.Mesh(fdRibbonGeo, goldMat);
    fdRibbon.position.set(0, 0.032, 0.004);
    fdRibbon.rotation.x = 0.06;
    addCartoonOutline(fdRibbon, [1.05, 1.12, 1.05]);
    fedoraGroup.add(fdRibbon);

    const fdFeatherGeo = getSharedGeometry('totoro:fd_feather', () => new THREE.ConeGeometry(0.034, 0.16, 6));
    const fdFeather = new THREE.Mesh(fdFeatherGeo, featherMat);
    fdFeather.position.set(-0.158, 0.115, 0.03);
    fdFeather.rotation.set(0.28, 0.0, 0.56);
    fdFeather.scale.set(0.55, 1.0, 1.0);
    addCartoonOutline(fdFeather, 1.12);
    fedoraGroup.add(fdFeather);

    fedoraGroup.add(createEarCutouts('fedora', fedoraHoleRimMat, goldMat));

    fedoraGroup.visible = false;
    this.headGroup.add(fedoraGroup);
    this.accessoryGroups.set('fedora', fedoraGroup);

    // 8. Alpine Knit Beanie (red & white striped dome, ribbed cuff, fluffy pom-pom)
    const beanieGroup = new THREE.Group();
    beanieGroup.name = 'acc_beanie';

    const bnDomeGeo = getSharedGeometry('totoro:bn_dome', () => new THREE.SphereGeometry(0.178, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56));
    const bnDome = new THREE.Mesh(bnDomeGeo, redMat);
    bnDome.position.y = 0.01;
    bnDome.scale.set(1.06, 1.18, 1.06);
    bnDome.castShadow = true;
    addCartoonOutline(bnDome, 1.07);
    beanieGroup.add(bnDome);

    const bnStripeGeo = getSharedGeometry('totoro:bn_stripe', () => new THREE.TorusGeometry(0.164, 0.026, 8, 20));
    const bnStripe = new THREE.Mesh(bnStripeGeo, whiteMat);
    bnStripe.rotation.x = Math.PI / 2;
    bnStripe.position.y = 0.095;
    bnStripe.scale.set(1.02, 1.02, 0.92);
    beanieGroup.add(bnStripe);

    const bnCuffGeo = getSharedGeometry('totoro:bn_cuff', () => new THREE.TorusGeometry(0.174, 0.048, 10, 22));
    const bnCuff = new THREE.Mesh(bnCuffGeo, whiteMat);
    bnCuff.rotation.x = Math.PI / 2;
    bnCuff.position.y = 0.018;
    bnCuff.scale.set(1.05, 1.06, 0.92);
    bnCuff.castShadow = true;
    addCartoonOutline(bnCuff, 1.08);
    beanieGroup.add(bnCuff);

    const bnPomGeo = getSharedGeometry('totoro:bn_pom', () => new THREE.SphereGeometry(0.068, 12, 10));
    const bnPom = new THREE.Mesh(bnPomGeo, whiteMat);
    bnPom.position.set(0, 0.245, 0.045);
    bnPom.castShadow = true;
    addCartoonOutline(bnPom, 1.1);
    beanieGroup.add(bnPom);

    beanieGroup.visible = false;
    this.headGroup.add(beanieGroup);
    this.accessoryGroups.set('beanie', beanieGroup);

    // 9. Cool Cartoon Shades (glossy black frames, gold bridge & widened temple arms clearing skull sides)
    const shadesBlackMat = getToonMaterial(0x16141d);
    const shadesLensMat = getToonMaterial(0x0c0a12);
    const glintMat = getSharedBasicMaterial({ color: 0xffffff });
    const shadesGroup = new THREE.Group();
    shadesGroup.name = 'acc_shades';

    const shFrameGeo = getSharedGeometry('totoro:sh_frame', () => new THREE.BoxGeometry(0.17, 0.115, 0.042));
    const shLensGeo = getSharedGeometry('totoro:sh_lens', () => new THREE.BoxGeometry(0.138, 0.088, 0.048));
    const shTrimGeo = getSharedGeometry('totoro:sh_trim', () => new THREE.BoxGeometry(0.178, 0.022, 0.046));
    const shGlintGeo = getSharedGeometry('totoro:sh_glint', () => new THREE.BoxGeometry(0.02, 0.072, 0.052));
    const shArmGeo = getSharedGeometry('totoro:sh_arm', () => new THREE.BoxGeometry(0.022, 0.024, 0.185));

    for (const side of [-1, 1] as const) {
      const frame = new THREE.Mesh(shFrameGeo, shadesBlackMat);
      frame.position.set(side * 0.112, 0, 0);
      frame.rotation.y = side * -0.14;
      frame.castShadow = true;
      addCartoonOutline(frame, 1.09);
      shadesGroup.add(frame);

      const lens = new THREE.Mesh(shLensGeo, shadesLensMat);
      lens.position.set(side * 0.112, -0.002, -0.002);
      lens.rotation.y = side * -0.14;
      shadesGroup.add(lens);

      const browTrim = new THREE.Mesh(shTrimGeo, goldMat);
      browTrim.position.set(side * 0.112, 0.052, -0.004);
      browTrim.rotation.y = side * -0.14;
      addCartoonOutline(browTrim, 1.08);
      shadesGroup.add(browTrim);

      const glint = new THREE.Mesh(shGlintGeo, glintMat);
      glint.position.set(side * 0.112 - 0.026, 0.004, -0.004);
      glint.rotation.set(0, side * -0.14, -0.45);
      shadesGroup.add(glint);

      const arm = new THREE.Mesh(shArmGeo, goldMat);
      arm.position.set(side * 0.218, 0.024, 0.105);
      arm.rotation.y = side * 0.24;
      addCartoonOutline(arm, 1.1);
      shadesGroup.add(arm);
    }

    const shBridgeGeo = getSharedGeometry('totoro:sh_bridge', () => new THREE.BoxGeometry(0.068, 0.026, 0.038));
    const shBridge = new THREE.Mesh(shBridgeGeo, goldMat);
    shBridge.position.set(0, 0.026, -0.006);
    addCartoonOutline(shBridge, 1.12);
    shadesGroup.add(shBridge);

    shadesGroup.visible = false;
    this.headGroup.add(shadesGroup);
    this.accessoryGroups.set('shades', shadesGroup);

    // 10. Tall Puffy Cartoon Chef Toque
    const chefGroup = new THREE.Group();
    chefGroup.name = 'acc_chef';

    const chBandGeo = getSharedGeometry('totoro:ch_band', () => new THREE.CylinderGeometry(0.168, 0.155, 0.145, 16));
    const chBand = new THREE.Mesh(chBandGeo, whiteMat);
    chBand.position.y = 0.072;
    chBand.castShadow = true;
    addCartoonOutline(chBand, 1.07);
    chefGroup.add(chBand);

    const chTrimGeo = getSharedGeometry('totoro:ch_trim', () => new THREE.TorusGeometry(0.155, 0.018, 6, 18));
    const chTrim = new THREE.Mesh(chTrimGeo, getToonMaterial(0xe2e8f0));
    chTrim.rotation.x = Math.PI / 2;
    chTrim.position.y = 0.012;
    chefGroup.add(chTrim);

    const chPuffGeo = getSharedGeometry('totoro:ch_puff', () => new THREE.SphereGeometry(0.112, 12, 10));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const puff = new THREE.Mesh(chPuffGeo, whiteMat);
      puff.position.set(Math.cos(a) * 0.115, 0.215, Math.sin(a) * 0.115);
      puff.scale.set(1.06, 0.94, 1.06);
      puff.castShadow = true;
      addCartoonOutline(puff, 1.08);
      chefGroup.add(puff);
    }
    const chTopGeo = getSharedGeometry('totoro:ch_top', () => new THREE.SphereGeometry(0.132, 14, 10));
    const chTop = new THREE.Mesh(chTopGeo, whiteMat);
    chTop.position.set(0, 0.268, 0);
    chTop.scale.set(1.1, 0.88, 1.1);
    chTop.castShadow = true;
    addCartoonOutline(chTop, 1.07);
    chefGroup.add(chTop);

    chefGroup.visible = false;
    this.headGroup.add(chefGroup);
    this.accessoryGroups.set('chef', chefGroup);

    // Ensure all wearables & head attachments never self-shadow (zero shadow acne)
    for (const grp of this.accessoryGroups.values()) {
      grp.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.receiveShadow = false;
        }
      });
    }
  }

  private buildSkinCostumes(): void {
    const creamMat = getToonMaterial(0xfff2d4);
    const tanSpotMat = getToonMaterial(0xd97c2b);
    const chocoSpotMat = getToonMaterial(0x4a2c17);
    const sweaterKnitMat = getToonMaterial(0xffffff, { map: createSweaterKnitTexture() });
    const sweaterCreamMat = getToonMaterial(0xfff7e6);
    const sweaterGoldMat = getToonMaterial(0xffd43b);
    const tuxBlackMat = getToonMaterial(0x17181f);
    const tuxLapelMat = getToonMaterial(0x333847);
    const whiteMat = getToonMaterial(0xffffff);
    const bowRedMat = getToonMaterial(0xe63946);
    const bunCrustMat = getToonMaterial(0xe59a42);
    const bunBellyMat = getToonMaterial(0xcf8432);
    const bunCrumbMat = getToonMaterial(0xfae0aa);
    const sausageMat = getToonMaterial(0xa84228);
    const sesameMat = getToonMaterial(0xfff1c9);
    const mustardMat = getToonMaterial(0xffd43b);
    const ketchupMat = getToonMaterial(0xe52521, { emissive: 0x440000, emissiveIntensity: 0.14 });
    const nwBlackMat = getToonMaterial(0x14161c);
    const nwWoolTrimMat = getToonMaterial(0x282d38);
    const nwSlateMat = getToonMaterial(0x20242f);
    const nwFurDarkMat = getToonMaterial(0x1a1e26);
    const nwFurMidMat = getToonMaterial(0x323a4b);
    const nwFurLightMat = getToonMaterial(0x4e596e);
    const nwSilverMat = getToonMaterial(0xe2e8f0);
    const nwGunmetalMat = getToonMaterial(0x475569);
    const heroBlueMat = getToonMaterial(0x1d4ed8);
    const heroRedMat = getToonMaterial(0xe63946);
    const heroGoldMat = getToonMaterial(0xffd43b);

    // 1. Dappled Spots — crisp high-contrast cartoon spot ovals hugging spine, flanks & rump
    const dappledGroup = new THREE.Group();
    dappledGroup.name = 'skin_dappled';
    const spotGeo = getSharedGeometry('totoro:skin_spot', () => new THREE.SphereGeometry(0.11, 10, 8));
    const spots: Array<[number, number, number, number, number, number, THREE.MeshToonMaterial]> = [
      [-0.19, 0.16, -0.24, 1.08, 0.40, 1.24, creamMat],
      [0.18, 0.17, -0.10, 0.96, 0.38, 1.12, tanSpotMat],
      [-0.02, 0.255, 0.04, 1.22, 0.32, 1.38, chocoSpotMat],
      [0.20, 0.08, 0.14, 0.98, 0.44, 1.16, creamMat],
      [-0.21, 0.06, 0.22, 0.92, 0.42, 1.12, tanSpotMat],
      [0.05, 0.248, 0.30, 1.14, 0.34, 1.08, creamMat],
      [-0.12, 0.23, -0.34, 0.86, 0.36, 0.92, tanSpotMat],
      [0.16, 0.16, 0.38, 0.90, 0.38, 0.90, chocoSpotMat],
      [-0.245, 0.02, -0.05, 0.68, 0.44, 0.98, chocoSpotMat],
      [0.245, 0.02, -0.28, 0.66, 0.42, 0.86, creamMat],
      [0.02, 0.25, -0.22, 0.92, 0.32, 0.94, chocoSpotMat],
      [-0.23, 0.06, 0.36, 0.72, 0.40, 0.84, creamMat],
    ];
    for (const [x, y, z, sx, sy, sz, mat] of spots) {
      const s = new THREE.Mesh(spotGeo, mat);
      s.position.set(x, y, z);
      s.scale.set(sx, sy, sz);
      s.castShadow = true;
      dappledGroup.add(s);
    }
    dappledGroup.visible = false;
    this.bodyGroup.add(dappledGroup);
    this.skinGroups.set('dappled', dappledGroup);

    // 2. Alpine Sweater — cozy Nordic knit barrel jumper with ribbed cream turtleneck & bottom hem
    const sweaterGroup = new THREE.Group();
    sweaterGroup.name = 'skin_sweater';
    const swBarrelGeo = getSharedGeometry(
      'totoro:skin_sw_barrel_v2',
      () => new THREE.CylinderGeometry(0.295, 0.290, 0.74, 20)
    );
    const swChestCapGeo = getSharedGeometry(
      'totoro:skin_sw_cap_v2',
      () => new THREE.SphereGeometry(0.292, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)
    );
    const swCollarGeo = getSharedGeometry(
      'totoro:skin_sw_collar_v3',
      () => new THREE.TorusGeometry(0.246, 0.048, 10, 22)
    );
    const swCollarInnerGeo = getSharedGeometry(
      'totoro:skin_sw_collar_inner_v3',
      () => new THREE.TorusGeometry(0.222, 0.034, 8, 18)
    );
    const swHemGeo = getSharedGeometry(
      'totoro:skin_sw_hem_v2',
      () => new THREE.TorusGeometry(0.285, 0.044, 8, 20)
    );
    const swDiamondGeo = getSharedGeometry(
      'totoro:skin_sw_diamond',
      () => new THREE.OctahedronGeometry(0.042, 0)
    );

    const swBarrel = new THREE.Mesh(swBarrelGeo, sweaterKnitMat);
    swBarrel.rotation.x = Math.PI / 2;
    swBarrel.position.set(0, 0.0, 0.0);
    swBarrel.castShadow = true;
    addCartoonOutline(swBarrel, 1.055);
    sweaterGroup.add(swBarrel);

    const swChestCap = new THREE.Mesh(swChestCapGeo, sweaterCreamMat);
    swChestCap.rotation.x = -Math.PI / 2;
    swChestCap.scale.set(1.0, 0.42, 0.96);
    swChestCap.position.set(0, 0.0, -0.35);
    swChestCap.castShadow = true;
    addCartoonOutline(swChestCap, 1.055);
    sweaterGroup.add(swChestCap);

    const turtleNeck = new THREE.Mesh(swCollarGeo, sweaterCreamMat);
    turtleNeck.rotation.x = Math.PI * 0.40;
    turtleNeck.position.set(0, 0.035, -0.35);
    turtleNeck.castShadow = true;
    addCartoonOutline(turtleNeck, 1.075);
    sweaterGroup.add(turtleNeck);

    const turtleInner = new THREE.Mesh(swCollarInnerGeo, sweaterCreamMat);
    turtleInner.rotation.x = Math.PI * 0.40;
    turtleInner.position.set(0, 0.062, -0.38);
    sweaterGroup.add(turtleInner);

    const bottomHem = new THREE.Mesh(swHemGeo, sweaterCreamMat);
    bottomHem.rotation.x = Math.PI / 2;
    bottomHem.position.set(0, 0.0, 0.36);
    bottomHem.castShadow = true;
    addCartoonOutline(bottomHem, 1.06);
    sweaterGroup.add(bottomHem);

    for (const side of [-1, 1]) {
      for (const z of [-0.08, 0.18]) {
        const gem = new THREE.Mesh(swDiamondGeo, sweaterGoldMat);
        gem.position.set(side * 0.302, 0.02, z);
        gem.scale.set(0.32, 1.02, 1.02);
        sweaterGroup.add(gem);
      }
    }
    sweaterGroup.visible = false;
    this.bodyGroup.add(sweaterGroup);
    this.skinGroups.set('sweater', sweaterGroup);

    // 3. Midnight Tux — tailored jet-black formal jacket, crisp white V-shirt, satin lapels & coat tails
    const tuxGroup = new THREE.Group();
    tuxGroup.name = 'skin_tuxedo';
    const tuxJacketGeo = getSharedGeometry(
      'totoro:skin_tux_jacket_v2',
      () => new THREE.CylinderGeometry(0.292, 0.286, 0.74, 20)
    );
    const tuxYokeGeo = getSharedGeometry(
      'totoro:skin_tux_yoke_v2',
      () => new THREE.SphereGeometry(0.290, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)
    );
    const tuxShirtGeo = getSharedGeometry(
      'totoro:skin_tux_shirt_v2',
      () => new THREE.BoxGeometry(0.23, 0.27, 0.10)
    );
    const tuxPlastronGeo = getSharedGeometry(
      'totoro:skin_tux_plastron_v2',
      () => new THREE.SphereGeometry(0.145, 14, 12)
    );
    const tuxLapelGeo = getSharedGeometry(
      'totoro:skin_tux_lapel_v2',
      () => new THREE.BoxGeometry(0.068, 0.30, 0.095)
    );
    const tuxBtnGeo = getSharedGeometry(
      'totoro:skin_tux_btn',
      () => new THREE.SphereGeometry(0.022, 8, 6)
    );
    const tuxPocketGeo = getSharedGeometry(
      'totoro:skin_tux_pocket_v2',
      () => new THREE.BoxGeometry(0.024, 0.065, 0.095)
    );
    const tuxTailGeo = getSharedGeometry(
      'totoro:skin_tux_tail_v2',
      () => new THREE.BoxGeometry(0.20, 0.042, 0.36)
    );

    const jacket = new THREE.Mesh(tuxJacketGeo, tuxBlackMat);
    jacket.rotation.x = Math.PI / 2;
    jacket.position.set(0, 0.0, 0.0);
    jacket.castShadow = true;
    addCartoonOutline(jacket, 1.055);
    tuxGroup.add(jacket);

    const shoulderYoke = new THREE.Mesh(tuxYokeGeo, tuxBlackMat);
    shoulderYoke.rotation.x = -Math.PI / 2;
    shoulderYoke.scale.set(1.0, 0.45, 0.96);
    shoulderYoke.position.set(0, 0.0, -0.36);
    shoulderYoke.castShadow = true;
    addCartoonOutline(shoulderYoke, 1.055);
    tuxGroup.add(shoulderYoke);

    // Crisp bright-white V-shirt front & rounded plastron positioned strictly forward of chest fur
    const shirtFront = new THREE.Mesh(tuxShirtGeo, whiteMat);
    shirtFront.position.set(0, -0.02, -0.475);
    shirtFront.castShadow = true;
    addCartoonOutline(shirtFront, 1.05);
    tuxGroup.add(shirtFront);

    const shirtPlastron = new THREE.Mesh(tuxPlastronGeo, whiteMat);
    shirtPlastron.scale.set(0.88, 1.04, 0.36);
    shirtPlastron.position.set(0, -0.02, -0.49);
    tuxGroup.add(shirtPlastron);

    const tuxBow = new THREE.Mesh(swDiamondGeo, bowRedMat);
    tuxBow.position.set(0, 0.025, -0.525);
    tuxBow.scale.set(1.65, 0.88, 0.62);
    tuxGroup.add(tuxBow);

    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(tuxLapelGeo, tuxLapelMat);
      lapel.position.set(side * 0.125, 0.0, -0.468);
      lapel.rotation.z = side * 0.28;
      tuxGroup.add(lapel);

      const tailFlap = new THREE.Mesh(tuxTailGeo, tuxBlackMat);
      tailFlap.position.set(side * 0.135, 0.255, 0.46);
      tailFlap.rotation.x = 0.05;
      tailFlap.rotation.y = side * -0.14;
      tailFlap.castShadow = true;
      addCartoonOutline(tailFlap, 1.065);
      tuxGroup.add(tailFlap);
    }

    // Crisp white pocket square on left chest flank
    const pocketSq = new THREE.Mesh(tuxPocketGeo, whiteMat);
    pocketSq.position.set(0.286, 0.075, -0.22);
    pocketSq.rotation.z = -0.12;
    tuxGroup.add(pocketSq);

    for (const y of [-0.04, -0.105]) {
      const btn = new THREE.Mesh(tuxBtnGeo, tuxBlackMat);
      btn.position.set(0, y, -0.525);
      tuxGroup.add(btn);
    }
    tuxGroup.visible = false;
    this.bodyGroup.add(tuxGroup);
    this.skinGroups.set('tuxedo', tuxGroup);

    // 4. Hot Dog Bun — plump snug split bun halves, toasted belly cradle, sesame seeds, mustard + glossy ketchup!
    const hotdogGroup = new THREE.Group();
    hotdogGroup.name = 'skin_hotdog';
    const bunHalfGeo = getSharedGeometry(
      'totoro:skin_bun_half_v2',
      () => new THREE.CapsuleGeometry(0.168, 0.78, 12, 18)
    );
    const bunCrumbGeo = getSharedGeometry(
      'totoro:skin_bun_crumb_v2',
      () => new THREE.BoxGeometry(0.085, 0.17, 0.88)
    );
    const bunBellyGeo = getSharedGeometry(
      'totoro:skin_bun_belly_v2',
      () => new THREE.CapsuleGeometry(0.12, 0.72, 8, 12)
    );
    const sesameGeo = getSharedGeometry(
      'totoro:skin_sesame_v2',
      () => new THREE.SphereGeometry(0.022, 6, 5)
    );
    const condimentBlobGeo = getSharedGeometry(
      'totoro:skin_mustard_dot',
      () => new THREE.SphereGeometry(0.044, 8, 6)
    );

    for (const side of [-1, 1]) {
      const bunHalf = new THREE.Mesh(bunHalfGeo, bunCrustMat);
      bunHalf.rotation.x = Math.PI / 2;
      bunHalf.scale.set(0.84, 1.0, 1.18);
      bunHalf.position.set(side * 0.245, 0.02, 0.0);
      bunHalf.rotation.z = side * -0.14;
      bunHalf.castShadow = true;
      addCartoonOutline(bunHalf, 1.065);
      hotdogGroup.add(bunHalf);

      const crumb = new THREE.Mesh(bunCrumbGeo, bunCrumbMat);
      crumb.position.set(side * 0.165, 0.115, 0.0);
      crumb.rotation.z = side * -0.14;
      hotdogGroup.add(crumb);

      // Tiny toasted sesame seeds along the outer upper bun curve
      for (const [sz, sy, sx] of [
        [-0.24, 0.185, 0.29],
        [0.02, 0.195, 0.305],
        [0.24, 0.185, 0.29],
      ] as Array<[number, number, number]>) {
        const seed = new THREE.Mesh(sesameGeo, sesameMat);
        seed.position.set(side * sx, sy, sz);
        seed.scale.set(0.75, 0.55, 1.45);
        seed.rotation.z = side * -0.52;
        hotdogGroup.add(seed);
      }
    }

    // Snug toasted bun hinge cradle & frankfurter accent tucked underneath belly
    const bellyCradle = new THREE.Mesh(bunBellyGeo, bunBellyMat);
    bellyCradle.rotation.x = Math.PI / 2;
    bellyCradle.scale.set(1.55, 1.0, 0.68);
    bellyCradle.position.set(0, -0.165, 0.0);
    bellyCradle.castShadow = true;
    addCartoonOutline(bellyCradle, 1.06);
    hotdogGroup.add(bellyCradle);

    const sausageAccent = new THREE.Mesh(bunBellyGeo, sausageMat);
    sausageAccent.rotation.x = Math.PI / 2;
    sausageAccent.scale.set(0.95, 1.02, 0.45);
    sausageAccent.position.set(0, -0.228, 0.0);
    hotdogGroup.add(sausageAccent);

    // Bright yellow mustard squiggle (left of spine ridge) & glossy red ketchup zig-zag (right of spine ridge)
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const z = -0.36 + t * 0.72;
      const mustardX = -0.068 + Math.sin(t * Math.PI * 5) * 0.052;
      const mDot = new THREE.Mesh(condimentBlobGeo, mustardMat);
      mDot.name = 'hotdog_mustard';
      mDot.position.set(mustardX, 0.285, z);
      mDot.scale.set(1.06, 0.54, 1.32);
      mDot.castShadow = true;
      addCartoonOutline(mDot, 1.11);
      hotdogGroup.add(mDot);

      const ketchupX = 0.068 + Math.sin(t * Math.PI * 5 + Math.PI) * 0.052;
      const kDot = new THREE.Mesh(condimentBlobGeo, ketchupMat);
      kDot.name = 'hotdog_ketchup';
      kDot.position.set(ketchupX, 0.285, z);
      kDot.scale.set(1.06, 0.54, 1.32);
      kDot.castShadow = true;
      addCartoonOutline(kDot, 1.11);
      hotdogGroup.add(kDot);
    }
    hotdogGroup.visible = false;
    this.bodyGroup.add(hotdogGroup);
    this.skinGroups.set('hotdog', hotdogGroup);

    // 5. Night's Watch Black Fur Cloak — shoulder-hugging shaggy wolf-fur mantle, visible silver clasp & elevated sweeping cloak
    const nwGroup = new THREE.Group();
    nwGroup.name = 'skin_nightswatch';
    this.nightswatchCollarGroup = new THREE.Group();
    this.nightswatchCollarGroup.position.set(0, 0.52, -0.35);

    const nwCollarRingGeo = getSharedGeometry(
      'totoro:skin_nw_ring_v3',
      () => new THREE.TorusGeometry(0.275, 0.068, 10, 22)
    );
    const nwCollarInnerGeo = getSharedGeometry(
      'totoro:skin_nw_ring_inner_v3',
      () => new THREE.TorusGeometry(0.21, 0.050, 8, 16)
    );
    const nwTuftGeo = getSharedGeometry(
      'totoro:skin_nw_tuft_v3',
      () => new THREE.ConeGeometry(0.086, 0.26, 6)
    );
    const nwClaspGeo = getSharedGeometry(
      'totoro:skin_nw_clasp_v2',
      () => new THREE.CylinderGeometry(0.056, 0.056, 0.036, 12)
    );
    const nwBossGeo = getSharedGeometry(
      'totoro:skin_nw_boss_v2',
      () => new THREE.SphereGeometry(0.030, 8, 6)
    );
    const nwChainGeo = getSharedGeometry(
      'totoro:skin_nw_chain_v2',
      () => new THREE.BoxGeometry(0.085, 0.018, 0.018)
    );
    const nwUpperPanelGeo = getSharedGeometry(
      'totoro:skin_nw_upper_v3',
      () => new THREE.BoxGeometry(0.54, 0.052, 0.48)
    );
    const nwTailDrapeGeo = getSharedGeometry(
      'totoro:skin_nw_tail_drape_v3',
      () => new THREE.BoxGeometry(0.22, 0.048, 0.34)
    );
    const nwTailTrimGeo = getSharedGeometry(
      'totoro:skin_nw_tail_trim_v3',
      () => new THREE.BoxGeometry(0.23, 0.056, 0.07)
    );
    const nwSidePanelGeo = getSharedGeometry(
      'totoro:skin_nw_side_v3',
      () => new THREE.BoxGeometry(0.24, 0.046, 0.72)
    );
    const nwYokeGeo = getSharedGeometry(
      'totoro:skin_nw_yoke_v2',
      () => new THREE.BoxGeometry(0.64, 0.070, 0.24)
    );

    // Shoulder-hugging angled fur collar (never covers cheeks/chin like a flat neck brace!)
    const furCollarRing = new THREE.Mesh(nwCollarRingGeo, nwFurDarkMat);
    furCollarRing.rotation.x = Math.PI * 0.26;
    furCollarRing.position.set(0, -0.035, 0.02);
    furCollarRing.castShadow = true;
    addCartoonOutline(furCollarRing, 1.07);
    this.nightswatchCollarGroup.add(furCollarRing);

    // Rear nape-fur roll framing the back of the neck
    const furCollarInner = new THREE.Mesh(nwCollarInnerGeo, nwFurMidMat);
    furCollarInner.rotation.x = Math.PI * 0.30;
    furCollarInner.position.set(0, 0.035, 0.09);
    furCollarInner.castShadow = true;
    addCartoonOutline(furCollarInner, 1.07);
    this.nightswatchCollarGroup.add(furCollarInner);

    // Shaggy layered wolf-fur tufts radiating OUTSIDE & BACKWARD (open at front throat for silver clasp)
    const furMats = [nwFurDarkMat, nwFurMidMat, nwFurLightMat];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      if (Math.cos(a) < -0.75) continue;
      const tuft = new THREE.Mesh(nwTuftGeo, furMats[i % furMats.length]);
      tuft.position.set(
        Math.sin(a) * 0.31,
        -0.01 + Math.cos(a) * 0.055,
        0.03 + Math.cos(a) * 0.22
      );
      tuft.rotation.x = 1.92 + Math.cos(a) * 0.28;
      tuft.rotation.z = -Math.sin(a) * 0.72;
      tuft.scale.set(1.0 + (i % 2) * 0.16, 1.02 + ((i + 1) % 3) * 0.14, 1.0);
      tuft.castShadow = true;
      addCartoonOutline(tuft, 1.085);
      this.nightswatchCollarGroup.add(tuft);
    }

    // Forged brushed-silver throat clasp clearly visible on front chest below the chin
    const clasp = new THREE.Mesh(nwClaspGeo, nwSilverMat);
    clasp.rotation.x = Math.PI / 2;
    clasp.position.set(0, -0.145, -0.30);
    clasp.castShadow = true;
    addCartoonOutline(clasp, 1.12);
    this.nightswatchCollarGroup.add(clasp);

    const claspBoss = new THREE.Mesh(nwBossGeo, nwGunmetalMat);
    claspBoss.scale.set(1.0, 1.0, 0.55);
    claspBoss.position.set(0, -0.145, -0.326);
    this.nightswatchCollarGroup.add(claspBoss);

    for (const side of [-1, 1]) {
      const link = new THREE.Mesh(nwChainGeo, nwSilverMat);
      link.position.set(side * 0.095, -0.135, -0.285);
      link.rotation.z = side * 0.18;
      link.rotation.y = side * -0.32;
      addCartoonOutline(link, 1.10);
      this.nightswatchCollarGroup.add(link);
    }

    // Elevated saddle-drape dark-wool cloak with split twin tail hems clearing every breed's tail
    this.nightswatchCloakPivot = new THREE.Group();
    this.nightswatchCloakPivot.position.set(0, 0.16, 0.05);
    this.nightswatchCloakPivot.rotation.x = -0.05;

    this.nightswatchCloakMeshGroup = new THREE.Group();
    const yoke = new THREE.Mesh(nwYokeGeo, nwFurDarkMat);
    yoke.position.set(0, 0.032, 0.08);
    yoke.castShadow = true;
    addCartoonOutline(yoke, 1.055);
    this.nightswatchCloakMeshGroup.add(yoke);

    const upperCloak = new THREE.Mesh(nwUpperPanelGeo, nwBlackMat);
    upperCloak.position.set(0, 0.025, 0.26);
    upperCloak.rotation.x = 0;
    upperCloak.castShadow = true;
    addCartoonOutline(upperCloak, 1.05);
    this.nightswatchCloakMeshGroup.add(upperCloak);

    for (const side of [-1, 1]) {
      const tailDrape = new THREE.Mesh(nwTailDrapeGeo, nwBlackMat);
      tailDrape.position.set(side * 0.21, 0.008, 0.62);
      tailDrape.rotation.set(-0.04, side * 0.18, side * -0.26);
      tailDrape.castShadow = true;
      addCartoonOutline(tailDrape, 1.05);
      this.nightswatchCloakMeshGroup.add(tailDrape);

      const tailTrim = new THREE.Mesh(nwTailTrimGeo, nwWoolTrimMat);
      tailTrim.position.set(side * 0.235, 0.015, 0.78);
      tailTrim.rotation.set(-0.04, side * 0.18, side * -0.26);
      tailTrim.castShadow = true;
      addCartoonOutline(tailTrim, 1.05);
      this.nightswatchCloakMeshGroup.add(tailTrim);

      const wing = new THREE.Mesh(nwSidePanelGeo, nwSlateMat);
      wing.position.set(side * 0.30, -0.085, 0.36);
      wing.rotation.set(0, side * 0.14, side * -0.92);
      wing.castShadow = true;
      addCartoonOutline(wing, 1.055);
      this.nightswatchCloakMeshGroup.add(wing);
    }

    this.nightswatchCloakPivot.add(this.nightswatchCloakMeshGroup);
    this.nightswatchCollarGroup.add(this.nightswatchCloakPivot);
    nwGroup.add(this.nightswatchCollarGroup);
    nwGroup.visible = false;
    this.bodyGroup.add(nwGroup);
    this.skinGroups.set('nightswatch', nwGroup);

    // 6. Super-Pup Cape — royal-blue hero tunic, gold chest crest/belt & wide fluttering crimson cape
    const heroGroup = new THREE.Group();
    heroGroup.name = 'skin_superhero';
    const heroVestGeo = getSharedGeometry(
      'totoro:skin_hero_vest_v2',
      () => new THREE.CylinderGeometry(0.285, 0.275, 0.68, 18)
    );
    const heroBeltGeo = getSharedGeometry(
      'totoro:skin_hero_belt_v2',
      () => new THREE.CylinderGeometry(0.294, 0.294, 0.09, 18)
    );
    const heroCollarGeo = getSharedGeometry(
      'totoro:skin_hero_collar_v2',
      () => new THREE.TorusGeometry(0.258, 0.038, 8, 20)
    );
    const heroBuckleGeo = getSharedGeometry(
      'totoro:skin_hero_buckle_v2',
      () => new THREE.BoxGeometry(0.11, 0.085, 0.05)
    );
    const heroUpperCapeGeo = getSharedGeometry(
      'totoro:skin_hero_cape_upper_v3',
      () => new THREE.BoxGeometry(0.52, 0.042, 0.48)
    );
    const heroTailDrapeGeo = getSharedGeometry(
      'totoro:skin_hero_cape_tail_v3',
      () => new THREE.BoxGeometry(0.22, 0.040, 0.34)
    );
    const heroTailTrimGeo = getSharedGeometry(
      'totoro:skin_hero_cape_trim_v3',
      () => new THREE.BoxGeometry(0.23, 0.046, 0.065)
    );
    const heroCapeWingGeo = getSharedGeometry(
      'totoro:skin_hero_cape_wing_v3',
      () => new THREE.BoxGeometry(0.20, 0.038, 0.66)
    );
    const heroClaspGeo = getSharedGeometry(
      'totoro:skin_hero_clasp',
      () => new THREE.SphereGeometry(0.054, 8, 8)
    );

    const vest = new THREE.Mesh(heroVestGeo, heroBlueMat);
    vest.rotation.x = Math.PI / 2;
    vest.position.set(0, 0, -0.02);
    vest.castShadow = true;
    addCartoonOutline(vest, 1.055);
    heroGroup.add(vest);

    const belt = new THREE.Mesh(heroBeltGeo, heroGoldMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.set(0, 0, 0.28);
    addCartoonOutline(belt, 1.06);
    heroGroup.add(belt);

    const buckle = new THREE.Mesh(heroBuckleGeo, heroRedMat);
    buckle.position.set(0, 0.28, 0.28);
    buckle.scale.set(1.0, 0.45, 1.0);
    heroGroup.add(buckle);

    const heroCollar = new THREE.Mesh(heroCollarGeo, heroGoldMat);
    heroCollar.rotation.x = Math.PI * 0.40;
    heroCollar.position.set(0, 0.045, -0.35);
    addCartoonOutline(heroCollar, 1.08);
    heroGroup.add(heroCollar);

    // Bold golden & red diamond crest on chest front (clears eyes/shades/hats)
    const chestCrestOuter = new THREE.Mesh(swDiamondGeo, heroGoldMat);
    chestCrestOuter.position.set(0, -0.02, -0.382);
    chestCrestOuter.scale.set(2.15, 2.0, 0.45);
    addCartoonOutline(chestCrestOuter, 1.12);
    heroGroup.add(chestCrestOuter);

    const chestCrestInner = new THREE.Mesh(swDiamondGeo, heroRedMat);
    chestCrestInner.position.set(0, -0.02, -0.398);
    chestCrestInner.scale.set(1.38, 1.28, 0.35);
    heroGroup.add(chestCrestInner);

    for (const side of [-1, 1]) {
      const stud = new THREE.Mesh(heroClaspGeo, heroGoldMat);
      stud.position.set(side * 0.21, 0.255, -0.27);
      addCartoonOutline(stud, 1.12);
      heroGroup.add(stud);
    }

    // Elevated heroic crimson saddle-drape cape with split twin tail hems clearing every breed's tail
    this.superheroCapePivot = new THREE.Group();
    this.superheroCapePivot.position.set(0, 0.305, -0.26);
    this.superheroCapePivot.rotation.x = -0.05;

    this.superheroCapeMeshGroup = new THREE.Group();
    const capeUpper = new THREE.Mesh(heroUpperCapeGeo, heroRedMat);
    capeUpper.position.set(0, 0.024, 0.26);
    capeUpper.rotation.x = 0;
    capeUpper.castShadow = true;
    addCartoonOutline(capeUpper, 1.055);
    this.superheroCapeMeshGroup.add(capeUpper);

    for (const side of [-1, 1]) {
      const tailDrape = new THREE.Mesh(heroTailDrapeGeo, heroRedMat);
      tailDrape.position.set(side * 0.195, 0.020, 0.62);
      tailDrape.rotation.set(-0.06, side * 0.18, side * -0.20);
      tailDrape.castShadow = true;
      addCartoonOutline(tailDrape, 1.055);
      this.superheroCapeMeshGroup.add(tailDrape);

      const tailTrim = new THREE.Mesh(heroTailTrimGeo, heroGoldMat);
      tailTrim.position.set(side * 0.22, 0.030, 0.78);
      tailTrim.rotation.set(-0.06, side * 0.18, side * -0.20);
      tailTrim.castShadow = true;
      addCartoonOutline(tailTrim, 1.05);
      this.superheroCapeMeshGroup.add(tailTrim);

      const fold = new THREE.Mesh(heroCapeWingGeo, heroRedMat);
      fold.position.set(side * 0.28, -0.065, 0.35);
      fold.rotation.set(0, side * 0.14, side * -0.82);
      fold.castShadow = true;
      addCartoonOutline(fold, 1.055);
      this.superheroCapeMeshGroup.add(fold);
    }

    this.superheroCapePivot.add(this.superheroCapeMeshGroup);
    heroGroup.add(this.superheroCapePivot);

    heroGroup.visible = false;
    this.bodyGroup.add(heroGroup);
    this.skinGroups.set('superhero', heroGroup);

    // Ensure every skin costume mesh never self-shadows (zero shadow acne!)
    for (const grp of this.skinGroups.values()) {
      grp.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.receiveShadow = false;
        }
      });
    }
  }

  public getSkin(): DogSkinId {
    return this.currentSkin;
  }

  public setSkin(skinId: DogSkinId): void {
    this.currentSkin = skinId;
    this.applyCoatMaterials();
    this.syncSkinOverlayVisibility(this.acmeRocketGroup.visible, this.burrowMoundGroup.visible);
    if (skinId !== 'nightswatch') {
      this.broodingFaceActive = false;
      this.broodingBrowsGroup.visible = false;
      this.broodingMouthGroup.visible = false;
      this.leftBrow.visible = true;
      this.rightBrow.visible = true;
    }
    this.applyFacialExpression('happy', 0, false);
  }

  private applyCoatMaterials(): void {
    const spec = BREED_3D_SPECS[this.currentBreed] ?? BREED_3D_SPECS.dachshund;
    const isGold = this.currentSkin === 'golden';
    const primaryMat = isGold
      ? this.goldenPrimaryMat
      : spec.useDachshundFurTextures
        ? this.dachshundBlackMat
        : this.breedPrimaryMats[this.currentBreed];
    const secondaryMat = isGold
      ? this.goldenSecondaryMat
      : spec.useDachshundFurTextures
        ? this.dachshundTanMat
        : this.breedSecondaryMats[this.currentBreed];
    const innerEarMat = isGold ? this.goldenAccentMat : this.breedInnerEarMats[this.currentBreed];

    for (const mesh of this.primaryCoatMeshes) {
      mesh.material = primaryMat;
    }
    for (const mesh of this.secondaryCoatMeshes) {
      mesh.material = secondaryMat;
    }
    for (const mesh of this.innerEarMeshes) {
      mesh.material = innerEarMat;
    }
    this.muzzleLowerMesh.material = isGold
      ? this.goldenSecondaryMat
      : spec.muzzleUsesDarkMask
        ? this.darkMaskMat
        : secondaryMat;

    for (const entry of this.breedExtraCoatMeshes) {
      entry.mesh.material = isGold
        ? entry.tier === 'primary'
          ? this.goldenPrimaryMat
          : entry.tier === 'innerEar'
            ? this.goldenAccentMat
            : this.goldenSecondaryMat
        : entry.origMat;
    }
  }

  private syncSkinOverlayVisibility(headstartActive = false, burrowActive = false): void {
    const isBulkyBack =
      this.currentSkin === 'hotdog' ||
      this.currentSkin === 'nightswatch' ||
      this.currentSkin === 'superhero';
    for (const [id, grp] of this.skinGroups) {
      if (id !== this.currentSkin) {
        grp.visible = false;
      } else if (burrowActive) {
        grp.visible = false;
      } else if (headstartActive && isBulkyBack) {
        grp.visible = false;
      } else {
        grp.visible = true;
      }
    }
  }

  private updateSkinAnimations(dt: number, speed: number, isMoving: boolean, animTime: number): void {
    if (this.currentSkin === 'superhero') {
      this.capePhase += dt * (isMoving ? 10 + speed * 0.42 : 4.2);
      const lift = isMoving ? 0.14 + Math.min(0.24, speed * 0.006) : 0.06;
      const flutter = Math.sin(this.capePhase) * (isMoving ? 0.095 : 0.030);
      this.superheroCapePivot.rotation.x = -Math.max(0.035, lift + flutter);
      this.superheroCapePivot.rotation.z =
        Math.cos(this.capePhase * 0.65) * (isMoving ? 0.07 : 0.025);
    } else if (this.currentSkin === 'nightswatch') {
      this.capePhase += dt * (isMoving ? 7.5 + speed * 0.28 : 2.8);
      const lift = isMoving ? 0.11 + Math.min(0.18, speed * 0.0045) : 0.05;
      const flutter = Math.sin(this.capePhase + animTime * 0.2) * (isMoving ? 0.075 : 0.022);
      this.nightswatchCloakPivot.rotation.x = -Math.max(0.035, lift + flutter);
      this.nightswatchCloakPivot.rotation.z =
        Math.sin(this.capePhase * 0.5) * (isMoving ? 0.045 : 0.018);
    }
  }

  public getSkinDebugState(): {
    skinId: DogSkinId;
    visibleSkinGroup: DogSkinId | null;
    bulkyBackOverlayVisible: boolean;
    broodingFaceActive: boolean;
    goldenCoatActive: boolean;
    burrowTailGolden: boolean;
    capePitchX: number;
    cloakPitchX: number;
    cloakPivotY: number;
    capePivotY: number;
    broodingBrowPos: [number, number, number];
  } {
    let visibleSkinGroup: DogSkinId | null = null;
    for (const [id, grp] of this.skinGroups) {
      if (grp.visible) {
        visibleSkinGroup = id;
        break;
      }
    }
    const bulkyBackOverlayVisible =
      (this.skinGroups.get('hotdog')?.visible ?? false) ||
      (this.skinGroups.get('nightswatch')?.visible ?? false) ||
      (this.skinGroups.get('superhero')?.visible ?? false);
    const activeStyle = BREED_3D_SPECS[this.currentBreed].tailStyle;
    let burrowTailGolden = false;
    this.burrowTailStyleGroups[activeStyle].traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mat = (obj as THREE.Mesh).material;
        if (mat === this.goldenPrimaryMat || mat === this.goldenSecondaryMat) {
          burrowTailGolden = true;
        }
      }
    });
    const refBrow = this.broodingBrowHolders[0];
    return {
      skinId: this.currentSkin,
      visibleSkinGroup,
      bulkyBackOverlayVisible,
      broodingFaceActive: this.broodingFaceActive,
      goldenCoatActive: this.torsoMesh.material === this.goldenPrimaryMat,
      burrowTailGolden,
      capePitchX: this.superheroCapePivot.rotation.x,
      cloakPitchX: this.nightswatchCloakPivot.rotation.x,
      cloakPivotY: this.nightswatchCloakPivot.position.y,
      capePivotY: this.superheroCapePivot.position.y,
      broodingBrowPos: refBrow
        ? [refBrow.position.x, refBrow.position.y, refBrow.position.z]
        : [0, 0, 0],
    };
  }

  public setAccessory(id: AccessoryId): void {
    this.currentAccessory = id;
    for (const [key, grp] of this.accessoryGroups) {
      grp.visible = key === id;
    }
    this.syncAccessoryFitAndEars();
  }

  public getBreed(): DogBreedId {
    return this.currentBreed;
  }

  public setBreed(breedId: DogBreedId): void {
    const spec = BREED_3D_SPECS[breedId] ?? BREED_3D_SPECS.dachshund;
    this.currentBreed = breedId;
    this.earAnimMode = spec.earStyle;

    this.applyCoatMaterials();

    // Distinct body proportions & silhouette
    this.torsoMesh.position.set(...spec.torsoPos);
    this.torsoMesh.scale.set(...spec.torsoScale);
    this.chestBarrelMesh.position.set(...spec.chestPos);
    this.chestBarrelMesh.scale.set(...spec.chestScale);
    this.rumpMesh.position.set(...spec.rumpPos);
    this.rumpMesh.scale.set(...spec.rumpScale);

    for (let i = 0; i < this.chestLobeMeshes.length; i++) {
      const side = i === 0 ? -1 : 1;
      this.chestLobeMeshes[i].position.set(side * 0.10, spec.chestLobeY, spec.chestLobeZ);
    }
    this.throatPatchMesh.position.set(0, spec.throatY, spec.throatZ);
    for (let i = 0; i < this.thighTanMeshes.length; i++) {
      const side = i === 0 ? -1 : 1;
      this.thighTanMeshes[i].position.set(side * 0.12, spec.thighY, spec.thighZ);
    }

    // Distinct legs & stance (Frenchie uses wider muscular front shoulders + slightly narrower rear!)
    const backX = spec.backLegX ?? spec.legX;
    const legs: Array<[THREE.Group, number, number]> = [
      [this.frontLeftLeg, -spec.legX, spec.frontLegZ],
      [this.frontRightLeg, spec.legX, spec.frontLegZ],
      [this.backLeftLeg, -backX, spec.backLegZ],
      [this.backRightLeg, backX, spec.backLegZ],
    ];
    for (const [leg, lx, lz] of legs) {
      leg.position.set(lx, spec.legY, lz);
      leg.scale.set(...spec.legScale);
    }

    // Distinct head, skull, snout & nose anchors
    this.breedHeadPos.set(...spec.headPos);
    this.headGroup.position.copy(this.breedHeadPos);
    this.headGroup.scale.setScalar(spec.headScale);
    this.skullMesh.scale.set(...spec.skullScale);
    this.muzzleLowerMesh.position.set(...spec.muzzlePos);
    this.muzzleLowerMesh.scale.set(...spec.muzzleScale);
    this.snoutBridgeMesh.visible = spec.showSnoutBridge;
    this.breedNosePos.set(...spec.nosePos);
    this.breedNoseScale.set(...spec.noseScale);
    this.breedNoseGlintPos.set(...spec.noseGlintPos);
    this.resetNosePose();

    // Dedicated breed body & facial anatomy groups
    this.corgiBodyGroup.visible = Boolean(spec.showCorgiAnatomy);
    this.corgiFaceGroup.visible = Boolean(spec.showCorgiAnatomy);
    this.shibaBodyGroup.visible = Boolean(spec.showShibaAnatomy);
    this.shibaFaceGroup.visible = Boolean(spec.showShibaAnatomy);
    this.frenchieBodyGroup.visible = Boolean(spec.showFrenchieAnatomy);
    this.frenchieFaceGroup.visible = Boolean(spec.showFrenchieAnatomy);
    this.huskyBodyGroup.visible = Boolean(spec.showHuskyAnatomy);
    this.huskyFaceGroup.visible = Boolean(spec.showHuskyAnatomy);
    for (const iris of this.eyeIrisMeshes) {
      iris.visible = Boolean(spec.showHuskyAnatomy);
    }
    for (const liner of this.huskyEyelinerMeshes) {
      liner.visible = Boolean(spec.showHuskyAnatomy);
    }

    // 5 dedicated breed ear silhouettes
    for (const id of ['dachshund', 'corgi', 'shiba', 'frenchie', 'husky'] as const) {
      const show = id === breedId;
      for (const grp of this.earBreedGroups[id]) {
        grp.visible = show;
      }
    }
    this.leftEarPivot.position.set(-spec.earOffset[0], spec.earOffset[1], spec.earOffset[2]);
    this.rightEarPivot.position.set(spec.earOffset[0], spec.earOffset[1], spec.earOffset[2]);
    this.leftEarPivot.scale.set(...spec.earScale);
    this.rightEarPivot.scale.set(...spec.earScale);

    // Tail style visibility & anchor on both main dog & burrow mound
    this.tailPivot.position.set(...spec.tailPos);
    for (const style of ['rat', 'nub', 'donut', 'stub', 'plume'] as const) {
      const show = style === spec.tailStyle;
      this.tailStyleGroups[style].visible = show;
      this.burrowTailStyleGroups[style].visible = show;
    }

    // Accessory anchors, ear-hole cutouts & breed×hat ear positions
    this.syncAccessoryFitAndEars();

    // Rocket, Skin Costumes & Bubble Shield anchors
    for (const [skinId, grp] of this.skinGroups) {
      if (skinId === 'classic' || skinId === 'golden') continue;
      const fit = spec.skinFits[skinId];
      if (!fit) continue;
      if (skinId === 'nightswatch') {
        this.nightswatchCollarGroup.position.set(...fit.pos);
        this.nightswatchCollarGroup.scale.set(...fit.scale);
        if (fit.rot) this.nightswatchCollarGroup.rotation.set(...fit.rot);
        else this.nightswatchCollarGroup.rotation.set(0, 0, 0);
      } else {
        grp.position.set(...fit.pos);
        grp.scale.set(...fit.scale);
        if (fit.rot) grp.rotation.set(...fit.rot);
        else grp.rotation.set(0, 0, 0);
      }
    }
    this.nightswatchCloakMeshGroup.scale.set(...spec.nightswatchCloakScale);
    this.superheroCapeMeshGroup.scale.set(...spec.superheroCapeScale);

    // Per-breed Night's Watch brooding brows & frown anchor (clears eyes, eyeliner, maro dots, shades & hats)
    const bf = spec.broodingFaceFit;
    if (this.broodingBrowHolders[0]) {
      this.broodingBrowHolders[0].position.set(-bf.browSpreadX, bf.browPos[1], bf.browPos[2]);
      this.broodingBrowHolders[0].scale.setScalar(bf.browScale);
    }
    if (this.broodingBrowHolders[1]) {
      this.broodingBrowHolders[1].position.set(bf.browSpreadX, bf.browPos[1], bf.browPos[2]);
      this.broodingBrowHolders[1].scale.setScalar(bf.browScale);
    }
    this.broodingMouthGroup.position.set(...bf.mouthPos);
    this.broodingMouthGroup.scale.setScalar(bf.mouthScale);

    this.acmeRocketGroup.position.set(...spec.rocketPos);
    this.acmeRocketGroup.scale.set(...spec.rocketScale);
    this.bubbleShieldGroup.position.y = spec.bubbleCenterY;
    this.syncSkinOverlayVisibility(this.acmeRocketGroup.visible, this.burrowMoundGroup.visible);
  }

  private syncAccessoryFitAndEars(): void {
    const spec = BREED_3D_SPECS[this.currentBreed] ?? BREED_3D_SPECS.dachshund;
    const prevEarMode = this.currentEarMode;
    this.currentEarMode = resolveBreedAccessoryEarMode(this.currentBreed, this.currentAccessory);

    // Apply exact per-breed (pos, scale, rot) to all 10 non-'none' wearables
    for (const accId of [
      'bandana',
      'bowtie',
      'goggles',
      'propeller',
      'crown',
      'cowboy',
      'fedora',
      'beanie',
      'shades',
      'chef',
    ] as const) {
      const grp = this.accessoryGroups.get(accId);
      const fit = spec.accessoryFits[accId];
      if (!grp || !fit) continue;
      grp.position.set(...fit.pos);
      grp.scale.set(...fit.scale);
      if (fit.rot) {
        grp.rotation.set(...fit.rot);
      } else {
        grp.rotation.set(0, 0, 0);
      }
    }

    // Tailored dark-rimmed ear-hole cutouts visible ONLY for Husky & Shiba on cowboy/fedora
    for (const hatId of ['cowboy', 'fedora'] as const) {
      const cutoutGrp = this.hatEarCutoutGroups[hatId];
      if (cutoutGrp) {
        cutoutGrp.visible =
          this.currentEarMode === 'cutout' && this.currentAccessory === hatId;
      }
      const holders = this.hatEarCutoutHolders[hatId];
      if (holders) {
        const [hx, hy, hz] = spec.cutoutHolePos[hatId];
        holders[0].position.set(-hx, hy, hz);
        holders[1].position.set(hx, hy, hz);
      }
    }

    // Position ear pivots per earMode so tucked ears drop below brim/cuff & cutout ears align inside holes
    const [ex, ey, ez] = spec.earOffset;
    const offset =
      this.currentEarMode === 'tucked'
        ? spec.tuckedEarOffset
        : this.currentEarMode === 'cutout'
          ? spec.cutoutEarOffset
          : ([0, 0, 0] as [number, number, number]);
    this.leftEarPivot.position.set(-(ex + offset[0]), ey + offset[1], ez + offset[2]);
    this.rightEarPivot.position.set(ex + offset[0], ey + offset[1], ez + offset[2]);
    this.leftEarPivot.scale.set(...spec.earScale);
    this.rightEarPivot.scale.set(...spec.earScale);

    // Snap immediately when switching ear mode so hat try-ons & reverts feel crisp on frame 1
    if (this.currentEarMode !== prevEarMode) {
      this.setEarRotations(0.08, 0, -0.14, 0.08, 0, 0.14);
    }
  }

  public getAccessoryFitDebugState(): {
    breedId: DogBreedId;
    accessoryId: AccessoryId;
    earMode: AccessoryEarMode;
    earCutoutsVisible: boolean;
    leftEarPos: [number, number, number];
    leftEarRotZ: number;
    rightEarRotZ: number;
  } {
    const earCutoutsVisible = Boolean(
      this.hatEarCutoutGroups.cowboy?.visible || this.hatEarCutoutGroups.fedora?.visible
    );
    return {
      breedId: this.currentBreed,
      accessoryId: this.currentAccessory,
      earMode: this.currentEarMode,
      earCutoutsVisible,
      leftEarPos: [
        this.leftEarPivot.position.x,
        this.leftEarPivot.position.y,
        this.leftEarPivot.position.z,
      ],
      leftEarRotZ: this.leftEarPivot.rotation.z,
      rightEarRotZ: this.rightEarPivot.rotation.z,
    };
  }

  public getBreedDebugState(): {
    breedId: DogBreedId;
    earStyle: BreedEarStyle;
    tailStyle: BreedTailStyle;
    headBasePos: [number, number, number];
    rocketPos: [number, number, number];
    burrowTailVisibleStyle: BreedTailStyle | null;
    accessoryAnchorCount: number;
    huskyIrisVisible: boolean;
  } {
    let burrowTailVisibleStyle: BreedTailStyle | null = null;
    for (const style of ['rat', 'nub', 'donut', 'stub', 'plume'] as const) {
      if (this.burrowTailStyleGroups[style].visible) {
        burrowTailVisibleStyle = style;
        break;
      }
    }
    return {
      breedId: this.currentBreed,
      earStyle: this.earAnimMode,
      tailStyle: BREED_3D_SPECS[this.currentBreed].tailStyle,
      headBasePos: [this.breedHeadPos.x, this.breedHeadPos.y, this.breedHeadPos.z],
      rocketPos: [
        this.acmeRocketGroup.position.x,
        this.acmeRocketGroup.position.y,
        this.acmeRocketGroup.position.z,
      ],
      burrowTailVisibleStyle,
      accessoryAnchorCount: this.accessoryGroups.size,
      huskyIrisVisible: this.eyeIrisMeshes.every((m) => m.visible),
    };
  }

  private setHeadPosition(dx = 0, dy = 0, dz = 0): void {
    this.headGroup.position.set(
      this.breedHeadPos.x + dx,
      this.breedHeadPos.y + dy,
      this.breedHeadPos.z + dz
    );
  }

  private computeTargetEarRotations(
    lx: number,
    ly: number,
    lz: number,
    rx: number,
    ry: number,
    rz: number
  ): [number, number, number, number, number, number] {
    if (this.currentEarMode === 'cutout') {
      // Pointed ears rise cleanly through tailored hat holes with gentle micro-twitch
      return [
        clamp((lx - 0.14) * 0.18, -0.08, 0.10),
        ly * 0.25,
        clamp((lz + 0.14) * 0.18, -0.08, 0.08),
        clamp((rx - 0.14) * 0.18, -0.08, 0.10),
        ry * 0.25,
        clamp((rz - 0.14) * 0.18, -0.08, 0.08),
      ];
    }

    if (this.currentEarMode === 'tucked') {
      const spec = BREED_3D_SPECS[this.currentBreed] ?? BREED_3D_SPECS.dachshund;
      if (this.earAnimMode === 'floppy') {
        // Dachshund keeps draped floppy bounce/sway with outward root bias below brim/cuff
        return [
          clamp(lx, -0.20, 0.85),
          ly,
          Math.min(-0.18, lz - 0.14),
          clamp(rx, -0.20, 0.85),
          ry,
          Math.max(0.18, rz + 0.14),
        ];
      }
      // Upright/bat ears fold outward & downward neatly beneath brim/cuff (left +Z, right -Z)
      const fold = spec.tuckedFoldZ;
      const bounceScale = this.earAnimMode === 'bat' ? 0.20 : 0.24;
      const minOutward = Math.max(0.75, fold - 0.22);
      const maxOutward = fold + 0.30;
      return [
        clamp((lx - 0.12) * 0.22 + 0.06, -0.10, 0.28),
        ly * 0.3,
        clamp(fold - (lz + 0.14) * bounceScale, minOutward, maxOutward),
        clamp((rx - 0.12) * 0.22 + 0.06, -0.10, 0.28),
        ry * 0.3,
        clamp(-fold - (rz - 0.14) * bounceScale, -maxOutward, -minOutward),
      ];
    }

    if (this.earAnimMode === 'floppy') {
      return [lx, ly, lz, rx, ry, rz];
    }
    // Upright/bat ears stay perked cleanly without folding downward through the skull
    const scale = this.earAnimMode === 'bat' ? 0.34 : 0.42;
    return [
      Math.max(-0.22, Math.min(0.45, (lx - 0.18) * scale)),
      ly * 0.5,
      Math.max(-0.75, Math.min(0.28, (lz + 0.18) * scale)),
      Math.max(-0.22, Math.min(0.45, (rx - 0.18) * scale)),
      ry * 0.5,
      Math.max(-0.28, Math.min(0.75, (rz - 0.18) * scale)),
    ];
  }

  private setEarRotations(
    lx: number,
    ly: number,
    lz: number,
    rx: number,
    ry: number,
    rz: number
  ): void {
    const [nlx, nly, nlz, nrx, nry, nrz] = this.computeTargetEarRotations(lx, ly, lz, rx, ry, rz);
    this.leftEarPivot.rotation.set(nlx, nly, nlz);
    this.rightEarPivot.rotation.set(nrx, nry, nrz);
  }

  public setJumpHeight(posY: number, hidden = false): void {
    if (hidden) {
      this.groundShadow.visible = false;
      return;
    }
    this.groundShadow.visible = true;
    const h = Math.max(0, posY);
    const t = clamp(h / 3.65, 0, 1);
    const scale = lerp(1.0, 0.42, t);
    const opacity = lerp(0.46, 0.14, t);
    this.groundShadow.scale.set(scale, scale, 1);
    this.groundShadow.position.y = 0.025 - h;
    (this.groundShadow.material as THREE.MeshBasicMaterial).opacity = opacity;
  }

  public getContactShadowDebugState(): {
    visible: boolean;
    scaleX: number;
    opacity: number;
    offsetY: number;
  } {
    return {
      visible: this.groundShadow.visible,
      scaleX: this.groundShadow.scale.x,
      opacity: (this.groundShadow.material as THREE.MeshBasicMaterial).opacity,
      offsetY: this.groundShadow.position.y,
    };
  }

  public getBlinkDebugState(): {
    blinkFactor: number;
    eyeScaleY: number;
    blinkCooldown: number;
  } {
    return {
      blinkFactor: this.blinkFactor,
      eyeScaleY: this.eyeHolders[0]?.scale.y ?? 1,
      blinkCooldown: this.blinkCooldown,
    };
  }

  private resetEyeBlink(): void {
    this.blinkTimer = 0;
    this.blinkFactor = 0;
    this.lastBlinkClock = -1;
    for (const h of this.eyeHolders) {
      h.scale.set(1, 1, 1);
    }
  }

  private stepEyeBlink(dt: number, paused: boolean): void {
    if (paused) {
      this.blinkTimer = 0;
      this.blinkFactor = 0;
      for (const h of this.eyeHolders) {
        h.scale.set(1, 1, 1);
      }
      return;
    }
    const safeDt = Math.min(Math.max(dt, 0), 0.1);
    if (this.blinkTimer > 0) {
      this.blinkTimer = Math.max(0, this.blinkTimer - safeDt);
      const norm = clamp(this.blinkTimer / 0.13, 0, 1);
      this.blinkFactor = Math.sin(norm * Math.PI);
    } else {
      this.blinkFactor = 0;
      this.blinkCooldown -= safeDt;
      if (this.blinkCooldown <= 0) {
        this.blinkTimer = 0.13;
        this.blinkCooldown = 2.8 + Math.random() * 2.4;
      }
    }
    const eyeScaleY = Math.max(0.1, 1 - this.blinkFactor * 0.9);
    for (const h of this.eyeHolders) {
      h.scale.set(1, eyeScaleY, 1);
    }
  }

  private stepEyeBlinkFromClock(clockTime: number, paused: boolean): void {
    if (this.lastBlinkClock < 0 || clockTime < this.lastBlinkClock) {
      this.lastBlinkClock = clockTime;
      this.stepEyeBlink(0, paused);
      return;
    }
    const dt = clockTime - this.lastBlinkClock;
    this.lastBlinkClock = clockTime;
    this.stepEyeBlink(dt, paused);
  }

  private resetMotionSprings(): void {
    this.squashScale.set(1, 1, 1);
    this.squashVel.set(0, 0, 0);
    this.bankRoll = 0;
    this.bankYaw = 0;
    this.earSwayLag = 0;
    this.tailSwayLag = 0;
    this.turnDriftTimer = 0;
    this.turnDriftDir = 0;
  }

  public triggerSquashImpulse(sx: number, sy: number, sz: number): void {
    this.squashScale.set(sx, sy, sz);
    this.squashVel.set((sx - 1) * 2.2, (sy - 1) * 2.2, (sz - 1) * 2.2);
  }

  public triggerSquash(sx: number, sy: number, sz: number): void {
    this.triggerSquashImpulse(sx, sy, sz);
  }

  public triggerTurnDrift(turnDir: -1 | 1): void {
    this.turnDriftTimer = 0.24;
    this.turnDriftDir = turnDir;
  }

  public getMotionDebugState(): {
    squash: [number, number, number];
    bankRoll: number;
    bankYaw: number;
    earSwayLag: number;
    tailSwayLag: number;
    turnDriftTimer: number;
  } {
    return {
      squash: [this.squashScale.x, this.squashScale.y, this.squashScale.z],
      bankRoll: this.bankRoll,
      bankYaw: this.bankYaw,
      earSwayLag: this.earSwayLag,
      tailSwayLag: this.tailSwayLag,
      turnDriftTimer: this.turnDriftTimer,
    };
  }

  private stepSquashSpring(tx: number, ty: number, tz: number, dt: number): void {
    const subDt = Math.min(Math.max(dt, 0), 0.04);
    if (subDt > 0) {
      const stiffness = 190;
      const damping = 24;
      const stepAxis = (curr: number, vel: number, target: number): [number, number] => {
        const accel = (target - curr) * stiffness - vel * damping;
        const nextVel = vel + accel * subDt;
        const nextVal = clamp(curr + nextVel * subDt, 0.45, 1.55);
        if (Math.abs(target - nextVal) < 0.001 && Math.abs(nextVel) < 0.005) {
          return [target, 0];
        }
        return [nextVal, nextVel];
      };
      const [nx, vx] = stepAxis(this.squashScale.x, this.squashVel.x, tx);
      const [ny, vy] = stepAxis(this.squashScale.y, this.squashVel.y, ty);
      const [nz, vz] = stepAxis(this.squashScale.z, this.squashVel.z, tz);
      this.squashScale.set(nx, ny, nz);
      this.squashVel.set(vx, vy, vz);
    }
    this.squashPivot.scale.copy(this.squashScale);
  }

  private blendEuler(
    euler: THREE.Euler,
    tx: number,
    ty: number,
    tz: number,
    rate: number,
    dt: number
  ): void {
    euler.set(
      smoothBlend(euler.x, tx, rate, dt),
      smoothBlend(euler.y, ty, rate, dt),
      smoothBlend(euler.z, tz, rate, dt)
    );
  }

  private blendHeadPos(dx: number, dy: number, dz: number, rate: number, dt: number): void {
    this.headGroup.position.set(
      smoothBlend(this.headGroup.position.x, this.breedHeadPos.x + dx, rate, dt),
      smoothBlend(this.headGroup.position.y, this.breedHeadPos.y + dy, rate, dt),
      smoothBlend(this.headGroup.position.z, this.breedHeadPos.z + dz, rate, dt)
    );
  }

  private blendEarRotations(
    lx: number,
    ly: number,
    lz: number,
    rx: number,
    ry: number,
    rz: number,
    rate: number,
    dt: number
  ): void {
    const [nlx, nly, nlz, nrx, nry, nrz] = this.computeTargetEarRotations(lx, ly, lz, rx, ry, rz);
    this.blendEuler(this.leftEarPivot.rotation, nlx, nly, nlz, rate, dt);
    this.blendEuler(this.rightEarPivot.rotation, nrx, nry, nrz, rate, dt);
  }

  public setBubbleShieldVisual(hitsLeft: number, time: number, iFrames = 0): void {
    if (hitsLeft <= 0) {
      this.bubbleShieldGroup.visible = false;
      return;
    }

    this.bubbleShieldGroup.visible = true;
    const isWarn = hitsLeft === 1;
    this.bubbleShellMat.color.setHex(isWarn ? 0xfbbf24 : 0x38e8ff);
    this.bubbleRimMat.color.setHex(isWarn ? 0xf59e0b : 0x06b6d4);

    if (isWarn) {
      this.bubbleShellMat.opacity = 0.28 + Math.sin(time * 13.5) * 0.06;
      this.bubbleRimMat.opacity = 0.64 + Math.sin(time * 13.5) * 0.16;
    } else {
      this.bubbleShellMat.opacity = 0.24;
      this.bubbleRimMat.opacity = 0.56;
    }

    const basePulse = isWarn
      ? 1 + Math.sin(time * 13.5) * 0.065
      : 1 + Math.sin(time * 5.2) * 0.03;
    const bounceWobble = iFrames > 0 ? Math.sin(iFrames * 32) * 0.09 : 0;
    this.bubbleShieldGroup.scale.set(
      1.02 * (basePulse - bounceWobble),
      0.94 * (basePulse + bounceWobble),
      1.24 * (basePulse - bounceWobble * 0.5)
    );
    this.bubbleShieldGroup.rotation.y = Math.sin(time * 1.9) * 0.14;
  }

  public getBubbleShieldVisualState(): {
    visible: boolean;
    shellColorHex: number;
    rimColorHex: number;
  } {
    return {
      visible: this.bubbleShieldGroup.visible,
      shellColorHex: this.bubbleShellMat.color.getHex(),
      rimColorHex: this.bubbleRimMat.color.getHex(),
    };
  }

  public getBurrowVisualState(): {
    moundVisible: boolean;
    bodyVisible: boolean;
    tailRotationZ: number;
  } {
    return {
      moundVisible: this.burrowMoundGroup.visible,
      bodyVisible: this.squashPivot.visible,
      tailRotationZ: this.burrowTailPivot.rotation.z,
    };
  }

  private resetNosePose(): void {
    this.noseMesh.position.copy(this.breedNosePos);
    this.noseMesh.scale.copy(this.breedNoseScale);
    this.noseGlint.position.copy(this.breedNoseGlintPos);
  }

  public getIceSkatingVisualState(): {
    active: boolean;
    bodyRollZ: number;
    bodyYawY: number;
  } {
    return {
      active: this.isIceSkatingVisual,
      bodyRollZ: this.bodyGroup.rotation.z,
      bodyYawY: this.bodyGroup.rotation.y,
    };
  }

  public getAcmeRocketGroup(): THREE.Group {
    return this.acmeRocketGroup;
  }

  public isAcmeRocketVisible(): boolean {
    return this.acmeRocketGroup.visible;
  }

  public setPoseReady(t: number): void {
    this.isIceSkatingVisual = false;
    this.resetMotionSprings();
    this.applyFacialExpression('happy', t);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.updateSkinAnimations(0.016, 0, false, t);
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y = t * 6.0;
    }

    const breathWave = Math.sin(t * 2.75);
    this.squashPivot.scale.set(
      1 + breathWave * 0.014,
      1 - breathWave * 0.012,
      1 + breathWave * 0.012
    );

    const breathe = Math.sin(t * 3.2) * 0.024;
    this.bodyGroup.position.set(0, 0.14 + breathe, 0);
    this.bodyGroup.rotation.set(0.42, 0, 0);

    this.setHeadPosition(0, 0.01 + breathWave * 0.008, breathWave * 0.005);
    this.headGroup.rotation.set(-0.34 + Math.sin(t * 2.1) * 0.04, 0, Math.sin(t * 1.4) * 0.07);

    this.frontLeftLeg.rotation.set(-0.42, 0, 0.06);
    this.frontRightLeg.rotation.set(-0.42, 0, -0.06);
    this.backLeftLeg.rotation.set(-1.18, 0.25, 0.15);
    this.backRightLeg.rotation.set(-1.18, -0.25, -0.15);

    const wag = Math.sin(t * 12) * 0.52;
    this.tailPivot.rotation.set(0.18, wag, 0);
    this.tailTipPivot.rotation.set(0, wag * 0.55, 0);
    const earTwitch = Math.sin(t * 3.5) * 0.08;
    this.setEarRotations(0.08, 0, -0.14 - earTwitch, 0.08, 0, 0.14 + earTwitch);
    this.stepEyeBlinkFromClock(t, false);
  }

  /**
   * Live 3D Wardrobe Stage animation controller:
   * - Supports 360-degree drag spin + brief ease-out try-on spin & bounce.
   * - When runPreview is true: lively jog-in-place run cycle on the pedestal.
   * - When runPreview is false: breathing & blinking idle smoothly cross-blended into
   *   4 cute waiting fidgets (sit_wag, tail_chase, paw_tap, ear_shake).
   */
  public updateWardrobeShowcase(
    dt: number,
    runPreview: boolean,
    fidgetKind: WardrobeFidgetKind,
    fidgetTime: number,
    idleTime: number,
    spinAngle: number,
    tryOnSpinTime: number
  ): void {
    const safeDt = clamp(dt, 0.001, 0.05);
    this.isIceSkatingVisual = false;
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.updateSkinAnimations(safeDt, runPreview ? 18 : 0, runPreview || fidgetKind !== 'none', idleTime);
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);
    this.applyFacialExpression(runPreview || fidgetKind !== 'none' ? 'excited' : 'happy', idleTime);
    this.stepEyeBlink(safeDt, false);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y += safeDt * (runPreview ? 22 : 9);
    }

    // Try-on show-off spin (ease-out 2*PI) + subtle squash bounce
    let extraSpinYaw = 0;
    let tryOnHop = 0;
    let tryOnSquashX = 1;
    let tryOnSquashY = 1;
    if (tryOnSpinTime >= 0 && tryOnSpinTime < WARDROBE_TRYON_SPIN_DUR) {
      const p = clamp(tryOnSpinTime / WARDROBE_TRYON_SPIN_DUR, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      extraSpinYaw = eased * Math.PI * 2;
      tryOnHop = Math.sin(p * Math.PI) * 0.14;
      const bounce = Math.sin(p * Math.PI * 2) * 0.08 * (1 - p);
      tryOnSquashX = 1 + bounce;
      tryOnSquashY = 1 - bounce * 0.85;
    }

    const rate = 12;
    const breathWave = Math.sin(idleTime * 2.65);

    if (runPreview) {
      this.runPhase += safeDt * 18.5;
      const stride = Math.sin(this.runPhase);
      const opp = Math.sin(this.runPhase + Math.PI);
      const bob = Math.abs(Math.sin(this.runPhase)) * 0.085;
      const wag = Math.sin(this.runPhase * 1.45) * 0.56;

      this.squashPivot.rotation.set(0, spinAngle + extraSpinYaw, 0);
      this.squashPivot.scale.set(
        smoothBlend(this.squashPivot.scale.x, (1 + bob * 0.25) * tryOnSquashX, 14, safeDt),
        smoothBlend(this.squashPivot.scale.y, (1 - bob * 0.2) * tryOnSquashY, 14, safeDt),
        smoothBlend(this.squashPivot.scale.z, 1 + bob * 0.18, 14, safeDt)
      );
      this.bodyGroup.position.set(
        smoothBlend(this.bodyGroup.position.x, 0, rate, safeDt),
        smoothBlend(this.bodyGroup.position.y, 0.04 + bob + tryOnHop, 16, safeDt),
        smoothBlend(this.bodyGroup.position.z, 0, rate, safeDt)
      );
      this.blendEuler(this.bodyGroup.rotation, 0.05 + stride * 0.06, 0, stride * 0.04, rate, safeDt);
      this.blendHeadPos(0, 0.01 + bob * 0.25, 0, rate, safeDt);
      this.blendEuler(this.headGroup.rotation, -0.04 + Math.cos(this.runPhase) * 0.06, 0, stride * 0.05, rate, safeDt);
      this.blendEuler(this.frontLeftLeg.rotation, stride * 0.92, 0, 0.04, 18, safeDt);
      this.blendEuler(this.frontRightLeg.rotation, opp * 0.92, 0, -0.04, 18, safeDt);
      this.blendEuler(this.backLeftLeg.rotation, opp * 0.96, 0, 0.04, 18, safeDt);
      this.blendEuler(this.backRightLeg.rotation, stride * 0.96, 0, -0.04, 18, safeDt);
      this.blendEuler(this.tailPivot.rotation, -0.22, wag, 0, 16, safeDt);
      this.blendEuler(this.tailTipPivot.rotation, 0, wag * 0.55, 0, 16, safeDt);
      const earBounce = Math.abs(stride) * 0.22;
      this.blendEarRotations(0.24 + earBounce, 0, -0.28 - earBounce * 0.8, 0.24 + earBounce, 0, 0.28 + earBounce * 0.8, 15, safeDt);
      return;
    }

    // Idle baseline + smooth cross-blended waiting fidgets
    let targetPivotYaw = spinAngle + extraSpinYaw;
    let targetBodyY = 0.03 + breathWave * 0.01 + tryOnHop;
    let targetBodyRotX = 0.04;
    let targetBodyRotZ = 0;
    let targetHeadRotX = -0.05 + Math.sin(idleTime * 1.8) * 0.03;
    let targetHeadRotY = Math.sin(idleTime * 0.85) * 0.08;
    let targetHeadRotZ = Math.sin(idleTime * 1.2) * 0.04;
    let flX = -0.08;
    let frX = -0.08;
    let blX = 0.06;
    let brX = 0.06;
    let blY = 0;
    let brY = 0;
    let tailWag = Math.sin(idleTime * 10) * 0.42;
    let earLX = 0.10;
    let earLZ = -0.16 - Math.sin(idleTime * 3.0) * 0.06;
    let earRX = 0.10;
    let earRZ = 0.16 + Math.sin(idleTime * 3.0) * 0.06;

    if (fidgetKind !== 'none') {
      const fDur = WARDROBE_FIDGET_DURATIONS[fidgetKind];
      const fp = clamp(fidgetTime / Math.max(0.01, fDur), 0, 1);
      const env =
        fp < 0.18
          ? fp / 0.18
          : fp > 0.82
            ? (1 - fp) / 0.18
            : 1;

      if (fidgetKind === 'sit_wag') {
        targetBodyY = lerp(targetBodyY, -0.04, env) + tryOnHop;
        targetBodyRotX = lerp(targetBodyRotX, 0.44, env);
        targetHeadRotX = lerp(targetHeadRotX, -0.34, env);
        targetHeadRotY = Math.sin(fidgetTime * 2.4) * 0.12 * env;
        flX = lerp(flX, -0.38, env);
        frX = lerp(frX, -0.38, env);
        blX = lerp(blX, -1.16, env);
        brX = lerp(brX, -1.16, env);
        blY = 0.24 * env;
        brY = -0.24 * env;
        tailWag = Math.sin(fidgetTime * 18) * 0.68;
      } else if (fidgetKind === 'tail_chase') {
        const spinP = fp < 0.12 ? 0 : fp > 0.88 ? 1 : (fp - 0.12) / 0.76;
        const spinEased = spinP * spinP * (3 - 2 * spinP);
        targetPivotYaw += spinEased * Math.PI * 2;
        targetHeadRotY = 0.85 * env;
        targetHeadRotZ = 0.18 * env;
        targetBodyRotZ = 0.12 * env;
        const scamp = Math.sin(fidgetTime * 24) * 0.58 * env;
        flX = scamp;
        frX = -scamp;
        blX = -scamp * 0.85;
        brX = scamp * 0.85;
        tailWag = Math.sin(fidgetTime * 22) * 0.85;
        earLZ -= 0.24 * env;
        earRZ += 0.24 * env;
      } else if (fidgetKind === 'paw_tap') {
        targetHeadRotZ = 0.38 * env; // ~22 deg curious tilt
        targetHeadRotY = -0.14 * env;
        const tap = Math.abs(Math.sin(fidgetTime * 11.5)) * 0.52 * env;
        frX = -0.36 - tap;
        flX = -0.1;
        earLX = 0.18;
        earRX = 0.04;
        earRZ += 0.16 * env;
        tailWag = Math.sin(fidgetTime * 14) * 0.52;
      } else if (fidgetKind === 'ear_shake') {
        const shakeWave = Math.sin(fidgetTime * 34) * env;
        targetHeadRotZ = shakeWave * 0.42;
        targetHeadRotY = shakeWave * 0.24;
        targetBodyRotZ = Math.sin(fidgetTime * 34 - 0.8) * 0.18 * env;
        earLX = 0.36;
        earRX = 0.36;
        earLZ = -0.32 - Math.abs(shakeWave) * 0.95;
        earRZ = 0.32 + Math.abs(shakeWave) * 0.95;
        tailWag = Math.sin(fidgetTime * 26) * 0.72;
      }
    }

    this.squashPivot.rotation.set(0, targetPivotYaw, 0);
    this.squashPivot.scale.set(
      smoothBlend(this.squashPivot.scale.x, (1 + breathWave * 0.015) * tryOnSquashX, 12, safeDt),
      smoothBlend(this.squashPivot.scale.y, (1 - breathWave * 0.012) * tryOnSquashY, 12, safeDt),
      smoothBlend(this.squashPivot.scale.z, 1 + breathWave * 0.014, 12, safeDt)
    );
    this.bodyGroup.position.set(
      smoothBlend(this.bodyGroup.position.x, 0, rate, safeDt),
      smoothBlend(this.bodyGroup.position.y, targetBodyY, rate, safeDt),
      smoothBlend(this.bodyGroup.position.z, 0, rate, safeDt)
    );
    this.blendEuler(this.bodyGroup.rotation, targetBodyRotX, 0, targetBodyRotZ, rate, safeDt);
    this.blendHeadPos(0, 0.01 + breathWave * 0.008, breathWave * 0.005, rate, safeDt);
    this.blendEuler(this.headGroup.rotation, targetHeadRotX, targetHeadRotY, targetHeadRotZ, rate, safeDt);
    this.blendEuler(this.frontLeftLeg.rotation, flX, 0, 0.04, 14, safeDt);
    this.blendEuler(this.frontRightLeg.rotation, frX, 0, -0.04, 14, safeDt);
    this.blendEuler(this.backLeftLeg.rotation, blX, blY, 0.06, 14, safeDt);
    this.blendEuler(this.backRightLeg.rotation, brX, brY, -0.06, 14, safeDt);
    this.blendEuler(this.tailPivot.rotation, 0.14, tailWag, 0, 14, safeDt);
    this.blendEuler(this.tailTipPivot.rotation, 0, tailWag * 0.55, 0, 14, safeDt);
    this.blendEarRotations(earLX, 0, earLZ, earRX, 0, earRZ, 14, safeDt);
  }

  public getWardrobeShowcaseDebugState(): {
    currentAccessory: AccessoryId;
    pivotYawY: number;
    bodyPosY: number;
    bodyRotX: number;
    headRotY: number;
    headRotZ: number;
    frontRightLegX: number;
    backLeftLegX: number;
    tailYawY: number;
    earLeftZ: number;
  } {
    return {
      currentAccessory: this.currentAccessory,
      pivotYawY: this.squashPivot.rotation.y,
      bodyPosY: this.bodyGroup.position.y,
      bodyRotX: this.bodyGroup.rotation.x,
      headRotY: this.headGroup.rotation.y,
      headRotZ: this.headGroup.rotation.z,
      frontRightLegX: this.frontRightLeg.rotation.x,
      backLeftLegX: this.backLeftLeg.rotation.x,
      tailYawY: this.tailPivot.rotation.y,
      earLeftZ: this.leftEarPivot.rotation.z,
    };
  }

  /**
   * Signature live 3D Character Select showcase pose & emote animation.
   * Plays a punchy 1.65s signature action whenever a breed is selected/previewed,
   * then settles smoothly into a lively breathing showcase idle.
   */
  public setPoseShowcase(breedId: DogBreedId, emoteTime: number, idleTime: number): void {
    this.isIceSkatingVisual = false;
    this.resetMotionSprings();
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.updateSkinAnimations(0.016, 0, false, idleTime);
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y = idleTime * 7.5;
    }

    const dur = SHOWCASE_EMOTE_DURATION_SEC;
    const p = Math.max(0, Math.min(1, emoteTime / dur));
    const inEmote = emoteTime < dur;
    const smoothstep = (t: number): number => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };

    // Charming lively idle baseline (used after emote ends & blended cleanly)
    const breathWave = Math.sin(idleTime * 2.75);
    const breathe = Math.sin(idleTime * 3.0) * 0.022;
    const idleWag = Math.sin(idleTime * 11) * 0.48;
    const idleEar = Math.sin(idleTime * 3.2) * 0.07;

    if (!inEmote) {
      this.applyFacialExpression('happy', idleTime);
      this.stepEyeBlinkFromClock(idleTime, false);
      this.squashPivot.rotation.set(0, Math.sin(idleTime * 0.7) * 0.10, 0);
      this.squashPivot.scale.set(
        1 + breathWave * 0.015,
        1 - breathWave * 0.012,
        1 + breathWave * 0.014
      );
      this.bodyGroup.position.set(0, 0.04 + breathe, 0);
      this.bodyGroup.rotation.set(0.08, 0, 0);
      this.setHeadPosition(0, 0.01 + breathWave * 0.009, breathWave * 0.006);
      this.headGroup.rotation.set(
        -0.06 + Math.sin(idleTime * 1.9) * 0.04,
        Math.sin(idleTime * 0.9) * 0.10,
        Math.sin(idleTime * 1.3) * 0.06
      );
      this.frontLeftLeg.rotation.set(-0.08, 0, 0.04);
      this.frontRightLeg.rotation.set(-0.08, 0, -0.04);
      this.backLeftLeg.rotation.set(0.06, 0, 0.04);
      this.backRightLeg.rotation.set(0.06, 0, -0.04);
      this.tailPivot.rotation.set(0.14, idleWag, 0);
      this.tailTipPivot.rotation.set(0, idleWag * 0.55, 0);
      this.setEarRotations(0.10, 0, -0.15 - idleEar, 0.10, 0, 0.15 + idleEar);
      return;
    }

    if (breedId === 'husky') {
      // Dramatic Wolf-Moon Howl!
      const rise = smoothstep(p / 0.24);
      const fall = p > 0.78 ? smoothstep((p - 0.78) / 0.22) : 0;
      const howlEnv = rise * (1 - fall);
      const vibrato = Math.sin(p * Math.PI * 16) * 0.035 * howlEnv;
      this.applyFacialExpression('excited', emoteTime, howlEnv > 0.22);

      this.squashPivot.rotation.set(0, Math.sin(p * Math.PI) * 0.12, 0);
      this.squashPivot.scale.set(1 - howlEnv * 0.04, 1 + howlEnv * 0.10, 1);
      this.bodyGroup.position.set(0, 0.16 * howlEnv + breathe, 0);
      this.bodyGroup.rotation.set(0.46 * howlEnv, 0, 0);
      this.setHeadPosition(0, 0.08 * howlEnv, 0.04 * howlEnv);
      this.headGroup.rotation.set(0.76 * howlEnv + vibrato, Math.sin(p * Math.PI * 2) * 0.06 * howlEnv, 0);
      this.frontLeftLeg.rotation.set(-0.48 * howlEnv, 0, 0.08);
      this.frontRightLeg.rotation.set(-0.48 * howlEnv, 0, -0.08);
      this.backLeftLeg.rotation.set(-1.12 * howlEnv, 0.22 * howlEnv, 0.12);
      this.backRightLeg.rotation.set(-1.12 * howlEnv, -0.22 * howlEnv, -0.12);
      const plumeWag = Math.sin(p * Math.PI * 6) * 0.45 * howlEnv + idleWag * (1 - howlEnv);
      this.tailPivot.rotation.set(0.26 * howlEnv + 0.12, plumeWag, 0);
      this.tailTipPivot.rotation.set(0, plumeWag * 0.5, 0);
      this.setEarRotations(
        0.12 - 0.14 * howlEnv,
        0,
        -0.12 - 0.10 * howlEnv,
        0.12 - 0.14 * howlEnv,
        0,
        0.12 + 0.10 * howlEnv
      );
      return;
    }

    if (breedId === 'corgi') {
      // Hilarious Corgi peach-butt wiggle showcase!
      const turnOut = p < 0.20 ? smoothstep(p / 0.20) : p > 0.78 ? 1 - smoothstep((p - 0.78) / 0.22) : 1;
      const wiggleOsc = Math.sin(p * Math.PI * 14);
      const hopReturn = p > 0.76 ? Math.sin(smoothstep((p - 0.76) / 0.24) * Math.PI) * 0.26 : 0;
      this.applyFacialExpression('excited', emoteTime, false);

      this.squashPivot.rotation.set(0, 2.45 * turnOut, 0);
      this.squashPivot.scale.set(1 + Math.abs(wiggleOsc) * 0.07 * turnOut, 1 - Math.abs(wiggleOsc) * 0.05 * turnOut, 1);
      this.bodyGroup.position.set(wiggleOsc * 0.10 * turnOut, 0.04 + hopReturn, 0);
      this.bodyGroup.rotation.set(0.06, wiggleOsc * 0.28 * turnOut, wiggleOsc * 0.16 * turnOut);
      this.setHeadPosition(0, 0.01, 0);
      this.headGroup.rotation.set(
        -0.08 + hopReturn * 0.4,
        -0.38 * turnOut + wiggleOsc * 0.10 * turnOut,
        wiggleOsc * 0.10
      );
      const stomp = Math.sin(p * Math.PI * 14) * 0.24 * turnOut;
      this.frontLeftLeg.rotation.set(stomp, 0, 0.08);
      this.frontRightLeg.rotation.set(-stomp, 0, -0.08);
      this.backLeftLeg.rotation.set(-stomp * 1.2, 0, 0.10);
      this.backRightLeg.rotation.set(stomp * 1.2, 0, -0.10);
      this.tailPivot.rotation.set(0.18 + Math.abs(wiggleOsc) * 0.25, wiggleOsc * 0.95, 0);
      this.tailTipPivot.rotation.set(0, wiggleOsc * 0.5, 0);
      this.setEarRotations(0.08, 0, -0.18 - Math.abs(wiggleOsc) * 0.18, 0.08, 0, 0.18 + Math.abs(wiggleOsc) * 0.18);
      return;
    }

    if (breedId === 'shiba') {
      // Quizzical Shiba head-tilt -> crisp athletic 360° donut-tail spin!
      this.applyFacialExpression('excited', emoteTime, false);
      if (p < 0.36) {
        const tp = p / 0.36;
        const tilt = Math.sin(tp * Math.PI * 2) * 0.44;
        this.squashPivot.rotation.set(0, 0, 0);
        this.squashPivot.scale.set(1, 1, 1);
        this.bodyGroup.position.set(0, 0.04 + breathe, 0);
        this.bodyGroup.rotation.set(0.06, 0, tilt * -0.12);
        this.setHeadPosition(0, 0.02, 0);
        this.headGroup.rotation.set(0.08, tilt * 0.25, tilt);
        this.frontLeftLeg.rotation.set(-0.08, 0, 0.04);
        this.frontRightLeg.rotation.set(-0.08, 0, -0.04);
        this.backLeftLeg.rotation.set(0.06, 0, 0.04);
        this.backRightLeg.rotation.set(0.06, 0, -0.04);
        this.tailPivot.rotation.set(0.18, Math.sin(tp * Math.PI * 6) * 0.5, 0);
        this.setEarRotations(0.08, 0, -0.14 - Math.abs(tilt) * 0.12, 0.08, 0, 0.14 + Math.abs(tilt) * 0.12);
      } else {
        const sp = smoothstep((p - 0.36) / 0.64);
        const hopY = Math.sin(sp * Math.PI) * 0.52;
        this.squashPivot.rotation.set(0, sp * Math.PI * 2, 0);
        this.squashPivot.scale.set(0.95, 1.08 - Math.abs(sp - 0.5) * 0.12, 1.02);
        this.bodyGroup.position.set(0, 0.04 + hopY, 0);
        this.bodyGroup.rotation.set(-0.14 * Math.sin(sp * Math.PI), 0, 0);
        this.setHeadPosition(0, 0.02, 0);
        this.headGroup.rotation.set(0.12 * Math.sin(sp * Math.PI), 0, 0);
        this.frontLeftLeg.rotation.set(-0.55 * Math.sin(sp * Math.PI), 0, 0.10);
        this.frontRightLeg.rotation.set(-0.55 * Math.sin(sp * Math.PI), 0, -0.10);
        this.backLeftLeg.rotation.set(0.55 * Math.sin(sp * Math.PI), 0, 0.10);
        this.backRightLeg.rotation.set(0.55 * Math.sin(sp * Math.PI), 0, -0.10);
        const wag = Math.sin(sp * Math.PI * 8) * 0.65;
        this.tailPivot.rotation.set(0.24, wag, 0);
        this.setEarRotations(0.20, 0, -0.22, 0.20, 0, 0.22);
      }
      return;
    }

    if (breedId === 'frenchie') {
      // Stocky bulldog chest-puff + twin chunky snort-bounces with big bat-ear flaps!
      const bounce = Math.abs(Math.sin(p * Math.PI * 3));
      const snort = p < 0.35 ? Math.sin((p / 0.35) * Math.PI) : 0;
      const sway = Math.sin(p * Math.PI * 6) * 0.14;
      this.applyFacialExpression('excited', emoteTime, snort > 0.35);

      this.squashPivot.rotation.set(0, sway * 1.4, 0);
      this.squashPivot.scale.set(
        1 + (1 - bounce) * 0.12 + snort * 0.08,
        1 - (1 - bounce) * 0.10 + bounce * 0.06,
        1 + snort * 0.06
      );
      this.bodyGroup.position.set(0, 0.04 + bounce * 0.24, 0);
      this.bodyGroup.rotation.set(-0.08 * bounce + snort * 0.14, 0, sway);
      this.setHeadPosition(0, 0.02 + snort * 0.03, -0.02 * snort);
      this.headGroup.rotation.set(-0.10 + snort * 0.22, -sway * 1.2, sway * 1.5);
      const kick = Math.sin(p * Math.PI * 6) * 0.34;
      this.frontLeftLeg.rotation.set(-0.22 * bounce + kick * 0.5, 0, 0.16);
      this.frontRightLeg.rotation.set(-0.22 * bounce - kick * 0.5, 0, -0.16);
      this.backLeftLeg.rotation.set(0.24 * bounce, 0, 0.12);
      this.backRightLeg.rotation.set(0.24 * bounce, 0, -0.12);
      this.tailPivot.rotation.set(0.18, Math.sin(p * Math.PI * 16) * 0.9, 0);
      const batFlap = Math.sin(p * Math.PI * 10) * 0.55;
      this.setEarRotations(0.10 + snort * 0.3, 0, -0.25 - Math.abs(batFlap), 0.10 + snort * 0.3, 0, 0.25 + Math.abs(batFlap));
      return;
    }

    // Classic Dachshund (Totoro): playful play-bow -> joyful 360° sausage spin -> happy double bark!
    const bark = p > 0.72 && Math.sin((p - 0.72) * Math.PI * 12) > 0;
    this.applyFacialExpression('excited', emoteTime, bark);
    if (p < 0.26) {
      const bow = Math.sin((p / 0.26) * Math.PI);
      this.squashPivot.rotation.set(0, 0, 0);
      this.squashPivot.scale.set(1 + bow * 0.06, 1 - bow * 0.08, 1 + bow * 0.05);
      this.bodyGroup.position.set(0, 0.04, 0);
      this.bodyGroup.rotation.set(-0.28 * bow, 0, 0);
      this.setHeadPosition(0, -0.04 * bow, -0.04 * bow);
      this.headGroup.rotation.set(0.28 * bow, 0, 0);
      this.frontLeftLeg.rotation.set(-0.62 * bow, 0, 0.14);
      this.frontRightLeg.rotation.set(-0.62 * bow, 0, -0.14);
      this.backLeftLeg.rotation.set(0.18 * bow, 0, 0.05);
      this.backRightLeg.rotation.set(0.18 * bow, 0, -0.05);
      this.tailPivot.rotation.set(0.32, Math.sin(p * Math.PI * 18) * 0.75, 0);
      this.setEarRotations(0.28, 0, -0.45 * bow, 0.28, 0, 0.45 * bow);
    } else if (p < 0.72) {
      const sp = smoothstep((p - 0.26) / 0.46);
      const hopY = Math.sin(sp * Math.PI) * 0.44;
      this.squashPivot.rotation.set(0, sp * Math.PI * 2, 0);
      this.squashPivot.scale.set(0.94, 1.08, 1.04);
      this.bodyGroup.position.set(0, 0.04 + hopY, 0);
      this.bodyGroup.rotation.set(0, 0, 0);
      this.setHeadPosition(0, 0.02, 0);
      this.headGroup.rotation.set(0.10, 0, 0);
      this.frontLeftLeg.rotation.set(-0.48, 0, 0.14);
      this.frontRightLeg.rotation.set(-0.48, 0, -0.14);
      this.backLeftLeg.rotation.set(0.48, 0, 0.14);
      this.backRightLeg.rotation.set(0.48, 0, -0.14);
      this.tailPivot.rotation.set(0.18, Math.sin(sp * Math.PI * 10) * 0.7, 0);
      this.setEarRotations(0.32, 0, -1.05, 0.32, 0, 1.05);
    } else {
      const bp = (p - 0.72) / 0.28;
      const bHop = Math.abs(Math.sin(bp * Math.PI * 2)) * 0.18;
      this.squashPivot.rotation.set(0, 0, 0);
      this.squashPivot.scale.set(1, 1 + bHop * 0.35, 1);
      this.bodyGroup.position.set(0, 0.04 + bHop, 0);
      this.bodyGroup.rotation.set(0.18 * (bark ? 1 : 0.3), 0, 0);
      this.setHeadPosition(0, 0.02, 0);
      this.headGroup.rotation.set(bark ? 0.30 : 0.05, 0, 0);
      this.frontLeftLeg.rotation.set(-0.22, 0, 0.06);
      this.frontRightLeg.rotation.set(-0.22, 0, -0.06);
      this.backLeftLeg.rotation.set(0.12, 0, 0.04);
      this.backRightLeg.rotation.set(0.12, 0, -0.04);
      this.tailPivot.rotation.set(0.22, Math.sin(bp * Math.PI * 12) * 0.85, 0);
      this.setEarRotations(0.22, 0, bark ? -0.58 : -0.18, 0.22, 0, bark ? 0.58 : 0.18);
    }
  }

  public getShowcasePoseDebug(): {
    pivotYawY: number;
    bodyPosY: number;
    bodyRotX: number;
    headRotX: number;
    mouthOpen: boolean;
  } {
    return {
      pivotYawY: this.squashPivot.rotation.y,
      bodyPosY: this.bodyGroup.position.y,
      bodyRotX: this.bodyGroup.rotation.x,
      headRotX: this.headGroup.rotation.x,
      mouthOpen: this.shockedMouthGroup.visible,
    };
  }

  public setPoseIntroDash(t: number): void {
    this.applyFacialExpression('excited', t);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.updateSkinAnimations(0.016, 18, true, t);
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y = t * 18;
    }

    this.squashPivot.scale.set(0.92, 1.06, 1.12);
    this.bodyGroup.position.set(0, Math.abs(Math.sin(t * 24)) * 0.12, 0);
    this.bodyGroup.rotation.set(-0.08, 0, 0);
    this.setHeadPosition(0, 0, 0);
    this.headGroup.rotation.set(0.08, 0, 0);

    const stride = Math.sin(t * 26) * 0.95;
    this.frontLeftLeg.rotation.set(stride, 0, 0);
    this.frontRightLeg.rotation.set(-stride, 0, 0);
    this.backLeftLeg.rotation.set(-stride, 0, 0);
    this.backRightLeg.rotation.set(stride, 0, 0);

    this.setEarRotations(0.72, 0, -0.28, 0.72, 0, 0.28);
    const wag = Math.sin(t * 18) * 0.45;
    this.tailPivot.rotation.set(-0.22, wag, 0);
    this.tailTipPivot.rotation.set(0, wag * 0.5, 0);
  }

  public setPoseDoubleTake(t: number): void {
    this.resetEyeBlink();
    this.applyFacialExpression('panicked', t);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.exclamationGroup.visible = true;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y = t * 22;
    }

    const pop = Math.min(1, t * 4.5);
    const bounce = Math.sin(t * 18) * 0.05;
    this.squashPivot.scale.set(0.88, 1.24, 0.92);
    this.bodyGroup.position.set(0, 0.22 + bounce, 0);
    this.bodyGroup.rotation.set(0.12, 0, 0);

    this.setHeadPosition(0, 0.03, 0.02);
    this.headGroup.rotation.set(-0.15, Math.sin(pop * Math.PI * 0.5) * 1.45, 0.15);

    this.setEarRotations(0.35, 0, -2.35, 0.35, 0, 2.35);

    const spin = t * 42;
    this.frontLeftLeg.rotation.set(spin, 0, 0);
    this.frontRightLeg.rotation.set(spin + Math.PI, 0, 0);
    this.backLeftLeg.rotation.set(spin + Math.PI * 0.5, 0, 0);
    this.backRightLeg.rotation.set(spin + Math.PI * 1.5, 0, 0);

    this.tailPivot.rotation.set(-0.35, 0, 0);
    this.tailTipPivot.rotation.set(-0.15, 0, 0);
    this.exclamationGroup.scale.setScalar(0.85 + Math.sin(t * 24) * 0.18);
  }

  public updateRunAnimation(
    dt: number,
    speed: number,
    isJumping: boolean,
    isSliding: boolean,
    laneVelocity: number,
    mood: TotoroMood,
    magnetActive: boolean,
    multiplierActive: boolean,
    goldenTrailActive = false,
    zoomiesActive = false,
    barkActive = false,
    barkPulseStrength = 0,
    bubbleHitsLeft = 0,
    slowmoActive = false,
    glideActive = false,
    glideFlapBoost = 0,
    burrowActive = false,
    iceSkating = false,
    headstartActive = false
  ): void {
    this.exclamationGroup.visible = false;
    this.squashPivot.rotation.set(0, 0, 0);

    if (burrowActive) {
      this.isIceSkatingVisual = false;
      this.resetMotionSprings();
      this.resetEyeBlink();
      this.setJumpHeight(0, true);
      this.squashPivot.visible = false;
      this.burrowMoundGroup.visible = true;
      this.acmeRocketGroup.visible = false;
      this.syncSkinOverlayVisibility(false, true);
      this.burrowPhase += dt * (14 + speed * 0.45);
      this.starHaloGroup.visible = false;

      // Rumbling cartoon dirt ridge pulsing as Totoro tunnels forward
      this.burrowMoundGroup.rotation.z = -laneVelocity * 0.018 + Math.sin(this.burrowPhase * 1.1) * 0.03;
      for (let i = 0; i < this.burrowLumps.length; i++) {
        const lump = this.burrowLumps[i];
        const pulse = 1 + Math.sin(this.burrowPhase * 1.35 + i * 1.1) * 0.14;
        lump.position.y = (i % 3 === 0 ? 0.14 : 0.10) + Math.abs(Math.sin(this.burrowPhase + i)) * 0.055;
        lump.scale.y = (i === 3 ? 0.36 : i === 0 ? 0.34 : 0.24) * pulse;
      }

      // Orbiting flying dirt clods above the moving mound
      for (let i = 0; i < this.burrowClods.length; i++) {
        const clod = this.burrowClods[i];
        const a = this.burrowPhase * 0.8 + (i / this.burrowClods.length) * Math.PI * 2;
        const lift = Math.abs(Math.sin(this.burrowPhase * 0.95 + i * 1.7));
        clod.position.set(
          Math.cos(a) * (0.42 + lift * 0.14),
          0.18 + lift * 0.42,
          Math.sin(a) * 0.48
        );
        clod.rotation.set(a * 1.6, a * 2.1, a * 0.9);
      }

      // Fast happy wagging tail peeking right out of the dirt!
      const wag = Math.sin(this.burrowPhase * 1.6) * 0.58;
      this.burrowTailPivot.rotation.set(Math.sin(this.burrowPhase * 0.8) * 0.14, 0, wag);

      this.auraRing.visible = true;
      const mat = this.auraRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0xd97706);
      this.auraRing.scale.setScalar(1.08 + Math.sin(this.burrowPhase * 0.9) * 0.14);
      return;
    }

    this.squashPivot.visible = true;
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = headstartActive;
    this.syncSkinOverlayVisibility(headstartActive, false);
    this.updateSkinAnimations(dt, speed, true, this.runPhase * 0.25);

    // Secondary motion: turn drift decay, lane banking roll, nose yaw lead, and ear/tail sway inertia
    if (this.turnDriftTimer > 0) {
      this.turnDriftTimer = Math.max(0, this.turnDriftTimer - dt);
      if (this.turnDriftTimer === 0) this.turnDriftDir = 0;
    }
    const driftFactor = (this.turnDriftTimer / 0.24) * this.turnDriftDir;
    const targetRoll = clamp(-laneVelocity * 0.026 - driftFactor * 0.28, -0.42, 0.42);
    const targetYawLead = clamp(-laneVelocity * 0.014 - driftFactor * 0.22, -0.26, 0.26);
    const targetEarSway = clamp(laneVelocity * 0.028 + driftFactor * 0.26, -0.45, 0.45);
    const targetTailSway = clamp(laneVelocity * 0.042 + driftFactor * 0.42, -0.65, 0.65);

    this.bankRoll = smoothBlend(this.bankRoll, targetRoll, 16, dt);
    this.bankYaw = smoothBlend(this.bankYaw, targetYawLead, 15, dt);
    this.earSwayLag = smoothBlend(this.earSwayLag, targetEarSway, 9.5, dt);
    this.tailSwayLag = smoothBlend(this.tailSwayLag, targetTailSway, 8.5, dt);

    const phaseMult = headstartActive
      ? 1.45
      : zoomiesActive
        ? 1.38
        : mood === 'panicked'
          ? 1.24
          : mood === 'excited' || barkActive || slowmoActive || glideActive
            ? 1.12
            : 1.0;
    this.runPhase += dt * (speed * 0.95 * phaseMult);
    this.applyFacialExpression(
      headstartActive || zoomiesActive || barkActive || slowmoActive || glideActive ? 'excited' : mood,
      this.runPhase * 0.25,
      barkActive || barkPulseStrength > 0.05
    );
    this.stepEyeBlink(dt, mood === 'panicked');

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y += dt * (headstartActive ? 36 : 8 + speed * 0.75);
    }

    const poseRate = 18;
    const legRate = 22;
    const earRate = 16;

    if (headstartActive) {
      this.isIceSkatingVisual = false;
      this.rocketPhase += dt * 34;
      this.resetNosePose();
      this.starHaloGroup.visible = false;

      const flickerOuter = 0.88 + Math.sin(this.rocketPhase) * 0.22 + Math.cos(this.rocketPhase * 1.7) * 0.12;
      const flickerCore = 0.86 + Math.cos(this.rocketPhase * 1.4) * 0.24;
      this.rocketFlameOuter.scale.set(
        0.92 + Math.cos(this.rocketPhase * 1.2) * 0.14,
        0.92 + Math.sin(this.rocketPhase * 1.3) * 0.14,
        flickerOuter
      );
      this.rocketFlameCore.scale.set(1.0, 1.0, flickerCore);

      this.stepSquashSpring(0.94, 0.98, 1.12, dt);

      const hoverOsc = Math.sin(this.rocketPhase * 0.22) * 0.05;
      this.bodyGroup.position.set(
        smoothBlend(this.bodyGroup.position.x, 0, poseRate, dt),
        smoothBlend(this.bodyGroup.position.y, 0.08 + hoverOsc, poseRate, dt),
        smoothBlend(this.bodyGroup.position.z, 0, poseRate, dt)
      );
      this.blendEuler(this.bodyGroup.rotation, -0.08, this.bankYaw, this.bankRoll * 1.35, poseRate, dt);
      this.blendHeadPos(0, 0, -0.04, poseRate, dt);
      this.blendEuler(this.headGroup.rotation, 0.12, this.bankYaw * 0.65, this.bankRoll * 0.72, poseRate, dt);

      // Heroic Superman-dachshund flight pose: front paws stretched ahead, hind paws streamlined back
      this.blendEuler(this.frontLeftLeg.rotation, -1.38, 0.08, 0.18, legRate, dt);
      this.blendEuler(this.frontRightLeg.rotation, -1.38, -0.08, -0.18, legRate, dt);
      this.blendEuler(this.backLeftLeg.rotation, 1.38, 0.06, 0.16, legRate, dt);
      this.blendEuler(this.backRightLeg.rotation, 1.38, -0.06, -0.16, legRate, dt);

      // Ears streaming back in the slipstream with lane inertia
      const earFlutter = Math.sin(this.rocketPhase * 0.9) * 0.18;
      this.blendEarRotations(
        1.18 + earFlutter,
        0,
        -0.45 - Math.abs(earFlutter) * 0.5 + this.earSwayLag * 0.7,
        1.18 - earFlutter,
        0,
        0.45 + Math.abs(earFlutter) * 0.5 + this.earSwayLag * 0.7,
        earRate,
        dt
      );

      const wag = Math.sin(this.rocketPhase * 0.65) * 0.35 + this.tailSwayLag * 0.6;
      this.blendEuler(this.tailPivot.rotation, -0.28, wag, 0, earRate, dt);
      this.blendEuler(this.tailTipPivot.rotation, 0, wag * 0.6, 0, earRate, dt);

      this.auraRing.visible = true;
      const mat = this.auraRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0xff6b00);
      this.auraRing.scale.setScalar(1.12 + Math.sin(this.rocketPhase * 0.55) * 0.16);
      return;
    }

    if (isSliding) {
      this.stepSquashSpring(1.18, 0.56, 1.15, dt);
    } else if (isJumping) {
      this.stepSquashSpring(0.92, 1.12, 0.96, dt);
    } else if (zoomiesActive) {
      this.stepSquashSpring(0.95, 1.02, 1.08, dt);
    } else {
      this.stepSquashSpring(1, 1, 1, dt);
    }

    if (isSliding) {
      this.isIceSkatingVisual = false;
      this.bodyGroup.position.set(
        smoothBlend(this.bodyGroup.position.x, 0, poseRate, dt),
        smoothBlend(this.bodyGroup.position.y, -0.05, poseRate, dt),
        smoothBlend(this.bodyGroup.position.z, 0, poseRate, dt)
      );
      this.blendEuler(this.bodyGroup.rotation, 0.02, this.bankYaw * 0.85, this.bankRoll * 0.8, poseRate, dt);
      this.blendHeadPos(0, -0.11, -0.06, poseRate, dt);
      this.blendEuler(this.headGroup.rotation, 0.08, this.bankYaw * 0.55, this.bankRoll * 0.35, poseRate, dt);

      this.blendEuler(this.frontLeftLeg.rotation, -1.35, 0, 0.18, legRate, dt);
      this.blendEuler(this.frontRightLeg.rotation, -1.35, 0, -0.18, legRate, dt);
      this.blendEuler(this.backLeftLeg.rotation, 1.38, 0, 0.22, legRate, dt);
      this.blendEuler(this.backRightLeg.rotation, 1.38, 0, -0.22, legRate, dt);

      this.blendEarRotations(
        1.25,
        0,
        -0.45 + this.earSwayLag * 0.65,
        1.25,
        0,
        0.45 + this.earSwayLag * 0.65,
        earRate,
        dt
      );
      const wag = Math.sin(this.runPhase * 1.4) * 0.2 + this.tailSwayLag * 0.55;
      this.blendEuler(this.tailPivot.rotation, -0.35, wag, 0, earRate, dt);
      this.blendEuler(this.tailTipPivot.rotation, 0, wag * 0.4, 0, earRate, dt);
    } else if (isJumping) {
      this.isIceSkatingVisual = false;
      if (glideActive) {
        this.glideFlapPhase += dt * (11 + glideFlapBoost * 16);
        const flap = Math.sin(this.glideFlapPhase);
        const flapAmp = 0.42 + glideFlapBoost * 0.35;
        this.bodyGroup.position.set(
          smoothBlend(this.bodyGroup.position.x, 0, poseRate, dt),
          smoothBlend(this.bodyGroup.position.y, 0.08 + flap * 0.03, poseRate, dt),
          smoothBlend(this.bodyGroup.position.z, 0, poseRate, dt)
        );
        this.blendEuler(this.bodyGroup.rotation, -0.08, this.bankYaw, this.bankRoll * 1.25, poseRate, dt);
        this.blendHeadPos(0, 0.03, -0.02, poseRate, dt);
        this.blendEuler(this.headGroup.rotation, 0.06, this.bankYaw * 0.65, this.bankRoll * 0.55, poseRate, dt);

        // Outstretched joyful soaring superdog paws
        this.blendEuler(this.frontLeftLeg.rotation, -1.12, 0, 0.24, legRate, dt);
        this.blendEuler(this.frontRightLeg.rotation, -1.05, 0, -0.24, legRate, dt);
        this.blendEuler(this.backLeftLeg.rotation, 1.12, 0, 0.16, legRate, dt);
        this.blendEuler(this.backRightLeg.rotation, 1.16, 0, -0.16, legRate, dt);

        // Airplane-wing floppy ear flap
        this.blendEarRotations(
          0.22,
          0.18,
          -1.48 - flap * flapAmp + this.earSwayLag * 0.4,
          0.22,
          -0.18,
          1.48 + flap * flapAmp + this.earSwayLag * 0.4,
          earRate,
          dt
        );
        const wag = Math.sin(this.runPhase * 1.4) * 0.35 + this.tailSwayLag * 0.7;
        this.blendEuler(this.tailPivot.rotation, -0.08, wag, 0, earRate, dt);
        this.blendEuler(this.tailTipPivot.rotation, 0, wag * 0.45, 0, earRate, dt);
      } else {
        this.bodyGroup.position.set(
          smoothBlend(this.bodyGroup.position.x, 0, poseRate, dt),
          smoothBlend(this.bodyGroup.position.y, 0.06, poseRate, dt),
          smoothBlend(this.bodyGroup.position.z, 0, poseRate, dt)
        );
        this.blendEuler(this.bodyGroup.rotation, -0.18, this.bankYaw, this.bankRoll, poseRate, dt);
        this.blendHeadPos(0, 0.01, 0, poseRate, dt);
        this.blendEuler(this.headGroup.rotation, 0.12, this.bankYaw * 0.6, this.bankRoll * 0.45, poseRate, dt);

        this.blendEuler(this.frontLeftLeg.rotation, -0.78, 0, 0.08, legRate, dt);
        this.blendEuler(this.frontRightLeg.rotation, -0.64, 0, -0.08, legRate, dt);
        this.blendEuler(this.backLeftLeg.rotation, 0.88, 0, 0.08, legRate, dt);
        this.blendEuler(this.backRightLeg.rotation, 0.98, 0, -0.08, legRate, dt);

        const earLift = mood === 'panicked' ? -1.45 : -0.62;
        const earSweep = mood === 'panicked' ? 0.95 : 0.42;
        this.blendEarRotations(
          earSweep,
          0,
          earLift + this.earSwayLag * 0.85,
          earSweep,
          0,
          -earLift + this.earSwayLag * 0.85,
          earRate,
          dt
        );
        const wag = Math.sin(this.runPhase) * 0.3 + this.tailSwayLag * 0.8;
        this.blendEuler(this.tailPivot.rotation, -0.2, wag, 0, earRate, dt);
        this.blendEuler(this.tailTipPivot.rotation, 0, wag * 0.5, 0, earRate, dt);
      }
    } else if (iceSkating) {
      // Goofy Looney Tunes slipping/ice-skating comedy pose on Alps Frozen Glacier bridge!
      this.isIceSkatingVisual = true;
      this.iceSkatePhase += dt * (9.5 + speed * 0.22);
      const skate = this.iceSkatePhase;
      const sway = Math.sin(skate);
      const windmill = Math.sin(skate * 2.1);

      this.bodyGroup.position.set(
        smoothBlend(this.bodyGroup.position.x, sway * 0.14, poseRate, dt),
        smoothBlend(this.bodyGroup.position.y, 0.04 + Math.abs(Math.cos(skate)) * 0.09, poseRate, dt),
        smoothBlend(this.bodyGroup.position.z, 0, poseRate, dt)
      );
      this.blendEuler(
        this.bodyGroup.rotation,
        -0.06 + Math.cos(skate * 2.0) * 0.06,
        sway * 0.18 + this.bankYaw,
        sway * 0.26 + this.bankRoll * 1.15,
        poseRate,
        dt
      );
      this.blendHeadPos(sway * 0.05, 0.03, 0, poseRate, dt);
      this.blendEuler(
        this.headGroup.rotation,
        0.10 + Math.sin(skate * 2.2) * 0.06,
        -sway * 0.22 + this.bankYaw * 0.5,
        -sway * 0.20 + this.bankRoll * 0.55,
        poseRate,
        dt
      );

      // Wide splayed slipping paws windmill-kicking furiously for balance
      this.blendEuler(this.frontLeftLeg.rotation, windmill * 1.15 - 0.35, 0, 0.58 + Math.abs(sway) * 0.24, legRate, dt);
      this.blendEuler(this.frontRightLeg.rotation, -windmill * 1.15 - 0.35, 0, -0.58 - Math.abs(sway) * 0.24, legRate, dt);
      this.blendEuler(this.backLeftLeg.rotation, -windmill * 1.05 + 0.32, 0, 0.52 + Math.abs(sway) * 0.20, legRate, dt);
      this.blendEuler(this.backRightLeg.rotation, windmill * 1.05 + 0.32, 0, -0.52 - Math.abs(sway) * 0.20, legRate, dt);

      // Asymmetrical flopping ears whipping out sideways with each slide
      this.blendEarRotations(
        0.35 + Math.abs(sway) * 0.38,
        0,
        -0.78 - Math.max(0, sway) * 0.65 + this.earSwayLag * 0.6,
        0.35 + Math.abs(sway) * 0.38,
        0,
        0.78 + Math.max(0, -sway) * 0.65 + this.earSwayLag * 0.6,
        earRate,
        dt
      );

      // Helicopter balance spin on the tail!
      const tailSpin = skate * 2.6;
      this.blendEuler(
        this.tailPivot.rotation,
        -0.18 + Math.sin(tailSpin) * 0.36,
        Math.cos(tailSpin) * 0.85 + this.tailSwayLag * 0.4,
        Math.sin(tailSpin) * 0.68,
        earRate,
        dt
      );
      this.blendEuler(this.tailTipPivot.rotation, 0, Math.sin(tailSpin) * 0.55, Math.cos(tailSpin) * 0.45, earRate, dt);
    } else {
      this.isIceSkatingVisual = false;
      const gallop = Math.sin(this.runPhase);
      const gallopOpp = Math.sin(this.runPhase + 0.55);
      const bounce = Math.abs(Math.cos(this.runPhase)) * 0.105;

      this.bodyGroup.position.set(
        smoothBlend(this.bodyGroup.position.x, 0, poseRate, dt),
        smoothBlend(this.bodyGroup.position.y, bounce, poseRate, dt),
        smoothBlend(this.bodyGroup.position.z, 0, poseRate, dt)
      );
      this.blendEuler(
        this.bodyGroup.rotation,
        Math.cos(this.runPhase) * 0.08,
        this.bankYaw,
        this.bankRoll,
        poseRate,
        dt
      );
      const headBob =
        mood === 'excited' || zoomiesActive || barkActive ? Math.sin(this.runPhase * 0.8) * 0.08 : 0;
      const headGlance =
        mood === 'nervous' && !zoomiesActive ? Math.sin(this.runPhase * 0.28) * 0.22 : 0;
      this.blendHeadPos(0, bounce * 0.35, 0, poseRate, dt);
      this.blendEuler(
        this.headGroup.rotation,
        -Math.cos(this.runPhase) * 0.06 + headBob,
        headGlance + this.bankYaw * 0.65,
        this.bankRoll * 0.5,
        poseRate,
        dt
      );

      this.blendEuler(this.frontLeftLeg.rotation, gallop * 0.95, 0, 0, legRate, dt);
      this.blendEuler(this.frontRightLeg.rotation, gallopOpp * 0.95, 0, 0, legRate, dt);
      this.blendEuler(this.backLeftLeg.rotation, -gallop * 0.92, 0, 0, legRate, dt);
      this.blendEuler(this.backRightLeg.rotation, -gallopOpp * 0.92, 0, 0, legRate, dt);

      const targetEarFlap =
        mood === 'panicked' && !zoomiesActive
          ? 0.95 + Math.abs(gallop) * 0.45
          : mood === 'nervous' && !zoomiesActive
            ? 0.55 + Math.abs(gallop) * 0.4
            : 0.25 + Math.abs(gallop) * 0.52;
      this.earLag = smoothBlend(this.earLag, targetEarFlap, 14, dt);
      const sweepPitch = mood === 'panicked' && !zoomiesActive ? 1.15 : mood === 'nervous' && !zoomiesActive ? 0.78 : 0.52;
      this.blendEarRotations(
        sweepPitch,
        0,
        -0.26 - this.earLag + this.earSwayLag,
        sweepPitch,
        0,
        0.26 + this.earLag + this.earSwayLag,
        earRate,
        dt
      );

      const wagSpeed = zoomiesActive ? 2.2 : mood === 'excited' || barkActive ? 1.9 : mood === 'happy' ? 1.45 : 0.9;
      const wagAmp = zoomiesActive ? 0.72 : mood === 'excited' || barkActive ? 0.65 : mood === 'happy' ? 0.48 : 0.14;
      const tailPitch = mood === 'panicked' && !zoomiesActive ? -0.45 : -0.15;
      const wag = Math.sin(this.runPhase * wagSpeed) * wagAmp + this.tailSwayLag;
      this.blendEuler(this.tailPivot.rotation, tailPitch, wag, 0, earRate, dt);
      this.blendEuler(this.tailTipPivot.rotation, 0, wag * 0.55 + this.tailSwayLag * 0.35, 0, earRate, dt);
    }

    const sustainedBark = barkActive
      ? Math.max(barkPulseStrength, 0.58 + Math.sin(this.runPhase * 2.2) * 0.16)
      : barkPulseStrength;
    if (sustainedBark > 0.01) {
      this.headGroup.rotation.x += sustainedBark * 0.32;
      const baseScale = this.earAnimMode === 'floppy' ? 1 : 0.4;
      const modeScale =
        this.currentEarMode === 'cutout'
          ? 0.15
          : this.currentEarMode === 'tucked'
            ? 0.25
            : 1.0;
      const earScale = baseScale * modeScale;
      const zSign =
        this.currentEarMode === 'tucked' && this.earAnimMode !== 'floppy' ? 1 : -1;
      this.leftEarPivot.rotation.x += sustainedBark * 0.4 * earScale;
      this.leftEarPivot.rotation.z += zSign * sustainedBark * 0.22 * earScale;
      this.rightEarPivot.rotation.x += sustainedBark * 0.4 * earScale;
      this.rightEarPivot.rotation.z -= zSign * sustainedBark * 0.22 * earScale;
    }

    if (slowmoActive) {
      this.sniffPhase += dt * 34;
      const sniffBob = Math.sin(this.sniffPhase) * 0.024;
      this.noseMesh.position.set(
        this.breedNosePos.x,
        this.breedNosePos.y + sniffBob,
        this.breedNosePos.z
      );
      this.noseMesh.scale.set(
        this.breedNoseScale.x + Math.sin(this.sniffPhase) * 0.12,
        this.breedNoseScale.y - Math.sin(this.sniffPhase) * 0.08,
        this.breedNoseScale.z + Math.cos(this.sniffPhase) * 0.08
      );
      this.noseGlint.position.set(
        this.breedNoseGlintPos.x,
        this.breedNoseGlintPos.y + sniffBob,
        this.breedNoseGlintPos.z
      );
      this.headGroup.rotation.x -= 0.06 + Math.sin(this.sniffPhase * 0.5) * 0.05;
    } else {
      this.resetNosePose();
    }

    this.starHaloGroup.visible = mood === 'panicked' && !zoomiesActive;
    if (this.starHaloGroup.visible) {
      this.starHaloGroup.rotation.y += dt * 8.5;
      this.bodyGroup.rotation.z += Math.sin(this.runPhase * 1.5) * 0.14;
    }

    if (
      zoomiesActive ||
      barkActive ||
      bubbleHitsLeft > 0 ||
      slowmoActive ||
      glideActive ||
      multiplierActive ||
      magnetActive ||
      goldenTrailActive
    ) {
      this.auraRing.visible = true;
      const mat = this.auraRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(
        zoomiesActive
          ? 0x38bdf8
          : barkActive
            ? 0xa855f7
            : bubbleHitsLeft >= 2
              ? 0x22d3ee
              : bubbleHitsLeft === 1
                ? 0xfbbf24
                : slowmoActive
                  ? 0x818cf8
                  : glideActive
                    ? 0x38bdf8
                    : multiplierActive || goldenTrailActive
                      ? 0xffd43b
                      : 0xff7b54
      );
      const fastAura = zoomiesActive || barkActive || bubbleHitsLeft === 1;
      const pulse = 1 + Math.sin(this.runPhase * (fastAura ? 1.4 : 0.8)) * (fastAura ? 0.18 : 0.12);
      this.auraRing.scale.setScalar(pulse);
    } else {
      this.auraRing.visible = false;
    }
  }

  public setPosePinnedOnFloor(t: number): void {
    this.isIceSkatingVisual = false;
    this.resetMotionSprings();
    this.resetEyeBlink();
    this.starHaloGroup.visible = true;
    this.starHaloGroup.rotation.y = t * 9;
    this.applyFacialExpression('panicked', t);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.exclamationGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y = t * 14;
    }

    // Cartoon bounce right as net slams down (0.54s-0.95s), followed by frantic wiggling inside
    const scramble = Math.sin(t * 24);
    const squirm = Math.sin(t * 14);
    let impactHop = 0;
    let landSquash = 0;
    if (t >= 0.54 && t < 0.95) {
      const hopP = (t - 0.54) / 0.41;
      impactHop = Math.sin(hopP * Math.PI) * 0.26;
      if (hopP > 0.72) {
        landSquash = Math.sin(((hopP - 0.72) / 0.28) * Math.PI) * 0.18;
      }
    }

    this.squashPivot.scale.set(1.06 + landSquash, 0.88 - landSquash * 0.65, 1.04 + landSquash);
    this.bodyGroup.position.set(0, 0.06 + impactHop, 0.12);
    this.bodyGroup.rotation.set(0.08, squirm * 0.22, squirm * 0.10);

    this.setHeadPosition(0, -0.05, 0);
    this.headGroup.rotation.set(-0.34, squirm * 0.34, squirm * -0.08);

    this.setEarRotations(
      0.55,
      0,
      -1.35 + squirm * 0.24,
      0.55,
      0,
      1.35 - squirm * 0.24
    );

    // Paws splayed out scrambling inside the clear net
    this.frontLeftLeg.rotation.set(-0.85 + scramble * 0.45, 0, 0.42);
    this.frontRightLeg.rotation.set(-0.85 - scramble * 0.45, 0, -0.42);
    this.backLeftLeg.rotation.set(0.85 - scramble * 0.45, 0, 0.42);
    this.backRightLeg.rotation.set(0.85 + scramble * 0.45, 0, -0.42);

    this.tailPivot.rotation.set(-0.45, squirm * 0.28, 0);
    this.tailTipPivot.rotation.set(0, squirm * 0.2, 0);
  }

  public resetPose(): void {
    this.isIceSkatingVisual = false;
    this.resetEyeBlink();
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.resetMotionSprings();
    this.squashPivot.scale.set(1, 1, 1);
    this.bodyGroup.position.set(0, 0, 0);
    this.bodyGroup.rotation.set(0, 0, 0);
    this.setHeadPosition(0, 0, 0);
    this.headGroup.rotation.set(0, 0, 0);
    this.setEarRotations(0.18, 0, -0.22, 0.18, 0, 0.22);
    this.frontLeftLeg.rotation.set(0, 0, 0);
    this.frontRightLeg.rotation.set(0, 0, 0);
    this.backLeftLeg.rotation.set(0, 0, 0);
    this.backRightLeg.rotation.set(0, 0, 0);
    this.tailPivot.rotation.set(-0.15, 0, 0);
    this.tailTipPivot.rotation.set(0, 0, 0);
  }

  /**
   * Hilarious Looney Tunes head-to-tail "wet-dog" ripple shake used during Continue countdown.
   * Turns Totoro broadside (~82°) so the camera sees his full stretched silhouette & whippy rat tail,
   * then smoothly snaps straight forward (0°) right before "GO!".
   */
  public setPoseWetDogShake(progress01: number, dt: number): void {
    this.isIceSkatingVisual = false;
    this.resetMotionSprings();
    this.resetEyeBlink();
    const p = Math.max(0, Math.min(1, progress01));
    this.applyFacialExpression(p > 0.35 ? 'excited' : 'nervous', p * 10);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.updateSkinAnimations(dt, 14, true, p * 10);
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y += dt * 16;
    }

    if (p >= 0.98) {
      this.resetPose();
      this.applyFacialExpression('excited', p * 10);
      return;
    }

    const smoothstep01 = (t: number): number => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };
    const sideEase =
      p < 0.12
        ? smoothstep01(p / 0.12)
        : p <= 0.80
          ? 1
          : 1 - smoothstep01((p - 0.80) / 0.18);
    // +1.43 rad (~82°) puts Totoro broadside (nose left, long rat tail right) to the chase camera
    this.squashPivot.rotation.set(0, 1.43 * sideEase, 0);

    const env = Math.sin(p * Math.PI);
    const wave = p * Math.PI * 12;

    const headRoll = Math.sin(wave) * 0.56 * env;
    const headYaw = Math.sin(wave * 0.9 + 0.4) * 0.30 * env;
    const earWhip = Math.sin(wave - 0.65) * 1.15 * env;
    const bodyRoll = Math.sin(wave - 1.1) * 0.30 * env;
    const tailWag = Math.sin(wave - 1.9) * 1.15 * env;
    const tailWhipPitch = Math.sin(wave * 1.5 - 2.1) * 0.22 * env;

    // Gentle drop onto the road in the opening 15% of the shake + snappy sprint-ready hop returning forward
    const dropSettle = p < 0.15 ? (1 - p / 0.15) * 0.14 : 0;
    const turnBackHop =
      p >= 0.80 ? Math.sin(((p - 0.80) / 0.18) * Math.PI) * 0.16 : 0;
    const squashPulse = Math.abs(Math.sin(wave * 0.5)) * 0.08 * env;
    const crouchReady = p >= 0.80 ? Math.sin(((p - 0.80) / 0.18) * Math.PI) * 0.06 : 0;
    this.squashPivot.scale.set(
      1 + squashPulse + crouchReady,
      1 - squashPulse * 0.6 - crouchReady * 0.5,
      1 + squashPulse * 0.5 + crouchReady
    );

    this.bodyGroup.position.set(
      0,
      dropSettle + turnBackHop + Math.abs(Math.sin(wave * 0.5)) * 0.04 * env,
      0
    );
    this.bodyGroup.rotation.set(0.06 * env - crouchReady * 0.9, bodyRoll * 0.4, bodyRoll);

    this.setHeadPosition(0, dropSettle * 0.5, 0);
    this.headGroup.rotation.set(-0.08 * env, headYaw, headRoll);

    this.setEarRotations(
      0.28 + 0.35 * env,
      0,
      -0.26 - Math.max(-0.5, earWhip),
      0.28 + 0.35 * env,
      0,
      0.26 - Math.min(0.5, earWhip)
    );

    // Sturdy braced paws during the shake-off
    this.frontLeftLeg.rotation.set(-0.18 * env, 0, 0.14 * env);
    this.frontRightLeg.rotation.set(-0.18 * env, 0, -0.14 * env);
    this.backLeftLeg.rotation.set(0.16 * env, 0, 0.12 * env);
    this.backRightLeg.rotation.set(0.16 * env, 0, -0.12 * env);

    this.tailPivot.rotation.set(-0.22 + tailWhipPitch * 0.4, tailWag, 0);
    this.tailTipPivot.rotation.set(tailWhipPitch, tailWag * 0.78, 0);
  }

  /**
   * Cute dachshund ear-scratch + quick final shake-off used during Minigame Exit countdown.
   * Turns to a readable 3/4 side profile (-60°) showing his right ear & hind leg clearly,
   * then pivots smoothly back to 0° for the final shake/hop into "GO!".
   */
  public setPoseEarScratch(progress01: number, dt: number): void {
    this.isIceSkatingVisual = false;
    this.resetMotionSprings();
    this.resetEyeBlink();
    const p = Math.max(0, Math.min(1, progress01));
    this.applyFacialExpression(p >= 0.7 ? 'excited' : 'happy', p * 12);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y += dt * 10;
    }

    if (p >= 0.98) {
      this.resetPose();
      this.applyFacialExpression('excited', p * 12);
      return;
    }

    const smoothstep01 = (t: number): number => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };
    // -1.05 rad (~-60°) rotates Totoro's right side (rightEarPivot & backRightLeg) toward the chase camera
    const sideEase =
      p < 0.12
        ? smoothstep01(p / 0.12)
        : p <= 0.70
          ? 1
          : 1 - smoothstep01((p - 0.70) / 0.26);
    this.squashPivot.rotation.set(0, -1.05 * sideEase, 0);

    if (p < 0.70) {
      // Phase 1: Adorable tilted ear-scratch with hind right paw
      const sp = p / 0.70;
      const blendIn = Math.min(1, sp * 5);
      const blendOut = sp > 0.85 ? (1 - sp) / 0.15 : 1;
      const w = blendIn * blendOut;
      const scratchOsc = Math.sin(p * Math.PI * 16);

      this.squashPivot.scale.set(1 + 0.04 * w, 1 - 0.04 * w, 1);
      this.bodyGroup.position.set(0, 0.06 * w, 0);
      this.bodyGroup.rotation.set(0.18 * w, -0.06 * w, -0.14 * w);

      this.setHeadPosition(0.03 * w, -0.02, 0);
      this.headGroup.rotation.set(0.08 * w, -0.18 * w, 0.28 * w);

      this.setEarRotations(
        0.18,
        0,
        -0.22 - 0.10 * w,
        0.28 + scratchOsc * 0.20 * w,
        0,
        0.34 + Math.abs(scratchOsc) * 0.28 * w
      );

      this.frontLeftLeg.rotation.set(-0.22 * w, 0, 0.08 * w);
      this.frontRightLeg.rotation.set(-0.18 * w, 0, -0.08 * w);
      this.backLeftLeg.rotation.set(-0.48 * w, 0.12 * w, 0.12 * w);
      this.backRightLeg.rotation.set(-1.32 * w + scratchOsc * 0.28 * w, -0.12 * w, -0.42 * w);

      const wag = Math.sin(p * Math.PI * 8) * 0.46;
      this.tailPivot.rotation.set(-0.12, wag, 0);
      this.tailTipPivot.rotation.set(0, wag * 0.6, 0);
    } else {
      // Phase 2: Quick happy head shake-off & eager little hop right on "1 -> GO!"
      const hp = (p - 0.70) / 0.28;
      const env = Math.sin(Math.min(1, hp) * Math.PI);
      const hopY = Math.sin(Math.min(1, hp) * Math.PI) * 0.22;
      const shake = Math.sin(hp * Math.PI * 8) * 0.36 * env;

      this.squashPivot.scale.set(1 - 0.06 * env, 1 + 0.10 * env, 1);
      this.bodyGroup.position.set(0, hopY, 0);
      this.bodyGroup.rotation.set(-0.08 * env, 0, shake * 0.25);

      this.setHeadPosition(0, 0, 0);
      this.headGroup.rotation.set(0.06 * env, shake * 0.4, shake);

      this.setEarRotations(
        0.32,
        0,
        -0.26 - Math.abs(shake) * 0.75,
        0.32,
        0,
        0.26 + Math.abs(shake) * 0.75
      );

      this.frontLeftLeg.rotation.set(-0.35 * env, 0, 0);
      this.frontRightLeg.rotation.set(-0.35 * env, 0, 0);
      this.backLeftLeg.rotation.set(0.35 * env, 0, 0);
      this.backRightLeg.rotation.set(0.35 * env, 0, 0);

      const wag = Math.sin(hp * Math.PI * 10) * 0.85 * env;
      this.tailPivot.rotation.set(-0.22, wag, 0);
      this.tailTipPivot.rotation.set(0, wag * 0.65, 0);
    }
  }

  /**
   * Eager ready-bounce pose used during Pause resume countdown.
   * Respects airborne posture without snapping Totoro to ground y=0.
   */
  public setPoseReadyBounce(progress01: number, dt: number, isAirborne: boolean): void {
    this.isIceSkatingVisual = false;
    this.resetMotionSprings();
    const p = Math.max(0, Math.min(1, progress01));
    const beatOsc = Math.abs(Math.sin(p * Math.PI * 3));
    this.applyFacialExpression('happy', p * 6);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.syncSkinOverlayVisibility(false, false);
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y += dt * 10;
    }

    if (isAirborne) {
      // Hold mid-jump eager pose with gentle bob so unpausing mid-air feels seamless
      const earBob = Math.sin(p * Math.PI * 6) * 0.14;
      this.squashPivot.scale.set(0.94, 1.08, 0.96);
      this.bodyGroup.position.set(0, 0.06 + beatOsc * 0.03, 0);
      this.bodyGroup.rotation.set(-0.16, 0, 0);
      this.setHeadPosition(0, 0.01, 0);
      this.headGroup.rotation.set(0.10, 0, 0);
      this.frontLeftLeg.rotation.set(-0.75, 0, 0.08);
      this.frontRightLeg.rotation.set(-0.62, 0, -0.08);
      this.backLeftLeg.rotation.set(0.84, 0, 0.08);
      this.backRightLeg.rotation.set(0.94, 0, -0.08);
      this.setEarRotations(0.42, 0, -0.62 - earBob, 0.42, 0, 0.62 + earBob);
      const wag = Math.sin(p * Math.PI * 8) * 0.32;
      this.tailPivot.rotation.set(-0.2, wag, 0);
      this.tailTipPivot.rotation.set(0, wag * 0.5, 0);
      return;
    }

    this.squashPivot.scale.set(1 + beatOsc * 0.06, 1 - beatOsc * 0.06, 1 + beatOsc * 0.04);
    this.bodyGroup.position.set(0, beatOsc * 0.06, 0);
    this.bodyGroup.rotation.set(0.06 * beatOsc, 0, 0);
    this.setHeadPosition(0, beatOsc * 0.03, 0);
    this.headGroup.rotation.set(-0.08 * beatOsc, 0, 0);
    this.frontLeftLeg.rotation.set(-0.28 * beatOsc, 0, 0);
    this.frontRightLeg.rotation.set(-0.28 * beatOsc, 0, 0);
    this.backLeftLeg.rotation.set(0.26 * beatOsc, 0, 0);
    this.backRightLeg.rotation.set(0.26 * beatOsc, 0, 0);
    this.setEarRotations(
      0.22 + beatOsc * 0.14,
      0,
      -0.24 - beatOsc * 0.18,
      0.22 + beatOsc * 0.14,
      0,
      0.24 + beatOsc * 0.18
    );
    const wag = Math.sin(p * Math.PI * 9) * 0.48;
    this.tailPivot.rotation.set(-0.18, wag, 0);
    this.tailTipPivot.rotation.set(0, wag * 0.5, 0);
  }

  private applyFacialExpression(mood: TotoroMood, animTime: number, isBarking = false): void {
    const isShocked = mood === 'panicked';
    const isNervous = mood === 'nervous';
    const broodingActive =
      this.currentSkin === 'nightswatch' && !isShocked && !this.starHaloGroup.visible;
    this.broodingFaceActive = broodingActive;

    const scleraScale = isShocked ? 1.36 : isNervous ? 1.20 : 1.0;
    const pupilScale = isShocked ? 0.48 : isNervous ? 0.68 : 1.0;

    this.leftEyeSclera.scale.set(0.95 * scleraScale, 1.24 * scleraScale, 0.62 * scleraScale);
    this.rightEyeSclera.scale.set(0.95 * scleraScale, 1.24 * scleraScale, 0.62 * scleraScale);
    this.leftPupilGroup.scale.setScalar(pupilScale);
    this.rightPupilGroup.scale.setScalar(pupilScale);
    if (isShocked) {
      for (const h of this.eyeHolders) {
        h.scale.set(1, 1, 1);
      }
    }

    if (broodingActive) {
      this.broodingBrowsGroup.visible = true;
      this.leftBrow.visible = false;
      this.rightBrow.visible = false;
      this.leftBlush.visible = false;
      this.rightBlush.visible = false;
      const showBark = isBarking;
      this.broodingMouthGroup.visible = !showBark;
      this.happyMouthGroup.visible = false;
      this.shockedMouthGroup.visible = showBark;
      if (showBark) {
        const barkPulse = 1.06 + Math.sin(animTime * 26) * 0.16;
        this.shockedMouthGroup.scale.set(1.12, barkPulse, 1.12);
      } else {
        this.shockedMouthGroup.scale.set(1, 1, 1);
      }
      this.surpriseBrowsGroup.visible = false;
      this.sweatDropsGroup.visible = false;
      return;
    }

    this.broodingBrowsGroup.visible = false;
    this.broodingMouthGroup.visible = false;
    this.leftBrow.visible = true;
    this.rightBrow.visible = true;

    const browLift = isShocked ? 0.045 : isNervous ? 0.025 : 0;
    this.leftBrow.position.y = 0.175 + browLift;
    this.rightBrow.position.y = 0.175 + browLift;

    const showOpenMouth = isShocked || isBarking;
    this.happyMouthGroup.visible = !showOpenMouth;
    this.shockedMouthGroup.visible = showOpenMouth;
    if (isBarking && !isShocked) {
      const barkPulse = 1.06 + Math.sin(animTime * 26) * 0.16;
      this.shockedMouthGroup.scale.set(1.12, barkPulse, 1.12);
    } else {
      this.shockedMouthGroup.scale.set(1, 1, 1);
    }

    this.leftBlush.visible = !isShocked && !isNervous;
    this.rightBlush.visible = !isShocked && !isNervous;

    if (!showOpenMouth) {
      const tongueBounce =
        mood === 'excited' ? Math.sin(animTime * 16) * 0.25 : Math.sin(animTime * 8) * 0.1;
      this.happyTongue.rotation.x = 0.85 + tongueBounce;
      this.happyTongue.scale.set(1.15, mood === 'excited' ? 1.26 : 1.0, 0.42);
    }

    this.surpriseBrowsGroup.visible = isShocked;
    this.sweatDropsGroup.visible = isShocked;
    if (isShocked) {
      this.surpriseBrowsGroup.position.y = 0.30 + Math.sin(animTime * 20) * 0.025;
      this.sweatDropsGroup.scale.setScalar(0.95 + Math.sin(animTime * 18) * 0.12);
    }
  }
}
