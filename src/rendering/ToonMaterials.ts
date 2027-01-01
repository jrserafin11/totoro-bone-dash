import * as THREE from 'three';
import type { BiomeId } from '../game/types';

export function markSharedGeometry<T extends THREE.BufferGeometry>(geo: T): T {
  geo.userData.shared = true;
  return geo;
}

export function markSharedMaterial<T extends THREE.Material>(mat: T): T {
  mat.userData.shared = true;
  return mat;
}

export function markSharedTexture<T extends THREE.Texture>(tex: T): T {
  tex.userData.shared = true;
  return tex;
}

export function isSharedResource(
  res: THREE.BufferGeometry | THREE.Material | THREE.Texture | null | undefined
): boolean {
  return Boolean(res?.userData?.shared);
}

let cachedGradientMap: THREE.DataTexture | null = null;
let textureMaxAnisotropy = 4;
const managedTextures = new Set<THREE.Texture>();

export function setTextureMaxAnisotropy(anisotropy: number): void {
  textureMaxAnisotropy = Math.max(1, anisotropy);
  for (const tex of managedTextures) {
    tex.anisotropy = textureMaxAnisotropy;
    tex.needsUpdate = true;
  }
}

function registerCrispTexture(tex: THREE.CanvasTexture): THREE.CanvasTexture {
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = textureMaxAnisotropy;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  markSharedTexture(tex);
  managedTextures.add(tex);
  return tex;
}

export function getToonGradientMap(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  const data = new Uint8Array([
    88, 88, 88, 255,
    152, 152, 152, 255,
    218, 218, 218, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  markSharedTexture(tex);
  cachedGradientMap = tex;
  return tex;
}

export const OUTLINE_MATERIAL = markSharedMaterial(
  new THREE.MeshBasicMaterial({
    color: 0x161221,
    side: THREE.BackSide,
  })
);

export interface ToonMaterialOptions {
  emissive?: number;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  map?: THREE.Texture;
}

const toonCache = new Map<string, THREE.MeshToonMaterial>();

export function getToonMaterial(
  color: number,
  options: ToonMaterialOptions = {}
): THREE.MeshToonMaterial {
  const key = [
    color,
    options.emissive ?? 0,
    options.emissiveIntensity ?? 0,
    options.transparent ? 1 : 0,
    options.opacity ?? 1,
    options.side ?? THREE.FrontSide,
    options.map ? options.map.uuid : 'none',
  ].join(':');

  const existing = toonCache.get(key);
  if (existing) return existing;

  const mat = markSharedMaterial(
    new THREE.MeshToonMaterial({
      color,
      gradientMap: getToonGradientMap(),
      emissive: options.emissive !== undefined ? new THREE.Color(options.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: options.emissiveIntensity ?? 0,
      transparent: options.transparent ?? false,
      opacity: options.opacity ?? 1,
      side: options.side ?? THREE.FrontSide,
      map: options.map ?? null,
    })
  );

  toonCache.set(key, mat);
  return mat;
}

const sharedGeometryCache = new Map<string, THREE.BufferGeometry>();

export function getSharedGeometry<T extends THREE.BufferGeometry>(
  key: string,
  factory: () => T
): T {
  const existing = sharedGeometryCache.get(key);
  if (existing) return existing as T;
  const geo = markSharedGeometry(factory());
  sharedGeometryCache.set(key, geo);
  return geo;
}

export interface SharedBasicMaterialOptions {
  color?: number;
  transparent?: boolean;
  opacity?: number;
  side?: THREE.Side;
  depthWrite?: boolean;
  visible?: boolean;
  fog?: boolean;
  map?: THREE.Texture | null;
}

const sharedBasicCache = new Map<string, THREE.MeshBasicMaterial>();

export function getSharedBasicMaterial(
  options: SharedBasicMaterialOptions = {}
): THREE.MeshBasicMaterial {
  const color = options.color ?? 0xffffff;
  const transparent = options.transparent ?? false;
  const opacity = options.opacity ?? 1;
  const side = options.side ?? THREE.FrontSide;
  const depthWrite = options.depthWrite ?? true;
  const visible = options.visible ?? true;
  const fog = options.fog ?? true;
  const map = options.map ?? null;

  const key = [
    color,
    transparent ? 1 : 0,
    opacity,
    side,
    depthWrite ? 1 : 0,
    visible ? 1 : 0,
    fog ? 1 : 0,
    map ? map.uuid : 'none',
  ].join(':');

  const existing = sharedBasicCache.get(key);
  if (existing) return existing;

  const mat = markSharedMaterial(
    new THREE.MeshBasicMaterial({
      color,
      transparent,
      opacity,
      side,
      depthWrite,
      visible,
      fog,
      map,
    })
  );
  sharedBasicCache.set(key, mat);
  return mat;
}

export function refreshManagedTextures(): void {
  if (cachedGradientMap) {
    cachedGradientMap.needsUpdate = true;
  }
  for (const tex of managedTextures) {
    tex.needsUpdate = true;
  }
  for (const mat of toonCache.values()) {
    mat.needsUpdate = true;
  }
  for (const mat of sharedBasicCache.values()) {
    mat.needsUpdate = true;
  }
}

export function getSharedCacheStats(): {
  geometries: number;
  toonMaterials: number;
  basicMaterials: number;
  textures: number;
} {
  return {
    geometries: sharedGeometryCache.size,
    toonMaterials: toonCache.size,
    basicMaterials: sharedBasicCache.size,
    textures: managedTextures.size,
  };
}

export function disposeObject3DResources(root: THREE.Object3D): {
  geometries: number;
  materials: number;
  textures: number;
} {
  const geosToDispose = new Set<THREE.BufferGeometry>();
  const matsToDispose = new Set<THREE.Material>();
  const texsToDispose = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (
      obj instanceof THREE.Mesh ||
      obj instanceof THREE.Line ||
      obj instanceof THREE.LineSegments ||
      obj instanceof THREE.Points
    ) {
      const geo = obj.geometry;
      if (geo instanceof THREE.BufferGeometry && !isSharedResource(geo)) {
        geosToDispose.add(geo);
      }
      const rawMat = obj.material;
      const matList = Array.isArray(rawMat) ? rawMat : [rawMat];
      for (const mat of matList) {
        if (mat instanceof THREE.Material && !isSharedResource(mat)) {
          matsToDispose.add(mat);
          const m = mat as THREE.MeshBasicMaterial | THREE.MeshToonMaterial;
          const texs = [
            m.map,
            m.alphaMap,
            (mat as THREE.MeshToonMaterial).emissiveMap,
          ];
          for (const tex of texs) {
            if (tex instanceof THREE.Texture && !isSharedResource(tex)) {
              texsToDispose.add(tex);
            }
          }
        }
      }
    }
  });

  for (const tex of texsToDispose) {
    tex.dispose();
  }
  for (const mat of matsToDispose) {
    mat.dispose();
  }
  for (const geo of geosToDispose) {
    geo.dispose();
  }

  return {
    geometries: geosToDispose.size,
    materials: matsToDispose.size,
    textures: texsToDispose.size,
  };
}

export function addCartoonOutline(
  mesh: THREE.Mesh,
  scale: number | [number, number, number] = 1.06
): THREE.Mesh {
  const outline = new THREE.Mesh(mesh.geometry, OUTLINE_MATERIAL);
  if (Array.isArray(scale)) {
    outline.scale.set(scale[0], scale[1], scale[2]);
  } else {
    outline.scale.setScalar(scale);
  }
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.userData.isOutline = true;
  mesh.add(outline);
  return outline;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context');
  }
  return [canvas, ctx];
}

let boardwalkTex: THREE.CanvasTexture | null = null;
export function createBoardwalkTexture(): THREE.CanvasTexture {
  if (boardwalkTex) return boardwalkTex;
  const [canvas, ctx] = makeCanvas(1024, 1024);

  // Rich sunlit honey wood planks
  ctx.fillStyle = '#e5a451';
  ctx.fillRect(0, 0, 1024, 1024);

  const plankHeight = 128;
  const colors = ['#ebad5b', '#df9b45', '#f1b86c', '#d9933c'];

  for (let row = 0; row < 8; row++) {
    const y = row * plankHeight;
    ctx.fillStyle = colors[row % colors.length];
    ctx.fillRect(0, y, 1024, plankHeight);

    // Crisp cartoon wood grain streaks
    ctx.strokeStyle = 'rgba(116, 62, 18, 0.25)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(64, y + 36);
    ctx.bezierCurveTo(280, y + 22, 460, y + 52, 740, y + 32);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(190, y + 88);
    ctx.bezierCurveTo(420, y + 70, 680, y + 102, 940, y + 84);
    ctx.stroke();

    // Top warm plank bevel highlight
    ctx.fillStyle = 'rgba(255, 246, 214, 0.40)';
    ctx.fillRect(0, y, 1024, 8);

    // Crisp dark ink plank seam
    ctx.fillStyle = '#3a2010';
    ctx.fillRect(0, y + plankHeight - 8, 1024, 8);

    // Staggered vertical plank divider + crisp nail heads
    const splitX = row % 2 === 0 ? 340 : 680;
    ctx.fillStyle = '#3a2010';
    ctx.fillRect(splitX, y, 7, plankHeight);

    const drawNail = (nx: number, ny: number) => {
      ctx.fillStyle = '#24150d';
      ctx.beginPath();
      ctx.arc(nx, ny, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 244, 210, 0.35)';
      ctx.beginPath();
      ctx.arc(nx - 2, ny - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    };
    drawNail(58, y + 32);
    drawNail(58, y + 92);
    drawNail(966, y + 32);
    drawNail(966, y + 92);
    drawNail(splitX - 24, y + 32);
    drawNail(splitX + 30, y + 92);
  }

  // Crisp 3-lane guide strips matching LANE_OFFSETS = [-2.1, 0, 2.1] inside TRACK_WIDTH = 7.2
  for (const lx of [340, 684]) {
    ctx.fillStyle = '#3a2010';
    ctx.fillRect(lx - 11, 0, 22, 1024);
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(lx - 6, 0, 12, 1024);
  }

  // Side boardwalk curb trim + ink line
  ctx.fillStyle = '#8e4e1c';
  ctx.fillRect(0, 0, 38, 1024);
  ctx.fillRect(986, 0, 38, 1024);
  ctx.fillStyle = '#1d1424';
  ctx.fillRect(38, 0, 8, 1024);
  ctx.fillRect(978, 0, 8, 1024);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  boardwalkTex = tex;
  return tex;
}

let grassTex: THREE.CanvasTexture | null = null;
export function createGrassTexture(): THREE.CanvasTexture {
  if (grassTex) return grassTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#53c743';
  ctx.fillRect(0, 0, 512, 512);

  // Mowed cartoon lawn stripes
  ctx.fillStyle = '#47b438';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillRect(0, 256, 512, 128);

  // Crisp grass tuft accents
  ctx.fillStyle = '#7de66a';
  for (let i = 0; i < 32; i++) {
    const gx = (i * 113 + 29) % 480;
    const gy = (i * 157 + 17) % 480;
    ctx.fillRect(gx, gy, 14, 6);
    ctx.fillRect(gx + 5, gy - 7, 6, 10);
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  grassTex = tex;
  return tex;
}

let crosswalkTex: THREE.CanvasTexture | null = null;
export function createCrosswalkTexture(): THREE.CanvasTexture {
  if (crosswalkTex) return crosswalkTex;
  const [canvas, ctx] = makeCanvas(512, 256);

  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(0, 0, 512, 256);

  // Bold diagonal cartoon warning stripes
  ctx.fillStyle = '#1e1b2e';
  for (let x = -256; x < 768; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 32, 0);
    ctx.lineTo(x - 64, 256);
    ctx.lineTo(x - 96, 256);
    ctx.closePath();
    ctx.fill();
  }

  // Thick comic outline frame
  ctx.strokeStyle = '#1e1b2e';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 242);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  crosswalkTex = tex;
  return tex;
}

