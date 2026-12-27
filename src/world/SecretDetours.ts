import * as THREE from 'three';
import { createBoneMesh } from '../entities/Collectibles';
import {
  DETOUR_DIP_DEPTH,
  DETOUR_GULLY_END_PAD,
  DETOUR_GULLY_OUTER_X,
  DETOUR_GULLY_START_PAD,
  DETOUR_TRAIL_LENGTH,
  evaluateDetourSpline,
  LANE_WIDTH,
  TRACK_WIDTH,
} from '../game/config';
import type { BiomeId, DetourTrailBone, SecretDetourInstance } from '../game/types';
import {
  addCartoonOutline,
  createAlleyBrickTexture,
  createDesertSandTexture,
  createDetourMysteryPostTexture,
  createDetourRoadSignTexture,
  createDetourTrailTexture,
  createGrassTexture,
  createMineSignTexture,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonMaterial,
} from '../rendering/ToonMaterials';

const BONE_T_SAMPLES = [
  0.05, 0.12, 0.19, 0.26, 0.33, 0.40, 0.47, 0.54, 0.61, 0.68, 0.75, 0.82, 0.89,
];

function smoothstep01(t: number): number {
  const u = Math.max(0, Math.min(1, t));
  return u * u * (3 - 2 * u);
}

/**
 * Builds the sculpted sunken hollow / ravine basin geometry stitched cleanly
 * to the flat roadside ground plane at y = -0.10 so flat grass/sand NEVER clips
 * across the dipped (-2.2m) extended S-curving detour trail or tunnel mouth.
 * Winding strictly produces upward +Y normals.
 */
function buildGullyBasinGeometry(side: -1 | 1): THREE.BufferGeometry {
  const nx = 22;
  const nz = 32;
  const roadEdge = TRACK_WIDTH / 2; // 3.6
  const minX = side === -1 ? -DETOUR_GULLY_OUTER_X : roadEdge;
  const maxX = side === -1 ? -roadEdge : DETOUR_GULLY_OUTER_X;
  const zStart = DETOUR_GULLY_START_PAD; // +3.0 (before forkS)
  const zEnd = -(DETOUR_TRAIL_LENGTH + DETOUR_GULLY_END_PAD); // -56.5

  // Sample spline centerline once in local group coords (forkS = 0)
  const samples: Array<{ x: number; y: number; z: number }> = [];
  for (let i = 0; i <= 80; i++) {
    const s = evaluateDetourSpline(side, 0, i / 80, DETOUR_TRAIL_LENGTH, DETOUR_DIP_DEPTH);
    samples.push({ x: s.x, y: s.y, z: s.z });
  }

  const vertCount = (nx + 1) * (nz + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);

  let vi = 0;
  for (let iz = 0; iz <= nz; iz++) {
    const fz = iz / nz;
    const z = zStart + (zEnd - zStart) * fz; // decreasing Z
    for (let ix = 0; ix <= nx; ix++) {
      const fx = ix / nx;
      const x = minX + (maxX - minX) * fx; // increasing X

      // Closest point on spline centerline
      let bestDistSq = Infinity;
      let bestY = -0.1;
      for (const sp of samples) {
        const dx = x - sp.x;
        const dz = z - sp.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestY = sp.y;
        }
      }
      const dist = Math.sqrt(bestDistSq);

      // Inside corridor (dist <= 2.2) sit cleanly beneath trail ribbon; ramp smoothly up to -0.10 by dist=6.8
      const bankBlend = smoothstep01((dist - 2.2) / 4.6);
      let y = (bestY - 0.08) * (1 - bankBlend) + -0.10 * bankBlend;

      // Perimeter stitching back to flat roadside ground plane (y = -0.10)
      const edgeZStart = smoothstep01((zStart - z) / 2.2);
      const edgeZEnd = smoothstep01((z - zEnd) / 3.0);
      const outerDist = side === 1 ? maxX - x : x - minX;
      const edgeOuter = smoothstep01(outerDist / 3.2);

      // Road curb edge stitches tightly to -0.10 everywhere OUTSIDE the open fork gap [z in -5.8..2.6]
      const inGapZ = z <= 2.6 && z >= -5.8;
      const roadDist = side === 1 ? x - minX : maxX - x;
      const edgeRoad = inGapZ ? 1.0 : smoothstep01(roadDist / 1.8);

      const perimeterFactor = Math.min(edgeZStart, edgeZEnd, edgeOuter, edgeRoad);
      y = -0.10 + (y - -0.10) * perimeterFactor;

      positions[vi * 3] = x;
      positions[vi * 3 + 1] = y;
      positions[vi * 3 + 2] = z;

      uvs[vi * 2] = (x - minX) / 6.0;
      uvs[vi * 2 + 1] = (zStart - z) / 6.0;
      vi++;
    }
  }

  const indices: number[] = [];
  const stride = nx + 1;
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const v00 = iz * stride + ix;
      const v10 = v00 + 1;
      const v01 = (iz + 1) * stride + ix;
      const v11 = v01 + 1;
      // +X cross -Z = +Y upward normal
      indices.push(v00, v10, v11);
      indices.push(v00, v11, v01);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the smooth 3D S-curving trail ribbon geometry hugging the exact
 * spline centerline (+0.035m above the sculpted basin bed).
 * Winding strictly produces upward +Y normals.
 */
function buildTrailRibbonGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segs = 54;
  const halfWidth = 1.45; // 2.9m wide winding trail
  const positions = new Float32Array((segs + 1) * 2 * 3);
  const uvs = new Float32Array((segs + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const sp = evaluateDetourSpline(side, 0, u, DETOUR_TRAIL_LENGTH, DETOUR_DIP_DEPTH);
    const len = Math.max(0.001, Math.hypot(sp.dx, sp.dz));
    const tx = sp.dx / len;
    const tz = sp.dz / len;
    // Right perpendicular vector when walking forward along (tx, 0, tz)
    const rx = -tz;
    const rz = tx;

    const y = sp.y + 0.035;
    const li = i * 2;
    const ri = li + 1;

    positions[li * 3] = sp.x - rx * halfWidth;
    positions[li * 3 + 1] = y;
    positions[li * 3 + 2] = sp.z - rz * halfWidth;

    positions[ri * 3] = sp.x + rx * halfWidth;
    positions[ri * 3 + 1] = y;
    positions[ri * 3 + 2] = sp.z + rz * halfWidth;

    const vCoord = u * 10.5;
    uvs[li * 2] = 0;
    uvs[li * 2 + 1] = vCoord;
    uvs[ri * 2] = 1;
    uvs[ri * 2 + 1] = vCoord;

    if (i < segs) {
      const l0 = i * 2;
      const r0 = l0 + 1;
      const l1 = l0 + 2;
      const r1 = l0 + 3;
      // Right cross Forward = +Y upward normal
      indices.push(l0, r0, r1);
      indices.push(l0, r1, l1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Natural, cartoon-inked, non-glowing off-road Secret Detour entrance system.
 * Places the Garden Hedge Tunnel (Sunny Park), ACME Gold Mine Cave (Red Rock Canyon),
 * or arched Brick Cellar Doorway (Moonlit Alley) strictly OFF the main 3 lanes in a
 * sculpted sunken hollow/ravine connected by a scenic extended S-curving, steeper-dip
 * (-2.2m), bone-lined trail branching cleanly off an open curb gap.
 * Strictly uses shared cached geometries, materials, and textures (0 glow, 0 "BONUS", 0 leaks).
 */
export function createSecretDetourEntrance(
  id: number,
  biome: BiomeId,
  side: -1 | 1,
  forkS: number
): SecretDetourInstance {
  const isPark = biome === 'park';
  const isAlley = biome === 'alley';
  const isAlps = biome === 'alps';
  const group = new THREE.Group();
  group.name = isPark
    ? 'secret_detour_hedge_trail'
    : isAlley
      ? 'secret_detour_cellar_trail'
      : isAlps
        ? 'secret_detour_glacier_trail'
        : 'secret_detour_mine_trail';
  group.position.set(0, 0, -forkS);

  // 1. Sculpted sunken hollow / ravine basin (zero clipping with flat roadside ground)
  const basinGeo = getSharedGeometry(`detour:gully_basin_${side}`, () =>
    buildGullyBasinGeometry(side)
  );
  const basinMat = getToonMaterial(isAlley ? 0xd8dce8 : isAlps ? 0xdbeafe : 0xffffff, {
    map: isPark
      ? createGrassTexture()
      : isAlley
        ? createAlleyBrickTexture()
        : isAlps
          ? undefined
          : createDesertSandTexture(),
  });
  const basinMesh = new THREE.Mesh(basinGeo, basinMat);
  basinMesh.name = 'secret_detour_basin';
  basinMesh.receiveShadow = true;
  group.add(basinMesh);

  // 2. Smooth 3D S-curving trail ribbon following the exact dip down to y = -2.2m
  const ribbonGeo = getSharedGeometry(`detour:trail_ribbon_${side}`, () =>
    buildTrailRibbonGeometry(side)
  );
  const ribbonMat = getToonMaterial(0xffffff, { map: createDetourTrailTexture(biome) });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.name = 'secret_detour_ribbon';
  ribbonMesh.receiveShadow = true;
  group.add(ribbonMesh);

  // 3. Flush "?" + curved arrow painted decal on the matching outer lane (s in [forkS-8, forkS+2] -> local z in [-2, +8])
  const roadArrowGeo = getSharedGeometry(
    'detour:road_arrow_plane',
    () => new THREE.PlaneGeometry(1.94, 10.0)
  );
  const roadArrowMat = getSharedBasicMaterial({
    map: createDetourRoadSignTexture(side),
    transparent: true,
    depthWrite: false,
  });
  const roadArrowMesh = new THREE.Mesh(roadArrowGeo, roadArrowMat);
  roadArrowMesh.name = 'secret_detour_road_arrow';
  roadArrowMesh.rotation.x = -Math.PI / 2;
  roadArrowMesh.position.set(side * LANE_WIDTH, 0.045, 3.0);
  roadArrowMesh.renderOrder = 3;
  group.add(roadArrowMesh);

  // 4. Chunky cartoon "?" wooden signpost standing safely off-road beside the open curb gap
  const signpostMesh = buildMysterySignpost(side);
  signpostMesh.position.set(side * 4.2, 0, 3.5);
  signpostMesh.rotation.y = side * -0.26;
  group.add(signpostMesh);

  // 5. Natural embankment border accents & clean open-curb trailing post (zero glow, zero text)
  buildForkFramingAndBankAccents(group, biome, side);

  // 6. Off-road tunnel mouth nestled cleanly at bottom of the sunken hollow/ravine (t = 1.0)
  const endSample = evaluateDetourSpline(side, 0, 1.0, DETOUR_TRAIL_LENGTH, DETOUR_DIP_DEPTH);
  const mouthGroup = new THREE.Group();
  mouthGroup.name = isPark
    ? 'secret_detour_hedge_tunnel'
    : isAlley
      ? 'secret_detour_brick_cellar'
      : isAlps
        ? 'secret_detour_glacier_cave'
        : 'secret_detour_mine_cave';
  mouthGroup.position.set(endSample.x, endSample.y, endSample.z);
  mouthGroup.rotation.y = endSample.yaw;

  if (isPark) {
    buildGardenHedgeTunnel(mouthGroup, side);
  } else if (isAlley) {
    buildAlleyBrickCellar(mouthGroup, side);
  } else if (isAlps) {
    buildAlpsGlacierIceCave(mouthGroup, side);
  } else {
    buildAcmeMineCave(mouthGroup, side);
  }
  group.add(mouthGroup);

  // 7. Inviting curved trail of 13 white cartoon bones following the exact 3D S-curve & dip
  const trailBones: DetourTrailBone[] = [];
  for (let i = 0; i < BONE_T_SAMPLES.length; i++) {
    const t = BONE_T_SAMPLES[i];
    const sp = evaluateDetourSpline(side, 0, t, DETOUR_TRAIL_LENGTH, DETOUR_DIP_DEPTH);
    const boneMesh = createBoneMesh();
    const baseY = sp.y + 0.58;
    boneMesh.position.set(sp.x, baseY, sp.z);
    group.add(boneMesh);
    trailBones.push({
      t,
      mesh: boneMesh,
      baseY,
      phase: i * 0.72,
      collected: false,
    });
  }

  return {
    id,
    biome,
    side,
    forkS,
    mouthS: forkS + DETOUR_TRAIL_LENGTH,
    trailLength: DETOUR_TRAIL_LENGTH,
    gullyStartS: forkS - DETOUR_GULLY_START_PAD,
    gullyEndS: forkS + DETOUR_TRAIL_LENGTH + DETOUR_GULLY_END_PAD,
    entered: false,
    mesh: group,
    trailBones,
    signpostMesh,
    signpostBaseY: 0,
  };
}

function buildMysterySignpost(side: -1 | 1): THREE.Group {
  const g = new THREE.Group();
  g.name = 'secret_detour_mystery_signpost';

  const woodDarkMat = getToonMaterial(0x7c4a21);
  const woodMidMat = getToonMaterial(0xa46b39);
  const stoneBaseMat = getToonMaterial(0x8b939e);
  const faceMat = getToonMaterial(0xffffff, { map: createDetourMysteryPostTexture(side) });

  const baseGeo = getSharedGeometry(
    'detour:signpost_base',
    () => new THREE.CylinderGeometry(0.32, 0.42, 0.28, 8)
  );
  const postGeo = getSharedGeometry(
    'detour:signpost_post',
    () => new THREE.CylinderGeometry(0.14, 0.17, 2.35, 8)
  );
  const braceGeo = getSharedGeometry(
    'detour:signpost_brace',
    () => new THREE.BoxGeometry(0.14, 0.82, 0.14)
  );
  const boardGeo = getSharedGeometry(
    'detour:signpost_board',
    () => new THREE.BoxGeometry(1.62, 1.48, 0.22)
  );
  const faceGeo = getSharedGeometry(
    'detour:signpost_face',
    () => new THREE.PlaneGeometry(1.50, 1.36)
  );
  const roofCapGeo = getSharedGeometry(
    'detour:signpost_roof_cap',
    () => new THREE.BoxGeometry(1.78, 0.16, 0.30)
  );

  // Stone/earth anchor collar
  const base = new THREE.Mesh(baseGeo, stoneBaseMat);
  base.position.set(0, 0.14, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  addCartoonOutline(base, 1.07);
  g.add(base);

  // Sturdy wooden post
  const post = new THREE.Mesh(postGeo, woodDarkMat);
  post.position.set(0, 1.18, 0);
  post.castShadow = true;
  addCartoonOutline(post, 1.07);
  g.add(post);

  // Angled cross-brace strut
  const brace = new THREE.Mesh(braceGeo, woodMidMat);
  brace.position.set(side * 0.24, 1.54, 0);
  brace.rotation.z = side * -0.58;
  brace.castShadow = true;
  addCartoonOutline(brace, 1.08);
  g.add(brace);

  // Upper signboard pivot with slight comic tilt
  const boardPivot = new THREE.Group();
  boardPivot.position.set(0, 2.42, 0);
  boardPivot.rotation.z = side * -0.05;

  const board = new THREE.Mesh(boardGeo, woodMidMat);
  board.castShadow = true;
  addCartoonOutline(board, 1.06);
  boardPivot.add(board);

  const frontFace = new THREE.Mesh(faceGeo, faceMat);
  frontFace.name = 'secret_detour_signpost_face';
  frontFace.position.set(0, 0, 0.118);
  boardPivot.add(frontFace);

  const rearFace = new THREE.Mesh(faceGeo, faceMat);
  rearFace.position.set(0, 0, -0.118);
  rearFace.rotation.y = Math.PI;
  boardPivot.add(rearFace);

  // Wooden roof cap bevel for crisp Looney Tunes silhouette
  const roofCap = new THREE.Mesh(roofCapGeo, woodDarkMat);
  roofCap.position.set(0, 0.78, 0);
  roofCap.castShadow = true;
  addCartoonOutline(roofCap, 1.06);
  boardPivot.add(roofCap);

  g.add(boardPivot);
  return g;
}

function buildForkFramingAndBankAccents(
  group: THREE.Group,
  biome: BiomeId,
  side: -1 | 1
): void {
  const isPark = biome === 'park';
  const isAlley = biome === 'alley';
  const isAlps = biome === 'alps';
  const postGeo = getSharedGeometry(
    'detour:fork_post',
    () => new THREE.CylinderGeometry(0.14, 0.16, 0.92, 8)
  );
  const capGeo = getSharedGeometry(
    'detour:fork_cap',
    () => new THREE.SphereGeometry(0.18, 8, 6)
  );
  const postMat = getToonMaterial(
    isPark ? 0x8d5524 : isAlley ? 0x283044 : isAlps ? 0x7c4a21 : 0x6e3f1d
  );
  const capMat = getToonMaterial(
    isPark ? 0xd9a05b : isAlley ? 0xcbd5e1 : isAlps ? 0xe0f2fe : 0xb36f3e
  );

  // Trailing low corner bollard marking the far end of the widened curb/guardrail gap
  // (leading edge is marked by the chunky '?' wooden mystery signpost at z = +3.5)
  const post = new THREE.Mesh(postGeo, postMat);
  post.position.set(side * 3.85, 0.46, -5.4);
  post.castShadow = true;
  addCartoonOutline(post, 1.07);
  group.add(post);

  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.set(side * 3.85, 0.96, -5.4);
  addCartoonOutline(cap, 1.08);
  group.add(cap);

  // Scattered natural embankment details hugging both sides of the extended dipped S-curve
  const bankOffsets = [0.12, 0.21, 0.30, 0.39, 0.48, 0.57, 0.66, 0.75, 0.84, 0.92];
  if (isPark) {
    const puffGeo = getSharedGeometry(
      'detour:bank_bush',
      () => new THREE.SphereGeometry(0.46, 8, 6)
    );
    const flowerGeo = getSharedGeometry('detour:flower', () => new THREE.SphereGeometry(0.11, 7, 6));
    const bushDark = getToonMaterial(0x2d8a34);
    const bushLight = getToonMaterial(0x3da843);
    const flowerMats = [
      getToonMaterial(0xffd43b),
      getToonMaterial(0xff6b9d),
      getToonMaterial(0xfff7ed),
    ];

    for (let i = 0; i < bankOffsets.length; i++) {
      const sp = evaluateDetourSpline(side, 0, bankOffsets[i], DETOUR_TRAIL_LENGTH, DETOUR_DIP_DEPTH);
      const len = Math.max(0.001, Math.hypot(sp.dx, sp.dz));
      const rx = -sp.dz / len;
      const rz = sp.dx / len;
      for (const edge of [-1, 1]) {
        const bx = sp.x + rx * edge * 2.35;
        const bz = sp.z + rz * edge * 2.35;
        if (bx * side < 4.5) continue;
        const bush = new THREE.Mesh(puffGeo, (i + (edge > 0 ? 1 : 0)) % 2 === 0 ? bushDark : bushLight);
        bush.position.set(bx, sp.y + 0.22, bz);
        bush.scale.set(1.05, 0.78, 1.05);
        bush.castShadow = true;
        addCartoonOutline(bush, 1.06);
        group.add(bush);

        if (i % 2 === 0) {
          const fl = new THREE.Mesh(flowerGeo, flowerMats[(i + (edge > 0 ? 1 : 0)) % flowerMats.length]);
          fl.position.set(bx, sp.y + 0.62, bz + 0.14);
          addCartoonOutline(fl, 1.1);
          group.add(fl);
        }
      }
    }
  } else if (isAlley) {
    const wallBlockGeo = getSharedGeometry(
      'detour:cellar_wall_block',
      () => new THREE.BoxGeometry(0.46, 0.88, 0.92)
    );
    const wallCapGeo = getSharedGeometry(
      'detour:cellar_wall_cap',
      () => new THREE.BoxGeometry(0.56, 0.12, 1.0)
    );
    const railPostGeo = getSharedGeometry(
      'detour:cellar_rail_post',
      () => new THREE.CylinderGeometry(0.06, 0.07, 0.92, 8)
    );
    const brickWallMat = getToonMaterial(0xd8dce8, { map: createAlleyBrickTexture() });
    const stoneCapMat = getToonMaterial(0xcbd5e1);
    const ironMat = getToonMaterial(0x283044);

    for (let i = 0; i < bankOffsets.length; i++) {
      const sp = evaluateDetourSpline(side, 0, bankOffsets[i], DETOUR_TRAIL_LENGTH, DETOUR_DIP_DEPTH);
      const len = Math.max(0.001, Math.hypot(sp.dx, sp.dz));
      const rx = -sp.dz / len;
      const rz = sp.dx / len;
      for (const edge of [-1, 1]) {
        const bx = sp.x + rx * edge * 2.22;
        const bz = sp.z + rz * edge * 2.22;
        if (bx * side < 4.5) continue;
        if ((i + (edge > 0 ? 1 : 0)) % 2 === 0) {
          const pier = new THREE.Mesh(wallBlockGeo, brickWallMat);
          pier.position.set(bx, sp.y + 0.42, bz);
          pier.rotation.y = sp.yaw;
          pier.castShadow = true;
          pier.receiveShadow = true;
          addCartoonOutline(pier, 1.05);
          group.add(pier);

          const cap = new THREE.Mesh(wallCapGeo, stoneCapMat);
          cap.position.set(bx, sp.y + 0.92, bz);
          cap.rotation.y = sp.yaw;
          addCartoonOutline(cap, 1.05);
          group.add(cap);
        } else {
          const railPost = new THREE.Mesh(railPostGeo, ironMat);
          railPost.position.set(bx, sp.y + 0.46, bz);
          railPost.castShadow = true;
          addCartoonOutline(railPost, 1.08);
          group.add(railPost);
        }
      }
    }
  } else if (isAlps) {
    const bankCrystalGeo = getSharedGeometry(
      'detour:bank_ice_crystal',
      () => new THREE.ConeGeometry(0.38, 1.18, 5)
    );
    const snowBankGeo = getSharedGeometry(
      'detour:bank_snow_mound',
      () => new THREE.DodecahedronGeometry(0.54, 0)
    );
    const pineBoughGeo = getSharedGeometry(
      'detour:glacier_pine_bough',
      () => new THREE.ConeGeometry(0.46, 0.92, 6)
    );
    const crystalCyanMat = getToonMaterial(0x7dd3fc);
    const crystalDeepMat = getToonMaterial(0x38bdf8);
    const snowMoundMat = getToonMaterial(0xeef6fd);
    const pineMat = getToonMaterial(0x1f6e52);

    for (let i = 0; i < bankOffsets.length; i++) {
      const sp = evaluateDetourSpline(side, 0, bankOffsets[i], DETOUR_TRAIL_LENGTH, DETOUR_DIP_DEPTH);
      const len = Math.max(0.001, Math.hypot(sp.dx, sp.dz));
      const rx = -sp.dz / len;
      const rz = sp.dx / len;
      for (const edge of [-1, 1]) {
        const bx = sp.x + rx * edge * 2.28;
        const bz = sp.z + rz * edge * 2.28;
        if (bx * side < 4.5) continue;
        if ((i + (edge > 0 ? 1 : 0)) % 2 === 0) {
          const crystal = new THREE.Mesh(
            bankCrystalGeo,
            i % 4 === 0 ? crystalCyanMat : crystalDeepMat
          );
          crystal.position.set(bx, sp.y + 0.50, bz);
          crystal.rotation.z = edge * -0.22;
          crystal.castShadow = true;
          addCartoonOutline(crystal, 1.07);
          group.add(crystal);

          const mound = new THREE.Mesh(snowBankGeo, snowMoundMat);
          mound.position.set(bx, sp.y + 0.14, bz);
          mound.scale.set(1.05, 0.42, 1.0);
          mound.receiveShadow = true;
          addCartoonOutline(mound, 1.05);
          group.add(mound);
        } else {
          const mound = new THREE.Mesh(snowBankGeo, snowMoundMat);
          mound.position.set(bx, sp.y + 0.18, bz);
          mound.scale.set(0.98, 0.56, 0.96);
          mound.castShadow = true;
          mound.receiveShadow = true;
          addCartoonOutline(mound, 1.05);
          group.add(mound);

          const bough = new THREE.Mesh(pineBoughGeo, pineMat);
          bough.position.set(bx, sp.y + 0.62, bz);
          bough.rotation.z = edge * -0.14;
          bough.castShadow = true;
          addCartoonOutline(bough, 1.06);
          group.add(bough);
        }
      }
    }
  } else {
    const rockGeo = getSharedGeometry('detour:rock_chunk', () => new THREE.DodecahedronGeometry(0.62, 0));
    const sidePostGeo = getSharedGeometry(
      'detour:trail_side_post',
      () => new THREE.BoxGeometry(0.18, 0.78, 0.18)
    );
    const rockWarm = getToonMaterial(0xc95b34);
    const rockDark = getToonMaterial(0xa64222);
    const woodMat = getToonMaterial(0x6e3f1d);

    for (let i = 0; i < bankOffsets.length; i++) {
      const sp = evaluateDetourSpline(side, 0, bankOffsets[i], DETOUR_TRAIL_LENGTH, DETOUR_DIP_DEPTH);
      const len = Math.max(0.001, Math.hypot(sp.dx, sp.dz));
      const rx = -sp.dz / len;
      const rz = sp.dx / len;
      for (const edge of [-1, 1]) {
        const bx = sp.x + rx * edge * 2.25;
        const bz = sp.z + rz * edge * 2.25;
        if (bx * side < 4.5) continue;
        if ((i + (edge > 0 ? 1 : 0)) % 2 === 0) {
          const rock = new THREE.Mesh(rockGeo, i % 4 === 0 ? rockWarm : rockDark);
          rock.position.set(bx, sp.y + 0.30, bz);
          rock.scale.set(0.85, 0.72, 0.85);
          rock.castShadow = true;
          addCartoonOutline(rock, 1.06);
          group.add(rock);
        } else {
          const p = new THREE.Mesh(sidePostGeo, woodMat);
          p.position.set(bx, sp.y + 0.34, bz);
          p.rotation.z = edge * 0.08;
          p.castShadow = true;
          addCartoonOutline(p, 1.07);
          group.add(p);
        }
      }
    }
  }
}

export function createSecretDetourExitArch(biome: BiomeId): THREE.Group {
  const group = new THREE.Group();
  group.name =
    biome === 'park'
      ? 'secret_detour_exit_hedge'
      : biome === 'alley'
        ? 'secret_detour_exit_cellar'
        : biome === 'alps'
          ? 'secret_detour_exit_glacier'
          : 'secret_detour_exit_mine';

  if (biome === 'park') {
    const hedgeDark = getToonMaterial(0x2d8a34);
    const hedgeLight = getToonMaterial(0x3da843);
    const woodMat = getToonMaterial(0x8d5524);
    const flowerYellow = getToonMaterial(0xffd43b);
    const flowerPink = getToonMaterial(0xff6b9d);
    const cobbleMat = getToonMaterial(0xb8aea0);

    const postGeo = getSharedGeometry('detour:wood_post', () => new THREE.BoxGeometry(0.24, 2.05, 0.24));
    const lintelGeo = getSharedGeometry('detour:wood_lintel', () => new THREE.BoxGeometry(2.35, 0.24, 0.30));
    const leafPuffGeo = getSharedGeometry('detour:leaf_puff', () => new THREE.SphereGeometry(0.56, 10, 8));
    const leafSmallGeo = getSharedGeometry('detour:leaf_small', () => new THREE.SphereGeometry(0.42, 9, 7));
    const flowerGeo = getSharedGeometry('detour:flower', () => new THREE.SphereGeometry(0.11, 7, 6));
    const slabGeo = getSharedGeometry('detour:cobble_slab', () => new THREE.BoxGeometry(0.52, 0.05, 0.38));

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(side * 1.02, 1.025, 0);
      post.castShadow = true;
      addCartoonOutline(post, 1.05);
      group.add(post);

      const bushBase = new THREE.Mesh(leafPuffGeo, hedgeDark);
      bushBase.position.set(side * 1.24, 0.56, -0.05);
      bushBase.scale.set(0.95, 1.05, 0.9);
      bushBase.castShadow = true;
      addCartoonOutline(bushBase, 1.05);
      group.add(bushBase);

      const bushMid = new THREE.Mesh(leafSmallGeo, hedgeLight);
      bushMid.position.set(side * 1.18, 1.38, -0.04);
      bushMid.castShadow = true;
      addCartoonOutline(bushMid, 1.05);
      group.add(bushMid);
    }

    const lintel = new THREE.Mesh(lintelGeo, woodMat);
    lintel.position.set(0, 2.12, 0);
    lintel.castShadow = true;
    addCartoonOutline(lintel, 1.04);
    group.add(lintel);

    for (const [fx, fy, fz, scale, dark] of [
      [-0.86, 2.16, 0.02, 0.95, true],
      [-0.36, 2.40, -0.02, 1.05, false],
      [0.24, 2.42, 0.03, 1.02, true],
      [0.82, 2.18, -0.02, 0.95, false],
    ] as const) {
      const puff = new THREE.Mesh(leafPuffGeo, dark ? hedgeDark : hedgeLight);
      puff.position.set(fx, fy, fz);
      puff.scale.setScalar(scale * 0.85);
      puff.castShadow = true;
      addCartoonOutline(puff, 1.05);
      group.add(puff);
    }

    for (const [px, py, pz, pink] of [
      [-0.58, 2.42, 0.36, true],
      [0.06, 2.66, 0.36, false],
      [0.64, 2.38, 0.34, true],
    ] as const) {
      const fl = new THREE.Mesh(flowerGeo, pink ? flowerPink : flowerYellow);
      fl.position.set(px, py, pz);
      addCartoonOutline(fl, 1.1);
      group.add(fl);
    }

    for (let i = 0; i < 3; i++) {
      const slab = new THREE.Mesh(slabGeo, cobbleMat);
      slab.position.set((i - 1) * 0.56, 0.025, 0.28 + (i % 2) * 0.16);
      slab.receiveShadow = true;
      group.add(slab);
    }
  } else if (biome === 'alley') {
    const brickMat = getToonMaterial(0xd8dce8, { map: createAlleyBrickTexture() });
    const stoneCapMat = getToonMaterial(0xcbd5e1);
    const timberMat = getToonMaterial(0x5c3c24);
    const ironHingeMat = getToonMaterial(0x3a3f52);
    const cobbleMat = getToonMaterial(0x7484a6);

    const postGeo = getSharedGeometry('detour:wood_post', () => new THREE.BoxGeometry(0.24, 2.05, 0.24));
    const lintelGeo = getSharedGeometry('detour:wood_lintel', () => new THREE.BoxGeometry(2.35, 0.24, 0.30));
    const pierGeo = getSharedGeometry('detour:cellar_exit_pier', () => new THREE.BoxGeometry(0.62, 2.32, 0.62));
    const pierCapGeo = getSharedGeometry('detour:cellar_exit_cap', () => new THREE.BoxGeometry(0.76, 0.18, 0.76));
    const hingeGeo = getSharedGeometry('detour:cellar_hinge', () => new THREE.BoxGeometry(0.46, 0.09, 0.06));
    const slabGeo = getSharedGeometry('detour:cobble_slab', () => new THREE.BoxGeometry(0.52, 0.05, 0.38));

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, timberMat);
      post.position.set(side * 1.02, 1.025, 0);
      post.castShadow = true;
      addCartoonOutline(post, 1.05);
      group.add(post);

      const pier = new THREE.Mesh(pierGeo, brickMat);
      pier.position.set(side * 1.42, 1.16, -0.08);
      pier.castShadow = true;
      pier.receiveShadow = true;
      addCartoonOutline(pier, 1.04);
      group.add(pier);

      const cap = new THREE.Mesh(pierCapGeo, stoneCapMat);
      cap.position.set(side * 1.42, 2.38, -0.08);
      addCartoonOutline(cap, 1.04);
      group.add(cap);

      const hinge = new THREE.Mesh(hingeGeo, ironHingeMat);
      hinge.position.set(side * 0.88, 1.48, 0.13);
      addCartoonOutline(hinge, 1.06);
      group.add(hinge);
    }

    const lintel = new THREE.Mesh(lintelGeo, timberMat);
    lintel.position.set(0, 2.12, 0);
    lintel.castShadow = true;
    addCartoonOutline(lintel, 1.04);
    group.add(lintel);

    const crownCap = new THREE.Mesh(
      getSharedGeometry('detour:cellar_crown_cap', () => new THREE.BoxGeometry(2.62, 0.20, 0.44)),
      stoneCapMat
    );
    crownCap.position.set(0, 2.34, -0.02);
    crownCap.castShadow = true;
    addCartoonOutline(crownCap, 1.04);
    group.add(crownCap);

    for (let i = 0; i < 3; i++) {
      const slab = new THREE.Mesh(slabGeo, cobbleMat);
      slab.position.set((i - 1) * 0.56, 0.025, 0.28 + (i % 2) * 0.16);
      slab.receiveShadow = true;
      group.add(slab);
    }
  } else if (biome === 'alps') {
    const timberMat = getToonMaterial(0x7c4a21);
    const crystalCyanMat = getToonMaterial(0x7dd3fc);
    const crystalDeepMat = getToonMaterial(0x38bdf8);
    const snowCapMat = getToonMaterial(0xeef6fd);
    const pineMat = getToonMaterial(0x1f6e52);
    const slateSlabMat = getToonMaterial(0x4f6b8a);

    const postGeo = getSharedGeometry('detour:wood_post', () => new THREE.BoxGeometry(0.24, 2.05, 0.24));
    const lintelGeo = getSharedGeometry('detour:wood_lintel', () => new THREE.BoxGeometry(2.35, 0.24, 0.30));
    const crystalTallGeo = getSharedGeometry(
      'detour:glacier_crystal_tall',
      () => new THREE.ConeGeometry(0.46, 2.15, 5)
    );
    const icicleGeo = getSharedGeometry(
      'detour:glacier_icicle',
      () => new THREE.ConeGeometry(0.14, 0.52, 5)
    );
    const pineBoughGeo = getSharedGeometry(
      'detour:glacier_pine_bough',
      () => new THREE.ConeGeometry(0.46, 0.92, 6)
    );
    const snowCrestGeo = getSharedGeometry(
      'detour:glacier_exit_crest',
      () => new THREE.BoxGeometry(2.68, 0.24, 0.48)
    );
    const slabGeo = getSharedGeometry('detour:alps_slab', () => new THREE.BoxGeometry(0.56, 0.055, 0.42));

    for (const side of [-1, 1] as const) {
      const post = new THREE.Mesh(postGeo, timberMat);
      post.position.set(side * 1.02, 1.025, 0);
      post.castShadow = true;
      addCartoonOutline(post, 1.05);
      group.add(post);

      const crystal = new THREE.Mesh(
        crystalTallGeo,
        side < 0 ? crystalCyanMat : crystalDeepMat
      );
      crystal.position.set(side * 1.38, 1.02, -0.06);
      crystal.rotation.z = side * -0.14;
      crystal.castShadow = true;
      addCartoonOutline(crystal, 1.05);
      group.add(crystal);

      const pine = new THREE.Mesh(pineBoughGeo, pineMat);
      pine.position.set(side * 1.48, 2.04, 0.14);
      pine.rotation.z = side * -0.45;
      addCartoonOutline(pine, 1.06);
      group.add(pine);
    }

    const lintel = new THREE.Mesh(lintelGeo, timberMat);
    lintel.position.set(0, 2.12, 0);
    lintel.castShadow = true;
    addCartoonOutline(lintel, 1.04);
    group.add(lintel);

    const snowCrest = new THREE.Mesh(snowCrestGeo, snowCapMat);
    snowCrest.position.set(0, 2.34, 0);
    snowCrest.castShadow = true;
    addCartoonOutline(snowCrest, 1.04);
    group.add(snowCrest);

    for (const ix of [-0.62, -0.18, 0.24, 0.64]) {
      const icicle = new THREE.Mesh(icicleGeo, crystalCyanMat);
      icicle.position.set(ix, 1.84, 0.10);
      icicle.rotation.x = Math.PI;
      addCartoonOutline(icicle, 1.07);
      group.add(icicle);
    }

    for (let i = 0; i < 3; i++) {
      const slab = new THREE.Mesh(slabGeo, slateSlabMat);
      slab.position.set((i - 1) * 0.56, 0.028, 0.28 + (i % 2) * 0.16);
      slab.receiveShadow = true;
      group.add(slab);
    }
  } else {
    const timberMat = getToonMaterial(0x6e3f1d);
    const rockDark = getToonMaterial(0xa64222);
    const rockWarm = getToonMaterial(0xc95b34);

    const postGeo = getSharedGeometry('detour:mine_post', () => new THREE.BoxGeometry(0.28, 2.25, 0.28));
    const beamGeo = getSharedGeometry('detour:mine_beam', () => new THREE.BoxGeometry(2.68, 0.28, 0.34));
    const braceGeo = getSharedGeometry('detour:mine_brace', () => new THREE.BoxGeometry(0.18, 0.72, 0.18));
    const rockGeo = getSharedGeometry('detour:rock_chunk', () => new THREE.DodecahedronGeometry(0.62, 0));

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, timberMat);
      post.position.set(side * 1.06, 1.125, 0);
      post.rotation.z = side * 0.05;
      post.castShadow = true;
      addCartoonOutline(post, 1.05);
      group.add(post);

      const brace = new THREE.Mesh(braceGeo, timberMat);
      brace.position.set(side * 0.76, 1.88, 0.02);
      brace.rotation.z = side * -0.78;
      addCartoonOutline(brace, 1.06);
      group.add(brace);

      const rock = new THREE.Mesh(rockGeo, side < 0 ? rockDark : rockWarm);
      rock.position.set(side * 1.46, 0.48, -0.05);
      rock.scale.set(0.9, 0.85, 0.9);
      rock.castShadow = true;
      addCartoonOutline(rock, 1.05);
      group.add(rock);
    }

    const beam = new THREE.Mesh(beamGeo, timberMat);
    beam.position.set(0, 2.22, 0);
    beam.castShadow = true;
    addCartoonOutline(beam, 1.04);
    group.add(beam);

    const capRock = new THREE.Mesh(rockGeo, rockWarm);
    capRock.position.set(0.15, 2.52, -0.06);
    capRock.scale.set(1.25, 0.55, 0.8);
    capRock.castShadow = true;
    addCartoonOutline(capRock, 1.05);
    group.add(capRock);
  }

  return group;
}

