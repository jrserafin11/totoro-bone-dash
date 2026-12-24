import * as THREE from 'three';
import {
  LAYER2_PLATFORM_HALF_WIDTH,
  LAYER2_PLATFORM_WIDTH,
  LAYER2_PLATFORM_Y,
  LAYER2_RAMP_LENGTH,
  LAYER3_DECK_THICKNESS,
  LAYER3_GHOST_OPACITY,
  LAYER3_SKYWAY_Y,
  SKY_PLATFORM_DECK_THICKNESS,
  SKY_PLATFORM_Y,
  TRACK_WIDTH,
} from '../game/config';
import type {
  BiomeId,
  LanePlatformInstance,
  Layer2PlatformTheme,
  Layer3SkywayInstance,
  SkyPlatformInstance,
  TrampolineInstance,
} from '../game/types';
import {
  addCartoonOutline,
  createAlleyBrickTexture,
  createAlleyRooftopTexture,
  createAlpsSkywayTexture,
  createBoardwalkTexture,
  createCanyonTrestleTexture,
  createRampChevronTexture,
  createRooftopRunnerTexture,
  createTrampolinePadTexture,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonGradientMap,
  getToonMaterial,
  markSharedMaterial,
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

function buildRampWedgeGeometry(): THREE.BufferGeometry {
  // Right-triangle solid wedge sloping from z=+LAYER2_RAMP_LENGTH (y=0) up to z=0 (y=LAYER2_PLATFORM_Y)
  const hw = LAYER2_PLATFORM_HALF_WIDTH;
  const h = LAYER2_PLATFORM_Y - 0.04;
  const l = LAYER2_RAMP_LENGTH;

  const positions = new Float32Array([
    // Left side triangle (-hw, facing -X)
    -hw, 0, l, -hw, h, 0, -hw, 0, 0,
    // Right side triangle (+hw, facing +X)
    hw, 0, l, hw, 0, 0, hw, h, 0,
    // Back vertical face (z=0, facing -Z)
    -hw, 0, 0, -hw, h, 0, hw, h, 0,
    -hw, 0, 0, hw, h, 0, hw, 0, 0,
    // Bottom face (y=0, facing -Y)
    -hw, 0, l, -hw, 0, 0, hw, 0, 0,
    -hw, 0, l, hw, 0, 0, hw, 0, l,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildRampSlopeFaceGeometry(): THREE.BufferGeometry {
  // Sloped top deck plane with UVs aligned so yellow/black chevrons point UP toward z=0, y=2.0
  const hw = LAYER2_PLATFORM_HALF_WIDTH;
  const h = LAYER2_PLATFORM_Y;
  const l = LAYER2_RAMP_LENGTH;

  const positions = new Float32Array([
    -hw, 0.02, l, hw, 0.02, l, hw, h, 0,
    -hw, 0.02, l, hw, h, 0, -hw, h, 0,
  ]);
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 2,
    0, 0, 1, 2, 0, 2,
  ]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function pickDefaultLayer2Theme(biome: BiomeId, id: number): Layer2PlatformTheme {
  if (biome === 'park') {
    const options: Layer2PlatformTheme[] = ['park_camper', 'park_trailer', 'park_deck'];
    return options[id % options.length];
  }
  if (biome === 'alley') {
    return id % 2 === 0 ? 'alley_van' : 'alley_dumpster';
  }
  if (biome === 'alps') {
    return id % 2 === 0 ? 'alps_snowcat' : 'alps_lodge';
  }
  return id % 3 === 0 ? 'canyon_shelf' : 'canyon_boxcar';
}

/**
 * Builds a clean, cartoon-inked 1-lane-wide (~1.95w) Layer 2 jumpable rooftop platform
 * with flat runnable top at y = LAYER2_PLATFORM_Y (2.0) and optional front ramp.
 * Only the single UV-tiled roof cap BoxGeometry is unshared (disposed cleanly by
 * disposeObject3DResources); every other geometry, material, and texture is shared.
 */
export function createLanePlatform(
  id: number,
  biome: BiomeId,
  lane: -1 | 0 | 1,
  centerX: number,
  startS: number,
  endS: number,
  hasRamp: boolean,
  explicitTheme?: Layer2PlatformTheme
): LanePlatformInstance {
  const theme = explicitTheme ?? pickDefaultLayer2Theme(biome, id);
  const len = Math.max(10, endS - startS);
  const centerS = (startS + endS) * 0.5;
  const hw = LAYER2_PLATFORM_HALF_WIDTH;

  const group = new THREE.Group();
  group.position.set(centerX, 0, -centerS);

  // Single unshared UV-tiled flat runnable roof cap (top flush at y = 2.0)
  const roofTex =
    theme === 'park_deck' ? createBoardwalkTexture() : createRooftopRunnerTexture(biome);
  const roofMat = getToonMaterial(0xffffff, { map: roofTex });
  const roofCap = new THREE.Mesh(
    createTiledDeckGeometry(
      LAYER2_PLATFORM_WIDTH,
      0.14,
      len,
      1,
      Math.max(1, Math.round(len / 5.5))
    ),
    roofMat
  );
  roofCap.position.set(0, LAYER2_PLATFORM_Y - 0.07, 0);
  roofCap.receiveShadow = true;
  roofCap.castShadow = true;
  group.add(roofCap);

  // Shared unit geometries
  const unitBoxGeo = getSharedGeometry('l2:unit_box', () => new THREE.BoxGeometry(1, 1, 1));
  const wheelGeo = getSharedGeometry(
    'l2:wheel',
    () => new THREE.CylinderGeometry(0.32, 0.32, 0.16, 12)
  );
  const hubGeo = getSharedGeometry(
    'l2:wheel_hub',
    () => new THREE.CylinderGeometry(0.14, 0.14, 0.19, 8)
  );
  const wheelMat = getToonMaterial(0x1f1f29);
  const hubMat = getToonMaterial(0xe5e7eb);
  const glassMat = getToonMaterial(0xbae6fd);
  const trimInkMat = getToonMaterial(0x181822);

  if (theme === 'park_camper' || theme === 'park_trailer') {
    const isCamper = theme === 'park_camper';
    const bodyColor = isCamper ? 0x2ec4b6 : 0xffca3a;
    const stripeColor = isCamper ? 0xff6b5b : 0xf97316;
    const awningColor = isCamper ? 0xfff8e7 : 0x22c55e;

    // Main cartoon camper / trailer hull
    const body = new THREE.Mesh(unitBoxGeo, getToonMaterial(bodyColor));
    body.position.set(0, 1.07, 0);
    body.scale.set(LAYER2_PLATFORM_WIDTH - 0.1, 1.58, len - 0.16);
    body.castShadow = true;
    body.receiveShadow = true;
    addCartoonOutline(body, 1.025);
    group.add(body);

    // Lower cream skirt / accent belt
    const belt = new THREE.Mesh(unitBoxGeo, getToonMaterial(isCamper ? 0xfff8e7 : 0xfff3d1));
    belt.position.set(0, 0.62, 0);
    belt.scale.set(LAYER2_PLATFORM_WIDTH - 0.04, 0.44, len - 0.1);
    group.add(belt);

    // Racing trim stripe running down sides
    const stripe = new THREE.Mesh(unitBoxGeo, getToonMaterial(stripeColor));
    stripe.position.set(0, 0.90, 0);
    stripe.scale.set(LAYER2_PLATFORM_WIDTH - 0.02, 0.14, len - 0.08);
    group.add(stripe);

    // Side windows & rolled awning bars
    const winCount = Math.max(2, Math.floor(len / 4.2));
    for (let i = 0; i < winCount; i++) {
      const zOff = -len * 0.5 + 2.2 + (i * (len - 4.4)) / Math.max(1, winCount - 1);
      for (const side of [-1, 1]) {
        const win = new THREE.Mesh(unitBoxGeo, glassMat);
        win.position.set(side * (hw - 0.03), 1.32, zOff);
        win.scale.set(0.06, 0.46, 1.45);
        addCartoonOutline(win, 1.08);
        group.add(win);
      }
    }

    // Bright cartoon side awnings
    const awningMat = getToonMaterial(awningColor);
    for (const side of [-1, 1]) {
      const awning = new THREE.Mesh(unitBoxGeo, awningMat);
      awning.position.set(side * (hw + 0.08), 1.72, 0);
      awning.scale.set(0.24, 0.10, len * 0.68);
      awning.rotation.z = side * -0.28;
      addCartoonOutline(awning, 1.06);
      group.add(awning);
    }

    // Front bumper & glowing cartoon headlights (visible at s = startS)
    const bumper = new THREE.Mesh(unitBoxGeo, hubMat);
    bumper.position.set(0, 0.42, len * 0.5 + 0.04);
    bumper.scale.set(LAYER2_PLATFORM_WIDTH - 0.12, 0.18, 0.16);
    addCartoonOutline(bumper, 1.06);
    group.add(bumper);

    const headlightMat = getSharedBasicMaterial({ color: 0xfef08a });
    const headlightGeo = getSharedGeometry('l2:headlight', () => new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10));
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(headlightGeo, headlightMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(side * 0.56, 0.72, len * 0.5 + 0.02);
      group.add(hl);
    }

    // Cartoon wheels seated flush on y = 0
    const wheelPairs = len >= 18 ? 3 : 2;
    for (let i = 0; i < wheelPairs; i++) {
      const wz = -len * 0.34 + (i * (len * 0.68)) / Math.max(1, wheelPairs - 1);
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(side * (hw - 0.06), 0.32, wz);
        addCartoonOutline(w, 1.08);
        group.add(w);

        const h = new THREE.Mesh(hubGeo, hubMat);
        h.rotation.z = Math.PI / 2;
        h.position.set(side * (hw + 0.02), 0.32, wz);
        group.add(h);
      }
    }
  } else if (theme === 'park_deck') {
    // Raised wooden Park Deck with sturdy timber posts and leafy side planter boxes
    const postMat = getToonMaterial(0x7c441c);
    const bushMat = getToonMaterial(0x3ca342);
    const girder = new THREE.Mesh(unitBoxGeo, postMat);
    girder.position.set(0, LAYER2_PLATFORM_Y - 0.24, 0);
    girder.scale.set(LAYER2_PLATFORM_WIDTH - 0.04, 0.24, len - 0.04);
    addCartoonOutline(girder, 1.03);
    group.add(girder);

    const postCount = Math.max(3, Math.round(len / 5.5) + 1);
    for (let i = 0; i < postCount; i++) {
      const pz = -len * 0.5 + 0.7 + (i * (len - 1.4)) / (postCount - 1);
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(unitBoxGeo, postMat);
        post.position.set(side * (hw - 0.16), 0.94, pz);
        post.scale.set(0.24, 1.88, 0.24);
        post.castShadow = true;
        addCartoonOutline(post, 1.07);
        group.add(post);

        if (i < postCount - 1 && i % 2 === 0) {
          const planter = new THREE.Mesh(unitBoxGeo, getToonMaterial(0x9a5c2d));
          planter.position.set(side * (hw - 0.22), 0.28, pz + 1.1);
          planter.scale.set(0.38, 0.56, 1.45);
          addCartoonOutline(planter, 1.06);
          group.add(planter);

          const bush = new THREE.Mesh(
            getSharedGeometry('l2:bush', () => new THREE.DodecahedronGeometry(0.32, 0)),
            bushMat
          );
          bush.position.set(side * (hw - 0.22), 0.72, pz + 1.1);
          bush.scale.set(0.9, 0.78, 1.5);
          addCartoonOutline(bush, 1.08);
          group.add(bush);
        }
      }
    }
  } else if (theme === 'alley_van') {
    // Parked twilight Delivery Van / Box Truck with bright cream/slate contrast & warm headlights
    const hullMat = getToonMaterial(0xe2e8f0);
    const stripeMat = getToonMaterial(0x5c7cfa);
    const cabMat = getToonMaterial(0x3b82f6);
    const bumperMat = getToonMaterial(0x64748b);

    const hull = new THREE.Mesh(unitBoxGeo, hullMat);
    hull.position.set(0, 1.12, 0);
    hull.scale.set(LAYER2_PLATFORM_WIDTH - 0.08, 1.54, len - 0.20);
    hull.castShadow = true;
    hull.receiveShadow = true;
    addCartoonOutline(hull, 1.025);
    group.add(hull);

    // Cobalt-blue racing stripe along the cargo box
    const stripe = new THREE.Mesh(unitBoxGeo, stripeMat);
    stripe.position.set(0, 0.94, 0);
    stripe.scale.set(LAYER2_PLATFORM_WIDTH - 0.02, 0.26, len - 0.14);
    group.add(stripe);

    // Front dark-tinted windshield facing player (+Z)
    const windshield = new THREE.Mesh(unitBoxGeo, glassMat);
    windshield.position.set(0, 1.42, len * 0.5 - 0.06);
    windshield.scale.set(LAYER2_PLATFORM_WIDTH - 0.34, 0.52, 0.08);
    addCartoonOutline(windshield, 1.06);
    group.add(windshield);

    const cabAccent = new THREE.Mesh(unitBoxGeo, cabMat);
    cabAccent.position.set(0, 0.72, len * 0.5 - 0.05);
    cabAccent.scale.set(LAYER2_PLATFORM_WIDTH - 0.12, 0.42, 0.12);
    group.add(cabAccent);

    const bumper = new THREE.Mesh(unitBoxGeo, bumperMat);
    bumper.position.set(0, 0.40, len * 0.5 + 0.04);
    bumper.scale.set(LAYER2_PLATFORM_WIDTH - 0.10, 0.20, 0.18);
    addCartoonOutline(bumper, 1.06);
    group.add(bumper);

    // Glowing yellow headlights for high-contrast twilight visibility
    const hlMat = getSharedBasicMaterial({ color: 0xfef08a });
    const hlGeo = getSharedGeometry('l2:headlight', () => new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10));
    for (const side of [-1, 1]) {
      const hl = new THREE.Mesh(hlGeo, hlMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(side * 0.58, 0.72, len * 0.5 + 0.03);
      group.add(hl);
    }

    const wheelPairs = len >= 18 ? 3 : 2;
    for (let i = 0; i < wheelPairs; i++) {
      const wz = -len * 0.34 + (i * (len * 0.68)) / Math.max(1, wheelPairs - 1);
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(side * (hw - 0.06), 0.32, wz);
        addCartoonOutline(w, 1.08);
        group.add(w);

        const h = new THREE.Mesh(hubGeo, hubMat);
        h.rotation.z = Math.PI / 2;
        h.position.set(side * (hw + 0.02), 0.32, wz);
        group.add(h);
      }
    }
  } else if (theme === 'alley_dumpster') {
    // Classic bright teal-green alley metal Dumpster with corrugated ribs & yellow caution trim
    const binMat = getToonMaterial(0x1f9d78);
    const ribMat = getToonMaterial(0x147058);
    const trimMat = getToonMaterial(0xfbbf24);

    const hull = new THREE.Mesh(unitBoxGeo, binMat);
    hull.position.set(0, 1.06, 0);
    hull.scale.set(LAYER2_PLATFORM_WIDTH - 0.08, 1.62, len - 0.16);
    hull.castShadow = true;
    hull.receiveShadow = true;
    addCartoonOutline(hull, 1.025);
    group.add(hull);

    // Thick yellow caution bumper stripe wrapping around dumpster
    const stripe = new THREE.Mesh(unitBoxGeo, trimMat);
    stripe.position.set(0, 1.50, 0);
    stripe.scale.set(LAYER2_PLATFORM_WIDTH - 0.02, 0.16, len - 0.10);
    group.add(stripe);

    const lowerLip = new THREE.Mesh(unitBoxGeo, ribMat);
    lowerLip.position.set(0, 0.42, 0);
    lowerLip.scale.set(LAYER2_PLATFORM_WIDTH - 0.02, 0.18, len - 0.10);
    group.add(lowerLip);

    // Vertical corrugated reinforcement ribs
    const ribCount = Math.max(3, Math.floor(len / 3.4));
    for (let i = 0; i <= ribCount; i++) {
      const rz = -len * 0.5 + 0.55 + (i * (len - 1.1)) / ribCount;
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(unitBoxGeo, ribMat);
        rib.position.set(side * (hw - 0.01), 1.04, rz);
        rib.scale.set(0.08, 1.52, 0.16);
        group.add(rib);
      }
    }

    // Front steel forklift bumper pockets
    for (const side of [-1, 1]) {
      const handle = new THREE.Mesh(unitBoxGeo, trimInkMat);
      handle.position.set(side * 0.56, 0.94, len * 0.5 + 0.03);
      handle.scale.set(0.28, 0.16, 0.14);
      group.add(handle);
    }

    // Compact dark steel caster wheels at corners
    for (const wz of [-len * 0.36, len * 0.36]) {
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.scale.setScalar(0.68);
        w.position.set(side * (hw - 0.18), 0.22, wz);
        addCartoonOutline(w, 1.08);
        group.add(w);
      }
    }
  } else if (theme === 'alps_snowcat') {
    // Bold red/orange Alpine Snowcat Groomer with chunky dark treads & yellow roof beacon
    const cabRedMat = getToonMaterial(0xe63946);
    const orangeTrimMat = getToonMaterial(0xff7a18);
    const treadMat = getToonMaterial(0x1f2433);
    const glassMat = getSharedBasicMaterial({ color: 0xbae6fd });
    const beaconMat = getSharedBasicMaterial({ color: 0xfacc15 });
    const snowBladeMat = getToonMaterial(0xe2e8f0);

    const chassis = new THREE.Mesh(unitBoxGeo, cabRedMat);
    chassis.position.set(0, 1.08, 0);
    chassis.scale.set(LAYER2_PLATFORM_WIDTH - 0.14, 1.48, len - 0.34);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    addCartoonOutline(chassis, 1.025);
    group.add(chassis);

    // Thick high-visibility amber safety stripe
    const stripe = new THREE.Mesh(unitBoxGeo, orangeTrimMat);
    stripe.position.set(0, 1.38, 0);
    stripe.scale.set(LAYER2_PLATFORM_WIDTH - 0.08, 0.22, len - 0.26);
    group.add(stripe);

    // Chunky caterpillar snow treads along left & right sides
    for (const side of [-1, 1]) {
      const tread = new THREE.Mesh(unitBoxGeo, treadMat);
      tread.position.set(side * (hw - 0.16), 0.36, 0);
      tread.scale.set(0.32, 0.56, len - 0.22);
      addCartoonOutline(tread, 1.04);
      group.add(tread);
    }

    // Front frost-blue cab windshield facing Totoro (+Z)
    const windshield = new THREE.Mesh(unitBoxGeo, glassMat);
    windshield.position.set(0, 1.34, len * 0.5 - 0.14);
    windshield.scale.set(LAYER2_PLATFORM_WIDTH - 0.44, 0.62, 0.10);
    group.add(windshield);

    // Front curved steel snow-plow blade flush below roof
    const blade = new THREE.Mesh(unitBoxGeo, snowBladeMat);
    blade.position.set(0, 0.40, len * 0.5 + 0.06);
    blade.scale.set(LAYER2_PLATFORM_WIDTH + 0.06, 0.48, 0.22);
    addCartoonOutline(blade, 1.04);
    group.add(blade);

    // Compact amber roof beacons on front corners
    const beaconGeo = getSharedGeometry('l2:snowcat_beacon', () => new THREE.CylinderGeometry(0.11, 0.13, 0.14, 8));
    for (const side of [-1, 1]) {
      const b = new THREE.Mesh(beaconGeo, beaconMat);
      b.position.set(side * (hw - 0.32), LAYER2_PLATFORM_Y + 0.07, len * 0.5 - 0.42);
      group.add(b);
    }
  } else if (theme === 'alps_lodge') {
    // Cozy Swiss Ski-Lodge timber deck with stone base, snowy eaves & crimson bunting trim
    const stoneMat = getToonMaterial(0x64748b);
    const timberMat = getToonMaterial(0x8d5524);
    const darkTimberMat = getToonMaterial(0x5c3118);
    const snowTrimMat = getToonMaterial(0xf0f9ff);
    const windowMat = getSharedBasicMaterial({ color: 0xfde68a });
    const buntingMat = getToonMaterial(0xe63946);

    const base = new THREE.Mesh(unitBoxGeo, stoneMat);
    base.position.set(0, 0.44, 0);
    base.scale.set(LAYER2_PLATFORM_WIDTH - 0.06, 0.88, len - 0.14);
    base.castShadow = true;
    base.receiveShadow = true;
    addCartoonOutline(base, 1.025);
    group.add(base);

    const cabin = new THREE.Mesh(unitBoxGeo, timberMat);
    cabin.position.set(0, 1.32, 0);
    cabin.scale.set(LAYER2_PLATFORM_WIDTH - 0.12, 1.04, len - 0.18);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    addCartoonOutline(cabin, 1.025);
    group.add(cabin);

    // Warm snowy overhang eave trim under the runnable deck
    const eave = new THREE.Mesh(unitBoxGeo, snowTrimMat);
    eave.position.set(0, 1.84, 0);
    eave.scale.set(LAYER2_PLATFORM_WIDTH + 0.08, 0.16, len - 0.06);
    group.add(eave);

    const bunting = new THREE.Mesh(unitBoxGeo, buntingMat);
    bunting.position.set(0, 1.66, 0);
    bunting.scale.set(LAYER2_PLATFORM_WIDTH - 0.02, 0.14, len - 0.10);
    group.add(bunting);

    // Cozy glowing golden lodge windows along the sides
    const winCount = Math.max(2, Math.floor(len / 3.4));
    for (let i = 0; i < winCount; i++) {
      const wz = -len * 0.5 + 1.2 + (i * (len - 2.4)) / Math.max(1, winCount - 1);
      for (const side of [-1, 1]) {
        const frame = new THREE.Mesh(unitBoxGeo, darkTimberMat);
        frame.position.set(side * (hw - 0.05), 1.26, wz);
        frame.scale.set(0.08, 0.52, 0.72);
        group.add(frame);

        const pane = new THREE.Mesh(unitBoxGeo, windowMat);
        pane.position.set(side * (hw - 0.03), 1.26, wz);
        pane.scale.set(0.06, 0.36, 0.54);
        group.add(pane);
      }
    }
  } else if (theme === 'canyon_boxcar') {
    // Looney Tunes rust-red western mine boxcar
    const carMat = getToonMaterial(0xb9382c);
    const doorMat = getToonMaterial(0x8e241b);
    const ironMat = getToonMaterial(0x334155);

    const hull = new THREE.Mesh(unitBoxGeo, carMat);
    hull.position.set(0, 1.10, 0);
    hull.scale.set(LAYER2_PLATFORM_WIDTH - 0.08, 1.54, len - 0.20);
    hull.castShadow = true;
    hull.receiveShadow = true;
    addCartoonOutline(hull, 1.025);
    group.add(hull);

    // Dark undercarriage chassis frame
    const chassis = new THREE.Mesh(unitBoxGeo, ironMat);
    chassis.position.set(0, 0.42, 0);
    chassis.scale.set(LAYER2_PLATFORM_WIDTH - 0.18, 0.22, len - 0.12);
    group.add(chassis);

    // Sliding side cargo doors
    for (const side of [-1, 1]) {
      const door = new THREE.Mesh(unitBoxGeo, doorMat);
      door.position.set(side * (hw - 0.02), 1.10, 0);
      door.scale.set(0.08, 1.32, Math.min(3.4, len * 0.28));
      addCartoonOutline(door, 1.06);
      group.add(door);
    }

    // Iron vertical structural ribs along boxcar sides
    const ribCount = Math.max(3, Math.floor(len / 3.8));
    for (let i = 0; i <= ribCount; i++) {
      const rz = -len * 0.5 + 0.5 + (i * (len - 1.0)) / ribCount;
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(unitBoxGeo, ironMat);
        rib.position.set(side * (hw - 0.01), 1.10, rz);
        rib.scale.set(0.09, 1.54, 0.14);
        group.add(rib);
      }
    }

    // Front iron bumper plate
    const bumper = new THREE.Mesh(unitBoxGeo, trimInkMat);
    bumper.position.set(0, 0.44, len * 0.5 + 0.02);
    bumper.scale.set(LAYER2_PLATFORM_WIDTH - 0.24, 0.24, 0.18);
    group.add(bumper);

    // Heavy iron bogie wheels at both ends
    for (const wz of [-len * 0.36, -len * 0.26, len * 0.26, len * 0.36]) {
      for (const side of [-1, 1]) {
        const w = new THREE.Mesh(wheelGeo, ironMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(side * (hw - 0.12), 0.32, wz);
        addCartoonOutline(w, 1.08);
        group.add(w);
      }
    }
  } else {
    // Canyon flat-topped sandstone rock shelf with bolted timber cap
    const lowerRock = new THREE.Mesh(unitBoxGeo, getToonMaterial(0xa44726));
    lowerRock.position.set(0, 0.55, 0);
    lowerRock.scale.set(LAYER2_PLATFORM_WIDTH - 0.12, 1.10, len - 0.16);
    lowerRock.castShadow = true;
    lowerRock.receiveShadow = true;
    addCartoonOutline(lowerRock, 1.03);
    group.add(lowerRock);

    const upperRock = new THREE.Mesh(unitBoxGeo, getToonMaterial(0xd9733b));
    upperRock.position.set(0, 1.46, 0);
    upperRock.scale.set(LAYER2_PLATFORM_WIDTH - 0.04, 0.80, len - 0.08);
    upperRock.castShadow = true;
    addCartoonOutline(upperRock, 1.03);
    group.add(upperRock);

    // Terracotta band stripe
    const band = new THREE.Mesh(unitBoxGeo, getToonMaterial(0xe9a156));
    band.position.set(0, 1.12, 0);
    band.scale.set(LAYER2_PLATFORM_WIDTH + 0.02, 0.20, len - 0.04);
    group.add(band);
  }

  // Optional sloped front ramp (yellow-and-black chevron wedge) at world [startS - 5.5, startS]
  if (hasRamp) {
    const wedgeGeo = getSharedGeometry('l2:ramp_wedge', buildRampWedgeGeometry);
    const slopeGeo = getSharedGeometry('l2:ramp_slope', buildRampSlopeFaceGeometry);
    const wedgeMat = getToonMaterial(0x1f1f29);
    const slopeMat = getToonMaterial(0xffffff, { map: createRampChevronTexture() });

    const wedge = new THREE.Mesh(wedgeGeo, wedgeMat);
    wedge.position.set(0, 0, len * 0.5);
    wedge.castShadow = true;
    wedge.receiveShadow = true;
    group.add(wedge);

    const slope = new THREE.Mesh(slopeGeo, slopeMat);
    slope.position.set(0, 0, len * 0.5);
    slope.receiveShadow = true;
    group.add(slope);

    // Dark side guard rails bordering the sloped ramp for instant mobile readability
    const railMat = getToonMaterial(0xfacc15);
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(unitBoxGeo, railMat);
      rail.position.set(side * (hw - 0.08), LAYER2_PLATFORM_Y * 0.5 + 0.08, len * 0.5 + LAYER2_RAMP_LENGTH * 0.5);
      rail.scale.set(0.12, 0.14, Math.hypot(LAYER2_RAMP_LENGTH, LAYER2_PLATFORM_Y));
      rail.rotation.x = Math.atan2(LAYER2_PLATFORM_Y, LAYER2_RAMP_LENGTH);
      addCartoonOutline(rail, 1.06);
      group.add(rail);
    }
  }

  return {
    id,
    lane,
    centerX,
    halfWidth: hw,
    startS,
    endS,
    topY: LAYER2_PLATFORM_Y,
    hasRamp,
    rampLength: hasRamp ? LAYER2_RAMP_LENGTH : 0,
    theme,
    biome,
    mesh: group,
  };
}