const paintedTunnelTexCache = new Map<BiomeId, THREE.CanvasTexture>();
export function createPaintedTunnelWallTexture(stage: BiomeId): THREE.CanvasTexture {
  const existing = paintedTunnelTexCache.get(stage);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 320);
  const cx = 256;
  const archTop = 76;
  const archW = 196;

  if (stage === 'park') {
    // Warm sunlit park stone/brick garden wall with lush hedge top trim
    ctx.fillStyle = '#c89b6e';
    ctx.fillRect(0, 0, 512, 320);

    const bh = 32;
    const bw = 64;
    for (let row = 0; row < 10; row++) {
      const y = row * bh;
      const offset = row % 2 === 0 ? 0 : bw / 2;
      for (let col = -1; col < 9; col++) {
        const x = col * bw + offset;
        ctx.fillStyle =
          (row + col) % 3 === 0 ? '#b7895c' : (row + col) % 2 === 0 ? '#d6ab7d' : '#c49669';
        ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      }
    }
    ctx.strokeStyle = '#efe2cd';
    ctx.lineWidth = 3;
    for (let row = 0; row <= 10; row++) {
      ctx.beginPath();
      ctx.moveTo(0, row * bh);
      ctx.lineTo(512, row * bh);
      ctx.stroke();
    }

    // Lush cartoon hedge garland along top edge of park wall
    ctx.fillStyle = '#2d6a3e';
    ctx.fillRect(0, 0, 512, 34);
    for (let x = 20; x <= 510; x += 48) {
      ctx.fillStyle = x % 96 === 20 ? '#40914f' : '#4fa85b';
      ctx.beginPath();
      ctx.arc(x, 34, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#183620';
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    // Arch border in warm cream park stone
    ctx.fillStyle = '#1c2420';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2 + 18, Math.PI, 0);
    ctx.lineTo(cx + archW / 2 + 18, 320);
    ctx.lineTo(cx - archW / 2 - 18, 320);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ded4be';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2 + 10, Math.PI, 0);
    ctx.lineTo(cx + archW / 2 + 10, 320);
    ctx.lineTo(cx - archW / 2 - 10, 320);
    ctx.closePath();
    ctx.fill();

    // Pitch-black painted tunnel void
    ctx.fillStyle = '#111618';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2, Math.PI, 0);
    ctx.lineTo(cx + archW / 2, 320);
    ctx.lineTo(cx - archW / 2, 320);
    ctx.closePath();
    ctx.fill();

    // Painted gray park sidewalk with subtle paving joints
    ctx.fillStyle = '#9aa1ad';
    ctx.beginPath();
    ctx.moveTo(cx - 72, 320);
    ctx.lineTo(cx - 10, 210);
    ctx.lineTo(cx + 10, 210);
    ctx.lineTo(cx + 72, 320);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#6c7380';
    ctx.lineWidth = 2.5;
    for (let i = 1; i <= 4; i++) {
      const t = i / 5;
      const y = 210 + t * 110;
      const hw = 10 + t * 62;
      ctx.beginPath();
      ctx.moveTo(cx - hw, y);
      ctx.lineTo(cx + hw, y);
      ctx.stroke();
    }
    ctx.strokeStyle = '#f8f5ec';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(cx, 315);
    ctx.lineTo(cx, 214);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (stage === 'alley') {
    // Dark midnight-alley brick wall
    ctx.fillStyle = '#3d344c';
    ctx.fillRect(0, 0, 512, 320);

    const bh = 32;
    const bw = 64;
    for (let row = 0; row < 10; row++) {
      const y = row * bh;
      const offset = row % 2 === 0 ? 0 : bw / 2;
      for (let col = -1; col < 9; col++) {
        const x = col * bw + offset;
        ctx.fillStyle =
          (row + col) % 3 === 0 ? '#31293e' : (row + col) % 2 === 0 ? '#4a3f5c' : '#3d344c';
        ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      }
    }
    ctx.strokeStyle = '#241e2e';
    ctx.lineWidth = 3;
    for (let row = 0; row <= 10; row++) {
      ctx.beginPath();
      ctx.moveTo(0, row * bh);
      ctx.lineTo(512, row * bh);
      ctx.stroke();
    }

    // Arch border in cool moonlit slate stone
    ctx.fillStyle = '#120f1c';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2 + 18, Math.PI, 0);
    ctx.lineTo(cx + archW / 2 + 18, 320);
    ctx.lineTo(cx - archW / 2 - 18, 320);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#6f748f';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2 + 10, Math.PI, 0);
    ctx.lineTo(cx + archW / 2 + 10, 320);
    ctx.lineTo(cx - archW / 2 - 10, 320);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0d0b17';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2, Math.PI, 0);
    ctx.lineTo(cx + archW / 2, 320);
    ctx.lineTo(cx - archW / 2, 320);
    ctx.closePath();
    ctx.fill();

    // Moonlit blue-grey cobblestone alley road + cream dashes
    ctx.fillStyle = '#4e5970';
    ctx.beginPath();
    ctx.moveTo(cx - 72, 320);
    ctx.lineTo(cx - 10, 210);
    ctx.lineTo(cx + 10, 210);
    ctx.lineTo(cx + 72, 320);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#333b4d';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 5; i++) {
      const t = i / 6;
      const y = 210 + t * 110;
      const hw = 10 + t * 62;
      ctx.beginPath();
      ctx.moveTo(cx - hw, y);
      ctx.lineTo(cx + hw, y);
      ctx.stroke();
    }

    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(cx, 315);
    ctx.lineTo(cx, 214);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (stage === 'alps') {
    // Frosted alpine snow-capped rock & timber wall
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 512, 320);

    const bh = 40;
    const bw = 64;
    for (let row = 0; row < 8; row++) {
      const y = row * bh;
      const offset = row % 2 === 0 ? 0 : bw / 2;
      for (let col = -1; col < 9; col++) {
        const x = col * bw + offset;
        ctx.fillStyle =
          (row + col) % 3 === 0 ? '#526277' : (row + col) % 2 === 0 ? '#74859d' : '#64748b';
        ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      }
    }

    // Thick snowy cap drifting across top of wall
    ctx.fillStyle = '#eef6fd';
    ctx.fillRect(0, 0, 512, 34);
    for (let x = 18; x <= 512; x += 56) {
      ctx.beginPath();
      ctx.arc(x, 34, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(0, 0, 512, 10);

    // Timber alpine side trim posts
    ctx.fillStyle = '#7c4a21';
    ctx.fillRect(10, 26, 26, 294);
    ctx.fillRect(476, 26, 26, 294);
    ctx.strokeStyle = '#182235';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 26, 26, 294);
    ctx.strokeRect(476, 26, 26, 294);

    // Arch border in frosted glacier blue + snow crest
    ctx.fillStyle = '#182235';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2 + 18, Math.PI, 0);
    ctx.lineTo(cx + archW / 2 + 18, 320);
    ctx.lineTo(cx - archW / 2 - 18, 320);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#bae6fd';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2 + 10, Math.PI, 0);
    ctx.lineTo(cx + archW / 2 + 10, 320);
    ctx.lineTo(cx - archW / 2 - 10, 320);
    ctx.closePath();
    ctx.fill();

    // Dark icy painted tunnel void
    ctx.fillStyle = '#0f1b2e';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2, Math.PI, 0);
    ctx.lineTo(cx + archW / 2, 320);
    ctx.lineTo(cx - archW / 2, 320);
    ctx.closePath();
    ctx.fill();

    // Painted bright snowy ski-trail with golden slalom lane lines
    ctx.fillStyle = '#e4eef8';
    ctx.beginPath();
    ctx.moveTo(cx - 72, 320);
    ctx.lineTo(cx - 10, 210);
    ctx.lineTo(cx + 10, 210);
    ctx.lineTo(cx + 72, 320);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(cx, 315);
    ctx.lineTo(cx, 214);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // 'canyon': classic Looney Tunes red-sandstone desert cliff wall & asphalt tunnel
    ctx.fillStyle = '#d9483b';
    ctx.fillRect(0, 0, 512, 320);

    const bh = 32;
    const bw = 64;
    for (let row = 0; row < 10; row++) {
      const y = row * bh;
      const offset = row % 2 === 0 ? 0 : bw / 2;
      for (let col = -1; col < 9; col++) {
        const x = col * bw + offset;
        ctx.fillStyle =
          (row + col) % 3 === 0 ? '#c83e31' : (row + col) % 2 === 0 ? '#e35648' : '#d44638';
        ctx.fillRect(x + 3, y + 3, bw - 6, bh - 6);
      }
    }

    ctx.strokeStyle = '#f3d8c7';
    ctx.lineWidth = 3;
    for (let row = 0; row <= 10; row++) {
      ctx.beginPath();
      ctx.moveTo(0, row * bh);
      ctx.lineTo(512, row * bh);
      ctx.stroke();
    }

    ctx.fillStyle = '#252136';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2 + 18, Math.PI, 0);
    ctx.lineTo(cx + archW / 2 + 18, 320);
    ctx.lineTo(cx - archW / 2 - 18, 320);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#736d86';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2 + 10, Math.PI, 0);
    ctx.lineTo(cx + archW / 2 + 10, 320);
    ctx.lineTo(cx - archW / 2 - 10, 320);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#120f1c';
    ctx.beginPath();
    ctx.arc(cx, archTop + archW / 2, archW / 2, Math.PI, 0);
    ctx.lineTo(cx + archW / 2, 320);
    ctx.lineTo(cx - archW / 2, 320);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#504b63';
    ctx.beginPath();
    ctx.moveTo(cx - 72, 320);
    ctx.lineTo(cx - 10, 210);
    ctx.lineTo(cx + 10, 210);
    ctx.lineTo(cx + 72, 320);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ffd43b';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.moveTo(cx, 315);
    ctx.lineTo(cx, 214);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Wall ink border
  ctx.strokeStyle = '#1a1626';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 310);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  paintedTunnelTexCache.set(stage, tex);
  return tex;
}

export function createPaintedTunnelTexture(): THREE.CanvasTexture {
  return createPaintedTunnelWallTexture('canyon');
}

let acmeCrateTex: THREE.CanvasTexture | null = null;
export function createAcmeCrateTexture(): THREE.CanvasTexture {
  if (acmeCrateTex) return acmeCrateTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Warm timber base
  ctx.fillStyle = '#d99342';
  ctx.fillRect(0, 0, 512, 512);

  // Plank horizontal lines
  ctx.fillStyle = '#b46f27';
  for (let y = 84; y < 512; y += 88) {
    ctx.fillRect(40, y, 432, 8);
  }

  // Diagonal cross brace
  ctx.strokeStyle = '#c47b2e';
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.moveTo(52, 52);
  ctx.lineTo(460, 460);
  ctx.stroke();

  // Outer frame
  ctx.strokeStyle = '#f2b866';
  ctx.lineWidth = 52;
  ctx.strokeRect(26, 26, 460, 460);

  // Cartoon ink outline
  ctx.strokeStyle = '#161221';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, 496, 496);
  ctx.strokeRect(52, 52, 408, 408);

  // Bold ACME stencil banner
  ctx.fillStyle = '#161221';
  ctx.fillRect(84, 184, 344, 144);
  ctx.fillStyle = '#ffef9f';
  ctx.font = '900 96px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ACME', 256, 260);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  acmeCrateTex = tex;
  return tex;
}

let netTex: THREE.CanvasTexture | null = null;
export function createNetTexture(): THREE.CanvasTexture {
  if (netTex) return netTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Completely transparent interior cells so Totoro's shocked face & body stay crystal clear inside
  ctx.clearRect(0, 0, 512, 512);

  const drawGrid = (color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    const step = 102.4;
    for (let i = -512; i <= 1024; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 512, 512);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, 512);
      ctx.lineTo(i + 512, 0);
      ctx.stroke();
    }
  };

  // Thin crisp ink-bordered twine strands
  drawGrid('rgba(22, 18, 33, 0.48)', 5);
  drawGrid('rgba(255, 255, 255, 0.94)', 2.8);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  netTex = tex;
  return tex;
}

