import * as THREE from 'three';
import {
  SKY_PLATFORM_DECK_THICKNESS,
  SKY_PLATFORM_Y,
  TRACK_WIDTH,
} from '../game/config';
import type {
  BiomeId,
  SkyPlatformInstance,
  TrampolineInstance,
} from '../game/types';
import {
  addCartoonOutline,
  createBoardwalkTexture,
  createCanyonTrestleTexture,
  createTrampolinePadTexture,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonMaterial,
} from '../rendering/ToonMaterials';

function createTiledDeckGeometry(
  width: number,
  height: number,
  depth: number,
  repeatX: number,
  repeatY: number
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(width, height, depth);
  const uv = geo.attributes.uv;
  if (uv && (repeatX !== 1 || repeatY !== 1)) {
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * repeatX, uv.getY(i) * repeatY);
    }
    uv.needsUpdate = true;
  }
  return geo;
}

/**
 * Builds a stage-themed Elevated 3-Lane Sky Bridge with all stilts/pillars
 * positioned strictly OUTSIDE TRACK_WIDTH = 7.2 so ground lanes stay unobstructed.
 * Only the single tiled deck BoxGeometry is unshared per instance (disposed cleanly
 * by disposeObject3DResources); every rail, post, brace, vine, and lantern reuses
 * shared cached geometries and materials.
 */