function buildGardenHedgeTunnel(group: THREE.Group, lane: -1 | 1): void {
  const hedgeDark = getToonMaterial(0x2d8a34);
  const hedgeLight = getToonMaterial(0x3da843);
  const hedgeDeep = getToonMaterial(0x1f6426);
  const woodMat = getToonMaterial(0x8d5524);
  const woodTrim = getToonMaterial(0x6e3f1d);
  const cobbleMat = getToonMaterial(0xb8aea0);
  const cobbleAlt = getToonMaterial(0x9e9487);
  const flowerYellow = getToonMaterial(0xffd43b);
  const flowerPink = getToonMaterial(0xff6b9d);
  const flowerWhite = getToonMaterial(0xfff7ed);
  // Dark inviting interior — zero glow, zero emissive
  const darkHoleMat = getSharedBasicMaterial({ color: 0x0f1712 });

  const postGeo = getSharedGeometry('detour:wood_post', () => new THREE.BoxGeometry(0.24, 2.05, 0.24));
  const lintelGeo = getSharedGeometry('detour:wood_lintel', () => new THREE.BoxGeometry(2.35, 0.24, 0.30));
  const leafPuffGeo = getSharedGeometry('detour:leaf_puff', () => new THREE.SphereGeometry(0.56, 10, 8));
  const leafSmallGeo = getSharedGeometry('detour:leaf_small', () => new THREE.SphereGeometry(0.42, 9, 7));
  const flowerGeo = getSharedGeometry('detour:flower', () => new THREE.SphereGeometry(0.11, 7, 6));
  const slabGeo = getSharedGeometry('detour:cobble_slab', () => new THREE.BoxGeometry(0.52, 0.05, 0.38));
  const shellGeo = getSharedGeometry(
    'detour:hedge_back_shell',
    () => new THREE.BoxGeometry(2.95, 2.65, 1.85)
  );
  const holeGeo = getSharedGeometry(
    'detour:tunnel_hole',
    () => new THREE.BoxGeometry(1.75, 1.92, 0.14)
  );
  const archTopGeo = getSharedGeometry(
    'detour:tunnel_arch_top',
    () => new THREE.CylinderGeometry(0.875, 0.875, 0.14, 14, 1, false, 0, Math.PI)
  );

  // Entry flagstones leading directly inside the sunken mouth
  for (let i = 0; i < 4; i++) {
    const z = 1.4 - i * 0.55;
    const x = i % 2 === 0 ? -0.22 : 0.22;
    const slab = new THREE.Mesh(slabGeo, i % 2 === 0 ? cobbleMat : cobbleAlt);
    slab.position.set(x, 0.04, z);
    slab.receiveShadow = true;
    group.add(slab);
  }

  // Deep hedge backing body hiding the rear of the hollow
  const shell = new THREE.Mesh(shellGeo, hedgeDeep);
  shell.position.set(0, 1.32, -1.08);
  shell.castShadow = true;
  shell.receiveShadow = true;
  addCartoonOutline(shell, 1.035);
  group.add(shell);

  // Dark inviting hollow mouth
  const hole = new THREE.Mesh(holeGeo, darkHoleMat);
  hole.position.set(0, 0.96, -0.10);
  group.add(hole);
  const archCap = new THREE.Mesh(archTopGeo, darkHoleMat);
  archCap.rotation.z = Math.PI / 2;
  archCap.rotation.y = Math.PI / 2;
  archCap.position.set(0, 1.56, -0.10);
  group.add(archCap);

  // Cedar garden archway posts & crossbeam
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(side * 1.02, 1.025, 0.06);
    post.castShadow = true;
    addCartoonOutline(post, 1.05);
    group.add(post);

    const foot = new THREE.Mesh(
      getSharedGeometry('detour:post_foot', () => new THREE.BoxGeometry(0.32, 0.18, 0.32)),
      woodTrim
    );
    foot.position.set(side * 1.02, 0.09, 0.06);
    addCartoonOutline(foot, 1.06);
    group.add(foot);
  }

  const lintel = new THREE.Mesh(lintelGeo, woodMat);
  lintel.position.set(0, 2.08, 0.06);
  lintel.castShadow = true;
  addCartoonOutline(lintel, 1.04);
  group.add(lintel);

  // Lush rounded cartoon hedge arch clusters framing the dark mouth
  const sidePuffs: Array<[number, number, number, number, boolean]> = [
    [-1.32, 0.56, 0.02, 1.12, true],
    [-1.28, 1.28, -0.06, 1.02, false],
    [-1.16, 1.96, -0.04, 1.04, true],
    [1.32, 0.56, 0.02, 1.12, true],
    [1.28, 1.28, -0.06, 1.02, false],
    [1.16, 1.96, -0.04, 1.04, true],
    [-0.68, 2.34, -0.02, 1.06, false],
    [0.0, 2.54, -0.06, 1.18, true],
    [0.68, 2.34, -0.02, 1.06, false],
    [-0.92, 2.50, -0.58, 1.22, true],
    [0.0, 2.74, -0.68, 1.32, false],
    [0.92, 2.50, -0.58, 1.22, true],
    [lane * 1.72, 0.72, -0.45, 1.24, true],
    [lane * 1.82, 1.48, -0.65, 1.06, false],
  ];
  for (const [px, py, pz, scale, dark] of sidePuffs) {
    const puff = new THREE.Mesh(
      scale >= 1.0 ? leafPuffGeo : leafSmallGeo,
      dark ? hedgeDark : hedgeLight
    );
    puff.position.set(px, py, pz);
    puff.scale.setScalar(scale * 0.94);
    puff.castShadow = true;
    puff.receiveShadow = true;
    addCartoonOutline(puff, 1.05);
    group.add(puff);
  }

  // Scattered small flowers (zero text, zero glow)
  const flowers: Array<[number, number, number, THREE.Material]> = [
    [-1.22, 1.46, 0.38, flowerYellow],
    [-0.72, 2.40, 0.46, flowerPink],
    [-0.08, 2.66, 0.50, flowerWhite],
    [0.58, 2.42, 0.46, flowerYellow],
    [1.22, 1.26, 0.38, flowerPink],
    [1.16, 0.64, 0.44, flowerWhite],
  ];
  for (const [fx, fy, fz, mat] of flowers) {
    const fl = new THREE.Mesh(flowerGeo, mat);
    fl.position.set(fx, fy, fz);
    addCartoonOutline(fl, 1.1);
    group.add(fl);
  }
}