// ============================================================================
// Layer 3: Rare Long Elevated High Skyway Deck (y = 5.6, auto-translucent)
// ============================================================================

interface Layer3MaterialSet {
  all: THREE.Material[];
  parkDeck: THREE.MeshToonMaterial;
  canyonDeck: THREE.MeshToonMaterial;
  alleyDeck: THREE.MeshToonMaterial;
  alpsDeck: THREE.MeshToonMaterial;
  parkTrim: THREE.MeshToonMaterial;
  canyonTrim: THREE.MeshToonMaterial;
  alleyTrim: THREE.MeshToonMaterial;
  alpsTimber: THREE.MeshToonMaterial;
  alpsSnowTrim: THREE.MeshToonMaterial;
  alpsCable: THREE.MeshToonMaterial;
  alpsChairRed: THREE.MeshToonMaterial;
  parkRail: THREE.MeshToonMaterial;
  canyonRail: THREE.MeshToonMaterial;
  alleyParapet: THREE.MeshToonMaterial;
  alleyCap: THREE.MeshToonMaterial;
  alleyGlow: THREE.MeshBasicMaterial;
  alleyFacade: THREE.MeshToonMaterial;
  alleyWaterTowerWood: THREE.MeshToonMaterial;
  alleyAcMetal: THREE.MeshToonMaterial;
  alleySkylightGlass: THREE.MeshBasicMaterial;
  parkPost: THREE.MeshToonMaterial;
  canyonPost: THREE.MeshToonMaterial;
  vine: THREE.MeshToonMaterial;
  lanternBody: THREE.MeshBasicMaterial;
  lanternCap: THREE.MeshToonMaterial;
  goldArch: THREE.MeshToonMaterial;
  banner: THREE.MeshToonMaterial;
  star: THREE.MeshBasicMaterial;
  secretTrim: THREE.MeshToonMaterial;
  secretGlow: THREE.MeshBasicMaterial;
  outline: THREE.MeshBasicMaterial;
}