let tennisBallTex: THREE.CanvasTexture | null = null;
export function createTennisBallTexture(): THREE.CanvasTexture {
  if (tennisBallTex) return tennisBallTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#d9ff2b';
  ctx.fillRect(0, 0, 512, 512);

  // Classic curved white tennis ball seams
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 36;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.arc(0, 256, 176, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(512, 256, 176, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();

  // Crisp ink accent next to seam
  ctx.strokeStyle = '#161221';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 256, 156, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(512, 256, 156, Math.PI * 0.55, Math.PI * 1.45);
  ctx.stroke();

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tennisBallTex = tex;
  return tex;
}

const arrowTexCache = new Map<string, THREE.CanvasTexture>();
export function createSignArrowTexture(kind: 'left' | 'right' | 'tee'): THREE.CanvasTexture {
  const existing = arrowTexCache.get(kind);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#161221';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 490, 234);

  const drawArrow = (x: number, y: number, dir: -1 | 1, scale = 1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(dir * scale, scale);
    ctx.fillStyle = '#e63946';
    ctx.strokeStyle = '#161221';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(-96, -28);
    ctx.lineTo(24, -28);
    ctx.lineTo(24, -68);
    ctx.lineTo(108, 0);
    ctx.lineTo(24, 68);
    ctx.lineTo(24, 28);
    ctx.lineTo(-96, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  if (kind === 'left') {
    drawArrow(256, 128, -1, 1.35);
  } else if (kind === 'right') {
    drawArrow(256, 128, 1, 1.35);
  } else {
    drawArrow(144, 128, -1, 0.92);
    drawArrow(368, 128, 1, 0.92);
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  arrowTexCache.set(kind, tex);
  return tex;
}

let totoroBlackFurTex: THREE.CanvasTexture | null = null;
export function createTotoroBlackFurTexture(): THREE.CanvasTexture {
  if (totoroBlackFurTex) return totoroBlackFurTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Rich vintage charcoal-black base
  ctx.fillStyle = '#1d1a26';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle velvety fur sheen matching reference art without harsh banding on curved UVs
  for (let i = 0; i < 120; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    const len = 24 + (i % 5) * 10;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(46, 44, 62, 0.14)' : 'rgba(14, 12, 20, 0.15)';
    ctx.lineWidth = 2 + (i % 2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + ((i % 2 === 0 ? 1 : -1) * 4), x + len, y + 2);
    ctx.stroke();
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  totoroBlackFurTex = tex;
  return tex;
}

let totoroTanFurTex: THREE.CanvasTexture | null = null;
export function createTotoroTanFurTexture(): THREE.CanvasTexture {
  if (totoroTanFurTex) return totoroTanFurTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Warm golden-caramel fur base
  ctx.fillStyle = '#de8d3c';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 140; i++) {
    const x = (i * 89) % 512;
    const y = (i * 127) % 512;
    const len = 24 + (i % 4) * 12;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(242, 168, 86, 0.35)' : 'rgba(182, 102, 34, 0.28)';
    ctx.lineWidth = 3 + (i % 2);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y + 4, x + len, y + 2);
    ctx.stroke();
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  totoroTanFurTex = tex;
  return tex;
}

let desertRoadTex: THREE.CanvasTexture | null = null;
export function createDesertRoadTexture(): THREE.CanvasTexture {
  if (desertRoadTex) return desertRoadTex;
  const [canvas, ctx] = makeCanvas(1024, 1024);

  // Classic Chuck Jones dark slate Road Runner desert asphalt
  ctx.fillStyle = '#364047';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle asphalt painterly streaks
  for (let i = 0; i < 90; i++) {
    const x = 60 + ((i * 149) % 880);
    const y = (i * 97) % 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(72, 84, 92, 0.28)' : 'rgba(30, 36, 40, 0.28)';
    ctx.fillRect(x, y, 16, 42);
  }

  // Sunlit golden-ochre desert road shoulders
  ctx.fillStyle = '#e7a94e';
  ctx.fillRect(0, 0, 56, 1024);
  ctx.fillRect(968, 0, 56, 1024);

  // Crisp ink road-edge lines
  ctx.fillStyle = '#161221';
  ctx.fillRect(54, 0, 10, 1024);
  ctx.fillRect(960, 0, 10, 1024);

  // Warm yellow highway edge accent inside curb
  ctx.fillStyle = '#ffd43b';
  ctx.fillRect(84, 0, 10, 1024);
  ctx.fillRect(930, 0, 10, 1024);

  // Bold Road Runner dashed lane dividers
  ctx.fillStyle = '#ffd43b';
  for (const laneX of [340, 684]) {
    for (let y = 32; y < 1024; y += 170) {
      ctx.fillRect(laneX - 9, y, 18, 96);
    }
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  desertRoadTex = tex;
  return tex;
}

let desertSandTex: THREE.CanvasTexture | null = null;
export function createDesertSandTexture(): THREE.CanvasTexture {
  if (desertSandTex) return desertSandTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Sunlit golden-ochre desert plain matching image_2.png & image_3.png
  ctx.fillStyle = '#eeb85f';
  ctx.fillRect(0, 0, 512, 512);

  // Painterly sand dune bands
  ctx.fillStyle = '#e4a649';
  ctx.fillRect(0, 0, 512, 118);
  ctx.fillRect(0, 260, 512, 104);

  ctx.strokeStyle = 'rgba(186, 104, 34, 0.25)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let y = 52; y < 512; y += 110) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y - 22, 340, y + 22, 512, y);
    ctx.stroke();
  }

  // Scattered terracotta desert pebbles
  for (let i = 0; i < 26; i++) {
    const px = (i * 117 + 31) % 484;
    const py = (i * 163 + 19) % 484;
    ctx.fillStyle = i % 2 === 0 ? '#bd4c28' : '#8d4324';
    ctx.beginPath();
    ctx.ellipse(px, py, 9 + (i % 4) * 3, 5 + (i % 3) * 2, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  desertSandTex = tex;
  return tex;
}

let mesaRockTex: THREE.CanvasTexture | null = null;
export function createMesaRockTexture(): THREE.CanvasTexture {
  if (mesaRockTex) return mesaRockTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Iconic Chuck Jones crimson-terracotta sandstone
  ctx.fillStyle = '#cc4121';
  ctx.fillRect(0, 0, 512, 512);

  // Horizontal sedimentary rock strata
  const strataColors = ['#b6341a', '#da512b', '#c23a1e', '#e36136'];
  for (let row = 0; row < 8; row++) {
    ctx.fillStyle = strataColors[row % strataColors.length];
    ctx.fillRect(0, row * 64, 512, 34);
  }

  // Bold hand-inked vertical cliff fissures & cracks
  ctx.strokeStyle = '#1b1118';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (let col = 0; col < 6; col++) {
    const x = 44 + col * 84;
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x + (col % 2 === 0 ? 12 : -10), 180);
    ctx.lineTo(x + (col % 2 === 0 ? -8 : 14), 360);
    ctx.lineTo(x + 4, 496);
    ctx.stroke();
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  mesaRockTex = tex;
  return tex;
}

const skyDomeTexCache = new Map<BiomeId, THREE.CanvasTexture>();
export function createSkyDomeTexture(biome: BiomeId): THREE.CanvasTexture {
  const existing = skyDomeTexCache.get(biome);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(1024, 512);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, 290);

  if (biome === 'park') {
    skyGrad.addColorStop(0, '#369ee6');
    skyGrad.addColorStop(0.55, '#86d6ff');
    skyGrad.addColorStop(1, '#fff3cf');
  } else if (biome === 'alley') {
    // High-contrast twilight cartoon sky so black-coat Totoro (#1f1f24) pops sharply
    skyGrad.addColorStop(0, '#1d2a57');
    skyGrad.addColorStop(0.54, '#2e326a');
    skyGrad.addColorStop(1, '#4e4688');
  } else if (biome === 'alps') {
    // Crisp sunlit alpine winter sky (#8ed4ff -> #d9f2ff)
    skyGrad.addColorStop(0, '#58b4f0');
    skyGrad.addColorStop(0.52, '#8ed4ff');
    skyGrad.addColorStop(1, '#d9f2ff');
  } else {
    // Classic turquoise-cerulean -> aqua -> warm apricot desert horizon (image_2 & image_3)
    skyGrad.addColorStop(0, '#1986b3');
    skyGrad.addColorStop(0.52, '#7fd0dc');
    skyGrad.addColorStop(1, '#f8deb0');
  }

  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, 1024, 290);

  // Lower hemisphere tint below horizon
  ctx.fillStyle =
    biome === 'park'
      ? '#6bc95a'
      : biome === 'alley'
        ? '#2c3158'
        : biome === 'alps'
          ? '#9ecae8'
          : '#eeb85f';
  ctx.fillRect(0, 286, 1024, 226);

  if (biome === 'alley') {
    // Twinkling cartoon starfield
    const stars: [number, number, number][] = [
      [54, 42, 2.2], [118, 76, 1.8], [186, 36, 2.6], [332, 48, 2.0], [392, 92, 1.7],
      [446, 34, 2.4], [520, 68, 2.1], [588, 40, 1.8], [648, 86, 2.3], [712, 30, 2.0],
      [784, 72, 2.5], [848, 42, 1.7], [912, 64, 2.2], [974, 38, 2.0], [82, 128, 1.6],
      [492, 118, 1.5], [682, 126, 1.9], [940, 122, 1.6],
    ];
    for (const [sx, sy, sr] of stars) {
      ctx.fillStyle = sr >= 2.2 ? '#fff6b8' : '#e0e7ff';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Glowing big full cartoon moon + concentric halo
    const moonX = 260;
    const moonY = 128;
    const moonHalo = ctx.createRadialGradient(moonX, moonY, 18, moonX, moonY, 118);
    moonHalo.addColorStop(0, 'rgba(255, 250, 220, 0.92)');
    moonHalo.addColorStop(0.32, 'rgba(202, 216, 255, 0.42)');
    moonHalo.addColorStop(1, 'rgba(130, 150, 230, 0)');
    ctx.fillStyle = moonHalo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 118, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Subtle cartoon moon craters
    ctx.fillStyle = 'rgba(196, 190, 158, 0.42)';
    ctx.beginPath();
    ctx.arc(moonX - 11, moonY - 7, 7, 0, Math.PI * 2);
    ctx.arc(moonX + 12, moonY + 6, 9, 0, Math.PI * 2);
    ctx.arc(moonX + 4, moonY - 16, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Glowing Looney Tunes sun disc + soft concentric halo
    const sunX = 250;
    const sunY = 142;
    const sunHalo = ctx.createRadialGradient(sunX, sunY, 14, sunX, sunY, 96);
    sunHalo.addColorStop(0, 'rgba(255, 250, 214, 0.96)');
    sunHalo.addColorStop(0.32, 'rgba(255, 240, 166, 0.45)');
    sunHalo.addColorStop(1, 'rgba(255, 240, 166, 0)');
    ctx.fillStyle = sunHalo;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 96, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff9d6';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sculpted painterly Chuck Jones cumulus clouds above the horizon
  const drawCloud = (cx: number, cy: number, scale: number, tint: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = tint;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.arc(36, 8, 28, 0, Math.PI * 2);
    ctx.arc(-34, 10, 26, 0, Math.PI * 2);
    ctx.arc(18, -22, 24, 0, Math.PI * 2);
    ctx.fillRect(-52, 8, 108, 28);
    ctx.fill();
    ctx.restore();
  };

  const cloudTint =
    biome === 'alley'
      ? 'rgba(138, 148, 206, 0.52)'
      : biome === 'alps'
        ? 'rgba(255, 255, 255, 0.92)'
        : 'rgba(255, 252, 242, 0.84)';
  drawCloud(420, 178, 1.15, cloudTint);
  drawCloud(760, 164, 1.35, cloudTint);
  drawCloud(96, 198, 0.95, cloudTint);
  drawCloud(960, 196, 0.95, cloudTint);

  // Hazy distant blue-lavender horizon mesas & buttes in Red Rock Canyon!
  if (biome === 'canyon') {
    ctx.fillStyle = '#8b99b8';
    const mesas: [number, number, number][] = [
      [80, 74, 34],
      [280, 56, 26],
      [480, 92, 42],
      [690, 62, 28],
      [870, 84, 38],
    ];
    for (const [mx, mw, mh] of mesas) {
      ctx.beginPath();
      ctx.moveTo(mx - mw, 268);
      ctx.lineTo(mx - mw * 0.55, 268 - mh);
      ctx.lineTo(mx + mw * 0.55, 268 - mh);
      ctx.lineTo(mx + mw, 268);
      ctx.closePath();
      ctx.fill();
    }
  } else if (biome === 'alps') {
    // Crisp cartoon ring of snow-capped jagged alpine mountain peaks around the horizon
    const peaks: [number, number, number][] = [
      [48, 92, 96],
      [152, 74, 72],
      [246, 110, 118],
      [360, 84, 82],
      [462, 118, 128],
      [584, 88, 90],
      [682, 114, 122],
      [796, 82, 86],
      [898, 108, 112],
      [992, 88, 92],
    ];
    for (const [px, pw, ph] of peaks) {
      const baseY = 288;
      const topY = baseY - ph;
      // Left lit rock slope + right cool-blue shaded slope
      ctx.fillStyle = '#6d8db8';
      ctx.beginPath();
      ctx.moveTo(px - pw, baseY);
      ctx.lineTo(px, topY);
      ctx.lineTo(px, baseY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#516f99';
      ctx.beginPath();
      ctx.moveTo(px, topY);
      ctx.lineTo(px + pw, baseY);
      ctx.lineTo(px, baseY);
      ctx.closePath();
      ctx.fill();

      // Jagged snow cap
      const capY = topY + ph * 0.42;
      const capW = pw * 0.42;
      ctx.fillStyle = '#f8fcff';
      ctx.beginPath();
      ctx.moveTo(px, topY);
      ctx.lineTo(px - capW, capY);
      ctx.lineTo(px - capW * 0.35, capY - 8);
      ctx.lineTo(px, capY + 6);
      ctx.lineTo(px + capW * 0.38, capY - 10);
      ctx.lineTo(px + capW, capY);
      ctx.closePath();
      ctx.fill();
    }
  } else if (biome === 'alley') {
    // Distant cartoon city skyline silhouettes with tiny warm golden windows
    const buildings: [number, number, number][] = [
      [12, 54, 72], [68, 42, 98], [116, 62, 60], [184, 48, 86],
      [246, 56, 52], [312, 46, 92], [368, 66, 70], [442, 50, 108],
      [502, 58, 64], [568, 46, 84], [622, 64, 58], [696, 52, 102],
      [756, 60, 66], [824, 48, 88], [880, 56, 56], [944, 68, 78],
    ];
    for (const [bx, bw, bh] of buildings) {
      ctx.fillStyle = '#252852';
      ctx.fillRect(bx, 286 - bh, bw, bh + 4);
      ctx.fillStyle = '#363b72';
      ctx.fillRect(bx, 286 - bh, bw, 4);
      for (let wy = 286 - bh + 12; wy < 276; wy += 16) {
        for (let wx = bx + 8; wx < bx + bw - 10; wx += 14) {
          if ((wx * 7 + wy * 13) % 5 === 0) {
            ctx.fillStyle = '#ffd166';
            ctx.fillRect(wx, wy, 7, 9);
          }
        }
      }
    }
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  skyDomeTexCache.set(biome, tex);
  return tex;
}

let anvilTargetTex: THREE.CanvasTexture | null = null;
export function createAnvilTargetTexture(): THREE.CanvasTexture {
  if (anvilTargetTex) return anvilTargetTex;
  const [canvas, ctx] = makeCanvas(256, 256);

  ctx.clearRect(0, 0, 256, 256);

  // Outer bold dark ink circle
  ctx.beginPath();
  ctx.arc(128, 128, 116, 0, Math.PI * 2);
  ctx.fillStyle = '#161221';
  ctx.fill();

  // Bright cartoon danger red ring
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.fillStyle = '#ff3b30';
  ctx.fill();

  // Inner hazard yellow ring
  ctx.beginPath();
  ctx.arc(128, 128, 76, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd43b';
  ctx.fill();

  // Dark bullseye ring
  ctx.beginPath();
  ctx.arc(128, 128, 42, 0, Math.PI * 2);
  ctx.fillStyle = '#161221';
  ctx.fill();

  // Red bullseye dot
  ctx.beginPath();
  ctx.arc(128, 128, 30, 0, Math.PI * 2);
  ctx.fillStyle = '#ff3b30';
  ctx.fill();

  // Crosshair ticks
  ctx.strokeStyle = '#161221';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, 6);
  ctx.lineTo(128, 44);
  ctx.moveTo(128, 212);
  ctx.lineTo(128, 250);
  ctx.moveTo(6, 128);
  ctx.lineTo(44, 128);
  ctx.moveTo(212, 128);
  ctx.lineTo(250, 128);
  ctx.stroke();

  // Crisp cartoon exclamation point in center
  ctx.fillStyle = '#fff9db';
  ctx.font = '900 44px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 128, 130);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  anvilTargetTex = tex;
  return tex;
}

let anvilLabelTex: THREE.CanvasTexture | null = null;
export function createAnvilLabelTexture(): THREE.CanvasTexture {
  if (anvilLabelTex) return anvilLabelTex;
  const [canvas, ctx] = makeCanvas(256, 128);

  // Forged dark iron base
  ctx.fillStyle = '#252734';
  ctx.fillRect(0, 0, 256, 128);

  // Beveled metallic highlight & rivets
  ctx.fillStyle = '#3a3f54';
  ctx.fillRect(8, 8, 240, 18);
  ctx.fillStyle = '#161822';
  ctx.fillRect(0, 108, 256, 20);

  for (const [rx, ry] of [
    [22, 24],
    [234, 24],
    [22, 102],
    [234, 102],
  ]) {
    ctx.beginPath();
    ctx.arc(rx, ry, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#74809e';
    ctx.fill();
  }

  // Bold white ACME stencil
  ctx.fillStyle = '#f8f9fa';
  ctx.strokeStyle = '#12131b';
  ctx.lineWidth = 6;
  ctx.font = '900 54px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('ACME', 128, 68);
  ctx.fillText('ACME', 128, 68);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  anvilLabelTex = tex;
  return tex;
}

let sidewalkTex: THREE.CanvasTexture | null = null;
export function createSidewalkTexture(): THREE.CanvasTexture {
  if (sidewalkTex) return sidewalkTex;
  const [canvas, ctx] = makeCanvas(1024, 1024);

  const slabColors = ['#ebe3d3', '#e1d8c6', '#eee7d8', '#ddd4c1'];
  const slabH = 256;
  for (let row = 0; row < 4; row++) {
    const y = row * slabH;
    ctx.fillStyle = slabColors[row % slabColors.length];
    ctx.fillRect(0, y, 1024, slabH);

    // Subtle concrete speckles
    for (let i = 0; i < 42; i++) {
      const px = 64 + ((i * 157 + row * 71) % 896);
      const py = y + 18 + ((i * 97 + row * 43) % (slabH - 36));
      ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 120, 105, 0.22)' : 'rgba(255, 252, 244, 0.35)';
      ctx.fillRect(px, py, 7, 7);
    }

    // Highlight lip + dark cartoon ink slab expansion seam
    ctx.fillStyle = 'rgba(255, 253, 246, 0.55)';
    ctx.fillRect(0, y, 1024, 8);
    ctx.fillStyle = '#3c3547';
    ctx.fillRect(0, y + slabH - 7, 1024, 7);

    // Staggered vertical sidewalk seam
    const splitX = row % 2 === 0 ? 340 : 684;
    ctx.fillStyle = '#4b4453';
    ctx.fillRect(splitX - 3, y, 6, slabH);
  }

  // Soft subtle lane guide dashes
  ctx.fillStyle = 'rgba(104, 92, 82, 0.24)';
  for (const laneX of [340, 684]) {
    for (let y = 38; y < 1024; y += 160) {
      ctx.fillRect(laneX - 6, y, 12, 82);
    }
  }

  // Raised concrete stone curbs on edges + ink trim
  ctx.fillStyle = '#c8c0b0';
  ctx.fillRect(0, 0, 50, 1024);
  ctx.fillRect(974, 0, 50, 1024);
  ctx.fillStyle = '#1d1424';
  ctx.fillRect(48, 0, 8, 1024);
  ctx.fillRect(968, 0, 8, 1024);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  sidewalkTex = tex;
  return tex;
}

let grassLawnDeckTex: THREE.CanvasTexture | null = null;
export function createGrassLawnDeckTexture(): THREE.CanvasTexture {
  if (grassLawnDeckTex) return grassLawnDeckTex;
  const [canvas, ctx] = makeCanvas(1024, 1024);

  // Playable 3-lane mowed grass lawn: TRACK_WIDTH = 7.2 maps x in [-3.6, 3.6] -> [0, 1024]
  // Left lane [-3.15, -1.05] -> [64, 363], Center [-1.05, 1.05] -> [363, 661], Right [1.05, 3.15] -> [661, 960]
  ctx.fillStyle = '#67d44b';
  ctx.fillRect(64, 0, 299, 1024);
  ctx.fillRect(661, 0, 299, 1024);

  ctx.fillStyle = '#48b838';
  ctx.fillRect(363, 0, 298, 1024);

  // Alternating horizontal mow-sheen bands for crisp forward speed perception
  for (const bandY of [0, 512]) {
    ctx.fillStyle = '#5fca44';
    ctx.fillRect(64, bandY, 299, 256);
    ctx.fillRect(661, bandY, 299, 256);

    ctx.fillStyle = '#41ad32';
    ctx.fillRect(363, bandY, 298, 256);
  }

  // Subtle mowed-seam dividers + pale clover guide dashes aligned cleanly with lane borders
  for (const seamX of [363, 661]) {
    ctx.fillStyle = '#2f8d24';
    ctx.fillRect(seamX - 2, 0, 4, 1024);

    ctx.fillStyle = 'rgba(218, 255, 178, 0.52)';
    for (let y = 26; y < 1024; y += 128) {
      ctx.fillRect(seamX - 3, y, 6, 46);
    }
  }

  // Crisp comic grass V-tufts & tiny wildflowers strictly along the outer garden edges
  for (let i = 0; i < 16; i++) {
    const isLeft = i % 2 === 0;
    const baseX = isLeft ? 78 + (i % 4) * 9 : 946 - (i % 4) * 9;
    const ty = 28 + i * 64;

    ctx.strokeStyle = i % 4 === 0 ? '#2f8d24' : '#8ce96a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(baseX - 7, ty + 6);
    ctx.lineTo(baseX - 2, ty - 7);
    ctx.moveTo(baseX + 1, ty + 7);
    ctx.lineTo(baseX + 6, ty - 6);
    ctx.stroke();
  }

  const flowerColors = ['#fff9db', '#ff85a1', '#ffd43b', '#a5f3fc'];
  for (let i = 0; i < 12; i++) {
    const sideX = i % 2 === 0 ? 92 + (i % 3) * 8 : 932 - (i % 3) * 8;
    const fy = 44 + i * 84;
    ctx.fillStyle = '#1d1424';
    ctx.beginPath();
    ctx.arc(sideX, fy, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath();
    ctx.arc(sideX, fy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff922b';
    ctx.beginPath();
    ctx.arc(sideX, fy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Warm stone garden border edging on left [0, 64] & right [960, 1024] + dark ink lines
  ctx.fillStyle = '#d8c29d';
  ctx.fillRect(0, 0, 64, 1024);
  ctx.fillRect(960, 0, 64, 1024);

  ctx.fillStyle = '#cbb085';
  for (let y = 0; y < 1024; y += 256) {
    ctx.fillRect(0, y, 64, 128);
    ctx.fillRect(960, y + 128, 64, 128);
  }

  ctx.fillStyle = '#bfa378';
  for (let y = 0; y < 1024; y += 128) {
    ctx.fillRect(0, y, 64, 5);
    ctx.fillRect(960, y, 64, 5);
  }

  ctx.fillStyle = '#1d1424';
  ctx.fillRect(58, 0, 7, 1024);
  ctx.fillRect(959, 0, 7, 1024);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  grassLawnDeckTex = tex;
  return tex;
}

let fitnessTrackTex: THREE.CanvasTexture | null = null;
export function createFitnessTrackTexture(): THREE.CanvasTexture {
  if (fitnessTrackTex) return fitnessTrackTex;
  const [canvas, ctx] = makeCanvas(1024, 1024);

  // Vibrant terracotta-coral rubberized athletic track surface
  ctx.fillStyle = '#d96a41';
  ctx.fillRect(0, 0, 1024, 1024);
  ctx.fillStyle = '#e3754a';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.fillRect(0, 512, 1024, 256);

  // Subtle rubber granule speckles
  for (let i = 0; i < 120; i++) {
    const px = 62 + ((i * 149) % 900);
    const py = (i * 113) % 1024;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 194, 0.22)' : 'rgba(130, 42, 18, 0.24)';
    ctx.fillRect(px, py, 6, 6);
  }

  // Crisp bright white lane lines dividing the 3 fitness lanes
  ctx.fillStyle = '#f8f9fa';
  for (const laneX of [340, 684]) {
    ctx.fillRect(laneX - 9, 0, 18, 1024);
  }

  // Distance pace ticks along center lanes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  for (let y = 64; y < 1024; y += 256) {
    ctx.fillRect(140, y, 60, 8);
    ctx.fillRect(482, y, 60, 8);
    ctx.fillRect(824, y, 60, 8);
  }

  // Bright cyan/teal athletic border trim + crisp dark ink outlines
  ctx.fillStyle = '#38b6ff';
  ctx.fillRect(0, 0, 52, 1024);
  ctx.fillRect(972, 0, 52, 1024);
  ctx.fillStyle = '#161221';
  ctx.fillRect(50, 0, 9, 1024);
  ctx.fillRect(965, 0, 9, 1024);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  fitnessTrackTex = tex;
  return tex;
}

let sprinklerTargetTex: THREE.CanvasTexture | null = null;
export function createSprinklerTargetTexture(): THREE.CanvasTexture {
  if (sprinklerTargetTex) return sprinklerTargetTex;
  const [canvas, ctx] = makeCanvas(256, 256);

  ctx.clearRect(0, 0, 256, 256);

  // Soft translucent cyan puddle tint inside reticle so spray zone reads over green grass
  ctx.beginPath();
  ctx.arc(128, 128, 70, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
  ctx.fill();

  // Dark comic outer outline
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, Math.PI * 2);
  ctx.strokeStyle = '#161221';
  ctx.lineWidth = 26;
  ctx.stroke();

  // Bright electric-cyan spray hazard circle + white highlight rim
  ctx.beginPath();
  ctx.arc(128, 128, 110, 0, Math.PI * 2);
  ctx.strokeStyle = '#00e5ff';
  ctx.lineWidth = 16;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 101, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.stroke();

  // Bold dashed yellow warning ring with dark comic backing
  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 74, 0, Math.PI * 2);
  ctx.setLineDash([20, 12]);
  ctx.strokeStyle = '#161221';
  ctx.lineWidth = 17;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(128, 128, 74, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 11;
  ctx.stroke();
  ctx.restore();

  // Water droplet ticks around circumference
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const dx = 128 + Math.cos(a) * 92;
    const dy = 128 + Math.sin(a) * 92;
    ctx.beginPath();
    ctx.arc(dx, dy, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#e0fbff';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#161221';
    ctx.stroke();
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  sprinklerTargetTex = tex;
  return tex;
}

let canyonTrestleTex: THREE.CanvasTexture | null = null;
export function createCanyonTrestleTexture(): THREE.CanvasTexture {
  if (canyonTrestleTex) return canyonTrestleTex;
  const [canvas, ctx] = makeCanvas(1024, 1024);

  // Weathered desert mine-cart timber planks
  ctx.fillStyle = '#9c6239';
  ctx.fillRect(0, 0, 1024, 1024);

  const plankHeight = 128;
  const colors = ['#a86c42', '#8e5630', '#b27447', '#945b35'];

  for (let row = 0; row < 8; row++) {
    const y = row * plankHeight;
    ctx.fillStyle = colors[row % colors.length];
    ctx.fillRect(0, y, 1024, plankHeight);

    // Dry weathered wood grain streaks
    ctx.strokeStyle = 'rgba(56, 29, 14, 0.34)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(40, y + 34);
    ctx.bezierCurveTo(260, y + 18, 490, y + 54, 780, y + 28);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(150, y + 90);
    ctx.bezierCurveTo(420, y + 74, 700, y + 104, 960, y + 86);
    ctx.stroke();

    // Sun-bleached top highlight & deep ink plank gap
    ctx.fillStyle = 'rgba(255, 228, 186, 0.25)';
    ctx.fillRect(0, y, 1024, 7);
    ctx.fillStyle = '#24130a';
    ctx.fillRect(0, y + plankHeight - 10, 1024, 10);

    // Staggered plank seam + iron bolts
    const splitX = row % 2 === 0 ? 340 : 684;
    ctx.fillStyle = '#24130a';
    ctx.fillRect(splitX - 3, y, 8, plankHeight);

    for (const [bx, by] of [
      [62, y + 34],
      [62, y + 90],
      [962, y + 34],
      [962, y + 90],
      [splitX - 24, y + 34],
      [splitX + 26, y + 90],
    ]) {
      ctx.fillStyle = '#2d2933';
      ctx.beginPath();
      ctx.arc(bx, by, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.beginPath();
      ctx.arc(bx - 2, by - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Crisp 3-lane iron rail / guide runners matching LANE_OFFSETS = [-2.1, 0, 2.1]
  for (const lx of [340, 684]) {
    ctx.fillStyle = '#24130a';
    ctx.fillRect(lx - 13, 0, 26, 1024);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(lx - 7, 0, 14, 1024);
  }

  // Rugged timber side stringers
  ctx.fillStyle = '#5c3118';
  ctx.fillRect(0, 0, 42, 1024);
  ctx.fillRect(982, 0, 42, 1024);
  ctx.fillStyle = '#1b0f0a';
  ctx.fillRect(42, 0, 9, 1024);
  ctx.fillRect(973, 0, 9, 1024);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  canyonTrestleTex = tex;
  return tex;
}

let trampolinePadTex: THREE.CanvasTexture | null = null;
export function createTrampolinePadTexture(): THREE.CanvasTexture {
  if (trampolinePadTex) return trampolinePadTex;
  const [canvas, ctx] = makeCanvas(512, 512);
  const cx = 256;
  const cy = 256;

  // Base bright red ACME rubber pad
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(0, 0, 512, 512);

  // Concentric bold cartoon bullseye rings
  const rings: Array<[number, string]> = [
    [244, '#18181b'],
    [224, '#ef4444'],
    [176, '#18181b'],
    [160, '#facc15'],
    [112, '#18181b'],
    [96, '#ef4444'],
    [48, '#18181b'],
    [34, '#fde047'],
  ];
  for (const [r, col] of rings) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }

  // Specular cartoon arc highlight
  ctx.beginPath();
  ctx.arc(cx, cy, 192, Math.PI * 1.15, Math.PI * 1.55);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.stroke();

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  trampolinePadTex = tex;
  return tex;
}

const rooftopRunnerTexCache = new Map<BiomeId, THREE.CanvasTexture>();
export function createRooftopRunnerTexture(biome: BiomeId): THREE.CanvasTexture {
  const existing = rooftopRunnerTexCache.get(biome);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(512, 512);
  if (biome === 'park') {
    // Crisp warm cream camper/trailer roof with dark ink edges & bright coral/gold runner stripe
    ctx.fillStyle = '#fff5dc';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle roof panel seams
    for (let y = 0; y < 512; y += 128) {
      ctx.fillStyle = y % 256 === 0 ? '#fff9eb' : '#f8ead0';
      ctx.fillRect(0, y, 512, 128);
      ctx.fillStyle = 'rgba(24, 24, 34, 0.22)';
      ctx.fillRect(0, y + 124, 512, 4);
    }

    // Thick cartoon outer border trim
    ctx.fillStyle = '#2ec4b6';
    ctx.fillRect(0, 0, 44, 512);
    ctx.fillRect(468, 0, 44, 512);
    ctx.fillStyle = '#181822';
    ctx.fillRect(44, 0, 8, 512);
    ctx.fillRect(460, 0, 8, 512);

    // Bold bright coral/gold center runner guide stripe
    ctx.fillStyle = '#181822';
    ctx.fillRect(202, 0, 108, 512);
    ctx.fillStyle = '#ff6b5b';
    ctx.fillRect(212, 0, 88, 512);
    ctx.fillStyle = '#ffd43b';
    ctx.fillRect(240, 20, 32, 88);
    ctx.fillRect(240, 148, 32, 88);
    ctx.fillRect(240, 276, 32, 88);
    ctx.fillRect(240, 404, 32, 88);
  } else if (biome === 'alley') {
    // Bright steel-blue van/dumpster roof with slate ribs & glowing amber center runner stripe
    ctx.fillStyle = '#b4c6e0';
    ctx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = y % 128 === 0 ? '#c3d3ea' : '#a4b7d4';
      ctx.fillRect(0, y, 512, 64);
      ctx.fillStyle = 'rgba(24, 28, 48, 0.28)';
      ctx.fillRect(0, y + 60, 512, 4);
    }

    // Crisp slate-blue outer trim
    ctx.fillStyle = '#4f6294';
    ctx.fillRect(0, 0, 38, 512);
    ctx.fillRect(474, 0, 38, 512);
    ctx.fillStyle = '#181a28';
    ctx.fillRect(38, 0, 8, 512);
    ctx.fillRect(466, 0, 8, 512);

    // Bold amber/gold center guide stripe for twilight readability
    ctx.fillStyle = '#181a28';
    ctx.fillRect(200, 0, 112, 512);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(210, 0, 92, 512);
    ctx.fillStyle = '#fff3b0';
    ctx.fillRect(240, 18, 32, 90);
    ctx.fillRect(240, 146, 32, 90);
    ctx.fillRect(240, 274, 32, 90);
    ctx.fillRect(240, 402, 32, 90);
  } else if (biome === 'alps') {
    // Frosty slate-blue & warm alpine timber roof with bold crimson/gold center runner stripe
    ctx.fillStyle = '#5f7ea6';
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 64;
    const tones = ['#7090b8', '#5c7ca4', '#8d6e53', '#6687af'];
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      ctx.fillStyle = tones[row % tones.length];
      ctx.fillRect(0, y, 512, plankH);
      ctx.fillStyle = 'rgba(235, 248, 255, 0.28)';
      ctx.fillRect(0, y, 512, 6);
      ctx.fillStyle = '#182235';
      ctx.fillRect(0, y + plankH - 5, 512, 5);
    }

    // Frosty snow-trimmed outer border
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(0, 0, 38, 512);
    ctx.fillRect(474, 0, 38, 512);
    ctx.fillStyle = '#182235';
    ctx.fillRect(38, 0, 8, 512);
    ctx.fillRect(466, 0, 8, 512);

    // Bold crimson/gold center ski-lodge runner stripe
    ctx.fillStyle = '#182235';
    ctx.fillRect(200, 0, 112, 512);
    ctx.fillStyle = '#e63946';
    ctx.fillRect(210, 0, 92, 512);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(240, 18, 32, 90);
    ctx.fillRect(240, 146, 32, 90);
    ctx.fillRect(240, 274, 32, 90);
    ctx.fillRect(240, 402, 32, 90);
  } else {
    // Weathered western boxcar timber planks with iron bolts & bold warm-amber catwalk stripe
    ctx.fillStyle = '#8b532e';
    ctx.fillRect(0, 0, 512, 512);

    const plankH = 64;
    const tones = ['#9c6038', '#7e4927', '#a6693f', '#89512d'];
    for (let row = 0; row < 8; row++) {
      const y = row * plankH;
      ctx.fillStyle = tones[row % tones.length];
      ctx.fillRect(0, y, 512, plankH);
      ctx.fillStyle = 'rgba(255, 224, 178, 0.2)';
      ctx.fillRect(0, y, 512, 5);
      ctx.fillStyle = '#1f120b';
      ctx.fillRect(0, y + plankH - 6, 512, 6);

      for (const bx of [36, 476]) {
        ctx.fillStyle = '#2c2832';
        ctx.beginPath();
        ctx.arc(bx, y + 32, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Iron side rail trims
    ctx.fillStyle = '#3b3342';
    ctx.fillRect(0, 0, 34, 512);
    ctx.fillRect(478, 0, 34, 512);
    ctx.fillStyle = '#18141c';
    ctx.fillRect(34, 0, 8, 512);
    ctx.fillRect(470, 0, 8, 512);

    // Warm-amber center catwalk runner stripe
    ctx.fillStyle = '#1f120b';
    ctx.fillRect(198, 0, 116, 512);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(208, 0, 96, 512);
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(242, 16, 28, 92);
    ctx.fillRect(242, 144, 28, 92);
    ctx.fillRect(242, 272, 28, 92);
    ctx.fillRect(242, 400, 28, 92);
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  rooftopRunnerTexCache.set(biome, tex);
  return tex;
}

let alleyCobbleTex: THREE.CanvasTexture | null = null;
export function createAlleyCobbleTexture(): THREE.CanvasTexture {
  if (alleyCobbleTex) return alleyCobbleTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Moonlit blue-grey cobblestone base bright enough to silhouette black-coat Totoro (#1f1f24)
  ctx.fillStyle = '#5c6b8b';
  ctx.fillRect(0, 0, 512, 512);

  const stoneTones = ['#7080a0', '#7c8cae', '#8696b6', '#687898'];
  const rows = 12;
  const rowH = 512 / rows;
  const cols = 8;
  const colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offsetX = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offsetX + 3;
      const y = r * rowH + 3;
      const w = colW - 6;
      const h = rowH - 6;
      const tone = stoneTones[Math.abs(r * 5 + c * 3) % stoneTones.length];
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.fillStyle = 'rgba(226, 238, 255, 0.22)';
      ctx.fillRect(x + 4, y + 2, w - 8, 5);
    }
  }

  // Subtle warm streetlamp light pools along lane edges
  for (const poolY of [128, 384]) {
    const leftPool = ctx.createRadialGradient(40, poolY, 10, 40, poolY, 110);
    leftPool.addColorStop(0, 'rgba(255, 226, 150, 0.22)');
    leftPool.addColorStop(1, 'rgba(255, 226, 150, 0)');
    ctx.fillStyle = leftPool;
    ctx.fillRect(0, poolY - 110, 150, 220);

    const rightPool = ctx.createRadialGradient(472, poolY, 10, 472, poolY, 110);
    rightPool.addColorStop(0, 'rgba(255, 226, 150, 0.22)');
    rightPool.addColorStop(1, 'rgba(255, 226, 150, 0)');
    ctx.fillStyle = rightPool;
    ctx.fillRect(362, poolY - 110, 150, 220);
  }

  // Bright moonlight-white painted curb lines + 2 crisp dashed lane dividers
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(8, 0, 10, 512);
  ctx.fillRect(494, 0, 10, 512);

  ctx.fillStyle = '#f1f5f9';
  for (const lx of [170, 342]) {
    for (let y = 18; y < 512; y += 84) {
      ctx.fillStyle = '#1f2438';
      ctx.fillRect(lx - 8, y - 3, 16, 52);
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(lx - 5, y, 10, 46);
    }
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  alleyCobbleTex = tex;
  return tex;
}

let alleyBrickTex: THREE.CanvasTexture | null = null;
export function createAlleyBrickTexture(): THREE.CanvasTexture {
  if (alleyBrickTex) return alleyBrickTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#403446';
  ctx.fillRect(0, 0, 512, 512);

  const brickTones = ['#8b4c47', '#9b5750', '#7e4342', '#a26056'];
  const rows = 12;
  const rowH = 512 / rows;
  const cols = 6;
  const colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const ox = r % 2 === 0 ? 0 : colW * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + ox + 4;
      const y = r * rowH + 4;
      ctx.fillStyle = brickTones[Math.abs(r * 3 + c * 7) % brickTones.length];
      ctx.fillRect(x, y, colW - 8, rowH - 8);
      ctx.fillStyle = 'rgba(255, 224, 200, 0.14)';
      ctx.fillRect(x, y, colW - 8, 5);
    }
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  alleyBrickTex = tex;
  return tex;
}

let alleyRooftopTex: THREE.CanvasTexture | null = null;
export function createAlleyRooftopTexture(): THREE.CanvasTexture {
  if (alleyRooftopTex) return alleyRooftopTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Bright cool silver-slate tar-and-gravel rooftop runway for unmistakable twilight visibility
  ctx.fillStyle = '#a3b3cc';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = y % 128 === 0 ? '#b0bfd6' : '#96a7c2';
    ctx.fillRect(0, y, 512, 64);
    ctx.fillStyle = 'rgba(24, 28, 48, 0.16)';
    ctx.fillRect(0, y + 61, 512, 3);
  }

  // Crisp cartoon tar-and-gravel speckles
  for (let i = 0; i < 180; i++) {
    const sx = (i * 73) % 504;
    const sy = (i * 137) % 504;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(248, 250, 252, 0.42)' : 'rgba(51, 65, 85, 0.24)';
    ctx.fillRect(sx, sy, 5, 4);
  }

  // Bright high-contrast rooftop runway border stripes & amber dashed lane dividers
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(10, 0, 14, 512);
  ctx.fillRect(488, 0, 14, 512);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(26, 0, 6, 512);
  ctx.fillRect(480, 0, 6, 512);
  for (const lx of [170, 342]) {
    for (let y = 18; y < 512; y += 84) {
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(lx - 5, y, 10, 44);
    }
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  alleyRooftopTex = tex;
  return tex;
}

let pianoKeyboardTex: THREE.CanvasTexture | null = null;
export function createPianoKeyboardTexture(): THREE.CanvasTexture {
  if (pianoKeyboardTex) return pianoKeyboardTex;
  const [canvas, ctx] = makeCanvas(512, 128);

  ctx.fillStyle = '#18181f';
  ctx.fillRect(0, 0, 512, 128);

  const whiteCount = 14;
  const wW = (512 - 16) / whiteCount;
  for (let i = 0; i < whiteCount; i++) {
    const x = 8 + i * wW;
    ctx.fillStyle = '#fffdf7';
    ctx.fillRect(x + 2, 10, wW - 4, 108);
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(x + 2, 100, wW - 4, 18);
  }

  const blackPattern = [0, 1, 3, 4, 5];
  for (let i = 0; i < whiteCount - 1; i++) {
    if (!blackPattern.includes(i % 7)) continue;
    const bx = 8 + (i + 1) * wW - wW * 0.3;
    ctx.fillStyle = '#14141a';
    ctx.fillRect(bx, 10, wW * 0.6, 66);
    ctx.fillStyle = '#31313e';
    ctx.fillRect(bx + 3, 14, wW * 0.6 - 6, 48);
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  pianoKeyboardTex = tex;
  return tex;
}

let rampChevronTex: THREE.CanvasTexture | null = null;
export function createRampChevronTexture(): THREE.CanvasTexture {
  if (rampChevronTex) return rampChevronTex;
  const [canvas, ctx] = makeCanvas(256, 256);

  // Bright yellow warning base with bold black cartoon chevrons pointing up the ramp
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 256);

  // Thick dark ink side borders
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 18, 256);
  ctx.fillRect(238, 0, 18, 256);

  // Upward-pointing black chevrons
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 26;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const baseY of [88, 172, 256]) {
    ctx.beginPath();
    ctx.moveTo(46, baseY);
    ctx.lineTo(128, baseY - 56);
    ctx.lineTo(210, baseY);
    ctx.stroke();
  }

  // White specular highlight strip down chevron centers
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 6;
  for (const baseY of [88, 172]) {
    ctx.beginPath();
    ctx.moveTo(64, baseY - 12);
    ctx.lineTo(128, baseY - 56);
    ctx.lineTo(192, baseY - 12);
    ctx.stroke();
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  rampChevronTex = tex;
  return tex;
}

let mineSignTex: THREE.CanvasTexture | null = null;
export function createMineSignTexture(): THREE.CanvasTexture {
  if (mineSignTex) return mineSignTex;
  const [canvas, ctx] = makeCanvas(256, 96);

  // Weathered timber plank (no glow, no "BONUS" text)
  ctx.fillStyle = '#a46b39';
  ctx.fillRect(0, 0, 256, 96);

  // Horizontal wood grain lines
  ctx.fillStyle = '#8b5428';
  ctx.fillRect(0, 14, 256, 5);
  ctx.fillRect(0, 48, 256, 4);
  ctx.fillRect(0, 74, 256, 6);

  // Subtle top plank highlight
  ctx.fillStyle = '#bc824e';
  ctx.fillRect(0, 4, 256, 6);

  // Thick cartoon ink border
  ctx.strokeStyle = '#18141c';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 86);

  // Corner nail heads
  ctx.fillStyle = '#2b2430';
  for (const [nx, ny] of [
    [20, 20],
    [236, 20],
    [20, 76],
    [236, 76],
  ]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted dark timber letters "MINE"
  ctx.fillStyle = '#1b1410';
  ctx.font = '900 50px "Trebuchet MS", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('MINE', 128, 52);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  mineSignTex = tex;
  return tex;
}

const detourTrailTexCache = new Map<BiomeId, THREE.CanvasTexture>();
export function createDetourTrailTexture(biome: BiomeId): THREE.CanvasTexture {
  const existing = detourTrailTexCache.get(biome);
  if (existing) return existing;

  const [canvas, ctx] = makeCanvas(256, 512);
  if (biome === 'park') {
    // Warm garden dirt base with high-contrast stone curb edging & cartoon cobblestones
    ctx.fillStyle = '#c9a675';
    ctx.fillRect(0, 0, 256, 512);

    // Stepping cobblestones
    const stones: Array<[number, number, number, number, string]> = [
      [68, 42, 42, 26, '#c7bfb0'],
      [158, 66, 46, 28, '#b8afa0'],
      [104, 126, 48, 28, '#d4ccbe'],
      [182, 168, 36, 24, '#bfb7a8'],
      [62, 206, 44, 26, '#cbc3b4'],
      [142, 248, 52, 30, '#d8d0c2'],
      [78, 312, 42, 26, '#b8afa0'],
      [168, 344, 44, 26, '#cfc7b9'],
      [106, 404, 50, 28, '#c7bfb0'],
      [172, 456, 40, 24, '#d8d0c2'],
      [64, 466, 38, 22, '#bfb7a8'],
    ];
    for (const [cx, cy, rx, ry, col] of stones) {
      ctx.fillStyle = col;
      ctx.strokeStyle = '#3a3028';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Crisp warm stone curb blocks framing both edges against green grass
    for (let y = 0; y < 512; y += 64) {
      const curbCol = (y / 64) % 2 === 0 ? '#dfd6c5' : '#cbc0ac';
      ctx.fillStyle = curbCol;
      ctx.fillRect(4, y, 18, 64);
      ctx.fillRect(234, y, 18, 64);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(4, y, 18, 4);
      ctx.fillRect(234, y, 18, 4);
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 5, 512);
    ctx.fillRect(22, 0, 6, 512);
    ctx.fillRect(228, 0, 6, 512);
    ctx.fillRect(251, 0, 5, 512);
  } else if (biome === 'alley') {
    // Cool slate-blue cobblestone cellar stairway/path with pale moonlit stone coping edges (zero neon, zero text)
    ctx.fillStyle = '#7484a6';
    ctx.fillRect(0, 0, 256, 512);

    // Staggered slate cobblestone steps & slabs descending into the cellar
    const stepTones = ['#8899bc', '#7c8cae', '#6c7c9e'];
    const rows = 8;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH + 4;
      const cols = r % 2 === 0 ? 3 : 4;
      const pad = 28;
      const innerW = 256 - pad * 2;
      const colW = innerW / cols;
      for (let c = 0; c < cols; c++) {
        const sx = pad + c * colW + 3;
        const sw = colW - 6;
        const sh = rowH - 10;
        const tone = stepTones[(r * 3 + c * 2) % stepTones.length];
        ctx.fillStyle = tone;
        ctx.beginPath();
        ctx.roundRect(sx, y, sw, sh, 6);
        ctx.fill();

        // Faint pale moonlight top-edge highlight
        ctx.fillStyle = 'rgba(226, 236, 255, 0.28)';
        ctx.fillRect(sx + 4, y + 2, sw - 8, 5);

        ctx.strokeStyle = '#181822';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // Pale moonlit stone coping blocks contrasting sharply against twilight brick
    for (let y = 0; y < 512; y += 64) {
      const copingCol = (y / 64) % 2 === 0 ? '#c2cde2' : '#9aa8c4';
      ctx.fillStyle = copingCol;
      ctx.fillRect(4, y, 18, 64);
      ctx.fillRect(234, y, 18, 64);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(4, y, 18, 4);
      ctx.fillRect(234, y, 18, 4);
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 5, 512);
    ctx.fillRect(22, 0, 6, 512);
    ctx.fillRect(228, 0, 6, 512);
    ctx.fillRect(251, 0, 5, 512);
  } else if (biome === 'alps') {
    // High-contrast icy-slate & packed-snow cave trail framed by dark alpine pine beams (cream-ivory bones pop sharply!)
    ctx.fillStyle = '#4f6b8a';
    ctx.fillRect(0, 0, 256, 512);

    // Subtle icy glint streaks & frosted stepping slabs
    const slabTones = ['#5f7d9e', '#4f6b8a', '#445e7b'];
    const rows = 8;
    const rowH = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH + 5;
      const cols = r % 2 === 0 ? 2 : 3;
      const pad = 30;
      const innerW = 256 - pad * 2;
      const colW = innerW / cols;
      for (let c = 0; c < cols; c++) {
        const sx = pad + c * colW + 4;
        const sw = colW - 8;
        const sh = rowH - 12;
        ctx.fillStyle = slabTones[(r * 2 + c) % slabTones.length];
        ctx.beginPath();
        ctx.roundRect(sx, y, sw, sh, 8);
        ctx.fill();

        // Crisp frost edge highlight (subtle, non-glowing)
        ctx.fillStyle = 'rgba(219, 234, 254, 0.34)';
        ctx.fillRect(sx + 5, y + 3, sw - 10, 5);

        ctx.strokeStyle = '#182235';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // Diagonal light packed-snow wisps dusted along edges
    ctx.fillStyle = 'rgba(238, 246, 253, 0.45)';
    for (let y = 24; y < 512; y += 96) {
      ctx.beginPath();
      ctx.ellipse(36, y, 14, 8, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(220, y + 48, 14, 8, 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rich dark alpine pine/timber border beams + crisp frost caps
    for (let y = 0; y < 512; y += 64) {
      const woodCol = (y / 64) % 2 === 0 ? '#6b4226' : '#855331';
      ctx.fillStyle = woodCol;
      ctx.fillRect(4, y, 18, 64);
      ctx.fillRect(234, y, 18, 64);
      ctx.fillStyle = '#dbeafe';
      ctx.fillRect(5, y + 4, 16, 8);
      ctx.fillRect(235, y + 4, 16, 8);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(4, y, 18, 4);
      ctx.fillRect(234, y, 18, 4);
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 5, 512);
    ctx.fillRect(22, 0, 6, 512);
    ctx.fillRect(228, 0, 6, 512);
    ctx.fillRect(251, 0, 5, 512);
  } else {
    // Dusty desert canyon mine trail with weathered timber side rails, wooden ties & twin iron rails
    ctx.fillStyle = '#cf8d58';
    ctx.fillRect(0, 0, 256, 512);

    // Weathered timber rail ties
    for (let y = 16; y < 512; y += 64) {
      ctx.fillStyle = '#6e3f1d';
      ctx.fillRect(36, y, 184, 22);
      ctx.fillStyle = '#8b5328';
      ctx.fillRect(40, y + 3, 176, 8);
      ctx.strokeStyle = '#1c120d';
      ctx.lineWidth = 3;
      ctx.strokeRect(36, y, 184, 22);
    }

    // Twin dark iron mine rails
    for (const rx of [72, 168]) {
      ctx.fillStyle = '#2f2b36';
      ctx.fillRect(rx, 0, 16, 512);
      ctx.fillStyle = '#8b8a99';
      ctx.fillRect(rx + 3, 0, 5, 512);
    }

    // Weathered timber border rails with dark bolt dots contrasting cleanly against desert sand
    for (let y = 0; y < 512; y += 64) {
      const railCol = (y / 64) % 2 === 0 ? '#8c5222' : '#a66734';
      ctx.fillStyle = railCol;
      ctx.fillRect(4, y, 18, 64);
      ctx.fillRect(234, y, 18, 64);
      ctx.fillStyle = '#18181b';
      ctx.fillRect(4, y, 18, 4);
      ctx.fillRect(234, y, 18, 4);
      ctx.beginPath();
      ctx.arc(13, y + 32, 3.5, 0, Math.PI * 2);
      ctx.arc(243, y + 32, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(0, 0, 5, 512);
    ctx.fillRect(22, 0, 6, 512);
    ctx.fillRect(228, 0, 6, 512);
    ctx.fillRect(251, 0, 5, 512);
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  detourTrailTexCache.set(biome, tex);
  return tex;
}

const detourRoadSignTexCache = new Map<-1 | 1, THREE.CanvasTexture>();
export function createDetourRoadSignTexture(side: -1 | 1): THREE.CanvasTexture {
  const existing = detourRoadSignTexCache.get(side);
  if (existing) return existing;

  // Transparent 256x512 painted road decal:
  // PlaneGeometry rotated -PI/2 on X maps bottom (y=512) -> +Z (closer to player),
  // top (y=0) -> -Z (ahead down the road), left (x=0) -> -X, right (x=256) -> +X.
  const [canvas, ctx] = makeCanvas(256, 512);
  ctx.clearRect(0, 0, 256, 512);

  // Draw the thick sweeping curved cartoon arrow in the upper half (y ~ 36..270)
  ctx.save();
  if (side === -1) {
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
  }

  // Subtle hard cartoon drop shadow (no blur/glow)
  const drawCurvedArrow = (ox: number, oy: number, fill: string, stroke: string, lineW: number) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.beginPath();
    // Chunky shaft sweeping vertically up then curving sharply outward right (+X)
    ctx.moveTo(96, 266);
    ctx.quadraticCurveTo(96, 134, 178, 94);
    ctx.lineTo(166, 54);
    ctx.lineTo(240, 96);
    ctx.lineTo(186, 174);
    ctx.lineTo(182, 136);
    ctx.quadraticCurveTo(148, 162, 148, 266);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineW;
      ctx.stroke();
    }
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  };

  drawCurvedArrow(5, 8, '#18181b', '#18181b', 22);
  drawCurvedArrow(0, 0, '#ffd43b', '#18181b', 20);

  // Crisp glossy highlight ribbon inside arrow curve (flat cartoon shine, zero glow)
  ctx.beginPath();
  ctx.moveTo(116, 246);
  ctx.quadraticCurveTo(118, 144, 186, 108);
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.restore();

  // Draw bold golden-yellow "?" in the lower half (y ~ 310..470)
  ctx.save();
  ctx.font = '900 184px "Arial Black", "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Hard offset ink shadow
  ctx.fillStyle = '#18181b';
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 26;
  ctx.strokeText('?', 133, 396);
  ctx.fillText('?', 133, 396);

  // Bold outline + golden fill
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 24;
  ctx.strokeText('?', 128, 388);
  ctx.fillStyle = '#ffd43b';
  ctx.fillText('?', 128, 388);

  // Crisp upper highlight arc on the question mark hook
  ctx.beginPath();
  ctx.arc(128, 344, 24, Math.PI * 1.12, Math.PI * 1.72);
  ctx.strokeStyle = '#fff3b0';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.restore();

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  detourRoadSignTexCache.set(side, tex);
  return tex;
}

const detourMysteryPostTexCache = new Map<-1 | 1, THREE.CanvasTexture>();
export function createDetourMysteryPostTexture(side: -1 | 1): THREE.CanvasTexture {
  const existing = detourMysteryPostTexCache.get(side);
  if (existing) return existing;

  // Weathered Crash Bandicoot / Looney Tunes wooden sign face (ZERO "BONUS" text, ZERO neon glow)
  const [canvas, ctx] = makeCanvas(256, 256);

  // Warm timber plank base
  ctx.fillStyle = '#b5763c';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal wooden planks & subtle grain
  const plankYs = [0, 64, 128, 192];
  for (let i = 0; i < plankYs.length; i++) {
    const py = plankYs[i];
    ctx.fillStyle = i % 2 === 0 ? '#b5763c' : '#a86b34';
    ctx.fillRect(0, py, 256, 64);
    ctx.fillStyle = '#cf9155';
    ctx.fillRect(10, py + 5, 236, 7);
    ctx.fillStyle = '#8c5222';
    ctx.fillRect(0, py + 58, 256, 6);
  }

  // Thick dark ink timber border frame
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 242, 242);

  // Inner wood bevel frame
  ctx.strokeStyle = '#6f3e19';
  ctx.lineWidth = 5;
  ctx.strokeRect(18, 18, 220, 220);

  // Four iron corner nail heads
  ctx.fillStyle = '#18181b';
  for (const [nx, ny] of [
    [30, 30],
    [226, 30],
    [30, 226],
    [226, 226],
  ]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.arc(nx - 1.5, ny - 1.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18181b';
  }

  // Huge bold golden-yellow "?" centered upper area
  ctx.save();
  ctx.font = '900 132px "Arial Black", "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Hard offset ink shadow
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 18;
  ctx.fillStyle = '#18181b';
  ctx.strokeText('?', 132, 109);
  ctx.fillText('?', 132, 109);

  // Main golden "?"
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 16;
  ctx.strokeText('?', 128, 104);
  ctx.fillStyle = '#ffd43b';
  ctx.fillText('?', 128, 104);

  // Crisp highlight dot
  ctx.fillStyle = '#fff9db';
  ctx.beginPath();
  ctx.arc(110, 68, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Chunky golden directional arrow along lower strip pointing toward the open curb gap
  ctx.save();
  if (side === -1) {
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
  }
  const drawArrow = (ox: number, oy: number, fill: string, stroke: string, lw: number) => {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.beginPath();
    ctx.moveTo(58, 184);
    ctx.lineTo(148, 184);
    ctx.lineTo(148, 162);
    ctx.lineTo(206, 196);
    ctx.lineTo(148, 230);
    ctx.lineTo(148, 208);
    ctx.lineTo(58, 208);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.stroke();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  };
  drawArrow(3, 4, '#18181b', '#18181b', 14);
  drawArrow(0, 0, '#ffd43b', '#18181b', 12);
  ctx.restore();

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  detourMysteryPostTexCache.set(side, tex);
  return tex;
}

let tntBarrelTexCache: THREE.CanvasTexture | null = null;

export function createTntBarrelTexture(): THREE.CanvasTexture {
  if (tntBarrelTexCache) return tntBarrelTexCache;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Classic Looney Tunes bright red wooden barrel staves
  ctx.fillStyle = '#d93226';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle vertical stave seams
  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = x % 64 === 0 ? 'rgba(255, 110, 90, 0.22)' : 'rgba(90, 12, 12, 0.16)';
    ctx.fillRect(x, 0, 28, 256);
    ctx.strokeStyle = '#3d0e0a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Dark iron barrel hoops top & bottom
  for (const hy of [22, 206]) {
    ctx.fillStyle = '#2d3142';
    ctx.fillRect(0, hy, 256, 28);
    ctx.fillStyle = '#6c758d';
    ctx.fillRect(0, hy + 4, 256, 6);
    ctx.strokeStyle = '#14141c';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, hy, 256, 28);
    // Rivets
    ctx.fillStyle = '#adb5bd';
    for (let rx = 20; rx < 256; rx += 42) {
      ctx.beginPath();
      ctx.arc(rx, hy + 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Bold yellow & black "TNT" hazard band repeated twice around circumference
  for (const cx of [64, 192]) {
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#14141c';
    ctx.lineWidth = 5;
    ctx.fillRect(cx - 54, 92, 108, 72);
    ctx.strokeRect(cx - 54, 92, 108, 72);

    ctx.fillStyle = '#14141c';
    ctx.font = '900 44px "Arial Black", Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('TNT', cx, 130);
  }

  tntBarrelTexCache = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tntBarrelTexCache.wrapS = THREE.RepeatWrapping;
  tntBarrelTexCache.wrapT = THREE.ClampToEdgeWrapping;
  return tntBarrelTexCache;
}

let alpsSkiRoadTex: THREE.CanvasTexture | null = null;
export function createAlpsSkiRoadTexture(): THREE.CanvasTexture {
  if (alpsSkiRoadTex) return alpsSkiRoadTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Fresh bright cartoon packed snow road (#e4eef8 / #eef6fd)
  ctx.fillStyle = '#e4eef8';
  ctx.fillRect(0, 0, 512, 512);

  // Soft snowdrift & corduroy groomer bands
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#eef6fd' : '#e4eef8';
    ctx.fillRect(0, y, 512, 32);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.fillRect(0, y, 512, 3);
  }

  // Subtle snowdrift texture flecks
  for (let i = 0; i < 120; i++) {
    const sx = ((i * 89 + 19) % 456) + 28;
    const sy = ((i * 151 + 11) % 500) + 6;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.85)' : 'rgba(186, 230, 253, 0.45)';
    ctx.fillRect(sx, sy, 6, 4);
  }

  // Crisp powdery ice-blue ski-track lane grooves centered in each lane ([85, 256, 427])
  for (const lx of [85, 256, 427]) {
    ctx.fillStyle = 'rgba(147, 197, 253, 0.55)';
    ctx.fillRect(lx - 28, 0, 7, 512);
    ctx.fillRect(lx + 21, 0, 7, 512);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fillRect(lx - 21, 0, 4, 512);
    ctx.fillRect(lx + 28, 0, 4, 512);
  }

  // Warm wooden slalom curb rails along outer road edges with crisp #18181b ink borders
  ctx.fillStyle = '#92400e';
  ctx.fillRect(0, 0, 22, 512);
  ctx.fillRect(490, 0, 22, 512);
  ctx.fillStyle = '#d97706';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(3, y + 6, 16, 42);
    ctx.fillRect(493, y + 6, 16, 42);
  }
  ctx.fillStyle = '#18181b';
  ctx.fillRect(22, 0, 6, 512);
  ctx.fillRect(484, 0, 6, 512);

  // Warm amber/timber slalom lane dividers at x=170 and x=342 aligned with LANE_OFFSETS = [-2.1, 0, 2.1]
  for (const lx of [170, 342]) {
    for (let y = 14; y < 512; y += 84) {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(lx - 9, y - 3, 18, 52);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(lx - 6, y, 12, 46);
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(lx - 2, y + 3, 4, 40);
    }
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  alpsSkiRoadTex = tex;
  return tex;
}

let alpsSkywayTex: THREE.CanvasTexture | null = null;
export function createAlpsSkywayTexture(): THREE.CanvasTexture {
  if (alpsSkywayTex) return alpsSkywayTex;
  const [canvas, ctx] = makeCanvas(512, 512);

  // Glossy translucent-style glacier cyan-blue ice bridge
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0, 0, 512, 512);

  // Alternating glacier ice slab tones
  for (let row = 0; row < 4; row++) {
    const y = row * 128;
    ctx.fillStyle = row % 2 === 0 ? '#7dd3fc' : '#52c5f8';
    ctx.fillRect(0, y, 512, 128);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
    ctx.fillRect(0, y, 512, 8);
    ctx.fillStyle = 'rgba(2, 132, 199, 0.45)';
    ctx.fillRect(0, y + 122, 512, 6);
  }

  // Bright diagonal cartoon ice-gleam streaks
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
  const gleamXs = [-60, 120, 290, 440];
  for (const gx of gleamXs) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx + 34, 0);
    ctx.lineTo(gx - 86, 512);
    ctx.lineTo(gx - 120, 512);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Crisp subtle cartoon frost cracks
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 88);
  ctx.lineTo(118, 122);
  ctx.lineTo(104, 174);
  ctx.moveTo(392, 260);
  ctx.lineTo(356, 312);
  ctx.lineTo(418, 348);
  ctx.moveTo(222, 390);
  ctx.lineTo(264, 422);
  ctx.lineTo(252, 464);
  ctx.stroke();

  // Frosted white side rails with thick #18181b outer ink border
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(0, 0, 26, 512);
  ctx.fillRect(486, 0, 26, 512);
  ctx.fillStyle = '#18181b';
  ctx.fillRect(26, 0, 8, 512);
  ctx.fillRect(478, 0, 8, 512);

  // Bold snow-white + gold 3-lane guide stripes so Sky Bones pop sharply
  for (const lx of [170, 342]) {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(lx - 11, 0, 22, 512);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(lx - 7, 0, 14, 512);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(lx - 3, 0, 6, 512);
  }

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  alpsSkywayTex = tex;
  return tex;
}

let snowPawPrintTex: THREE.CanvasTexture | null = null;
export function createSnowPawPrintTexture(): THREE.CanvasTexture {
  if (snowPawPrintTex) return snowPawPrintTex;
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);

  // Soft cool snow-shadow blue dachshund paw print (central pad + 4 toe beans)
  const drawPad = (x: number, y: number, rx: number, ry: number, rot = 0): void => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    // Subtle darker rim for depth inside bright snow
    ctx.fillStyle = '#3b5d85';
    ctx.beginPath();
    ctx.ellipse(0, 2, rx + 3, ry + 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Main recessed shadow pad
    ctx.fillStyle = '#5b7ea6';
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  // 4 little toe beans pointing forward (-Y in texture space -> forward along track)
  drawPad(28, 42, 11, 14, -0.35);
  drawPad(51, 27, 11, 15, -0.12);
  drawPad(77, 27, 11, 15, 0.12);
  drawPad(100, 42, 11, 14, 0.35);

  // Plump central metacarpal pad
  drawPad(64, 78, 28, 22, 0);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  snowPawPrintTex = tex;
  return tex;
}

let contactShadowTex: THREE.CanvasTexture | null = null;
export function createContactShadowTexture(): THREE.CanvasTexture {
  if (contactShadowTex) return contactShadowTex;
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.clearRect(0, 0, 128, 128);

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(20, 16, 32, 0.88)');
  grad.addColorStop(0.42, 'rgba(20, 16, 32, 0.62)');
  grad.addColorStop(0.74, 'rgba(20, 16, 32, 0.24)');
  grad.addColorStop(1, 'rgba(20, 16, 32, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  contactShadowTex = tex;
  return tex;
}

let showcasePedestalTex: THREE.CanvasTexture | null = null;
export function createShowcasePedestalTexture(): THREE.CanvasTexture {
  if (showcasePedestalTex) return showcasePedestalTex;
  const [canvas, ctx] = makeCanvas(256, 256);

  // Warm polished cartoon hardwood stage surface
  const woodGrad = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
  woodGrad.addColorStop(0, '#c88746');
  woodGrad.addColorStop(0.65, '#a86932');
  woodGrad.addColorStop(1, '#7c4820');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle concentric grain rings
  ctx.strokeStyle = 'rgba(66, 36, 14, 0.22)';
  ctx.lineWidth = 3;
  for (const r of [34, 58, 82, 102]) {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle cartoon plank seams
  ctx.strokeStyle = 'rgba(42, 22, 10, 0.28)';
  ctx.lineWidth = 2;
  for (const x of [64, 128, 192]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  // Crisp golden brass inlay ring + subtle inner star emblem
  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(128, 128, 109, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 119, 0, Math.PI * 2);
  ctx.stroke();

  // Warm subtle spotlight glow on top center
  const spot = ctx.createRadialGradient(128, 128, 8, 128, 128, 92);
  spot.addColorStop(0, 'rgba(255, 244, 196, 0.34)');
  spot.addColorStop(1, 'rgba(255, 244, 196, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle stylized paw-star center inlay
  ctx.fillStyle = 'rgba(255, 212, 59, 0.38)';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? 46 : 22;
    const px = 128 + Math.cos(a) * rad;
    const py = 128 + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  showcasePedestalTex = tex;
  return tex;
}

let biomeMoteTex: THREE.CanvasTexture | null = null;
export function createBiomeMoteTexture(): THREE.CanvasTexture {
  if (biomeMoteTex) return biomeMoteTex;
  const [canvas, ctx] = makeCanvas(64, 64);
  ctx.clearRect(0, 0, 64, 64);

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.8, 'rgba(255, 255, 255, 0.25)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);

  const tex = registerCrispTexture(new THREE.CanvasTexture(canvas));
  biomeMoteTex = tex;
  return tex;
}

let sweaterKnitTex: THREE.CanvasTexture | null = null;
export function createSweaterKnitTexture(): THREE.CanvasTexture {
  if (sweaterKnitTex) return sweaterKnitTex;
  const [canvas, ctx] = makeCanvas(256, 256);

  // Horizontal Nordic band base colors (wraps around cylinder circumference via wrapS)
  // Note: cylinder maps y=0..256 from back hem to front collar along cylinder axis
  const drawBand = (y: number, h: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, 256, h);
  };

  drawBand(0, 32, '#fff7e6');   // Cream ribbed front collar band
  drawBand(32, 22, '#1d6f42');  // Pine-green accent stripe
  drawBand(54, 14, '#ffd43b');  // Golden-amber trim
  drawBand(68, 36, '#d62828');  // Cherry-red upper knit band
  drawBand(104, 52, '#fff7e6'); // Cream Nordic motif center band
  drawBand(156, 36, '#d62828'); // Cherry-red lower knit band
  drawBand(192, 14, '#ffd43b'); // Golden-amber trim
  drawBand(206, 22, '#1d6f42'); // Pine-green accent stripe
  drawBand(228, 28, '#fff7e6'); // Cream ribbed bottom hem

  // Crisp subtle ink dividers between knit stripes
  ctx.fillStyle = '#18181b';
  for (const y of [31, 53, 67, 103, 155, 191, 205, 227]) {
    ctx.fillRect(0, y, 256, 2);
  }

  // Bold cartoon Nordic diamond motifs along center cream band
  for (let i = 0; i < 4; i++) {
    const cx = 32 + i * 64;
    const cy = 130;
    ctx.fillStyle = '#d62828';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 20);
    ctx.lineTo(cx + 22, cy);
    ctx.lineTo(cx, cy + 20);
    ctx.lineTo(cx - 22, cy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner golden diamond & cream snowflake dot
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.lineTo(cx + 11, cy);
    ctx.lineTo(cx, cy + 10);
    ctx.lineTo(cx - 11, cy);
    ctx.closePath();
    ctx.fill();

    // Flanking pine-green mini chevrons/dots
    ctx.fillStyle = '#1d6f42';
    ctx.beginPath();
    ctx.arc(cx + 32, cy - 12, 4, 0, Math.PI * 2);
    ctx.arc(cx + 32, cy + 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle repeated cartoon V-stitch knit texture across entire jumper
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.22)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let y = 6; y < 252; y += 12) {
    for (let x = 4; x < 256; x += 12) {
      ctx.beginPath();
      ctx.moveTo(x - 3.5, y - 3);
      ctx.lineTo(x, y + 3.5);
      ctx.lineTo(x + 3.5, y - 3);
      ctx.stroke();
    }
  }

  // Bold vertical ribbing on cream collar & hem bands
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.28)';
  ctx.lineWidth = 2;
  for (let x = 8; x < 256; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 31);
    ctx.moveTo(x, 228);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  registerCrispTexture(tex);
  sweaterKnitTex = tex;
  return tex;
}