function buildAcmeMineCave(group: THREE.Group, lane: -1 | 1): void {
  const rockDark = getToonMaterial(0xa64222);
  const rockWarm = getToonMaterial(0xc95b34);
  const rockRim = getToonMaterial(0xd97342);
  const timberMat = getToonMaterial(0x6e3f1d);
  const timberLight = getToonMaterial(0x8c5328);
  const ironMat = getToonMaterial(0x3a3640);
  const signMat = getToonMaterial(0xffffff, { map: createMineSignTexture() });
  // Dark inviting cave interior — zero glow, zero emissive
  const darkHoleMat = getSharedBasicMaterial({ color: 0x120b09 });

  const postGeo = getSharedGeometry('detour:mine_post', () => new THREE.BoxGeometry(0.28, 2.25, 0.28));
  const beamGeo = getSharedGeometry('detour:mine_beam', () => new THREE.BoxGeometry(2.68, 0.28, 0.34));
  const braceGeo = getSharedGeometry('detour:mine_brace', () => new THREE.BoxGeometry(0.18, 0.72, 0.18));
  const tieGeo = getSharedGeometry('detour:mine_tie', () => new THREE.BoxGeometry(1.42, 0.06, 0.22));
  const railGeo = getSharedGeometry('detour:mine_rail', () => new THREE.BoxGeometry(0.08, 0.07, 2.25));
  const rockGeo = getSharedGeometry('detour:rock_chunk', () => new THREE.DodecahedronGeometry(0.62, 0));
  const shellGeo = getSharedGeometry(
    'detour:mine_rock_shell',
    () => new THREE.BoxGeometry(3.15, 2.85, 2.05)
  );
  const holeGeo = getSharedGeometry(
    'detour:tunnel_hole',
    () => new THREE.BoxGeometry(1.75, 1.92, 0.14)
  );
  const signGeo = getSharedGeometry('detour:mine_sign', () => new THREE.BoxGeometry(1.42, 0.52, 0.09));
  const wheelGeo = getSharedGeometry(
    'detour:ore_wheel',
    () => new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10)
  );

  // Entry wooden rail ties & dark iron mine tracks running straight into the mouth
  for (let i = 0; i < 4; i++) {
    const z = 1.65 - i * 0.56;
    const tie = new THREE.Mesh(tieGeo, timberLight);
    tie.position.set(0, 0.04, z);
    tie.receiveShadow = true;
    addCartoonOutline(tie, 1.04);
    group.add(tie);
  }
  for (const rx of [-0.46, 0.46]) {
    const rail = new THREE.Mesh(railGeo, ironMat);
    rail.position.set(rx, 0.08, 0.85);
    rail.receiveShadow = true;
    group.add(rail);
  }

  // Terracotta rock cave mass enclosing the dark mouth
  const shell = new THREE.Mesh(shellGeo, rockDark);
  shell.position.set(0, 1.42, -1.16);
  shell.castShadow = true;
  shell.receiveShadow = true;
  addCartoonOutline(shell, 1.03);
  group.add(shell);

  // Deep dark cave interior (no emissive/glow)
  const hole = new THREE.Mesh(holeGeo, darkHoleMat);
  hole.position.set(0, 0.96, -0.10);
  group.add(hole);

  // Heavy Looney Tunes timber mine-shaft frame beams & diagonal braces
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, timberMat);
    post.position.set(side * 1.02, 1.125, 0.08);
    post.rotation.z = side * 0.04;
    post.castShadow = true;
    addCartoonOutline(post, 1.05);
    group.add(post);

    const brace = new THREE.Mesh(braceGeo, timberLight);
    brace.position.set(side * 0.72, 1.88, 0.12);
    brace.rotation.z = side * -0.78;
    addCartoonOutline(brace, 1.06);
    group.add(brace);
  }

  const lintel = new THREE.Mesh(beamGeo, timberMat);
  lintel.position.set(0, 2.22, 0.08);
  lintel.castShadow = true;
  addCartoonOutline(lintel, 1.04);
  group.add(lintel);

  // Subtle small wooden "MINE" plaque (zero "BONUS" wording, zero glow)
  const sign = new THREE.Mesh(signGeo, signMat);
  sign.position.set(0, 2.54, 0.22);
  sign.rotation.z = lane * -0.04;
  sign.castShadow = true;
  addCartoonOutline(sign, 1.04);
  group.add(sign);

  // Chunky cartoon canyon boulders framing the arch and shoulder
  const rocks: Array<[number, number, number, number, number, number, THREE.Material]> = [
    [-1.46, 0.65, -0.06, 1.12, 1.22, 1.02, rockWarm],
    [-1.52, 1.60, -0.22, 1.0, 1.05, 0.95, rockDark],
    [1.46, 0.65, -0.06, 1.12, 1.22, 1.02, rockWarm],
    [1.52, 1.60, -0.22, 1.0, 1.05, 0.95, rockDark],
    [-1.02, 2.58, -0.42, 1.18, 0.78, 1.04, rockRim],
    [1.02, 2.58, -0.42, 1.18, 0.78, 1.04, rockRim],
    [0.0, 2.86, -0.72, 1.65, 0.90, 1.20, rockWarm],
    [lane * 1.96, 0.44, 0.22, 0.80, 0.70, 0.76, rockRim],
  ];
  for (const [rx, ry, rz, sx, sy, sz, mat] of rocks) {
    const rock = new THREE.Mesh(rockGeo, mat);
    rock.position.set(rx, ry, rz);
    rock.scale.set(sx, sy, sz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    addCartoonOutline(rock, 1.05);
    group.add(rock);
  }

  // Small leaning iron ore-cart wheel tucked outside the lane shoulder
  const wheel = new THREE.Mesh(wheelGeo, ironMat);
  wheel.position.set(lane * 1.48, 0.28, 0.42);
  wheel.rotation.z = Math.PI / 2 - lane * 0.26;
  wheel.rotation.y = lane * 0.2;
  wheel.castShadow = true;
  addCartoonOutline(wheel, 1.08);
  group.add(wheel);
}