let layer3Materials: Layer3MaterialSet | null = null;
let currentLayer3Opacity = LAYER3_GHOST_OPACITY;

function makeLayer3Toon(
  color: number,
  map?: THREE.Texture
): THREE.MeshToonMaterial {
  const mat = markSharedMaterial(
    new THREE.MeshToonMaterial({
      color,
      gradientMap: getToonGradientMap(),
      map: map ?? null,
      transparent: true,
      opacity: currentLayer3Opacity,
      depthWrite: currentLayer3Opacity >= 0.85,
    })
  );
  return mat;
}

function makeLayer3Basic(
  color: number,
  side: THREE.Side = THREE.FrontSide
): THREE.MeshBasicMaterial {
  return markSharedMaterial(
    new THREE.MeshBasicMaterial({
      color,
      side,
      transparent: true,
      opacity: currentLayer3Opacity,
      depthWrite: currentLayer3Opacity >= 0.85,
    })
  );
}

function getLayer3Materials(): Layer3MaterialSet {
  if (layer3Materials) return layer3Materials;

  const parkDeck = makeLayer3Toon(0xffe9b5, createBoardwalkTexture());
  const canyonDeck = makeLayer3Toon(0xffffff, createCanyonTrestleTexture());
  const alleyDeck = makeLayer3Toon(0xffffff, createAlleyRooftopTexture());
  const alpsDeck = makeLayer3Toon(0xffffff, createAlpsSkywayTexture());
  const parkTrim = makeLayer3Toon(0x7c441c);
  const canyonTrim = makeLayer3Toon(0x562f18);
  const alleyTrim = makeLayer3Toon(0x475569);
  const alpsTimber = makeLayer3Toon(0x8d5524);
  const alpsSnowTrim = makeLayer3Toon(0xe0f2fe);
  const alpsCable = makeLayer3Toon(0x334155);
  const alpsChairRed = makeLayer3Toon(0xe63946);
  const parkRail = makeLayer3Toon(0xfacc15);
  const canyonRail = makeLayer3Toon(0x9a5c32);
  const alleyParapet = makeLayer3Toon(0xffffff, createAlleyBrickTexture());
  const alleyCap = makeLayer3Toon(0xcbd5e1);
  const alleyGlow = makeLayer3Basic(0xfde68a);
  const alleyFacade = makeLayer3Toon(0x4b425c, createAlleyBrickTexture());
  const alleyWaterTowerWood = makeLayer3Toon(0xa46b3b);
  const alleyAcMetal = makeLayer3Toon(0x94a3b8);
  const alleySkylightGlass = makeLayer3Basic(0x7dd3fc);
  const parkPost = makeLayer3Toon(0x6b3e1b);
  const canyonPost = makeLayer3Toon(0x4b2814);
  const vine = makeLayer3Toon(0x3ca342);
  const lanternBody = makeLayer3Basic(0xffe066);
  const lanternCap = makeLayer3Toon(0x2a2438);
  const goldArch = makeLayer3Toon(0xffd43b);
  const banner = makeLayer3Toon(0xff4757);
  const star = makeLayer3Basic(0xfff3b0);
  const secretTrim = makeLayer3Toon(0x38bdf8);
  const secretGlow = makeLayer3Basic(0x7dd3fc);
  const outline = makeLayer3Basic(0x161221, THREE.BackSide);

  layer3Materials = {
    all: [
      parkDeck,
      canyonDeck,
      alleyDeck,
      alpsDeck,
      parkTrim,
      canyonTrim,
      alleyTrim,
      alpsTimber,
      alpsSnowTrim,
      alpsCable,
      alpsChairRed,
      parkRail,
      canyonRail,
      alleyParapet,
      alleyCap,
      alleyGlow,
      alleyFacade,
      alleyWaterTowerWood,
      alleyAcMetal,
      alleySkylightGlass,
      parkPost,
      canyonPost,
      vine,
      lanternBody,
      lanternCap,
      goldArch,
      banner,
      star,
      secretTrim,
      secretGlow,
      outline,
    ],
    parkDeck,
    canyonDeck,
    alleyDeck,
    alpsDeck,
    parkTrim,
    canyonTrim,
    alleyTrim,
    alpsTimber,
    alpsSnowTrim,
    alpsCable,
    alpsChairRed,
    parkRail,
    canyonRail,
    alleyParapet,
    alleyCap,
    alleyGlow,
    alleyFacade,
    alleyWaterTowerWood,
    alleyAcMetal,
    alleySkylightGlass,
    parkPost,
    canyonPost,
    vine,
    lanternBody,
    lanternCap,
    goldArch,
    banner,
    star,
    secretTrim,
    secretGlow,
    outline,
  };
  return layer3Materials;
}

