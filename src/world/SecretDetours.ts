import * as THREE from 'three';
import { LANE_OFFSETS } from '../game/config';
import type { BiomeId, SecretDetourInstance } from '../game/types';
import {
  addCartoonOutline,
  createMineSignTexture,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonMaterial,
} from '../rendering/ToonMaterials';

/**
 * Natural, cartoon-inked, non-glowing Secret Detour 3D entrances & exit arches.
 * Strictly uses shared cached geometries, materials, and textures so
 * disposeObject3DResources() leaks ZERO GPU memory and disposes ZERO shared resources.
 * No emissive/glowing halos and no "BONUS" text anywhere.
 */
export function createSecretDetourEntrance(
  id: number,
  biome: BiomeId,
  lane: -1 | 1,
  s: number
): SecretDetourInstance {
  const centerX = LANE_OFFSETS[lane + 1];
  const group = new THREE.Group();
  group.name = biome === 'park' ? 'secret_detour_hedge_tunnel' : 'secret_detour_mine_cave';
  group.position.set(centerX, 0, -s);
  // Gently angle the tunnel mouth outward from the road shoulder so it reads naturally
  group.rotation.y = lane * -0.14;

  if (biome === 'park') {
    buildGardenHedgeTunnel(group, lane);
  } else {
    buildAcmeMineCave(group, lane);
  }

  return {
    id,
    biome,
    lane,
    centerX,
    s,
    halfWidth: 0.92,
    halfDepth: 1.05,
    entered: false,
    mesh: group,
  };
}