export function createSkyBridge(
  id: number,
  biome: BiomeId,
  startS: number,
  endS: number
): SkyPlatformInstance {
  const bridgeLen = Math.max(8, endS - startS);
  const centerS = (startS + endS) * 0.5;
  const isPark = biome === 'park';

  const group = new THREE.Group();
  group.position.set(0, 0, -centerS);

  // Single unshared UV-tiled deck geometry (disposed cleanly with segment group)
  const deckTex = isPark ? createBoardwalkTexture() : createCanyonTrestleTexture();
  const deckMat = getToonMaterial(0xffffff, { map: deckTex });
  const deck = new THREE.Mesh(
    createTiledDeckGeometry(
      TRACK_WIDTH,
      SKY_PLATFORM_DECK_THICKNESS,
      bridgeLen,
      1,
      Math.max(1, Math.round(bridgeLen / 6.5))
    ),
    deckMat
  );
  deck.position.set(0, SKY_PLATFORM_Y - SKY_PLATFORM_DECK_THICKNESS / 2, 0);
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  // Side timber trim beams (scaled shared unit box)
  const trimMat = getToonMaterial(isPark ? 0x7c441c : 0x562f18);
  const beamGeo = getSharedGeometry('sky:unit_beam', () => new THREE.BoxGeometry(0.24, 0.34, 1));
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(beamGeo, trimMat);
    beam.position.set(side * (TRACK_WIDTH / 2 + 0.08), SKY_PLATFORM_Y - 0.16, 0);
    beam.scale.z = bridgeLen + 0.3;
    addCartoonOutline(beam, 1.04);
    group.add(beam);
  }

  // Low cartoon side safety railings along the top edges
  const railMat = getToonMaterial(isPark ? 0xd99b52 : 0x8f5630);
  const railGeo = getSharedGeometry('sky:unit_rail', () => new THREE.BoxGeometry(0.14, 0.12, 1));
  for (const side of [-1, 1]) {
    const topRail = new THREE.Mesh(railGeo, railMat);
    topRail.position.set(side * (TRACK_WIDTH / 2 - 0.12), SKY_PLATFORM_Y + 0.36, 0);
    topRail.scale.z = bridgeLen;
    addCartoonOutline(topRail, 1.04);
    group.add(topRail);
  }

  // Underside cross-girders supporting the deck (kept safely above ground jump apex)
  const girderGeo = getSharedGeometry(
    'sky:cross_girder',
    () => new THREE.BoxGeometry(TRACK_WIDTH + 1.4, 0.22, 0.36)
  );
  const postMat = getToonMaterial(isPark ? 0x6b3e1b : 0x4b2814);
  const pillarX = TRACK_WIDTH / 2 + 0.55; // ±4.15 — strictly outside ±3.6 road edges
  const pillarH = SKY_PLATFORM_Y - 0.22;
  const pillarGeo = isPark
    ? getSharedGeometry('sky:park_pillar', () => new THREE.CylinderGeometry(0.22, 0.26, pillarH, 8))
    : getSharedGeometry('sky:canyon_pillar', () => new THREE.BoxGeometry(0.42, pillarH, 0.42));
  const collarGeo = getSharedGeometry(
    'sky:pillar_collar',
    () => new THREE.BoxGeometry(0.60, 0.20, 0.60)
  );
  const railPostGeo = getSharedGeometry(
    'sky:rail_post',
    () => new THREE.BoxGeometry(0.20, 0.52, 0.20)
  );

  // Park vine/lantern shared resources
  const vineMat = getToonMaterial(0x3ca342);
  const vineGeo = getSharedGeometry('sky:park_vine', () => new THREE.DodecahedronGeometry(0.26, 0));
  const lanternBodyMat = getSharedBasicMaterial({ color: 0xffe066 });
  const lanternCapMat = getToonMaterial(0x2a2438);
  const lanternBodyGeo = getSharedGeometry(
    'sky:lantern_body',
    () => new THREE.CylinderGeometry(0.14, 0.14, 0.26, 8)
  );
  const lanternCapGeo = getSharedGeometry(
    'sky:lantern_cap',
    () => new THREE.ConeGeometry(0.19, 0.14, 8)
  );

  // Canyon trestle X cross-brace shared resources
  const braceGeo = getSharedGeometry('sky:canyon_brace', () => new THREE.BoxGeometry(0.14, 3.0, 0.18));
  const ironMat = getToonMaterial(0x334155);

  // Place stilt bays evenly along bridge length
  const bayCount = Math.max(2, Math.round(bridgeLen / 10));
  for (let i = 0; i <= bayCount; i++) {
    const zLocal = -bridgeLen / 2 + 0.8 + (i * (bridgeLen - 1.6)) / bayCount;

    const girder = new THREE.Mesh(girderGeo, trimMat);
    girder.position.set(0, SKY_PLATFORM_Y - 0.34, zLocal);
    addCartoonOutline(girder, 1.04);
    group.add(girder);

    for (const side of [-1, 1]) {
      const px = side * pillarX;
      const pillar = new THREE.Mesh(pillarGeo, postMat);
      pillar.position.set(px, pillarH / 2, zLocal);
      pillar.castShadow = true;
      addCartoonOutline(pillar, 1.06);
      group.add(pillar);

      const collar = new THREE.Mesh(collarGeo, isPark ? trimMat : ironMat);
      collar.position.set(px, 0.10, zLocal);
      addCartoonOutline(collar, 1.06);
      group.add(collar);

      const rPost = new THREE.Mesh(railPostGeo, postMat);
      rPost.position.set(side * (TRACK_WIDTH / 2 - 0.12), SKY_PLATFORM_Y + 0.26, zLocal);
      addCartoonOutline(rPost, 1.06);
      group.add(rPost);

      if (isPark) {
        // Leafy vine tufts draping outside the boardwalk edge
        const vine = new THREE.Mesh(vineGeo, vineMat);
        vine.position.set(side * (TRACK_WIDTH / 2 + 0.22), SKY_PLATFORM_Y - 0.18, zLocal + (i % 2 === 0 ? 0.2 : -0.2));
        vine.scale.set(0.95, 1.25, 1.15);
        addCartoonOutline(vine, 1.09);
        group.add(vine);

        // Warm golden hanging lanterns on alternating posts
        if (i % 2 === 0) {
          const lx = side * (TRACK_WIDTH / 2 - 0.12);
          const ly = SKY_PLATFORM_Y + 0.68;
          const lantern = new THREE.Mesh(lanternBodyGeo, lanternBodyMat);
          lantern.position.set(lx, ly, zLocal);
          group.add(lantern);

          const cap = new THREE.Mesh(lanternCapGeo, lanternCapMat);
          cap.position.set(lx, ly + 0.18, zLocal);
          addCartoonOutline(cap, 1.08);
          group.add(cap);
        }
      } else {
        // Canyon timber trestle X cross-braces on the outer side of the stilts (never inside road!)
        if (i < bayCount) {
          const nextZ = -bridgeLen / 2 + 0.8 + ((i + 1) * (bridgeLen - 1.6)) / bayCount;
          const midZ = (zLocal + nextZ) * 0.5;
          for (const dir of [-1, 1]) {
            const brace = new THREE.Mesh(braceGeo, postMat);
            brace.position.set(px + side * 0.18, pillarH * 0.5, midZ);
            brace.rotation.x = dir * 1.12;
            brace.scale.y = Math.max(0.8, Math.hypot(nextZ - zLocal, pillarH * 0.82) / 3.0);
            group.add(brace);
          }
        }
      }
    }
  }

  return {
    id,
    startS,
    endS,
    topY: SKY_PLATFORM_Y,
    deckThickness: SKY_PLATFORM_DECK_THICKNESS,
    biome,
    mesh: group,
  };
}