function addLayer3Outline(mesh: THREE.Mesh, scale: number, outlineMat: THREE.MeshBasicMaterial): void {
  const out = new THREE.Mesh(mesh.geometry, outlineMat);
  out.scale.setScalar(scale);
  mesh.add(out);
}

/**
 * Smoothly updates the shared Layer 3 overhead material set opacity without
 * flipping `transparent` (zero shader recompilation hitches, zero GPU leaks).
 */
export function setLayer3OverheadOpacity(alpha: number): void {
  const clamped = Math.max(0.05, Math.min(1.0, alpha));
  currentLayer3Opacity = clamped;
  const set = getLayer3Materials();
  const writeDepth = clamped >= 0.85;
  for (const mat of set.all) {
    if (mat === set.outline) {
      mat.opacity = clamped <= 0.2 ? clamped * 0.45 : clamped;
      mat.depthWrite = false;
    } else {
      mat.opacity = clamped;
      mat.depthWrite = writeDepth;
    }
  }
}

export function getLayer3OverheadState(): {
  opacity: number;
  depthWrite: boolean;
  materialCount: number;
} {
  const set = getLayer3Materials();
  return {
    opacity: currentLayer3Opacity,
    depthWrite: set.parkDeck.depthWrite,
    materialCount: set.all.length,
  };
}

