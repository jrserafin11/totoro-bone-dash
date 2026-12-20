import * as THREE from 'three';
import {
  LAYER2_PLATFORM_HALF_WIDTH,
  LAYER2_PLATFORM_WIDTH,
  LAYER2_PLATFORM_Y,
  LAYER2_RAMP_LENGTH,
  SKY_PLATFORM_DECK_THICKNESS,
  SKY_PLATFORM_Y,
  TRACK_WIDTH,
} from '../game/config';
import type {
  BiomeId,
  LanePlatformInstance,
  Layer2PlatformTheme,
  SkyPlatformInstance,
  TrampolineInstance,
} from '../game/types';
import {
  addCartoonOutline,
  createBoardwalkTexture,
  createCanyonTrestleTexture,
  createRampChevronTexture,
  createRooftopRunnerTexture,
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
    theme === 'park_deck'
      ? createBoardwalkTexture()
      : createRooftopRunnerTexture(biome === 'park' ? 'park' : 'canyon');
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