/**
 * Builds an ACME cartoon coiled springboard trampoline sitting flush on the road.
 * 100% shared geometries, materials, and cached bullseye CanvasTexture.
 */
export function createAcmeTrampoline(
  id: number,
  s: number,
  lane: number,
  centerX: number
): TrampolineInstance {
  const group = new THREE.Group();
  group.position.set(centerX, 0, -s);

  const baseMat = getToonMaterial(0x1f1f29);
  const springMat = getToonMaterial(0xfacc15);
  const padSideMat = getToonMaterial(0xdc2626);
  const padTopMat = getToonMaterial(0xffffff, { map: createTrampolinePadTexture() });

  // Ground base ring flush on road
  const base = new THREE.Mesh(
    getSharedGeometry('tramp:base', () => new THREE.CylinderGeometry(0.96, 1.06, 0.12, 16)),
    baseMat
  );
  base.position.y = 0.06;
  base.receiveShadow = true;
  addCartoonOutline(base, 1.05);
  group.add(base);

  // Stacked coiled cartoon spring rings
  const coilGeo = getSharedGeometry('tramp:coil', () => new THREE.TorusGeometry(0.56, 0.085, 8, 18));
  for (let i = 0; i < 2; i++) {
    const coil = new THREE.Mesh(coilGeo, springMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.18 + i * 0.16;
    addCartoonOutline(coil, 1.08);
    group.add(coil);
  }

  // Bright red-and-yellow bullseye springboard bounce pad
  const padMesh = new THREE.Mesh(
    getSharedGeometry('tramp:pad', () => new THREE.CylinderGeometry(0.92, 0.90, 0.14, 18)),
    [padSideMat, padTopMat, padSideMat]
  );
  padMesh.position.y = 0.44;
  padMesh.castShadow = true;
  padMesh.receiveShadow = true;
  addCartoonOutline(padMesh, 1.06);
  group.add(padMesh);

  // Glowing animated golden target ring floating above the trampoline pad
  const ringMesh = new THREE.Mesh(
    getSharedGeometry('tramp:glow_ring', () => new THREE.TorusGeometry(1.08, 0.065, 8, 22)),
    getSharedBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.85, depthWrite: false })
  );
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = 0.72;
  group.add(ringMesh);

  return {
    id,
    s,
    lane,
    centerX,
    halfWidth: 0.95,
    halfDepth: 0.95,
    triggered: false,
    mesh: group,
    padMesh,
    ringMesh,
    bounceAnim: 0,
  };
}