/**
 * Builds one chunk of a rare, multi-segment Layer 3 High Skyway Deck at y = 5.6.
 * Outer ground-to-skyway support pillars sit strictly outside |x| = 4.3 so
 * ground lanes and Layer 2 rooftop platforms underneath stay 100% clear.
 * Only the single UV-tiled deck BoxGeometry is unshared (disposed cleanly by
 * disposeObject3DResources); every other geometry and material is shared.
 */
export function createLayer3SkywayChunk(
  id: number,
  skywayGroupId: number,
  biome: BiomeId,
  startS: number,
  endS: number,
  isStartChunk: boolean,
  isEndChunk: boolean,
  trampoline: TrampolineInstance | null,
  isGlideSecret = false
): Layer3SkywayInstance {
  const chunkLen = Math.max(8, endS - startS);
  const centerS = (startS + endS) * 0.5;
  const isPark = biome === 'park';
  const isAlley = biome === 'alley';
  const isAlps = biome === 'alps';
  const mats = getLayer3Materials();

  const group = new THREE.Group();
  group.position.set(0, 0, -centerS);

  // Single unshared UV-tiled deck geometry (disposed cleanly with segment group)
  const deckMat = isPark
    ? mats.parkDeck
    : isAlley
      ? mats.alleyDeck
      : isAlps
        ? mats.alpsDeck
        : mats.canyonDeck;
  const deck = new THREE.Mesh(
    createTiledDeckGeometry(
      TRACK_WIDTH,
      LAYER3_DECK_THICKNESS,
      chunkLen,
      1,
      Math.max(1, Math.round(chunkLen / 6.5))
    ),
    deckMat
  );
  deck.position.set(0, LAYER3_SKYWAY_Y - LAYER3_DECK_THICKNESS / 2, 0);
  deck.receiveShadow = true;
  deck.castShadow = false;
  group.add(deck);

  // Shared overhead trim beams & safety rails (auto-translucent!)
  const trimMat = isPark
    ? mats.parkTrim
    : isAlley
      ? mats.alleyTrim
      : isAlps
        ? mats.alpsTimber
        : mats.canyonTrim;
  const railMat = isGlideSecret
    ? mats.secretTrim
    : isPark
      ? mats.parkRail
      : isAlley
        ? mats.alleyCap
        : isAlps
          ? mats.alpsSnowTrim
          : mats.canyonRail;
  const postMat = isPark
    ? mats.parkPost
    : isAlley
      ? mats.alleyTrim
      : isAlps
        ? mats.alpsTimber
        : mats.canyonPost;

  const beamGeo = getSharedGeometry('l3:unit_beam', () => new THREE.BoxGeometry(0.28, 0.36, 1));
  const railGeo = getSharedGeometry('l3:unit_rail', () => new THREE.BoxGeometry(0.16, 0.14, 1));
  const parapetGeo = getSharedGeometry('l3:unit_parapet', () => new THREE.BoxGeometry(0.26, 0.48, 1));
  const chimneyGeo = getSharedGeometry('l3:chimney', () => new THREE.BoxGeometry(0.54, 1.05, 0.54));
  const chimneyCapGeo = getSharedGeometry('l3:chimney_cap', () => new THREE.BoxGeometry(0.68, 0.14, 0.68));
  const skylightGeo = getSharedGeometry('l3:skylight', () => new THREE.BoxGeometry(0.42, 0.24, 1.35));
  const girderGeo = getSharedGeometry(
    'l3:cross_girder',
    () => new THREE.BoxGeometry(TRACK_WIDTH + 1.8, 0.24, 0.38)
  );
  const railPostGeo = getSharedGeometry(
    'l3:rail_post',
    () => new THREE.BoxGeometry(0.22, 0.58, 0.22)
  );
  const vineGeo = getSharedGeometry('l3:park_vine', () => new THREE.DodecahedronGeometry(0.28, 0));
  const lanternBodyGeo = getSharedGeometry(
    'l3:lantern_body',
    () => new THREE.CylinderGeometry(0.15, 0.15, 0.28, 8)
  );
  const lanternCapGeo = getSharedGeometry(
    'l3:lantern_cap',
    () => new THREE.ConeGeometry(0.21, 0.16, 8)
  );

  if (isAlley) {
    const facadeGeo = getSharedGeometry('l3:alley_facade_unit', () => new THREE.BoxGeometry(0.44, 1.68, 1));
    const facadeWinGeo = getSharedGeometry('l3:alley_facade_win', () => new THREE.BoxGeometry(0.08, 0.56, 0.44));
    const acBoxGeo = getSharedGeometry('l3:alley_ac_box', () => new THREE.BoxGeometry(0.86, 0.68, 1.18));
    const acLouverGeo = getSharedGeometry('l3:alley_ac_louver', () => new THREE.BoxGeometry(0.90, 0.28, 0.86));
    const acFanGeo = getSharedGeometry('l3:alley_ac_fan', () => new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10));
    const skylightFrameGeo = getSharedGeometry('l3:alley_sky_frame', () => new THREE.BoxGeometry(0.78, 0.22, 1.56));
    const skylightPaneGeo = getSharedGeometry('l3:alley_sky_pane', () => new THREE.BoxGeometry(0.68, 0.12, 1.44));
    const chimneyPotGeo = getSharedGeometry('l3:alley_chim_pot', () => new THREE.CylinderGeometry(0.11, 0.13, 0.30, 8));
    const wtLegGeo = getSharedGeometry('l3:wt_leg', () => new THREE.CylinderGeometry(0.055, 0.075, 1.35, 6));
    const wtDeckGeo = getSharedGeometry('l3:wt_deck', () => new THREE.BoxGeometry(1.42, 0.16, 1.42));
    const wtBarrelGeo = getSharedGeometry('l3:wt_barrel', () => new THREE.CylinderGeometry(0.62, 0.62, 1.28, 12));
    const wtHoopGeo = getSharedGeometry('l3:wt_hoop', () => new THREE.TorusGeometry(0.635, 0.036, 6, 14));
    const wtRoofGeo = getSharedGeometry('l3:wt_roof', () => new THREE.ConeGeometry(0.76, 0.64, 12));

    for (const side of [-1, 1]) {
      // Deep upper-story brick facade apron dropping strictly outside |x| >= 4.2 (never blocks Layer 1/2 lanes)
      const apron = new THREE.Mesh(facadeGeo, mats.alleyFacade);
      apron.position.set(side * 4.42, LAYER3_SKYWAY_Y - 0.88, 0);
      apron.scale.z = chunkLen;
      addLayer3Outline(apron, 1.02, mats.outline);
      group.add(apron);

      // Tiny glowing rooftop-floor apartment windows along the outer upper-story brick apron
      const winCount = Math.max(2, Math.floor(chunkLen / 4.2));
      for (let w = 0; w < winCount; w++) {
        const wz = -chunkLen / 2 + 2.1 + (w * (chunkLen - 4.2)) / Math.max(1, winCount - 1);
        const lit = (w + (side > 0 ? 1 : 0)) % 3 !== 0;
        const win = new THREE.Mesh(facadeWinGeo, lit ? mats.alleyGlow : mats.alleyTrim);
        win.position.set(side * 4.65, LAYER3_SKYWAY_Y - 0.82, wz);
        group.add(win);
        const winIn = new THREE.Mesh(facadeWinGeo, lit ? mats.alleyGlow : mats.alleyTrim);
        winIn.position.set(side * 4.19, LAYER3_SKYWAY_Y - 0.82, wz);
        group.add(winIn);
      }

      // Outer rooftop props positioned strictly outside the 3 running lanes (|x| >= 4.3)
      const propBayCount = Math.max(2, Math.round(chunkLen / 16));
      for (let p = 0; p < propBayCount; p++) {
        const zProp = -chunkLen / 2 + 5.2 + p * (chunkLen / propBayCount);
        const slot = (p + (side > 0 ? 2 : 0)) % 4;
        if (slot === 0) {
          // Iconic wooden city rooftop water tower!
          const wtGroup = new THREE.Group();
          wtGroup.position.set(side * 4.88, LAYER3_SKYWAY_Y + 0.05, zProp);
          for (const [lx, lz] of [
            [-0.44, -0.44],
            [0.44, -0.44],
            [-0.44, 0.44],
            [0.44, 0.44],
          ] as [number, number][]) {
            const leg = new THREE.Mesh(wtLegGeo, mats.alleyTrim);
            leg.position.set(lx, 0.65, lz);
            wtGroup.add(leg);
          }
          const wtDeck = new THREE.Mesh(wtDeckGeo, mats.alleyTrim);
          wtDeck.position.set(0, 1.32, 0);
          addLayer3Outline(wtDeck, 1.04, mats.outline);
          wtGroup.add(wtDeck);
          const barrel = new THREE.Mesh(wtBarrelGeo, mats.alleyWaterTowerWood);
          barrel.position.set(0, 2.04, 0);
          addLayer3Outline(barrel, 1.04, mats.outline);
          wtGroup.add(barrel);
          for (const hy of [1.72, 2.34]) {
            const hoop = new THREE.Mesh(wtHoopGeo, mats.alleyTrim);
            hoop.rotation.x = Math.PI / 2;
            hoop.position.set(0, hy, 0);
            wtGroup.add(hoop);
          }
          const roof = new THREE.Mesh(wtRoofGeo, mats.alleyTrim);
          roof.position.set(0, 3.00, 0);
          addLayer3Outline(roof, 1.05, mats.outline);
          wtGroup.add(roof);
          group.add(wtGroup);
        } else if (slot === 1) {
          // Chunky galvanized steel rooftop AC vent box
          const ac = new THREE.Group();
          ac.position.set(side * 4.62, LAYER3_SKYWAY_Y + 0.36, zProp);
          const box = new THREE.Mesh(acBoxGeo, mats.alleyAcMetal);
          addLayer3Outline(box, 1.05, mats.outline);
          const louver = new THREE.Mesh(acLouverGeo, mats.alleyTrim);
          const fan = new THREE.Mesh(acFanGeo, mats.alleyTrim);
          fan.position.set(0, 0.38, 0);
          ac.add(box, louver, fan);
          group.add(ac);
        } else if (slot === 2) {
          // Glowing glass rooftop skylight frame
          const sky = new THREE.Group();
          sky.position.set(side * 4.58, LAYER3_SKYWAY_Y + 0.14, zProp);
          const frame = new THREE.Mesh(skylightFrameGeo, mats.alleyTrim);
          addLayer3Outline(frame, 1.04, mats.outline);
          const pane = new THREE.Mesh(skylightPaneGeo, mats.alleySkylightGlass);
          pane.position.set(0, 0.14, 0);
          pane.rotation.z = side * -0.14;
          sky.add(frame, pane);
          group.add(sky);
        } else {
          // Brick chimney with stone cap and twin clay pots
          const ch = new THREE.Group();
          ch.position.set(side * 4.48, LAYER3_SKYWAY_Y + 0.42, zProp);
          const shaft = new THREE.Mesh(chimneyGeo, mats.alleyParapet);
          addLayer3Outline(shaft, 1.05, mats.outline);
          const chCap = new THREE.Mesh(chimneyCapGeo, mats.alleyCap);
          chCap.position.set(0, 0.56, 0);
          addLayer3Outline(chCap, 1.06, mats.outline);
          ch.add(shaft, chCap);
          for (const pz of [-0.14, 0.14]) {
            const pot = new THREE.Mesh(chimneyPotGeo, mats.alleyWaterTowerWood);
            pot.position.set(0, 0.74, pz);
            addLayer3Outline(pot, 1.08, mats.outline);
            ch.add(pot);
          }
          group.add(ch);
        }
      }
    }
  }

  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(beamGeo, trimMat);
    beam.position.set(side * (TRACK_WIDTH / 2 + 0.10), LAYER3_SKYWAY_Y - 0.18, 0);
    beam.scale.z = chunkLen + 0.2;
    addLayer3Outline(beam, 1.04, mats.outline);
    group.add(beam);

    if (isAlley) {
      const parapet = new THREE.Mesh(parapetGeo, mats.alleyParapet);
      parapet.position.set(side * (TRACK_WIDTH / 2 + 0.08), LAYER3_SKYWAY_Y + 0.26, 0);
      parapet.scale.z = chunkLen;
      addLayer3Outline(parapet, 1.03, mats.outline);
      group.add(parapet);

      const cap = new THREE.Mesh(railGeo, railMat);
      cap.position.set(side * (TRACK_WIDTH / 2 + 0.08), LAYER3_SKYWAY_Y + 0.55, 0);
      cap.scale.set(2.1, 0.95, chunkLen);
      addLayer3Outline(cap, 1.03, mats.outline);
      group.add(cap);
    } else {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(side * (TRACK_WIDTH / 2 - 0.10), LAYER3_SKYWAY_Y + 0.42, 0);
      rail.scale.z = chunkLen;
      addLayer3Outline(rail, 1.04, mats.outline);
      group.add(rail);
    }
  }

  // Subtle sky-blue leading-edge trim & twin wing crests marking Glide-Only Secret Skyways
  if (isGlideSecret && isStartChunk) {
    const leadBarGeo = getSharedGeometry(
      'l3:secret_lead_bar',
      () => new THREE.BoxGeometry(TRACK_WIDTH + 0.35, 0.24, 0.32)
    );
    const wingCrestGeo = getSharedGeometry(
      'l3:secret_wing_crest',
      () => new THREE.OctahedronGeometry(0.28, 0)
    );
    const leadZ = chunkLen / 2;

    const leadBar = new THREE.Mesh(leadBarGeo, mats.secretTrim);
    leadBar.position.set(0, LAYER3_SKYWAY_Y - 0.02, leadZ);
    leadBar.name = 'secret_lead_bar';
    addLayer3Outline(leadBar, 1.04, mats.outline);
    group.add(leadBar);

    for (const side of [-1, 1]) {
      const crest = new THREE.Mesh(wingCrestGeo, mats.secretGlow);
      crest.position.set(side * (TRACK_WIDTH / 2 - 0.18), LAYER3_SKYWAY_Y + 0.92, leadZ);
      crest.scale.set(0.95, 1.35, 0.65);
      crest.rotation.z = side * -0.25;
      addLayer3Outline(crest, 1.09, mats.outline);
      group.add(crest);
    }
  }

  // Outer ground-to-skyway support pillars (solid shared toon, strictly OUTSIDE |x| = 4.3!)
  const pillarX = 4.35;
  const pillarH = LAYER3_SKYWAY_Y - 0.20;
  const groundPillarMat = getToonMaterial(
    isPark ? 0x6b3e1b : isAlley ? 0x475569 : isAlps ? 0x334155 : 0x4b2814
  );
  const groundCollarMat = getToonMaterial(
    isPark ? 0x7c441c : isAlley ? 0x64748b : isAlps ? 0xe0f2fe : 0x334155
  );
  const pillarGeo = isPark
    ? getSharedGeometry('l3:park_pillar', () => new THREE.CylinderGeometry(0.24, 0.30, pillarH, 8))
    : getSharedGeometry('l3:canyon_pillar', () => new THREE.BoxGeometry(0.46, pillarH, 0.46));
  const collarGeo = getSharedGeometry(
    'l3:pillar_collar',
    () => new THREE.BoxGeometry(0.66, 0.24, 0.66)
  );
  const braceGeo = getSharedGeometry('l3:canyon_brace', () => new THREE.BoxGeometry(0.16, 5.4, 0.20));

  // Shared Alps ski-lift silhouette geometries (placed strictly outside |x| >= 4.8)
  const liftArmGeo = getSharedGeometry('l3:alps_arm', () => new THREE.BoxGeometry(1.70, 0.18, 0.22));
  const liftCableGeo = getSharedGeometry('l3:alps_cable', () => new THREE.BoxGeometry(0.08, 0.08, 1));
  const liftChairHangerGeo = getSharedGeometry(
    'l3:alps_ch_hang',
    () => new THREE.BoxGeometry(0.08, 1.35, 0.08)
  );
  const liftChairBackGeo = getSharedGeometry(
    'l3:alps_ch_back',
    () => new THREE.BoxGeometry(0.95, 0.68, 0.18)
  );
  const liftChairSeatGeo = getSharedGeometry(
    'l3:alps_ch_seat',
    () => new THREE.BoxGeometry(0.95, 0.16, 0.46)
  );

  // Continuous outer ski-lift haul cables along both sides strictly outside the deck
  if (isAlps) {
    for (const side of [-1, 1]) {
      const cable = new THREE.Mesh(liftCableGeo, mats.alpsCable);
      cable.position.set(side * 5.65, LAYER3_SKYWAY_Y + 3.05, 0);
      cable.scale.z = chunkLen;
      group.add(cable);
    }
  }

  const bayCount = Math.max(2, Math.round(chunkLen / 16));
  for (let i = 0; i <= bayCount; i++) {
    const zLocal = -chunkLen / 2 + 1.2 + (i * (chunkLen - 2.4)) / bayCount;

    const girder = new THREE.Mesh(girderGeo, trimMat);
    girder.position.set(0, LAYER3_SKYWAY_Y - 0.36, zLocal);
    addLayer3Outline(girder, 1.03, mats.outline);
    group.add(girder);

    for (const side of [-1, 1]) {
      const px = side * pillarX;
      const pillar = new THREE.Mesh(pillarGeo, groundPillarMat);
      pillar.position.set(px, pillarH / 2, zLocal);
      pillar.castShadow = true;
      addCartoonOutline(pillar, 1.05);
      group.add(pillar);

      const collar = new THREE.Mesh(collarGeo, groundCollarMat);
      collar.position.set(px, 0.12, zLocal);
      addCartoonOutline(collar, 1.05);
      group.add(collar);

      if (!isAlley) {
        const rPost = new THREE.Mesh(railPostGeo, postMat);
        rPost.position.set(side * (TRACK_WIDTH / 2 - 0.10), LAYER3_SKYWAY_Y + 0.29, zLocal);
        addLayer3Outline(rPost, 1.05, mats.outline);
        group.add(rPost);
      }

      if (isPark) {
        const vine = new THREE.Mesh(vineGeo, mats.vine);
        vine.position.set(side * (TRACK_WIDTH / 2 + 0.26), LAYER3_SKYWAY_Y - 0.22, zLocal);
        vine.scale.set(0.95, 1.3, 1.15);
        addLayer3Outline(vine, 1.07, mats.outline);
        group.add(vine);

        const lx = side * (TRACK_WIDTH / 2 - 0.10);
        const ly = LAYER3_SKYWAY_Y + 0.78;
        const lantern = new THREE.Mesh(lanternBodyGeo, mats.lanternBody);
        lantern.position.set(lx, ly, zLocal);
        group.add(lantern);

        const cap = new THREE.Mesh(lanternCapGeo, mats.lanternCap);
        cap.position.set(lx, ly + 0.20, zLocal);
        addLayer3Outline(cap, 1.07, mats.outline);
        group.add(cap);
      } else if (isAlley) {
        // Warm parapet sconce accents strictly outside lane edges
        const ox = side * (TRACK_WIDTH / 2 + 0.42);
        const sconce = new THREE.Mesh(skylightGeo, mats.alleyGlow);
        sconce.position.set(ox, LAYER3_SKYWAY_Y + 0.36, zLocal);
        sconce.scale.set(0.55, 0.85, 0.42);
        addLayer3Outline(sconce, 1.06, mats.outline);
        group.add(sconce);
      } else if (isAlps) {
        // Tall outer steel ski-lift mast + crossarm + hanging red chairlift silhouette (|x| >= 4.35)
        const mast = new THREE.Mesh(railPostGeo, mats.alpsCable);
        mast.position.set(side * 4.55, LAYER3_SKYWAY_Y + 1.55, zLocal);
        mast.scale.set(1.0, 5.5, 1.0);
        addLayer3Outline(mast, 1.05, mats.outline);
        group.add(mast);

        const arm = new THREE.Mesh(liftArmGeo, mats.alpsCable);
        arm.position.set(side * 5.25, LAYER3_SKYWAY_Y + 3.05, zLocal);
        addLayer3Outline(arm, 1.04, mats.outline);
        group.add(arm);

        // Hanging empty red chairlift silhouette suspended outside the deck
        if (i < bayCount && (i + (side > 0 ? 1 : 0)) % 2 === 0) {
          const nextZ = -chunkLen / 2 + 1.2 + ((i + 1) * (chunkLen - 2.4)) / bayCount;
          const midZ = (zLocal + nextZ) * 0.5;
          const hanger = new THREE.Mesh(liftChairHangerGeo, mats.alpsCable);
          hanger.position.set(side * 5.65, LAYER3_SKYWAY_Y + 2.35, midZ);
          group.add(hanger);

          const back = new THREE.Mesh(liftChairBackGeo, mats.alpsChairRed);
          back.position.set(side * 5.65, LAYER3_SKYWAY_Y + 1.52, midZ);
          addLayer3Outline(back, 1.05, mats.outline);
          group.add(back);

          const seat = new THREE.Mesh(liftChairSeatGeo, mats.alpsChairRed);
          seat.position.set(side * 5.65, LAYER3_SKYWAY_Y + 1.22, midZ + 0.16);
          addLayer3Outline(seat, 1.05, mats.outline);
          group.add(seat);
        }
      } else if (i < bayCount) {
        // Outer Canyon X-braces kept strictly outside |x| = 4.5
        const nextZ = -chunkLen / 2 + 1.2 + ((i + 1) * (chunkLen - 2.4)) / bayCount;
        const midZ = (zLocal + nextZ) * 0.5;
        for (const dir of [-1, 1]) {
          const brace = new THREE.Mesh(braceGeo, groundPillarMat);
          brace.position.set(px + side * 0.18, pillarH * 0.5, midZ);
          brace.rotation.x = dir * 1.16;
          brace.scale.y = Math.max(0.8, Math.hypot(nextZ - zLocal, pillarH * 0.78) / 5.4);
          group.add(brace);
        }
      }
    }
  }

  // Celebratory Golden Finish Arch at the far end of the Layer 3 High Skyway
  const finishArchS = isEndChunk ? endS - 1.2 : endS + 999;
  if (isEndChunk) {
    const zArch = -chunkLen / 2 + 1.2;
    const archPillarGeo = getSharedGeometry(
      'l3:arch_pillar',
      () => new THREE.CylinderGeometry(0.24, 0.30, 3.6, 10)
    );
    const archBeamGeo = getSharedGeometry(
      'l3:arch_beam',
      () => new THREE.BoxGeometry(TRACK_WIDTH + 0.5, 0.85, 0.36)
    );
    const archTrimGeo = getSharedGeometry(
      'l3:arch_trim',
      () => new THREE.BoxGeometry(TRACK_WIDTH + 0.7, 0.22, 0.44)
    );
    const starGeo = getSharedGeometry('l3:arch_star', () => new THREE.OctahedronGeometry(0.32, 0));

    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(archPillarGeo, mats.goldArch);
      p.position.set(side * (TRACK_WIDTH / 2 - 0.15), LAYER3_SKYWAY_Y + 1.8, zArch);
      addLayer3Outline(p, 1.06, mats.outline);
      group.add(p);
    }

    const bannerMesh = new THREE.Mesh(archBeamGeo, mats.banner);
    bannerMesh.position.set(0, LAYER3_SKYWAY_Y + 3.45, zArch);
    addLayer3Outline(bannerMesh, 1.04, mats.outline);
    group.add(bannerMesh);

    const topTrim = new THREE.Mesh(archTrimGeo, mats.goldArch);
    topTrim.position.set(0, LAYER3_SKYWAY_Y + 3.92, zArch);
    addLayer3Outline(topTrim, 1.04, mats.outline);
    group.add(topTrim);

    for (const sx of [-2.1, 0, 2.1]) {
      const sMesh = new THREE.Mesh(starGeo, mats.star);
      sMesh.position.set(sx, LAYER3_SKYWAY_Y + 4.35, zArch);
      addLayer3Outline(sMesh, 1.12, mats.outline);
      group.add(sMesh);
    }
  }

  return {
    id,
    skywayGroupId,
    startS,
    endS,
    topY: LAYER3_SKYWAY_Y,
    biome,
    isStartChunk,
    isEndChunk,
    hasFinishArch: isEndChunk,
    finishArchS,
    finishArchClaimed: false,
    isGlideSecret,
    trampoline,
    mesh: group,
  };
}