function buildAlleyBrickCellar(group: THREE.Group, lane: -1 | 1): void {
  const brickMat = getToonMaterial(0xd8dce8, { map: createAlleyBrickTexture() });
  const brickDarkMat = getToonMaterial(0x525268);
  const stoneMat = getToonMaterial(0xcbd5e1);
  const stoneAltMat = getToonMaterial(0x94a3b8);
  const timberMat = getToonMaterial(0x5c3c24);
  const timberLightMat = getToonMaterial(0x7c5030);
  const ironMat = getToonMaterial(0x3a3f52);
  const brassHingeMat = getToonMaterial(0xa88246);
  // Dark inviting basement doorway interior — zero glow, zero emissive
  const darkHoleMat = getSharedBasicMaterial({ color: 0x0d0f18 });

  const stepGeo = getSharedGeometry('detour:cellar_step', () => new THREE.BoxGeometry(2.05, 0.08, 0.46));
  const shellGeo = getSharedGeometry(
    'detour:cellar_back_shell',
    () => new THREE.BoxGeometry(3.25, 2.95, 2.05)
  );
  const corniceGeo = getSharedGeometry(
    'detour:cellar_cornice',
    () => new THREE.BoxGeometry(3.55, 0.28, 2.28)
  );
  const buttressGeo = getSharedGeometry(
    'detour:cellar_buttress',
    () => new THREE.BoxGeometry(0.68, 2.75, 0.72)
  );
  const buttressCapGeo = getSharedGeometry(
    'detour:cellar_buttress_cap',
    () => new THREE.BoxGeometry(0.80, 0.18, 0.86)
  );
  const holeGeo = getSharedGeometry(
    'detour:tunnel_hole',
    () => new THREE.BoxGeometry(1.75, 1.92, 0.14)
  );
  const archTopGeo = getSharedGeometry(
    'detour:tunnel_arch_top',
    () => new THREE.CylinderGeometry(0.875, 0.875, 0.14, 14, 1, false, 0, Math.PI)
  );
  const postGeo = getSharedGeometry('detour:wood_post', () => new THREE.BoxGeometry(0.24, 2.05, 0.24));
  const lintelGeo = getSharedGeometry('detour:wood_lintel', () => new THREE.BoxGeometry(2.35, 0.24, 0.30));
  const doorGeo = getSharedGeometry('detour:cellar_door', () => new THREE.BoxGeometry(0.84, 1.92, 0.10));
  const hingeGeo = getSharedGeometry('detour:cellar_hinge', () => new THREE.BoxGeometry(0.46, 0.09, 0.06));
  const keystoneGeo = getSharedGeometry('detour:cellar_keystone', () => new THREE.BoxGeometry(0.44, 0.38, 0.34));

  // Entry stone threshold steps descending gently into the cellar doorway
  for (let i = 0; i < 4; i++) {
    const z = 1.6 - i * 0.48;
    const step = new THREE.Mesh(stepGeo, i % 2 === 0 ? stoneMat : stoneAltMat);
    step.position.set(0, 0.03 + (3 - i) * 0.015, z);
    step.receiveShadow = true;
    addCartoonOutline(step, 1.03);
    group.add(step);
  }

  // Deep brick cellar facade shell
  const shell = new THREE.Mesh(shellGeo, brickMat);
  shell.position.set(0, 1.475, -1.16);
  shell.castShadow = true;
  shell.receiveShadow = true;
  addCartoonOutline(shell, 1.03);
  group.add(shell);

  // Pale stone upper cornice capping the brick cellar entrance
  const cornice = new THREE.Mesh(corniceGeo, stoneMat);
  cornice.position.set(0, 3.04, -1.14);
  cornice.castShadow = true;
  addCartoonOutline(cornice, 1.03);
  group.add(cornice);

  // Dark arched interior doorway (zero emissive/glow)
  const hole = new THREE.Mesh(holeGeo, darkHoleMat);
  hole.position.set(0, 0.96, -0.10);
  group.add(hole);
  const archCap = new THREE.Mesh(archTopGeo, darkHoleMat);
  archCap.rotation.z = Math.PI / 2;
  archCap.rotation.y = Math.PI / 2;
  archCap.position.set(0, 1.56, -0.10);
  group.add(archCap);

  // Side brick buttresses with pale stone caps framing the cellar recess
  for (const side of [-1, 1] as const) {
    const buttress = new THREE.Mesh(buttressGeo, brickDarkMat);
    buttress.position.set(side * 1.48, 1.375, -0.02);
    buttress.castShadow = true;
    buttress.receiveShadow = true;
    addCartoonOutline(buttress, 1.04);
    group.add(buttress);

    const bCap = new THREE.Mesh(buttressCapGeo, stoneMat);
    bCap.position.set(side * 1.48, 2.82, -0.02);
    addCartoonOutline(bCap, 1.04);
    group.add(bCap);

    // Aged timber archway posts
    const post = new THREE.Mesh(postGeo, timberMat);
    post.position.set(side * 1.02, 1.025, 0.08);
    post.castShadow = true;
    addCartoonOutline(post, 1.05);
    group.add(post);

    // Swung-ajar timber cellar door panels on each side
    const door = new THREE.Mesh(doorGeo, timberLightMat);
    door.position.set(side * 1.02, 0.96, 0.56);
    door.rotation.y = side * (0.98 + (side === lane ? 0.14 : -0.06));
    door.castShadow = true;
    addCartoonOutline(door, 1.05);
    group.add(door);

    // Iron & warm antique-brass strap hinges (non-emissive toon)
    for (const hy of [0.48, 1.48]) {
      const hinge = new THREE.Mesh(hingeGeo, hy > 1.0 ? brassHingeMat : ironMat);
      hinge.position.set(side * 1.0, hy, 0.44);
      hinge.rotation.y = side * (0.98 + (side === lane ? 0.14 : -0.06));
      addCartoonOutline(hinge, 1.06);
      group.add(hinge);
    }
  }

  // Heavy aged timber arch lintel + pale stone keystone
  const lintel = new THREE.Mesh(lintelGeo, timberMat);
  lintel.position.set(0, 2.12, 0.08);
  lintel.castShadow = true;
  addCartoonOutline(lintel, 1.04);
  group.add(lintel);

  const keystone = new THREE.Mesh(keystoneGeo, stoneMat);
  keystone.position.set(0, 2.40, 0.10);
  keystone.castShadow = true;
  addCartoonOutline(keystone, 1.06);
  group.add(keystone);
}