export function createSecretDetourExitArch(biome: BiomeId): THREE.Group {
  const group = new THREE.Group();
  group.name = biome === 'park' ? 'secret_detour_exit_hedge' : 'secret_detour_exit_mine';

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
    () => new THREE.BoxGeometry(2.55, 2.35, 1.55)
  );
  const holeGeo = getSharedGeometry(
    'detour:tunnel_hole',
    () => new THREE.BoxGeometry(1.58, 1.84, 0.14)
  );
  const archTopGeo = getSharedGeometry(
    'detour:tunnel_arch_top',
    () => new THREE.CylinderGeometry(0.79, 0.79, 0.14, 14, 1, false, 0, Math.PI)
  );

  // Winding cobble path leading naturally into the tunnel mouth
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const z = 2.65 - t * 3.15;
    const x = -lane * (1 - t) * 0.28 + (i % 2 === 0 ? -0.22 : 0.22);
    const slab = new THREE.Mesh(slabGeo, i % 2 === 0 ? cobbleMat : cobbleAlt);
    slab.position.set(x, 0.025, z);
    slab.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.12;
    slab.receiveShadow = true;
    group.add(slab);
  }

  // Deep hedge backing body hiding the rear of the hollow
  const shell = new THREE.Mesh(shellGeo, hedgeDeep);
  shell.position.set(0, 1.175, -0.95);
  shell.castShadow = true;
  shell.receiveShadow = true;
  addCartoonOutline(shell, 1.035);
  group.add(shell);

  // Dark inviting hollow mouth
  const hole = new THREE.Mesh(holeGeo, darkHoleMat);
  hole.position.set(0, 0.92, -0.11);
  group.add(hole);
  const archCap = new THREE.Mesh(archTopGeo, darkHoleMat);
  archCap.rotation.z = Math.PI / 2;
  archCap.rotation.y = Math.PI / 2;
  archCap.position.set(0, 1.48, -0.11);
  group.add(archCap);

  // Cedar garden archway posts & crossbeam
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(side * 0.92, 1.025, 0.06);
    post.castShadow = true;
    addCartoonOutline(post, 1.05);
    group.add(post);

    const foot = new THREE.Mesh(
      getSharedGeometry('detour:post_foot', () => new THREE.BoxGeometry(0.32, 0.18, 0.32)),
      woodTrim
    );
    foot.position.set(side * 0.92, 0.09, 0.06);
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
    [-1.18, 0.56, 0.02, 1.05, true],
    [-1.18, 1.24, -0.06, 0.96, false],
    [-1.08, 1.88, -0.04, 0.98, true],
    [1.18, 0.56, 0.02, 1.05, true],
    [1.18, 1.24, -0.06, 0.96, false],
    [1.08, 1.88, -0.04, 0.98, true],
    [-0.64, 2.28, -0.02, 1.02, false],
    [0.0, 2.48, -0.06, 1.12, true],
    [0.64, 2.28, -0.02, 1.02, false],
    [-0.86, 2.42, -0.58, 1.15, true],
    [0.0, 2.66, -0.68, 1.25, false],
    [0.86, 2.42, -0.58, 1.15, true],
    // Outer hedge blending naturally toward the park grass edge
    [lane * 1.62, 0.72, -0.45, 1.18, true],
    [lane * 1.72, 1.44, -0.65, 1.02, false],
  ];
  for (const [px, py, pz, scale, dark] of sidePuffs) {
    const puff = new THREE.Mesh(
      scale >= 1.0 ? leafPuffGeo : leafSmallGeo,
      dark ? hedgeDark : hedgeLight
    );
    puff.position.set(px, py, pz);
    puff.scale.setScalar(scale * 0.92);
    puff.castShadow = true;
    puff.receiveShadow = true;
    addCartoonOutline(puff, 1.05);
    group.add(puff);
  }

  // Scattered small flowers (zero text, zero glow)
  const flowers: Array<[number, number, number, THREE.Material]> = [
    [-1.12, 1.44, 0.36, flowerYellow],
    [-0.68, 2.34, 0.44, flowerPink],
    [-0.08, 2.58, 0.48, flowerWhite],
    [0.54, 2.36, 0.44, flowerYellow],
    [1.14, 1.22, 0.36, flowerPink],
    [1.08, 0.62, 0.42, flowerWhite],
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
  const railGeo = getSharedGeometry('detour:mine_rail', () => new THREE.BoxGeometry(0.08, 0.07, 3.25));
  const rockGeo = getSharedGeometry('detour:rock_chunk', () => new THREE.DodecahedronGeometry(0.62, 0));
  const shellGeo = getSharedGeometry(
    'detour:mine_rock_shell',
    () => new THREE.BoxGeometry(2.75, 2.55, 1.85)
  );
  const holeGeo = getSharedGeometry(
    'detour:tunnel_hole',
    () => new THREE.BoxGeometry(1.58, 1.84, 0.14)
  );
  const signGeo = getSharedGeometry('detour:mine_sign', () => new THREE.BoxGeometry(1.42, 0.52, 0.09));
  const wheelGeo = getSharedGeometry(
    'detour:ore_wheel',
    () => new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10)
  );

  // Short wooden rail ties & dark iron mine tracks curving into the cave mouth
  for (let i = 0; i < 6; i++) {
    const z = 2.6 - i * 0.58;
    const tie = new THREE.Mesh(tieGeo, timberLight);
    tie.position.set(0, 0.03, z);
    tie.receiveShadow = true;
    addCartoonOutline(tie, 1.04);
    group.add(tie);
  }
  for (const rx of [-0.46, 0.46]) {
    const rail = new THREE.Mesh(railGeo, ironMat);
    rail.position.set(rx, 0.07, 1.15);
    rail.receiveShadow = true;
    group.add(rail);
  }

  // Terracotta rock cave mass enclosing the dark mouth
  const shell = new THREE.Mesh(shellGeo, rockDark);
  shell.position.set(0, 1.275, -1.08);
  shell.castShadow = true;
  shell.receiveShadow = true;
  addCartoonOutline(shell, 1.03);
  group.add(shell);

  // Deep dark cave interior (no emissive/glow)
  const hole = new THREE.Mesh(holeGeo, darkHoleMat);
  hole.position.set(0, 0.94, -0.11);
  group.add(hole);

  // Heavy Looney Tunes timber mine-shaft frame beams & diagonal braces
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, timberMat);
    post.position.set(side * 0.96, 1.125, 0.08);
    post.rotation.z = side * 0.04;
    post.castShadow = true;
    addCartoonOutline(post, 1.05);
    group.add(post);

    const brace = new THREE.Mesh(braceGeo, timberLight);
    brace.position.set(side * 0.68, 1.88, 0.12);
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
  sign.position.set(0, 2.52, 0.22);
  sign.rotation.z = lane * -0.04;
  sign.castShadow = true;
  addCartoonOutline(sign, 1.04);
  group.add(sign);

  // Chunky cartoon canyon boulders framing the arch and shoulder
  const rocks: Array<[number, number, number, number, number, number, THREE.Material]> = [
    [-1.36, 0.62, -0.06, 1.05, 1.15, 0.95, rockWarm],
    [-1.42, 1.52, -0.22, 0.95, 1.0, 0.9, rockDark],
    [1.36, 0.62, -0.06, 1.05, 1.15, 0.95, rockWarm],
    [1.42, 1.52, -0.22, 0.95, 1.0, 0.9, rockDark],
    [-0.95, 2.48, -0.42, 1.12, 0.72, 1.0, rockRim],
    [0.95, 2.48, -0.42, 1.12, 0.72, 1.0, rockRim],
    [0.0, 2.74, -0.72, 1.55, 0.85, 1.15, rockWarm],
    [lane * 1.88, 0.44, 0.22, 0.75, 0.65, 0.72, rockRim],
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
  wheel.position.set(lane * 1.38, 0.28, 0.42);
  wheel.rotation.z = Math.PI / 2 - lane * 0.26;
  wheel.rotation.y = lane * 0.2;
  wheel.castShadow = true;
  addCartoonOutline(wheel, 1.08);
  group.add(wheel);
}