function buildAlpsGlacierIceCave(group: THREE.Group, lane: -1 | 1): void {
  const iceDeepMat = getToonMaterial(0x0284c7);
  const iceMidMat = getToonMaterial(0x38bdf8);
  const iceCyanMat = getToonMaterial(0x7dd3fc);
  const snowCapMat = getToonMaterial(0xeef6fd);
  const pineMat = getToonMaterial(0x1f6e52);
  const slateSlabMat = getToonMaterial(0x4f6b8a);
  const slateAltMat = getToonMaterial(0x5f7d9e);
  // Dark inviting glacial cave interior — strictly zero glow, zero emissive, zero "BONUS" sign
  const darkHoleMat = getSharedBasicMaterial({ color: 0x0b1626 });

  const slabGeo = getSharedGeometry('detour:alps_slab', () => new THREE.BoxGeometry(0.56, 0.055, 0.42));
  const shellGeo = getSharedGeometry(
    'detour:glacier_back_shell',
    () => new THREE.BoxGeometry(3.35, 2.95, 2.15)
  );
  const snowCapGeo = getSharedGeometry(
    'detour:glacier_snow_cap',
    () => new THREE.BoxGeometry(3.55, 0.44, 2.30)
  );
  const holeGeo = getSharedGeometry(
    'detour:tunnel_hole',
    () => new THREE.BoxGeometry(1.75, 1.92, 0.14)
  );
  const archTopGeo = getSharedGeometry(
    'detour:tunnel_arch_top',
    () => new THREE.CylinderGeometry(0.875, 0.875, 0.14, 14, 1, false, 0, Math.PI)
  );
  const crystalTallGeo = getSharedGeometry(
    'detour:glacier_crystal_tall',
    () => new THREE.ConeGeometry(0.46, 2.15, 5)
  );
  const crystalMidGeo = getSharedGeometry(
    'detour:glacier_crystal_mid',
    () => new THREE.ConeGeometry(0.36, 1.48, 5)
  );
  const icicleGeo = getSharedGeometry(
    'detour:glacier_icicle',
    () => new THREE.ConeGeometry(0.14, 0.52, 5)
  );
  const pineBoughGeo = getSharedGeometry(
    'detour:glacier_pine_bough',
    () => new THREE.ConeGeometry(0.46, 0.92, 6)
  );
  const snowMoundGeo = getSharedGeometry(
    'detour:bank_snow_mound',
    () => new THREE.DodecahedronGeometry(0.54, 0)
  );

  // Entry icy-slate threshold slabs leading into the dark arched glacier mouth
  for (let i = 0; i < 4; i++) {
    const z = 1.5 - i * 0.52;
    const x = i % 2 === 0 ? -0.18 : 0.18;
    const slab = new THREE.Mesh(slabGeo, i % 2 === 0 ? slateSlabMat : slateAltMat);
    slab.position.set(x, 0.04, z);
    slab.receiveShadow = true;
    group.add(slab);
  }

  // Deep glacier-ice cave backing body enclosing the hollow
  const shell = new THREE.Mesh(shellGeo, iceDeepMat);
  shell.position.set(0, 1.475, -1.16);
  shell.castShadow = true;
  shell.receiveShadow = true;
  addCartoonOutline(shell, 1.035);
  group.add(shell);

  // Snow ridge cap sitting on top of the ice cave mass
  const snowCap = new THREE.Mesh(snowCapGeo, snowCapMat);
  snowCap.position.set(0, 3.04, -1.12);
  snowCap.castShadow = true;
  addCartoonOutline(snowCap, 1.03);
  group.add(snowCap);

  // Dark arched interior cave opening (zero emissive/glow)
  const hole = new THREE.Mesh(holeGeo, darkHoleMat);
  hole.position.set(0, 0.96, -0.06);
  group.add(hole);
  const archCap = new THREE.Mesh(archTopGeo, darkHoleMat);
  archCap.rotation.z = Math.PI / 2;
  archCap.rotation.y = Math.PI / 2;
  archCap.position.set(0, 1.56, -0.06);
  group.add(archCap);

  // Faceted cyan & frost-white cartoon ice crystals framing both sides of the cave mouth
  const crystalSpecs: Array<[number, number, number, number, THREE.BufferGeometry, THREE.Material]> = [
    [-1.32, 1.02, 0.02, 0.14, crystalTallGeo, iceMidMat],
    [-1.62, 0.68, 0.28, 0.36, crystalMidGeo, iceCyanMat],
    [1.32, 1.02, 0.02, -0.14, crystalTallGeo, iceMidMat],
    [1.62, 0.68, 0.28, -0.36, crystalMidGeo, iceCyanMat],
    [-0.98, 2.52, -0.18, 0.42, crystalMidGeo, iceCyanMat],
    [0.98, 2.52, -0.18, -0.42, crystalMidGeo, iceCyanMat],
    [0.0, 3.46, -0.58, lane * 0.08, crystalTallGeo, iceMidMat],
  ];
  for (const [cx, cy, cz, rz, geo, mat] of crystalSpecs) {
    const cr = new THREE.Mesh(geo, mat);
    cr.position.set(cx, cy, cz);
    cr.rotation.z = rz;
    cr.castShadow = true;
    addCartoonOutline(cr, 1.055);
    group.add(cr);
  }

  // Hanging icicle teeth along the top arch brow
  for (const [ix, iy, sc] of [
    [-0.64, 2.12, 0.92],
    [-0.24, 2.34, 0.78],
    [0.20, 2.32, 0.85],
    [0.62, 2.10, 0.95],
  ] as const) {
    const icicle = new THREE.Mesh(icicleGeo, iceCyanMat);
    icicle.position.set(ix, iy, 0.08);
    icicle.rotation.x = Math.PI;
    icicle.scale.setScalar(sc);
    addCartoonOutline(icicle, 1.07);
    group.add(icicle);
  }

  // Frosted evergreen pine branches & snow mounds tucked onto the cave shoulders
  for (const side of [-1, 1] as const) {
    const mound = new THREE.Mesh(snowMoundGeo, snowCapMat);
    mound.position.set(side * 1.56, 0.24, 0.34);
    mound.scale.set(1.15, 0.56, 0.92);
    mound.receiveShadow = true;
    addCartoonOutline(mound, 1.05);
    group.add(mound);

    const pineA = new THREE.Mesh(pineBoughGeo, pineMat);
    pineA.position.set(side * 1.48, 2.28, 0.22);
    pineA.rotation.z = side * -0.52;
    pineA.castShadow = true;
    addCartoonOutline(pineA, 1.06);
    group.add(pineA);

    const frostTip = new THREE.Mesh(snowMoundGeo, snowCapMat);
    frostTip.position.set(side * 1.38, 2.54, 0.26);
    frostTip.scale.set(0.45, 0.26, 0.42);
    addCartoonOutline(frostTip, 1.06);
    group.add(frostTip);
  }
}
