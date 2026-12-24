import * as THREE from 'three';
import { LANE_WIDTH, ONCOMING_BASE_SPEEDS } from '../game/config';
import type { ObstacleInstance } from '../game/types';
import {
  addCartoonOutline,
  createAcmeCrateTexture,
  createAnvilLabelTexture,
  createAnvilTargetTexture,
  createMesaRockTexture,
  createPianoKeyboardTexture,
  createSprinklerTargetTexture,
  createTennisBallTexture,
  createTntBarrelTexture,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonMaterial,
} from '../rendering/ToonMaterials';

let nextObstacleId = 1;

export function createHydrantObstacle(s: number, lane: number, centerX: number): ObstacleInstance {
  const group = new THREE.Group();
  const redMat = getToonMaterial(0xe63946);
  const silverMat = getToonMaterial(0xdbe4ee);
  const darkMat = getToonMaterial(0x1e1b2e);

  const base = new THREE.Mesh(
    getSharedGeometry('obs:hydrant_base', () => new THREE.CylinderGeometry(0.36, 0.42, 0.18, 12)),
    darkMat
  );
  base.position.y = 0.09;
  group.add(base);

  const body = new THREE.Mesh(
    getSharedGeometry('obs:hydrant_body', () => new THREE.CylinderGeometry(0.28, 0.30, 0.70, 12)),
    redMat
  );
  body.position.y = 0.50;
  body.castShadow = true;
  addCartoonOutline(body, 1.08);
  group.add(body);

  const dome = new THREE.Mesh(
    getSharedGeometry('obs:hydrant_dome', () => new THREE.SphereGeometry(0.29, 12, 10)),
    redMat
  );
  dome.position.y = 0.85;
  dome.castShadow = true;
  addCartoonOutline(dome, 1.08);
  group.add(dome);

  const topNut = new THREE.Mesh(
    getSharedGeometry('obs:hydrant_nut', () => new THREE.CylinderGeometry(0.08, 0.10, 0.12, 6)),
    silverMat
  );
  topNut.position.y = 1.12;
  addCartoonOutline(topNut, 1.12);
  group.add(topNut);

  const nozzleGeo = getSharedGeometry(
    'obs:hydrant_nozzle',
    () => new THREE.CylinderGeometry(0.09, 0.09, 0.22, 8)
  );
  for (const side of [-1, 1]) {
    const nozzle = new THREE.Mesh(nozzleGeo, silverMat);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.set(side * 0.30, 0.64, 0);
    addCartoonOutline(nozzle, 1.1);
    group.add(nozzle);
  }

  return {
    id: nextObstacleId++,
    kind: 'hydrant',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.50,
    halfDepth: 0.46,
    minY: 0,
    maxY: 1.00,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createHurdleObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.45 : 1.55;
  const whiteMat = getToonMaterial(0xf8f9fa);
  const stripeMat = getToonMaterial(0xff922b);

  const postGeo = getSharedGeometry('obs:hurdle_post', () => new THREE.BoxGeometry(0.16, 0.96, 0.16));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, whiteMat);
    post.position.set(side * (width / 2 - 0.1), 0.48, 0);
    post.castShadow = true;
    addCartoonOutline(post, 1.08);
    group.add(post);
  }

  const bar = new THREE.Mesh(
    getSharedGeometry(`obs:hurdle_bar_${spanLanes}`, () => new THREE.BoxGeometry(width, 0.24, 0.18)),
    whiteMat
  );
  bar.position.set(0, 0.82, 0);
  bar.castShadow = true;
  addCartoonOutline(bar, 1.05);
  group.add(bar);

  // Orange warning stripes
  const stripeCount = spanLanes === 2 ? 4 : 2;
  const stripeGeo = getSharedGeometry('obs:hurdle_stripe', () => new THREE.BoxGeometry(0.24, 0.255, 0.20));
  for (let i = 0; i < stripeCount; i++) {
    const sx = -width / 2 + 0.38 + i * (width / stripeCount);
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.set(sx, 0.82, 0);
    group.add(stripe);
  }

  return {
    id: nextObstacleId++,
    kind: 'hurdle',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.08,
    halfDepth: 0.34,
    minY: 0,
    maxY: 0.95,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createClotheslineObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.7 : 1.95;
  const woodMat = getToonMaterial(0xa4632b);
  const ropeMat = getToonMaterial(0xf1e7d0);
  const clothColors = [0xff595e, 0xffca3a, 0x38b6ff, 0x8ac926, 0xff85a1];

  const postGeo = getSharedGeometry(
    'obs:clothesline_post',
    () => new THREE.CylinderGeometry(0.09, 0.11, 2.35, 8)
  );
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(side * (width / 2), 1.175, 0);
    post.castShadow = true;
    addCartoonOutline(post, 1.07);
    group.add(post);
  }

  const rope = new THREE.Mesh(
    getSharedGeometry(
      `obs:clothesline_rope_${spanLanes}`,
      () => new THREE.CylinderGeometry(0.03, 0.03, width, 6)
    ),
    ropeMat
  );
  rope.rotation.z = Math.PI / 2;
  rope.position.set(0, 1.96, 0);
  group.add(rope);

  const laundryItems: THREE.Object3D[] = [];
  const itemCount = spanLanes === 2 ? 4 : 2;
  const shirtGeo = getSharedGeometry('obs:clothesline_shirt', () => new THREE.BoxGeometry(0.62, 0.98, 0.10));
  const sleevesGeo = getSharedGeometry(
    'obs:clothesline_sleeves',
    () => new THREE.BoxGeometry(0.88, 0.28, 0.09)
  );
  for (let i = 0; i < itemCount; i++) {
    const lx = -width / 2 + 0.45 + (i * (width - 0.9)) / Math.max(1, itemCount - 1);
    const pivot = new THREE.Group();
    pivot.position.set(lx, 1.95, 0);

    const shirtMat = getToonMaterial(clothColors[(i + nextObstacleId) % clothColors.length]);
    const shirt = new THREE.Mesh(shirtGeo, shirtMat);
    shirt.position.set(0, -0.58, 0);
    shirt.castShadow = true;
    addCartoonOutline(shirt, 1.07);
    pivot.add(shirt);

    // Sleeves
    const sleeves = new THREE.Mesh(sleevesGeo, shirtMat);
    sleeves.position.set(0, -0.22, 0);
    addCartoonOutline(sleeves, 1.08);
    pivot.add(sleeves);

    group.add(pivot);
    laundryItems.push(pivot);
  }

  return {
    id: nextObstacleId++,
    kind: 'clothesline',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.16,
    halfDepth: 0.36,
    minY: 0.74,
    maxY: 2.55,
    severity: 'stumble',
    action: 'slide',
    speed: 0,
    activated: true,
    hit: false,
    laundryItems,
  };
}

export function createGateObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 2
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.75 : 1.95;
  const whiteMat = getToonMaterial(0xf8f9fa);
  const redMat = getToonMaterial(0xe63946);
  const postMat = getToonMaterial(0x3a86ff);

  const postGeo = getSharedGeometry('obs:gate_post', () => new THREE.BoxGeometry(0.22, 2.25, 0.22));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(side * (width / 2), 1.125, 0);
    post.castShadow = true;
    addCartoonOutline(post, 1.06);
    group.add(post);
  }

  const beam = new THREE.Mesh(
    getSharedGeometry(`obs:gate_beam_${spanLanes}`, () => new THREE.BoxGeometry(width + 0.2, 0.62, 0.26)),
    whiteMat
  );
  beam.position.set(0, 1.24, 0);
  beam.castShadow = true;
  addCartoonOutline(beam, 1.04);
  group.add(beam);

  const stripes = spanLanes === 2 ? 5 : 3;
  const stripeGeo = getSharedGeometry('obs:gate_stripe', () => new THREE.BoxGeometry(0.32, 0.64, 0.28));
  for (let i = 0; i < stripes; i++) {
    const rx = -width / 2 + 0.35 + (i * (width - 0.7)) / Math.max(1, stripes - 1);
    const bar = new THREE.Mesh(stripeGeo, redMat);
    bar.position.set(rx, 1.24, 0);
    group.add(bar);
  }

  return {
    id: nextObstacleId++,
    kind: 'gate',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.14,
    halfDepth: 0.38,
    minY: 0.76,
    maxY: 2.35,
    severity: 'stumble',
    action: 'slide',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createDoghouseObstacle(s: number, lane: number, centerX: number): ObstacleInstance {
  const group = new THREE.Group();
  const wallMat = getToonMaterial(0xffd166);
  const roofMat = getToonMaterial(0xe63946);
  const doorMat = getToonMaterial(0x1b1726);

  const walls = new THREE.Mesh(
    getSharedGeometry('obs:doghouse_walls', () => new THREE.BoxGeometry(1.52, 1.22, 1.66)),
    wallMat
  );
  walls.position.y = 0.61;
  walls.castShadow = true;
  walls.receiveShadow = true;
  addCartoonOutline(walls, 1.04);
  group.add(walls);

  // Dark arched doghouse doorway facing Totoro (+Z in segment-local coords)
  const door = new THREE.Mesh(
    getSharedGeometry('obs:doghouse_door', () => new THREE.BoxGeometry(0.68, 0.78, 0.12)),
    doorMat
  );
  door.position.set(0, 0.41, 0.82);
  group.add(door);

  // Pitched cartoon roof
  const roof = new THREE.Mesh(
    getSharedGeometry('obs:doghouse_roof', () => new THREE.ConeGeometry(1.36, 0.96, 4)),
    roofMat
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.02, 1.0, 1.15);
  roof.position.y = 1.66;
  roof.castShadow = true;
  addCartoonOutline(roof, 1.05);
  group.add(roof);

  return {
    id: nextObstacleId++,
    kind: 'doghouse',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.82,
    halfDepth: 0.88,
    minY: 0,
    maxY: 2.35,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createAcmeCratesObstacle(s: number, lane: number, centerX: number): ObstacleInstance {
  const group = new THREE.Group();
  const crateMat = getToonMaterial(0xffffff, { map: createAcmeCrateTexture() });

  const bottom = new THREE.Mesh(
    getSharedGeometry('obs:crate_bottom', () => new THREE.BoxGeometry(1.42, 1.32, 1.42)),
    crateMat
  );
  bottom.position.y = 0.66;
  bottom.castShadow = true;
  bottom.receiveShadow = true;
  addCartoonOutline(bottom, 1.04);
  group.add(bottom);

  const top = new THREE.Mesh(
    getSharedGeometry('obs:crate_top', () => new THREE.BoxGeometry(1.12, 1.08, 1.12)),
    crateMat
  );
  top.position.set(0.05, 1.86, 0);
  top.rotation.y = 0.18;
  top.castShadow = true;
  addCartoonOutline(top, 1.05);
  group.add(top);

  return {
    id: nextObstacleId++,
    kind: 'crates',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.74,
    halfDepth: 0.74,
    minY: 0,
    maxY: 2.45,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createTennisBallObstacle(
  s: number,
  lane: number,
  centerX: number,
  speed: number = ONCOMING_BASE_SPEEDS.tennisball
): ObstacleInstance {
  const group = new THREE.Group();
  const ballMat = getToonMaterial(0xffffff, { map: createTennisBallTexture() });

  const ball = new THREE.Mesh(
    getSharedGeometry('obs:tennisball', () => new THREE.SphereGeometry(0.86, 16, 14)),
    ballMat
  );
  ball.position.y = 0.86;
  ball.castShadow = true;
  addCartoonOutline(ball, 1.05);
  group.add(ball);

  // Subtle shadow circle beneath rolling ball
  const shadow = new THREE.Mesh(
    getSharedGeometry('obs:tennisball_shadow', () => new THREE.CircleGeometry(0.82, 16)),
    getSharedBasicMaterial({ color: 0x1a1626, transparent: true, opacity: 0.25 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  return {
    id: nextObstacleId++,
    kind: 'tennisball',
    mesh: group,
    s,
    prevS: s,
    lane,
    centerX,
    halfWidth: 0.76,
    halfDepth: 0.76,
    minY: 0,
    maxY: 1.65,
    severity: 'hard',
    action: 'dodge',
    speed,
    activated: false,
    warned: false,
    hit: false,
    ballVisual: ball,
  };
}

export function createFallingAnvilObstacle(
  s: number,
  lane: number,
  centerX: number,
  playAudio = true
): ObstacleInstance {
  const group = new THREE.Group();

  // Growing ground shadow telegraphing the falling anvil
  const shadow = new THREE.Mesh(
    getSharedGeometry('obs:anvil_shadow', () => new THREE.CircleGeometry(0.86, 20)),
    getSharedBasicMaterial({
      color: 0x120f1c,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.036;
  shadow.scale.setScalar(0.25);
  group.add(shadow);

  // Looney Tunes cartoon danger target reticle on the asphalt
  const warningRing = new THREE.Mesh(
    getSharedGeometry('obs:anvil_target', () => new THREE.PlaneGeometry(1.95, 1.95)),
    getSharedBasicMaterial({
      map: createAnvilTargetTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  warningRing.rotation.x = -Math.PI / 2;
  warningRing.position.y = 0.048;
  warningRing.renderOrder = 3;
  group.add(warningRing);

  // Classic heavy black iron ACME Anvil dropping from the sky
  const anvilVisual = new THREE.Group();
  const ironMat = getToonMaterial(0x252734);
  const labelMat = getToonMaterial(0xffffff, { map: createAnvilLabelTexture() });

  const base = new THREE.Mesh(
    getSharedGeometry('obs:anvil_base', () => new THREE.BoxGeometry(1.34, 0.30, 0.92)),
    ironMat
  );
  base.position.y = 0.15;
  base.castShadow = true;
  addCartoonOutline(base, 1.05);
  anvilVisual.add(base);

  const waist = new THREE.Mesh(
    getSharedGeometry('obs:anvil_waist', () => new THREE.BoxGeometry(0.78, 0.50, 0.66)),
    ironMat
  );
  waist.position.y = 0.54;
  waist.castShadow = true;
  addCartoonOutline(waist, 1.06);
  anvilVisual.add(waist);

  const top = new THREE.Mesh(
    getSharedGeometry('obs:anvil_top', () => new THREE.BoxGeometry(1.42, 0.48, 0.86)),
    [ironMat, ironMat, ironMat, ironMat, labelMat, labelMat]
  );
  top.position.y = 1.02;
  top.castShadow = true;
  addCartoonOutline(top, 1.05);
  anvilVisual.add(top);

  const horn = new THREE.Mesh(
    getSharedGeometry('obs:anvil_horn', () => new THREE.ConeGeometry(0.28, 0.72, 8)),
    ironMat
  );
  horn.rotation.z = -Math.PI / 2;
  horn.position.set(1.00, 1.04, 0);
  horn.castShadow = true;
  addCartoonOutline(horn, 1.08);
  anvilVisual.add(horn);

  anvilVisual.position.set(-0.08, 22, 0);
  anvilVisual.visible = false;
  group.add(anvilVisual);

  return {
    id: nextObstacleId++,
    kind: 'anvil',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.76,
    halfDepth: 0.68,
    minY: 10,
    maxY: 12,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: false,
    hit: false,
    anvilState: 'idle',
    anvilTimer: 0,
    anvilY: 22,
    anvilBounce: 0,
    anvilVisual,
    anvilWarningRing: warningRing,
    anvilShadow: shadow,
    anvilPlayAudio: playAudio,
  };
}

export function createParkBenchObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const woodMat = getToonMaterial(0xe5a451);
  const darkWoodMat = getToonMaterial(0xb46f27);
  const ironMat = getToonMaterial(0x252734);

  const legFGeo = getSharedGeometry('obs:bench_legf', () => new THREE.BoxGeometry(0.10, 0.48, 0.10));
  const legBGeo = getSharedGeometry('obs:bench_legb', () => new THREE.BoxGeometry(0.10, 0.88, 0.10));
  const armGeo = getSharedGeometry('obs:bench_arm', () => new THREE.BoxGeometry(0.11, 0.08, 0.56));
  // Wrought-iron bench legs & armrests on left/right
  for (const side of [-1, 1]) {
    const legF = new THREE.Mesh(legFGeo, ironMat);
    legF.position.set(side * 0.68, 0.24, 0.24);
    legF.castShadow = true;
    addCartoonOutline(legF, 1.08);

    const legB = new THREE.Mesh(legBGeo, ironMat);
    legB.position.set(side * 0.68, 0.44, -0.24);
    legB.castShadow = true;
    addCartoonOutline(legB, 1.08);

    const arm = new THREE.Mesh(armGeo, ironMat);
    arm.position.set(side * 0.68, 0.62, 0);
    addCartoonOutline(arm, 1.08);

    group.add(legF, legB, arm);
  }

  // Sunlit wooden seat slats
  const seatGeo = getSharedGeometry('obs:bench_seat', () => new THREE.BoxGeometry(1.56, 0.09, 0.19));
  for (const sz of [0.16, -0.06]) {
    const seat = new THREE.Mesh(seatGeo, woodMat);
    seat.position.set(0, 0.46, sz);
    seat.castShadow = true;
    addCartoonOutline(seat, 1.05);
    group.add(seat);
  }

  // Wooden backrest slats facing Totoro (+Z)
  const backGeo = getSharedGeometry('obs:bench_back', () => new THREE.BoxGeometry(1.56, 0.13, 0.08));
  for (const by of [0.68, 0.85]) {
    const back = new THREE.Mesh(backGeo, darkWoodMat);
    back.position.set(0, by, -0.23);
    back.castShadow = true;
    addCartoonOutline(back, 1.05);
    group.add(back);
  }

  return {
    id: nextObstacleId++,
    kind: 'bench',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.40,
    minY: 0,
    maxY: 0.92,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createParkConesObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.50 : 1.60;
  const orangeMat = getToonMaterial(0xff6d00);
  const whiteMat = getToonMaterial(0xf8f9fa);
  const baseMat = getToonMaterial(0x1e1b2e);
  const tapeMat = getToonMaterial(0xffd43b);

  const coneCount = spanLanes === 2 ? 3 : 2;
  const padGeo = getSharedGeometry('obs:cones_pad', () => new THREE.BoxGeometry(0.46, 0.08, 0.46));
  const coneGeo = getSharedGeometry('obs:cones_cone', () => new THREE.ConeGeometry(0.19, 0.76, 10));
  const stripeGeo = getSharedGeometry(
    'obs:cones_stripe',
    () => new THREE.CylinderGeometry(0.095, 0.135, 0.16, 10)
  );
  for (let i = 0; i < coneCount; i++) {
    const cx = -width / 2 + 0.34 + (i * (width - 0.68)) / Math.max(1, coneCount - 1);
    const pad = new THREE.Mesh(padGeo, baseMat);
    pad.position.set(cx, 0.04, 0);
    pad.castShadow = true;
    group.add(pad);

    const cone = new THREE.Mesh(coneGeo, orangeMat);
    cone.position.set(cx, 0.44, 0);
    cone.castShadow = true;
    addCartoonOutline(cone, 1.08);
    group.add(cone);

    const stripe = new THREE.Mesh(stripeGeo, whiteMat);
    stripe.position.set(cx, 0.48, 0);
    group.add(stripe);
  }

  // Caution crossbar connecting the cones
  const bar = new THREE.Mesh(
    getSharedGeometry(`obs:cones_bar_${spanLanes}`, () => new THREE.BoxGeometry(width - 0.24, 0.13, 0.10)),
    tapeMat
  );
  bar.position.set(0, 0.68, 0);
  bar.castShadow = true;
  addCartoonOutline(bar, 1.05);
  group.add(bar);

  const stripeCount = spanLanes === 2 ? 6 : 3;
  const tickGeo = getSharedGeometry('obs:cones_tick', () => new THREE.BoxGeometry(0.16, 0.145, 0.115));
  for (let i = 0; i < stripeCount; i++) {
    const sx = -(width - 0.48) / 2 + (i * (width - 0.48)) / Math.max(1, stripeCount - 1);
    const tick = new THREE.Mesh(tickGeo, baseMat);
    tick.position.set(sx, 0.68, 0);
    group.add(tick);
  }

  return {
    id: nextObstacleId++,
    kind: 'cones',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.12,
    halfDepth: 0.36,
    minY: 0,
    maxY: 0.88,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createParkBranchObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.75 : 1.98;
  const trunkMat = getToonMaterial(0x8d5524);
  const leafMat = getToonMaterial(0x38b000);
  const leafHiMat = getToonMaterial(0x70e000);
  const blossomMat = getToonMaterial(0xff85a1);

  const postGeo = getSharedGeometry(
    'obs:branch_post',
    () => new THREE.CylinderGeometry(0.11, 0.15, 2.35, 8)
  );
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, trunkMat);
    post.position.set(side * (width / 2), 1.175, 0);
    post.castShadow = true;
    addCartoonOutline(post, 1.07);
    group.add(post);
  }

  // Horizontal gnarled bough high above slide corridor
  const limb = new THREE.Mesh(
    getSharedGeometry(
      `obs:branch_limb_${spanLanes}`,
      () => new THREE.CylinderGeometry(0.13, 0.16, width + 0.3, 8)
    ),
    trunkMat
  );
  limb.rotation.z = Math.PI / 2;
  limb.position.set(0, 1.92, 0);
  limb.castShadow = true;
  addCartoonOutline(limb, 1.06);
  group.add(limb);

  // Leafy hanging clusters down to ~0.78m clearance
  const clusterCount = spanLanes === 2 ? 6 : 4;
  const puffGeo0 = getSharedGeometry('obs:branch_puff_0', () => new THREE.SphereGeometry(0.46, 10, 8));
  const puffGeo1 = getSharedGeometry('obs:branch_puff_1', () => new THREE.SphereGeometry(0.54, 10, 8));
  const blossomGeo = getSharedGeometry('obs:branch_blossom', () => new THREE.SphereGeometry(0.13, 8, 6));
  for (let i = 0; i < clusterCount; i++) {
    const lx = -width / 2 + 0.36 + (i * (width - 0.72)) / Math.max(1, clusterCount - 1);
    const puff = new THREE.Mesh(i % 2 === 0 ? puffGeo0 : puffGeo1, i % 2 === 0 ? leafMat : leafHiMat);
    puff.scale.set(1.0, 1.15, 0.85);
    puff.position.set(lx, 1.46 + (i % 2) * 0.12, (i % 2 === 0 ? 1 : -1) * 0.08);
    puff.castShadow = true;
    addCartoonOutline(puff, 1.06);
    group.add(puff);

    const blossom = new THREE.Mesh(blossomGeo, blossomMat);
    blossom.position.set(lx + 0.15, 1.24, 0.36);
    addCartoonOutline(blossom, 1.1);
    group.add(blossom);
  }

  return {
    id: nextObstacleId++,
    kind: 'branch',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.16,
    halfDepth: 0.40,
    minY: 0.76,
    maxY: 2.55,
    severity: 'stumble',
    action: 'slide',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createParkCartObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const redMat = getToonMaterial(0xe63946);
  const creamMat = getToonMaterial(0xfff8e7);
  const silverMat = getToonMaterial(0xdbe4ee);
  const darkMat = getToonMaterial(0x221d2d);
  const yellowMat = getToonMaterial(0xffd43b);

  // Cart wheels
  const wheelGeo = getSharedGeometry('obs:cart_wheel', () => new THREE.CylinderGeometry(0.32, 0.32, 0.10, 14));
  const hubGeo = getSharedGeometry('obs:cart_hub', () => new THREE.CylinderGeometry(0.14, 0.14, 0.12, 10));
  for (const side of [-1, 1]) {
    const wheel = new THREE.Mesh(wheelGeo, darkMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * 0.72, 0.32, 0.1);
    wheel.castShadow = true;
    addCartoonOutline(wheel, 1.08);
    group.add(wheel);

    const hub = new THREE.Mesh(hubGeo, silverMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(side * 0.72, 0.32, 0.1);
    group.add(hub);
  }

  // Cart base box & stainless serving counter
  const body = new THREE.Mesh(
    getSharedGeometry('obs:cart_body', () => new THREE.BoxGeometry(1.36, 0.86, 1.44)),
    redMat
  );
  body.position.set(0, 0.68, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  addCartoonOutline(body, 1.04);
  group.add(body);

  const counter = new THREE.Mesh(
    getSharedGeometry('obs:cart_counter', () => new THREE.BoxGeometry(1.48, 0.12, 1.56)),
    silverMat
  );
  counter.position.set(0, 1.15, 0);
  counter.castShadow = true;
  addCartoonOutline(counter, 1.04);
  group.add(counter);

  // Front menu placard facing Totoro (+Z)
  const placard = new THREE.Mesh(
    getSharedGeometry('obs:cart_placard', () => new THREE.BoxGeometry(1.06, 0.46, 0.08)),
    creamMat
  );
  placard.position.set(0, 0.72, 0.73);
  addCartoonOutline(placard, 1.06);
  group.add(placard);

  const badge = new THREE.Mesh(
    getSharedGeometry('obs:cart_badge', () => new THREE.BoxGeometry(0.76, 0.16, 0.09)),
    yellowMat
  );
  badge.position.set(0, 0.74, 0.75);
  group.add(badge);

  // Umbrella pole & cartoon striped canopy
  const pole = new THREE.Mesh(
    getSharedGeometry('obs:cart_pole', () => new THREE.CylinderGeometry(0.05, 0.05, 1.18, 8)),
    silverMat
  );
  pole.position.set(0, 1.68, -0.1);
  addCartoonOutline(pole, 1.1);
  group.add(pole);

  const umbrella = new THREE.Mesh(
    getSharedGeometry('obs:cart_umbrella', () => new THREE.ConeGeometry(1.02, 0.42, 8)),
    redMat
  );
  umbrella.position.set(0, 2.22, -0.1);
  umbrella.castShadow = true;
  addCartoonOutline(umbrella, 1.04);
  group.add(umbrella);

  const trim = new THREE.Mesh(
    getSharedGeometry('obs:cart_trim', () => new THREE.CylinderGeometry(0.98, 1.02, 0.14, 8)),
    creamMat
  );
  trim.position.set(0, 1.98, -0.1);
  addCartoonOutline(trim, 1.05);
  group.add(trim);

  return {
    id: nextObstacleId++,
    kind: 'cart',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.82,
    minY: 0,
    maxY: 2.35,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createRcCarObstacle(
  s: number,
  lane: number,
  centerX: number,
  speed: number = ONCOMING_BASE_SPEEDS.rccar
): ObstacleInstance {
  const group = new THREE.Group();

  // Ground amber light pool + forward warning arrow strip ahead of car (+Z toward Totoro)
  const rcHeadlightGlow = new THREE.Group();
  const beamPool = new THREE.Mesh(
    getSharedGeometry('obs:rc_beampool', () => new THREE.CircleGeometry(0.88, 18)),
    getSharedBasicMaterial({
      color: 0xffd43b,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  beamPool.rotation.x = -Math.PI / 2;
  beamPool.scale.set(0.92, 1.45, 1);
  beamPool.position.set(0, 0.042, 1.45);
  rcHeadlightGlow.add(beamPool);

  const trackStrip = new THREE.Mesh(
    getSharedGeometry('obs:rc_trackstrip', () => new THREE.PlaneGeometry(0.76, 1.5)),
    getSharedBasicMaterial({
      color: 0xff922b,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  trackStrip.rotation.x = -Math.PI / 2;
  trackStrip.position.set(0, 0.045, 1.55);
  rcHeadlightGlow.add(trackStrip);
  group.add(rcHeadlightGlow);

  // Glossy red-and-yellow cartoon RC buggy facing +Z
  const rcCarVisual = new THREE.Group();
  const bodyMat = getToonMaterial(0xe63946);
  const stripeMat = getToonMaterial(0xffd43b);
  const windowMat = getToonMaterial(0x262338);
  const tireMat = getToonMaterial(0x1b1726);
  const silverMat = getToonMaterial(0xdbe4ee);

  const chassis = new THREE.Mesh(
    getSharedGeometry('obs:rc_chassis', () => new THREE.BoxGeometry(0.96, 0.30, 1.32)),
    bodyMat
  );
  chassis.position.set(0, 0.28, 0);
  chassis.castShadow = true;
  addCartoonOutline(chassis, 1.06);
  rcCarVisual.add(chassis);

  const cabin = new THREE.Mesh(
    getSharedGeometry('obs:rc_cabin', () => new THREE.BoxGeometry(0.72, 0.24, 0.56)),
    windowMat
  );
  cabin.position.set(0, 0.52, -0.06);
  cabin.castShadow = true;
  addCartoonOutline(cabin, 1.07);
  rcCarVisual.add(cabin);

  // Yellow racing stripe along top
  const stripe = new THREE.Mesh(
    getSharedGeometry('obs:rc_stripe', () => new THREE.BoxGeometry(0.24, 0.32, 1.33)),
    stripeMat
  );
  stripe.position.set(0, 0.29, 0.005);
  rcCarVisual.add(stripe);

  // Rear RC buggy wing/spoiler (at -Z back)
  const wing = new THREE.Mesh(
    getSharedGeometry('obs:rc_wing', () => new THREE.BoxGeometry(1.02, 0.08, 0.24)),
    stripeMat
  );
  wing.position.set(0, 0.62, -0.56);
  wing.rotation.x = 0.22;
  wing.castShadow = true;
  addCartoonOutline(wing, 1.07);
  rcCarVisual.add(wing);

  const strutGeo = getSharedGeometry('obs:rc_strut', () => new THREE.BoxGeometry(0.08, 0.24, 0.10));
  for (const sx of [-0.26, 0.26]) {
    const strut = new THREE.Mesh(strutGeo, silverMat);
    strut.position.set(sx, 0.50, -0.54);
    rcCarVisual.add(strut);
  }

  // Tall whip antenna with bright red ball tip
  const antenna = new THREE.Mesh(
    getSharedGeometry('obs:rc_antenna', () => new THREE.CylinderGeometry(0.02, 0.028, 0.92, 6)),
    silverMat
  );
  antenna.position.set(-0.28, 0.98, -0.34);
  antenna.rotation.x = -0.14;
  rcCarVisual.add(antenna);

  const tipMat = getSharedBasicMaterial({ color: 0xff3b30 });
  const tip = new THREE.Mesh(
    getSharedGeometry('obs:rc_tip', () => new THREE.SphereGeometry(0.085, 8, 8)),
    tipMat
  );
  tip.position.set(-0.28, 1.44, -0.41);
  rcCarVisual.add(tip);

  // Bright headlights & forward light cones (+Z)
  const bulbMat = getSharedBasicMaterial({ color: 0xfff59d });
  const coneMat = getSharedBasicMaterial({
    color: 0xffe066,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const bulbGeo = getSharedGeometry('obs:rc_bulb', () => new THREE.SphereGeometry(0.11, 8, 8));
  const beamConeGeo = getSharedGeometry(
    'obs:rc_beamcone',
    () => new THREE.ConeGeometry(0.32, 1.25, 10, 1, true)
  );
  for (const hx of [-0.29, 0.29]) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(hx, 0.30, 0.65);
    rcCarVisual.add(bulb);

    const beamCone = new THREE.Mesh(beamConeGeo, coneMat);
    beamCone.rotation.x = -Math.PI / 2;
    beamCone.position.set(hx, 0.26, 1.26);
    rcCarVisual.add(beamCone);
  }

  // Front yellow bumper
  const bumper = new THREE.Mesh(
    getSharedGeometry('obs:rc_bumper', () => new THREE.BoxGeometry(1.00, 0.12, 0.12)),
    stripeMat
  );
  bumper.position.set(0, 0.20, 0.68);
  addCartoonOutline(bumper, 1.08);
  rcCarVisual.add(bumper);

  // 4 chunky RC tires
  const rcWheels: THREE.Object3D[] = [];
  const wheelCoords: [number, number][] = [
    [-0.52, 0.40],
    [0.52, 0.40],
    [-0.52, -0.40],
    [0.52, -0.40],
  ];
  const tireGeo = getSharedGeometry('obs:rc_tire', () => new THREE.CylinderGeometry(0.20, 0.20, 0.16, 12));
  const hubGeo = getSharedGeometry('obs:rc_hub', () => new THREE.CylinderGeometry(0.10, 0.10, 0.17, 10));
  for (const [wx, wz] of wheelCoords) {
    const wPivot = new THREE.Group();
    wPivot.position.set(wx, 0.20, wz);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    addCartoonOutline(tire, 1.09);

    const hub = new THREE.Mesh(hubGeo, stripeMat);
    hub.rotation.z = Math.PI / 2;

    wPivot.add(tire, hub);
    rcCarVisual.add(wPivot);
    rcWheels.push(wPivot);
  }

  group.add(rcCarVisual);

  return {
    id: nextObstacleId++,
    kind: 'rccar',
    mesh: group,
    s,
    prevS: s,
    lane,
    centerX,
    halfWidth: 0.56,
    halfDepth: 0.62,
    minY: 0,
    maxY: 0.82,
    severity: 'stumble',
    action: 'jump',
    speed,
    activated: false,
    warned: false,
    hit: false,
    rcCarVisual,
    rcWheels,
    rcHeadlightGlow,
    rcDustTimer: 0,
  };
}

export function createRcKidControllerProp(side: -1 | 1): {
  group: THREE.Group;
  update: (time: number) => void;
} {
  const group = new THREE.Group();
  group.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;

  const skinMat = getToonMaterial(0xffcca3);
  const shirtMat = getToonMaterial(side === -1 ? 0x38b6ff : 0x70e000);
  const shortsMat = getToonMaterial(0x3a4776);
  const shoeMat = getToonMaterial(0xe63946);
  const capMat = getToonMaterial(0xffd43b);
  const remoteMat = getToonMaterial(0x252734);

  const bodyPivot = new THREE.Group();

  // Legs & sneakers
  const legGeo = getSharedGeometry(
    'obs:rckid_leg',
    () => new THREE.CylinderGeometry(0.08, 0.075, 0.44, 8)
  );
  const shoeGeo = getSharedGeometry('obs:rckid_shoe', () => new THREE.BoxGeometry(0.16, 0.11, 0.26));
  for (const lx of [-0.14, 0.14]) {
    const leg = new THREE.Mesh(legGeo, skinMat);
    leg.position.set(lx, 0.28, 0);
    leg.castShadow = true;
    addCartoonOutline(leg, 1.09);

    const shoe = new THREE.Mesh(shoeGeo, shoeMat);
    shoe.position.set(lx, 0.06, 0.05);
    addCartoonOutline(shoe, 1.09);

    bodyPivot.add(leg, shoe);
  }

  const shorts = new THREE.Mesh(
    getSharedGeometry('obs:rckid_shorts', () => new THREE.BoxGeometry(0.42, 0.26, 0.28)),
    shortsMat
  );
  shorts.position.set(0, 0.55, 0);
  addCartoonOutline(shorts, 1.07);
  bodyPivot.add(shorts);

  const torso = new THREE.Mesh(
    getSharedGeometry('obs:rckid_torso', () => new THREE.BoxGeometry(0.44, 0.48, 0.28)),
    shirtMat
  );
  torso.position.set(0, 0.90, 0);
  torso.castShadow = true;
  addCartoonOutline(torso, 1.06);
  bodyPivot.add(torso);

  const head = new THREE.Mesh(
    getSharedGeometry('obs:rckid_head', () => new THREE.SphereGeometry(0.23, 12, 10)),
    skinMat
  );
  head.position.set(0, 1.34, 0);
  head.castShadow = true;
  addCartoonOutline(head, 1.07);
  bodyPivot.add(head);

  const capCrown = new THREE.Mesh(
    getSharedGeometry(
      'obs:rckid_capcrown',
      () => new THREE.SphereGeometry(0.235, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)
    ),
    capMat
  );
  capCrown.position.set(0, 1.39, -0.02);
  addCartoonOutline(capCrown, 1.07);
  const capBrim = new THREE.Mesh(
    getSharedGeometry('obs:rckid_capbrim', () => new THREE.BoxGeometry(0.32, 0.05, 0.22)),
    capMat
  );
  capBrim.position.set(0, 1.40, -0.22); // Backwards cap!
  addCartoonOutline(capBrim, 1.08);
  bodyPivot.add(capCrown, capBrim);

  // Arms holding twin-stick RC controller box forward (+Z local = facing track)
  const armsPivot = new THREE.Group();
  armsPivot.position.set(0, 1.00, 0.08);
  const armGeo = getSharedGeometry('obs:rckid_arm', () => new THREE.BoxGeometry(0.11, 0.11, 0.36));
  for (const ax of [-0.26, 0.26]) {
    const arm = new THREE.Mesh(armGeo, skinMat);
    arm.position.set(ax, -0.06, 0.18);
    addCartoonOutline(arm, 1.09);
    armsPivot.add(arm);
  }

  const remote = new THREE.Mesh(
    getSharedGeometry('obs:rckid_remote', () => new THREE.BoxGeometry(0.36, 0.20, 0.14)),
    remoteMat
  );
  remote.position.set(0, -0.05, 0.38);
  addCartoonOutline(remote, 1.08);
  armsPivot.add(remote);

  const ant = new THREE.Mesh(
    getSharedGeometry('obs:rckid_ant', () => new THREE.CylinderGeometry(0.014, 0.014, 0.32, 6)),
    getToonMaterial(0xdbe4ee)
  );
  ant.position.set(0.10, 0.16, 0.38);
  armsPivot.add(ant);

  const ledMat = getSharedBasicMaterial({ color: 0xff3b30 });
  const led = new THREE.Mesh(
    getSharedGeometry('obs:rckid_led', () => new THREE.SphereGeometry(0.036, 6, 6)),
    ledMat
  );
  led.position.set(0.10, 0.33, 0.38);
  armsPivot.add(led);

  bodyPivot.add(armsPivot);
  group.add(bodyPivot);

  return {
    group,
    update: (time: number) => {
      const bounce = Math.abs(Math.sin(time * 7.2 + side)) * 0.055;
      bodyPivot.position.y = bounce;
      armsPivot.rotation.y = Math.sin(time * 5.8) * 0.18;
      armsPivot.rotation.x = Math.sin(time * 9.0) * 0.08;
      led.visible = Math.sin(time * 12) > 0;
    },
  };
}

function getSprinklerTargetMaterial(): THREE.MeshBasicMaterial {
  return getSharedBasicMaterial({
    map: createSprinklerTargetTexture(),
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
  });
}

function getSprinklerJetMaterials(): {
  outer: THREE.MeshBasicMaterial;
  core: THREE.MeshBasicMaterial;
  droplet: THREE.MeshBasicMaterial;
} {
  return {
    outer: getSharedBasicMaterial({
      color: 0x00d4ff,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
    core: getSharedBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    }),
    droplet: getSharedBasicMaterial({
      color: 0xe0fbff,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    }),
  };
}

export function createSprinklerObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const soilMat = getToonMaterial(0x4a3222);
  const redBodyMat = getToonMaterial(0xe63946);
  const brassMat = getToonMaterial(0xf59f00);
  const nozzleMat = getToonMaterial(0x00d4ff);

  const maxHalfWidth = spanLanes === 2 ? LANE_WIDTH * 0.92 : 0.92;

  // High-contrast circular warning reticle(s): 1 circle for 1-lane, 2 aligned circles for 2-lane
  const warningRing = new THREE.Group();
  warningRing.position.y = 0.048;
  const targetMat = getSprinklerTargetMaterial();
  const reticleOffsets = spanLanes === 2 ? [-LANE_WIDTH / 2, LANE_WIDTH / 2] : [0];
  const reticleSize = spanLanes === 2 ? 1.98 : 2.05;
  const reticleGeo = getSharedGeometry(
    `obs:sprinkler_reticle_${spanLanes}`,
    () => new THREE.PlaneGeometry(reticleSize, reticleSize)
  );
  for (const rx of reticleOffsets) {
    const reticle = new THREE.Mesh(reticleGeo, targetMat);
    reticle.rotation.x = -Math.PI / 2;
    reticle.position.x = rx;
    reticle.renderOrder = 3;
    warningRing.add(reticle);
  }
  group.add(warningRing);

  // Embedded soil/mulch collar (bottom at y = -0.02 so sprinkler sits solidly in the lawn)
  const soilCollar = new THREE.Mesh(
    getSharedGeometry('obs:sprinkler_soil', () => new THREE.CylinderGeometry(0.46, 0.52, 0.08, 12)),
    soilMat
  );
  soilCollar.position.y = 0.02;
  soilCollar.receiveShadow = true;
  addCartoonOutline(soilCollar, 1.06);
  group.add(soilCollar);

  // Classic Looney Tunes red cast-iron sprinkler base overlapping soil collar
  const baseBody = new THREE.Mesh(
    getSharedGeometry('obs:sprinkler_base', () => new THREE.CylinderGeometry(0.28, 0.38, 0.14, 12)),
    redBodyMat
  );
  baseBody.position.y = 0.11;
  baseBody.castShadow = true;
  addCartoonOutline(baseBody, 1.09);
  group.add(baseBody);

  // Brass riser stem
  const stem = new THREE.Mesh(
    getSharedGeometry('obs:sprinkler_stem', () => new THREE.CylinderGeometry(0.065, 0.09, 0.20, 8)),
    brassMat
  );
  stem.position.y = 0.25;
  addCartoonOutline(stem, 1.1);
  group.add(stem);

  // Rotating brass 2-arm rotor head + parabolic cyan/white water-jet arcs
  const sprinklerHead = new THREE.Group();
  sprinklerHead.position.y = 0.35;

  const capNut = new THREE.Mesh(
    getSharedGeometry('obs:sprinkler_capnut', () => new THREE.SphereGeometry(0.085, 8, 6)),
    brassMat
  );
  capNut.position.y = 0.02;
  addCartoonOutline(capNut, 1.1);
  sprinklerHead.add(capNut);

  const crossBar = new THREE.Mesh(
    getSharedGeometry('obs:sprinkler_crossbar', () => new THREE.CylinderGeometry(0.038, 0.038, 0.60, 8)),
    brassMat
  );
  crossBar.rotation.z = Math.PI / 2;
  addCartoonOutline(crossBar, 1.12);
  sprinklerHead.add(crossBar);

  const jetMats = getSprinklerJetMaterials();
  const sprinklerJets: THREE.Object3D[] = [];
  const jetReach = spanLanes === 2 ? Math.min(1.65, maxHalfWidth * 0.85) : 0.92;
  const collarGeo = getSharedGeometry(
    'obs:sprinkler_collar',
    () => new THREE.CylinderGeometry(0.056, 0.056, 0.06, 8)
  );
  const tipGeo = getSharedGeometry('obs:sprinkler_tip', () => new THREE.ConeGeometry(0.062, 0.13, 6));
  const dropletGeo = getSharedGeometry('obs:sprinkler_droplet', () => new THREE.SphereGeometry(0.06, 6, 5));

  for (const side of [-1, 1]) {
    const collar = new THREE.Mesh(collarGeo, nozzleMat);
    collar.position.set(side * 0.27, 0.02, 0);
    collar.rotation.z = side * -0.45;
    addCartoonOutline(collar, 1.1);
    sprinklerHead.add(collar);

    const tip = new THREE.Mesh(tipGeo, brassMat);
    tip.position.set(side * 0.30, 0.06, 0);
    tip.rotation.z = side * -0.45;
    addCartoonOutline(tip, 1.12);
    sprinklerHead.add(tip);

    // Parabolic spray arc peaking near y ≈ 0.80 world height to match spraying maxY = 0.82
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(side * 0.26, 0.06, 0),
      new THREE.Vector3(side * (jetReach * 0.58), 0.96, 0),
      new THREE.Vector3(side * jetReach, -0.24, 0)
    );

    const jetGroup = new THREE.Group();
    const outerJet = new THREE.Mesh(
      getSharedGeometry(
        `obs:sprinkler_jet_${spanLanes}_${side}_outer`,
        () => new THREE.TubeGeometry(curve, 12, 0.068, 7, false)
      ),
      jetMats.outer
    );
    outerJet.renderOrder = 5;
    const coreJet = new THREE.Mesh(
      getSharedGeometry(
        `obs:sprinkler_jet_${spanLanes}_${side}_core`,
        () => new THREE.TubeGeometry(curve, 12, 0.034, 6, false)
      ),
      jetMats.core
    );
    coreJet.renderOrder = 6;
    jetGroup.add(outerJet, coreJet);

    for (const t of [0.35, 0.65, 0.92]) {
      const droplet = new THREE.Mesh(dropletGeo, jetMats.droplet);
      droplet.position.copy(curve.getPoint(t));
      droplet.renderOrder = 6;
      jetGroup.add(droplet);
    }

    jetGroup.visible = false;
    sprinklerHead.add(jetGroup);
    sprinklerJets.push(jetGroup);
  }
  group.add(sprinklerHead);

  // Two staggered expanding bright cyan/white water-splash rings (per-ring mats disposed on segment cleanup)
  const sprinklerRings: THREE.Mesh[] = [];
  const ringGeo = getSharedGeometry('obs:sprinkler_ring', () => new THREE.TorusGeometry(0.95, 0.09, 8, 28));
  for (let i = 0; i < 2; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: i === 0 ? 0x00d4ff : 0xffffff,
      transparent: true,
      opacity: 0.90,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.28;
    ring.visible = false;
    ring.renderOrder = 4;
    group.add(ring);
    sprinklerRings.push(ring);
  }

  return {
    id: nextObstacleId++,
    kind: 'sprinkler',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.42,
    halfDepth: 0.46,
    minY: 0,
    maxY: 0.42,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: false,
    hit: false,
    sprinklerState: 'idle',
    sprinklerTimer: 0,
    sprinklerHead,
    sprinklerWarningRing: warningRing,
    sprinklerRings,
    sprinklerMaxHalfWidth: maxHalfWidth,
    sprinklerJets,
    sprinklerSprayAccum: 0,
  };
}

export function createIceCreamRushObstacle(
  s: number,
  lane: number,
  centerX: number,
  speed: number = ONCOMING_BASE_SPEEDS.icecream_rush
): ObstacleInstance {
  const group = new THREE.Group();

  // Pulsing pink & gold warning lane glow strip in front of cart (+Z toward Totoro)
  const iceCreamGlow = new THREE.Group();
  const strip = new THREE.Mesh(
    getSharedGeometry('obs:icecream_strip', () => new THREE.PlaneGeometry(1.18, 2.2)),
    getSharedBasicMaterial({
      color: 0xff85a1,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.042, 1.75);
  iceCreamGlow.add(strip);

  const spot = new THREE.Mesh(
    getSharedGeometry('obs:icecream_spot', () => new THREE.CircleGeometry(0.95, 18)),
    getSharedBasicMaterial({
      color: 0xffd43b,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
  );
  spot.rotation.x = -Math.PI / 2;
  spot.scale.set(0.95, 1.35, 1);
  spot.position.set(0, 0.044, 1.65);
  iceCreamGlow.add(spot);
  group.add(iceCreamGlow);

  // Pastel-pink & mint cartoon ice-cream scooter truck facing +Z
  const iceCreamVisual = new THREE.Group();
  const pinkMat = getToonMaterial(0xff85a1);
  const mintMat = getToonMaterial(0x8be9fd);
  const creamMat = getToonMaterial(0xfff8e7);
  const glassMat = getToonMaterial(0x2b3452);
  const goldMat = getToonMaterial(0xffd43b);
  const coneMat = getToonMaterial(0xe5a451);
  const tireMat = getToonMaterial(0x1b1726);

  const body = new THREE.Mesh(
    getSharedGeometry('obs:icecream_body', () => new THREE.BoxGeometry(1.26, 0.96, 1.56)),
    pinkMat
  );
  body.position.set(0, 0.74, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  addCartoonOutline(body, 1.04);
  iceCreamVisual.add(body);

  // Crisp mint lower stripe & cream top awning
  const trim = new THREE.Mesh(
    getSharedGeometry('obs:icecream_trim', () => new THREE.BoxGeometry(1.30, 0.24, 1.60)),
    mintMat
  );
  trim.position.set(0, 0.42, 0);
  iceCreamVisual.add(trim);

  const roof = new THREE.Mesh(
    getSharedGeometry('obs:icecream_roof', () => new THREE.BoxGeometry(1.38, 0.14, 1.68)),
    creamMat
  );
  roof.position.set(0, 1.28, 0);
  roof.castShadow = true;
  addCartoonOutline(roof, 1.04);
  iceCreamVisual.add(roof);

  // Windshield facing Totoro (+Z)
  const windshield = new THREE.Mesh(
    getSharedGeometry('obs:icecream_windshield', () => new THREE.BoxGeometry(0.98, 0.38, 0.08)),
    glassMat
  );
  windshield.position.set(0, 0.96, 0.79);
  addCartoonOutline(windshield, 1.06);
  iceCreamVisual.add(windshield);

  // Front brass bell dome
  const bell = new THREE.Mesh(
    getSharedGeometry('obs:icecream_bell', () => new THREE.SphereGeometry(0.12, 10, 8)),
    goldMat
  );
  bell.position.set(0.42, 1.40, 0.56);
  addCartoonOutline(bell, 1.1);
  iceCreamVisual.add(bell);

  // Giant strawberry & vanilla swirled ice-cream cone on roof
  const iceCreamCone = new THREE.Group();
  iceCreamCone.position.set(0, 1.36, -0.05);
  const waffle = new THREE.Mesh(
    getSharedGeometry('obs:icecream_waffle', () => new THREE.ConeGeometry(0.26, 0.58, 10)),
    coneMat
  );
  waffle.rotation.x = Math.PI;
  waffle.position.y = 0.28;
  waffle.castShadow = true;
  addCartoonOutline(waffle, 1.06);
  const scoop1 = new THREE.Mesh(
    getSharedGeometry('obs:icecream_scoop1', () => new THREE.SphereGeometry(0.30, 12, 10)),
    creamMat
  );
  scoop1.position.y = 0.62;
  addCartoonOutline(scoop1, 1.06);
  const scoop2 = new THREE.Mesh(
    getSharedGeometry('obs:icecream_scoop2', () => new THREE.SphereGeometry(0.24, 12, 10)),
    pinkMat
  );
  scoop2.position.y = 0.92;
  addCartoonOutline(scoop2, 1.07);
  const cherry = new THREE.Mesh(
    getSharedGeometry('obs:icecream_cherry', () => new THREE.SphereGeometry(0.08, 8, 8)),
    getToonMaterial(0xe63946)
  );
  cherry.position.y = 1.16;
  addCartoonOutline(cherry, 1.1);
  iceCreamCone.add(waffle, scoop1, scoop2, cherry);
  iceCreamVisual.add(iceCreamCone);

  // Bright headlights & forward light cones (+Z)
  const bulbMat = getSharedBasicMaterial({ color: 0xfff59d });
  const coneLightMat = getSharedBasicMaterial({
    color: 0xffe066,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const bulbGeo = getSharedGeometry('obs:icecream_bulb', () => new THREE.SphereGeometry(0.12, 8, 8));
  const beamGeo = getSharedGeometry(
    'obs:icecream_beam',
    () => new THREE.ConeGeometry(0.35, 1.35, 10, 1, true)
  );
  for (const hx of [-0.40, 0.40]) {
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(hx, 0.50, 0.79);
    iceCreamVisual.add(bulb);

    const beam = new THREE.Mesh(beamGeo, coneLightMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(hx, 0.44, 1.45);
    iceCreamVisual.add(beam);
  }

  // 4 chunky wheels with mint hubcaps
  const iceCreamWheels: THREE.Object3D[] = [];
  const tireGeo = getSharedGeometry(
    'obs:icecream_tire',
    () => new THREE.CylinderGeometry(0.22, 0.22, 0.16, 12)
  );
  const hubGeo = getSharedGeometry(
    'obs:icecream_hub',
    () => new THREE.CylinderGeometry(0.11, 0.11, 0.17, 10)
  );
  for (const [wx, wz] of [
    [-0.64, 0.46],
    [0.64, 0.46],
    [-0.64, -0.46],
    [0.64, -0.46],
  ] as [number, number][]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.22, wz);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    addCartoonOutline(tire, 1.08);
    const hub = new THREE.Mesh(hubGeo, mintMat);
    hub.rotation.z = Math.PI / 2;
    pivot.add(tire, hub);
    iceCreamVisual.add(pivot);
    iceCreamWheels.push(pivot);
  }

  group.add(iceCreamVisual);

  return {
    id: nextObstacleId++,
    kind: 'icecream_rush',
    mesh: group,
    s,
    prevS: s,
    lane,
    centerX,
    halfWidth: 0.72,
    halfDepth: 0.84,
    minY: 0,
    maxY: 2.25,
    severity: 'hard',
    action: 'dodge',
    speed,
    activated: false,
    warned: false,
    hit: false,
    iceCreamVisual,
    iceCreamCone,
    iceCreamWheels,
    iceCreamGlow,
    iceCreamDustTimer: 0,
  };
}

export function createTrashcanObstacle(
  s: number,
  lane: number,
  centerX: number,
  speed = ONCOMING_BASE_SPEEDS.trashcan
): ObstacleInstance {
  const group = new THREE.Group();
  const canMat = getToonMaterial(0xbcc8d8);
  const darkRimMat = getToonMaterial(0x64748b);
  const lidMat = getToonMaterial(0xdbe4ee);

  // Subtle bright ground warning glow for oncoming twilight visibility
  const trashcanGlow = new THREE.Mesh(
    getSharedGeometry('obs:trashcan_glow', () => new THREE.CircleGeometry(0.95, 16)),
    getSharedBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    })
  );
  trashcanGlow.rotation.x = -Math.PI / 2;
  trashcanGlow.position.set(0, 0.04, 0.35);
  group.add(trashcanGlow);

  // Horizontal rolling corrugated metal trash can with wobbling lid
  const trashcanVisual = new THREE.Group();
  trashcanVisual.position.set(0, 0.56, 0);

  const drum = new THREE.Mesh(
    getSharedGeometry('obs:trashcan_drum', () => new THREE.CylinderGeometry(0.46, 0.50, 1.08, 12)),
    canMat
  );
  drum.rotation.z = Math.PI / 2;
  drum.castShadow = true;
  addCartoonOutline(drum, 1.07);
  trashcanVisual.add(drum);

  const ribGeo = getSharedGeometry(
    'obs:trashcan_rib',
    () => new THREE.TorusGeometry(0.49, 0.045, 6, 14)
  );
  for (const rx of [-0.36, 0, 0.36]) {
    const rib = new THREE.Mesh(ribGeo, darkRimMat);
    rib.rotation.y = Math.PI / 2;
    rib.position.x = rx;
    trashcanVisual.add(rib);
  }

  // Wobbling tin lid strapped on the side end
  const trashcanLid = new THREE.Group();
  trashcanLid.position.set(0.56, 0, 0);

  const lidDisc = new THREE.Mesh(
    getSharedGeometry('obs:trashcan_lid', () => new THREE.CylinderGeometry(0.52, 0.52, 0.09, 12)),
    lidMat
  );
  lidDisc.rotation.z = Math.PI / 2;
  addCartoonOutline(lidDisc, 1.08);
  trashcanLid.add(lidDisc);

  const lidHandle = new THREE.Mesh(
    getSharedGeometry('obs:trashcan_handle', () => new THREE.TorusGeometry(0.11, 0.032, 6, 10, Math.PI)),
    darkRimMat
  );
  lidHandle.rotation.z = -Math.PI / 2;
  lidHandle.position.set(0.05, 0, 0);
  trashcanLid.add(lidHandle);

  trashcanVisual.add(trashcanLid);
  group.add(trashcanVisual);

  return {
    id: nextObstacleId++,
    kind: 'trashcan',
    mesh: group,
    s,
    prevS: s,
    lane,
    centerX,
    halfWidth: 0.62,
    halfDepth: 0.62,
    minY: 0,
    maxY: 1.08,
    severity: 'stumble',
    action: 'jump',
    speed,
    activated: false,
    warned: false,
    hit: false,
    trashcanVisual,
    trashcanLid,
    trashcanGlow,
    trashcanDustTimer: 0,
  };
}

export function createFallingPianoObstacle(
  s: number,
  lane: number,
  centerX: number,
  playAudio = true
): ObstacleInstance {
  const group = new THREE.Group();

  // Shared shrinking ground shadow & danger target ring matching ACME anvil reticle
  const shadow = new THREE.Mesh(
    getSharedGeometry('obs:anvil_shadow', () => new THREE.CircleGeometry(0.86, 20)),
    getSharedBasicMaterial({
      color: 0x120f1c,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.036;
  shadow.scale.setScalar(0.28);
  group.add(shadow);

  const warningRing = new THREE.Mesh(
    getSharedGeometry('obs:anvil_target', () => new THREE.PlaneGeometry(1.95, 1.95)),
    getSharedBasicMaterial({
      map: createAnvilTargetTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  warningRing.rotation.x = -Math.PI / 2;
  warningRing.position.y = 0.048;
  warningRing.renderOrder = 3;
  group.add(warningRing);

  // Classic Looney Tunes glossy ebony Grand Piano with bright ivory/black keyboard!
  const pianoVisual = new THREE.Group();
  const ebonyMat = getToonMaterial(0x1f202c);
  const trimMat = getToonMaterial(0xd4a03a);
  const keyMat = getToonMaterial(0xffffff, { map: createPianoKeyboardTexture() });

  const body = new THREE.Mesh(
    getSharedGeometry('obs:piano_body', () => new THREE.BoxGeometry(1.48, 0.58, 1.24)),
    ebonyMat
  );
  body.position.set(0, 0.96, -0.06);
  body.castShadow = true;
  addCartoonOutline(body, 1.05);
  pianoVisual.add(body);

  // Open propped wing lid (reads unmistakably as a grand piano even from high altitude!)
  const lid = new THREE.Mesh(
    getSharedGeometry('obs:piano_lid', () => new THREE.BoxGeometry(1.46, 0.08, 1.22)),
    ebonyMat
  );
  lid.position.set(0.08, 1.48, -0.06);
  lid.rotation.z = -0.34;
  lid.castShadow = true;
  addCartoonOutline(lid, 1.05);
  pianoVisual.add(lid);

  const propStick = new THREE.Mesh(
    getSharedGeometry('obs:piano_prop', () => new THREE.CylinderGeometry(0.032, 0.032, 0.54, 6)),
    trimMat
  );
  propStick.position.set(0.56, 1.38, 0.36);
  pianoVisual.add(propStick);

  // Bright gold trim stripe around body for crisp twilight pop
  const band = new THREE.Mesh(
    getSharedGeometry('obs:piano_band', () => new THREE.BoxGeometry(1.52, 0.08, 1.28)),
    trimMat
  );
  band.position.set(0, 0.86, -0.06);
  pianoVisual.add(band);

  // Protruding keyboard deck facing the player (+Z)
  const keysBed = new THREE.Mesh(
    getSharedGeometry('obs:piano_keys', () => new THREE.BoxGeometry(1.42, 0.16, 0.36)),
    [ebonyMat, ebonyMat, keyMat, ebonyMat, keyMat, ebonyMat]
  );
  keysBed.position.set(0, 0.72, 0.62);
  addCartoonOutline(keysBed, 1.06);
  pianoVisual.add(keysBed);

  // 3 sturdy cartoon piano legs
  const legGeo = getSharedGeometry('obs:piano_leg', () => new THREE.CylinderGeometry(0.085, 0.06, 0.72, 8));
  for (const [lx, lz] of [
    [-0.56, 0.42],
    [0.56, 0.42],
    [0, -0.46],
  ] as [number, number][]) {
    const leg = new THREE.Mesh(legGeo, ebonyMat);
    leg.position.set(lx, 0.36, lz);
    leg.castShadow = true;
    addCartoonOutline(leg, 1.08);
    pianoVisual.add(leg);
  }

  pianoVisual.position.set(0, 22, 0);
  pianoVisual.visible = false;
  group.add(pianoVisual);

  return {
    id: nextObstacleId++,
    kind: 'piano',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.70,
    minY: 10,
    maxY: 12,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: false,
    hit: false,
    anvilState: 'idle',
    anvilTimer: 0,
    anvilY: 22,
    anvilBounce: 0,
    anvilVisual: pianoVisual,
    anvilWarningRing: warningRing,
    anvilShadow: shadow,
    anvilPlayAudio: playAudio,
  };
}

// ---------------------------------------------------------------------------
// Stage 2: Red Rock Canyon ('canyon') — 100% Wild West / Looney Tunes Hazards
// ---------------------------------------------------------------------------

export function createCactusObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const cactusMat = getToonMaterial(0x37a846);
  const cactusLightMat = getToonMaterial(0x52c459);
  const flowerYellowMat = getToonMaterial(0xffd43b);
  const flowerPinkMat = getToonMaterial(0xff6b9d);
  const dirtMat = getToonMaterial(0xb96839);

  const moundGeo = getSharedGeometry('obs:cactus_mound', () => new THREE.CylinderGeometry(0.46, 0.56, 0.14, 10));
  const trunkGeo = getSharedGeometry('obs:cactus_trunk', () => new THREE.CylinderGeometry(0.18, 0.21, 0.78, 9));
  const capGeo = getSharedGeometry('obs:cactus_cap', () => new THREE.SphereGeometry(0.185, 9, 7));
  const armVertGeo = getSharedGeometry('obs:cactus_arm_v', () => new THREE.CylinderGeometry(0.105, 0.115, 0.34, 8));
  const armHorizGeo = getSharedGeometry('obs:cactus_arm_h', () => new THREE.CylinderGeometry(0.10, 0.10, 0.26, 8));
  const armCapGeo = getSharedGeometry('obs:cactus_arm_cap', () => new THREE.SphereGeometry(0.11, 8, 6));
  const flowerGeo = getSharedGeometry('obs:cactus_flower', () => new THREE.SphereGeometry(0.085, 7, 6));

  const offsets =
    spanLanes === 2
      ? [-LANE_WIDTH * 0.52, 0, LANE_WIDTH * 0.52]
      : [-0.36, 0.36];

  for (let i = 0; i < offsets.length; i++) {
    const ox = offsets[i];
    const cluster = new THREE.Group();
    cluster.position.set(ox, 0, i % 2 === 0 ? 0.04 : -0.05);
    const scaleY = i % 2 === 0 ? 1.0 : 0.88;

    const mound = new THREE.Mesh(moundGeo, dirtMat);
    mound.position.y = 0.06;
    mound.scale.set(1.0, 1.0, 0.85);
    mound.receiveShadow = true;
    cluster.add(mound);

    const trunk = new THREE.Mesh(trunkGeo, i % 2 === 0 ? cactusMat : cactusLightMat);
    trunk.position.y = 0.42 * scaleY;
    trunk.scale.set(1, scaleY, 1);
    trunk.castShadow = true;
    addCartoonOutline(trunk, 1.08);
    cluster.add(trunk);

    const cap = new THREE.Mesh(capGeo, i % 2 === 0 ? cactusMat : cactusLightMat);
    cap.position.y = 0.80 * scaleY;
    addCartoonOutline(cap, 1.08);
    cluster.add(cap);

    // Classic saguaro bent side arm(s)
    const armSide = i % 2 === 0 ? 1 : -1;
    const armH = new THREE.Mesh(armHorizGeo, cactusMat);
    armH.rotation.z = Math.PI / 2;
    armH.position.set(armSide * 0.24, 0.44 * scaleY, 0);
    addCartoonOutline(armH, 1.09);
    cluster.add(armH);

    const armV = new THREE.Mesh(armVertGeo, cactusMat);
    armV.position.set(armSide * 0.35, 0.59 * scaleY, 0);
    addCartoonOutline(armV, 1.09);
    cluster.add(armV);

    const armCap = new THREE.Mesh(armCapGeo, cactusMat);
    armCap.position.set(armSide * 0.35, 0.76 * scaleY, 0);
    addCartoonOutline(armCap, 1.1);
    cluster.add(armCap);

    // Tiny bright yellow/pink desert cactus flower bud on top
    const bud = new THREE.Mesh(flowerGeo, i % 2 === 0 ? flowerYellowMat : flowerPinkMat);
    bud.position.set(0, 0.98 * scaleY, 0);
    addCartoonOutline(bud, 1.12);
    cluster.add(bud);

    group.add(cluster);
  }

  const width = spanLanes === 2 ? LANE_WIDTH + 1.45 : 1.50;
  return {
    id: nextObstacleId++,
    kind: 'cactus',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.12,
    halfDepth: 0.40,
    minY: 0,
    maxY: 0.96,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createWagonWheelObstacle(s: number, lane: number, centerX: number): ObstacleInstance {
  const group = new THREE.Group();
  const woodMat = getToonMaterial(0x9a5b29);
  const woodDarkMat = getToonMaterial(0x6e3d1a);
  const ironMat = getToonMaterial(0x3a3f4b);
  const sandMat = getToonMaterial(0xc87a43);
  const scrubMat = getToonMaterial(0x8ba342);

  // Sandy mound partially burying the bottom third of the Old West wagon wheel
  const mound = new THREE.Mesh(
    getSharedGeometry('obs:wheel_mound', () => new THREE.CylinderGeometry(0.66, 0.86, 0.24, 10)),
    sandMat
  );
  mound.scale.set(1.25, 1, 0.72);
  mound.position.y = 0.08;
  mound.receiveShadow = true;
  addCartoonOutline(mound, 1.05);
  group.add(mound);

  // Leaning wooden spoked wagon wheel facing Totoro (+Z)
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0, 0.24, 0);
  wheelPivot.rotation.z = 0.14;
  wheelPivot.rotation.x = -0.18;

  const rim = new THREE.Mesh(
    getSharedGeometry('obs:wheel_rim', () => new THREE.TorusGeometry(0.58, 0.075, 8, 18)),
    woodMat
  );
  rim.castShadow = true;
  addCartoonOutline(rim, 1.07);
  wheelPivot.add(rim);

  const ironTire = new THREE.Mesh(
    getSharedGeometry('obs:wheel_tire', () => new THREE.TorusGeometry(0.64, 0.028, 6, 18)),
    ironMat
  );
  wheelPivot.add(ironTire);

  const hub = new THREE.Mesh(
    getSharedGeometry('obs:wheel_hub', () => new THREE.CylinderGeometry(0.14, 0.14, 0.26, 10)),
    woodDarkMat
  );
  hub.rotation.x = Math.PI / 2;
  addCartoonOutline(hub, 1.08);
  wheelPivot.add(hub);

  const spokeGeo = getSharedGeometry('obs:wheel_spoke', () => new THREE.BoxGeometry(0.06, 1.12, 0.06));
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(spokeGeo, woodDarkMat);
    spoke.rotation.z = (i * Math.PI) / 4;
    wheelPivot.add(spoke);
  }
  group.add(wheelPivot);

  // Desert scrub tufts beside the wheel
  const tuftGeo = getSharedGeometry('obs:wheel_scrub', () => new THREE.ConeGeometry(0.14, 0.36, 5));
  for (const [tx, rz] of [
    [-0.58, 0.28],
    [-0.48, -0.15],
    [0.56, -0.22],
  ] as [number, number][]) {
    const tuft = new THREE.Mesh(tuftGeo, scrubMat);
    tuft.position.set(tx, 0.20, 0.12);
    tuft.rotation.z = rz;
    addCartoonOutline(tuft, 1.09);
    group.add(tuft);
  }

  return {
    id: nextObstacleId++,
    kind: 'wagonwheel',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.66,
    halfDepth: 0.42,
    minY: 0,
    maxY: 0.92,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createDesertRockObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const rockMat = getToonMaterial(0xd97342, { map: createMesaRockTexture() });
  const rockDarkMat = getToonMaterial(0xa64222);
  const skullMat = getToonMaterial(0xfff4e0);

  const rockGeo = getSharedGeometry('obs:drock_chunk', () => new THREE.DodecahedronGeometry(0.46, 0));
  const positions: Array<[number, number, number, number, number, number]> =
    spanLanes === 2
      ? [
          [-LANE_WIDTH * 0.54, 0.36, 0.02, 1.25, 0.85, 0.90],
          [-0.55, 0.30, -0.05, 1.15, 0.72, 0.82],
          [0.45, 0.38, 0.04, 1.20, 0.88, 0.88],
          [LANE_WIDTH * 0.54, 0.32, -0.03, 1.18, 0.76, 0.84],
        ]
      : [
          [-0.40, 0.34, 0.03, 1.15, 0.82, 0.88],
          [0.08, 0.40, -0.02, 1.10, 0.92, 0.86],
          [0.46, 0.28, 0.05, 0.92, 0.68, 0.82],
        ];

  positions.forEach(([rx, ry, rz, sx, sy, sz], i) => {
    const rock = new THREE.Mesh(rockGeo, i % 2 === 0 ? rockMat : rockDarkMat);
    rock.position.set(rx, ry, rz);
    rock.scale.set(sx, sy, sz);
    rock.castShadow = true;
    rock.receiveShadow = true;
    addCartoonOutline(rock, 1.07);
    group.add(rock);
  });

  // Sun-bleached cartoon steer skull perched on the low rock ridge
  const skullGroup = new THREE.Group();
  skullGroup.position.set(spanLanes === 2 ? -0.1 : -0.06, 0.74, 0.16);
  skullGroup.rotation.x = 0.22;
  skullGroup.rotation.z = -0.12;
  const cranium = new THREE.Mesh(
    getSharedGeometry('obs:drock_skull', () => new THREE.BoxGeometry(0.32, 0.20, 0.34)),
    skullMat
  );
  addCartoonOutline(cranium, 1.09);
  skullGroup.add(cranium);
  const hornGeo = getSharedGeometry('obs:drock_horn', () => new THREE.ConeGeometry(0.055, 0.32, 6));
  for (const side of [-1, 1]) {
    const horn = new THREE.Mesh(hornGeo, skullMat);
    horn.position.set(side * 0.24, 0.06, -0.04);
    horn.rotation.z = side * -1.25;
    addCartoonOutline(horn, 1.12);
    skullGroup.add(horn);
  }
  group.add(skullGroup);

  const width = spanLanes === 2 ? LANE_WIDTH + 1.45 : 1.54;
  return {
    id: nextObstacleId++,
    kind: 'desertrock',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.10,
    halfDepth: 0.44,
    minY: 0,
    maxY: 0.92,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createMineBeamObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.72 : 1.95;
  const timberMat = getToonMaterial(0x7c4a21);
  const timberDarkMat = getToonMaterial(0x523015);
  const ironMat = getToonMaterial(0x3a3f4b);
  const lanternGlowMat = getSharedBasicMaterial({ color: 0xffe066 });

  const postGeo = getSharedGeometry('obs:minebeam_post', () => new THREE.BoxGeometry(0.24, 2.28, 0.26));
  const braceGeo = getSharedGeometry('obs:minebeam_brace', () => new THREE.BoxGeometry(0.16, 0.62, 0.18));
  const lanternCapGeo = getSharedGeometry('obs:minebeam_lcap', () => new THREE.CylinderGeometry(0.12, 0.15, 0.10, 8));
  const lanternGlassGeo = getSharedGeometry('obs:minebeam_lglass', () => new THREE.CylinderGeometry(0.11, 0.11, 0.22, 8));
  const chainGeo = getSharedGeometry('obs:minebeam_chain', () => new THREE.CylinderGeometry(0.025, 0.025, 0.26, 6));

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, timberMat);
    post.position.set(side * (width / 2), 1.14, 0);
    post.castShadow = true;
    addCartoonOutline(post, 1.06);
    group.add(post);

    const brace = new THREE.Mesh(braceGeo, timberDarkMat);
    brace.position.set(side * (width / 2 - 0.24), 1.62, 0);
    brace.rotation.z = side * -0.78;
    addCartoonOutline(brace, 1.06);
    group.add(brace);

    // Hanging yellow warning lantern under side edge (clears Totoro's slide)
    const lx = side * (width / 2 - 0.34);
    const chain = new THREE.Mesh(chainGeo, ironMat);
    chain.position.set(lx, 1.16, 0.14);
    group.add(chain);

    const lCap = new THREE.Mesh(lanternCapGeo, ironMat);
    lCap.position.set(lx, 1.05, 0.14);
    addCartoonOutline(lCap, 1.08);
    group.add(lCap);

    const lGlass = new THREE.Mesh(lanternGlassGeo, lanternGlowMat);
    lGlass.position.set(lx, 0.92, 0.14);
    group.add(lGlass);
  }

  // Heavy weathered cross-beam sitting cleanly at y = 0.75..1.52 (slide under cleanly, Glide clears at 3.65)
  const beam = new THREE.Mesh(
    getSharedGeometry(`obs:minebeam_cross_${spanLanes}`, () => new THREE.BoxGeometry(width + 0.32, 0.68, 0.34)),
    timberMat
  );
  beam.position.set(0, 1.24, 0);
  beam.castShadow = true;
  addCartoonOutline(beam, 1.04);
  group.add(beam);

  const upperBeam = new THREE.Mesh(
    getSharedGeometry(`obs:minebeam_top_${spanLanes}`, () => new THREE.BoxGeometry(width + 0.44, 0.28, 0.38)),
    timberDarkMat
  );
  upperBeam.position.set(0, 2.22, 0);
  upperBeam.castShadow = true;
  addCartoonOutline(upperBeam, 1.04);
  group.add(upperBeam);

  // Dark iron strap bands wrapping cross-beam
  const strapGeo = getSharedGeometry('obs:minebeam_strap', () => new THREE.BoxGeometry(0.14, 0.72, 0.37));
  const straps = spanLanes === 2 ? [-1.0, 0, 1.0] : [-0.46, 0.46];
  for (const sx of straps) {
    const strap = new THREE.Mesh(strapGeo, ironMat);
    strap.position.set(sx, 1.24, 0);
    group.add(strap);
  }

  return {
    id: nextObstacleId++,
    kind: 'minebeam',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.14,
    halfDepth: 0.38,
    minY: 0.75,
    maxY: 2.38,
    severity: 'stumble',
    action: 'slide',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createRanchBarObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 2
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.75 : 1.95;
  const woodMat = getToonMaterial(0xa86c34);
  const railMat = getToonMaterial(0xc48b52);
  const ropeMat = getToonMaterial(0xf0d79c);
  const bandMat = getToonMaterial(0xc93b2b);

  const postGeo = getSharedGeometry('obs:ranch_post', () => new THREE.CylinderGeometry(0.12, 0.15, 2.42, 8));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(side * (width / 2), 1.21, 0);
    post.castShadow = true;
    addCartoonOutline(post, 1.06);
    group.add(post);
  }

  // Lower ranch crossbar & top archway rail
  const lowBar = new THREE.Mesh(
    getSharedGeometry(`obs:ranch_low_${spanLanes}`, () => new THREE.CylinderGeometry(0.13, 0.13, width + 0.36, 8)),
    railMat
  );
  lowBar.rotation.z = Math.PI / 2;
  lowBar.position.set(0, 1.18, 0);
  lowBar.castShadow = true;
  addCartoonOutline(lowBar, 1.05);
  group.add(lowBar);

  const topBar = new THREE.Mesh(
    getSharedGeometry(`obs:ranch_top_${spanLanes}`, () => new THREE.CylinderGeometry(0.15, 0.15, width + 0.56, 8)),
    woodMat
  );
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(0, 2.30, 0);
  topBar.castShadow = true;
  addCartoonOutline(topBar, 1.05);
  group.add(topBar);

  // Hanging red bandana/ranch pennant & lasso loops under crossbar
  const laundryItems: THREE.Object3D[] = [];
  const loopGeo = getSharedGeometry('obs:ranch_lasso', () => new THREE.TorusGeometry(0.28, 0.055, 7, 14));
  const pennantGeo = getSharedGeometry('obs:ranch_pennant', () => new THREE.ConeGeometry(0.26, 0.52, 3));
  const count = spanLanes === 2 ? 4 : 2;
  for (let i = 0; i < count; i++) {
    const lx = -width / 2 + 0.50 + (i * (width - 1.0)) / Math.max(1, count - 1);
    const pivot = new THREE.Group();
    pivot.position.set(lx, 1.14, 0.06);

    if (i % 2 === 0) {
      const lasso = new THREE.Mesh(loopGeo, ropeMat);
      lasso.position.y = -0.14;
      addCartoonOutline(lasso, 1.08);
      pivot.add(lasso);
    } else {
      const pennant = new THREE.Mesh(pennantGeo, bandMat);
      pennant.rotation.x = Math.PI;
      pennant.position.y = -0.12;
      addCartoonOutline(pennant, 1.08);
      pivot.add(pennant);
    }

    group.add(pivot);
    laundryItems.push(pivot);
  }

  return {
    id: nextObstacleId++,
    kind: 'ranchbar',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.14,
    halfDepth: 0.36,
    minY: 0.75,
    maxY: 2.48,
    severity: 'stumble',
    action: 'slide',
    speed: 0,
    activated: true,
    hit: false,
    laundryItems,
  };
}

export function createCanyonBoulderObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const rockMat = getToonMaterial(0xffffff, { map: createMesaRockTexture() });
  const rockDarkMat = getToonMaterial(0x9e3f20);

  const mainBoulder = new THREE.Mesh(
    getSharedGeometry('obs:cboulder_main', () => new THREE.DodecahedronGeometry(0.96, 1)),
    rockMat
  );
  mainBoulder.position.set(0, 0.92, 0);
  mainBoulder.scale.set(0.92, 1.18, 0.90);
  mainBoulder.rotation.set(0.32, 0.45, 0.18);
  mainBoulder.castShadow = true;
  mainBoulder.receiveShadow = true;
  addCartoonOutline(mainBoulder, 1.045);
  group.add(mainBoulder);

  const sideChunk = new THREE.Mesh(
    getSharedGeometry('obs:cboulder_side', () => new THREE.DodecahedronGeometry(0.54, 0)),
    rockDarkMat
  );
  sideChunk.position.set(0.52, 0.44, 0.36);
  sideChunk.scale.set(0.9, 0.85, 0.9);
  sideChunk.castShadow = true;
  addCartoonOutline(sideChunk, 1.06);
  group.add(sideChunk);

  const capRock = new THREE.Mesh(
    getSharedGeometry('obs:cboulder_cap', () => new THREE.DodecahedronGeometry(0.56, 0)),
    rockMat
  );
  capRock.position.set(-0.22, 1.88, -0.06);
  capRock.scale.set(1.05, 0.72, 0.88);
  capRock.rotation.z = -0.22;
  capRock.castShadow = true;
  addCartoonOutline(capRock, 1.05);
  group.add(capRock);

  return {
    id: nextObstacleId++,
    kind: 'canyonboulder',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.78,
    minY: 0,
    maxY: 2.35,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createTntBarrelsObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const barrelSideMat = getToonMaterial(0xffffff, { map: createTntBarrelTexture() });
  const barrelTopMat = getToonMaterial(0x7c2d12);
  const crateMat = getToonMaterial(0xffffff, { map: createAcmeCrateTexture() });
  const fuseMat = getToonMaterial(0x1f2029);
  const sparkMat = getSharedBasicMaterial({ color: 0xffd43b });

  const barrelGeo = getSharedGeometry(
    'obs:tnt_barrel',
    () => new THREE.CylinderGeometry(0.42, 0.42, 1.12, 12)
  );
  const barrelMats = [barrelSideMat, barrelTopMat, barrelTopMat];

  // Pair of bright red ACME TNT barrels flanking a dynamite crate base
  for (const [bx, bz, ry] of [
    [-0.36, 0.24, 0.3],
    [0.36, -0.22, -0.4],
  ] as [number, number, number][]) {
    const barrel = new THREE.Mesh(barrelGeo, barrelMats);
    barrel.position.set(bx, 0.56, bz);
    barrel.rotation.y = ry;
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    addCartoonOutline(barrel, 1.05);
    group.add(barrel);
  }

  // Stacked top TNT crate + comical sticking-up black fuse & bright yellow spark!
  const topCrate = new THREE.Mesh(
    getSharedGeometry('obs:tnt_crate', () => new THREE.BoxGeometry(0.96, 0.92, 0.96)),
    crateMat
  );
  topCrate.position.set(0, 1.56, 0);
  topCrate.rotation.y = 0.20;
  topCrate.castShadow = true;
  addCartoonOutline(topCrate, 1.05);
  group.add(topCrate);

  const fuse = new THREE.Mesh(
    getSharedGeometry('obs:tnt_fuse', () => new THREE.CylinderGeometry(0.04, 0.04, 0.34, 6)),
    fuseMat
  );
  fuse.position.set(0.06, 2.14, 0);
  fuse.rotation.z = -0.3;
  group.add(fuse);

  const spark = new THREE.Mesh(
    getSharedGeometry('obs:tnt_spark', () => new THREE.OctahedronGeometry(0.11, 0)),
    sparkMat
  );
  spark.position.set(0.12, 2.30, 0);
  group.add(spark);

  return {
    id: nextObstacleId++,
    kind: 'tntbarrels',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.74,
    minY: 0,
    maxY: 2.35,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createStagecoachObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const coachRedMat = getToonMaterial(0xb92b27);
  const coachGoldMat = getToonMaterial(0xd99b26);
  const woodDarkMat = getToonMaterial(0x523015);
  const glassMat = getToonMaterial(0x28324a);
  const bagMat = getToonMaterial(0x8c5a32);

  // Broken tilted Old West wooden stagecoach sitting squarely across 1 lane
  const coachRoot = new THREE.Group();
  coachRoot.position.set(0, 0.04, 0);
  coachRoot.rotation.z = 0.09; // comical broken-axle tilt!
  coachRoot.rotation.y = 0.14;

  const cabin = new THREE.Mesh(
    getSharedGeometry('obs:coach_cabin', () => new THREE.BoxGeometry(1.42, 1.38, 1.56)),
    coachRedMat
  );
  cabin.position.set(0, 1.18, 0);
  cabin.castShadow = true;
  cabin.receiveShadow = true;
  addCartoonOutline(cabin, 1.045);
  coachRoot.add(cabin);

  // Gold coach belt trim & curved roof cap
  const trim = new THREE.Mesh(
    getSharedGeometry('obs:coach_trim', () => new THREE.BoxGeometry(1.48, 0.20, 1.62)),
    coachGoldMat
  );
  trim.position.set(0, 0.94, 0);
  coachRoot.add(trim);

  const roof = new THREE.Mesh(
    getSharedGeometry('obs:coach_roof', () => new THREE.BoxGeometry(1.52, 0.22, 1.68)),
    woodDarkMat
  );
  roof.position.set(0, 1.94, 0);
  roof.castShadow = true;
  addCartoonOutline(roof, 1.04);
  coachRoot.add(roof);

  // Dark coach windows facing Totoro (+Z) and sides
  const frontWin = new THREE.Mesh(
    getSharedGeometry('obs:coach_fwin', () => new THREE.BoxGeometry(0.92, 0.44, 0.08)),
    glassMat
  );
  frontWin.position.set(0, 1.44, 0.78);
  coachRoot.add(frontWin);

  // Roof luggage trunk
  const trunk = new THREE.Mesh(
    getSharedGeometry('obs:coach_trunk', () => new THREE.BoxGeometry(0.76, 0.34, 0.62)),
    bagMat
  );
  trunk.position.set(-0.08, 2.20, -0.05);
  trunk.rotation.y = -0.18;
  trunk.castShadow = true;
  addCartoonOutline(trunk, 1.06);
  coachRoot.add(trunk);

  // Large spoked wooden coach wheels
  const wheelGeo = getSharedGeometry('obs:coach_wheel', () => new THREE.TorusGeometry(0.42, 0.065, 7, 14));
  const hubGeo = getSharedGeometry('obs:coach_hub', () => new THREE.CylinderGeometry(0.11, 0.11, 0.18, 8));
  for (const [wx, wz, wy] of [
    [-0.78, 0.56, 0.48],
    [0.78, 0.56, 0.44],
    [-0.78, -0.56, 0.48],
    [0.78, -0.56, 0.44],
  ] as [number, number, number][]) {
    const wheel = new THREE.Mesh(wheelGeo, woodDarkMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(wx, wy, wz);
    wheel.castShadow = true;
    addCartoonOutline(wheel, 1.07);
    coachRoot.add(wheel);

    const hub = new THREE.Mesh(hubGeo, coachGoldMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, wy, wz);
    coachRoot.add(hub);
  }

  group.add(coachRoot);

  return {
    id: nextObstacleId++,
    kind: 'stagecoach',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.82,
    halfDepth: 0.86,
    minY: 0,
    maxY: 2.42,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createRollingBoulderObstacle(
  s: number,
  lane: number,
  centerX: number,
  speed: number = ONCOMING_BASE_SPEEDS.rollingboulder
): ObstacleInstance {
  const group = new THREE.Group();

  // Pulsing warm amber/orange warning ring below tumbling boulder
  const boulderGlow = new THREE.Mesh(
    getSharedGeometry('obs:rboulder_glow', () => new THREE.CircleGeometry(1.04, 18)),
    getSharedBasicMaterial({
      color: 0xff922b,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    })
  );
  boulderGlow.rotation.x = -Math.PI / 2;
  boulderGlow.position.set(0, 0.042, 0.42);
  group.add(boulderGlow);

  // Giant tumbling Looney Tunes red-rock desert boulder
  const rockMat = getToonMaterial(0xffffff, { map: createMesaRockTexture() });
  const rockDarkMat = getToonMaterial(0x9e3f20);
  const boulderVisual = new THREE.Group();
  boulderVisual.position.y = 0.86;

  const core = new THREE.Mesh(
    getSharedGeometry('obs:rboulder_core', () => new THREE.DodecahedronGeometry(0.86, 1)),
    rockMat
  );
  core.castShadow = true;
  addCartoonOutline(core, 1.055);
  boulderVisual.add(core);

  // Chunky protruding rock facets so rolling rotation reads clearly!
  const lumpGeo = getSharedGeometry('obs:rboulder_lump', () => new THREE.DodecahedronGeometry(0.32, 0));
  for (const [lx, ly, lz] of [
    [0.52, 0.48, 0.25],
    [-0.48, -0.44, 0.34],
    [0.20, -0.54, -0.46],
    [-0.36, 0.50, -0.42],
  ] as [number, number, number][]) {
    const lump = new THREE.Mesh(lumpGeo, rockDarkMat);
    lump.position.set(lx, ly, lz);
    addCartoonOutline(lump, 1.07);
    boulderVisual.add(lump);
  }
  group.add(boulderVisual);

  return {
    id: nextObstacleId++,
    kind: 'rollingboulder',
    mesh: group,
    s,
    prevS: s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.78,
    minY: 0,
    maxY: 1.72,
    severity: 'hard',
    action: 'dodge',
    speed,
    activated: false,
    warned: false,
    hit: false,
    boulderVisual,
    boulderGlow,
    boulderDustTimer: 0,
  };
}

export function createMineCartObstacle(
  s: number,
  lane: number,
  centerX: number,
  speed: number = ONCOMING_BASE_SPEEDS.minecart
): ObstacleInstance {
  const group = new THREE.Group();

  // Pulsing gold & orange forward warning strip in front of cart (+Z toward Totoro)
  const mineCartGlow = new THREE.Group();
  const strip = new THREE.Mesh(
    getSharedGeometry('obs:mcart_strip', () => new THREE.PlaneGeometry(1.18, 2.2)),
    getSharedBasicMaterial({
      color: 0xffb703,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  strip.rotation.x = -Math.PI / 2;
  strip.position.set(0, 0.042, 1.75);
  mineCartGlow.add(strip);

  const spot = new THREE.Mesh(
    getSharedGeometry('obs:mcart_spot', () => new THREE.CircleGeometry(0.95, 18)),
    getSharedBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.40,
      depthWrite: false,
    })
  );
  spot.rotation.x = -Math.PI / 2;
  spot.scale.set(0.95, 1.35, 1);
  spot.position.set(0, 0.044, 1.65);
  mineCartGlow.add(spot);
  group.add(mineCartGlow);

  // Classic ACME wooden-and-iron mine cart brimming with gold nuggets facing +Z
  const mineCartVisual = new THREE.Group();
  const ironMat = getToonMaterial(0x3a3f50);
  const ironLightMat = getToonMaterial(0x646e84);
  const woodMat = getToonMaterial(0x7c4a21);
  const goldMat = getToonMaterial(0xffd43b);
  const goldBrightMat = getSharedBasicMaterial({ color: 0xfff3bf });

  const body = new THREE.Mesh(
    getSharedGeometry('obs:mcart_body', () => new THREE.BoxGeometry(1.26, 0.84, 1.66)),
    woodMat
  );
  body.position.set(0, 0.72, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  addCartoonOutline(body, 1.045);
  mineCartVisual.add(body);

  // Iron rim & vertical rib braces
  const rim = new THREE.Mesh(
    getSharedGeometry('obs:mcart_rim', () => new THREE.BoxGeometry(1.36, 0.14, 1.76)),
    ironMat
  );
  rim.position.set(0, 1.14, 0);
  addCartoonOutline(rim, 1.05);
  mineCartVisual.add(rim);

  const band = new THREE.Mesh(
    getSharedGeometry('obs:mcart_band', () => new THREE.BoxGeometry(1.32, 0.12, 1.70)),
    ironLightMat
  );
  band.position.set(0, 0.50, 0);
  mineCartVisual.add(band);

  // Heaping pile of gleaming cartoon gold nuggets inside the cart!
  const nuggetGeo = getSharedGeometry('obs:mcart_nugget', () => new THREE.DodecahedronGeometry(0.24, 0));
  for (const [nx, ny, nz, sN] of [
    [0, 1.38, 0.10, 1.35],
    [-0.36, 1.28, 0.34, 0.95],
    [0.34, 1.28, 0.28, 0.92],
    [-0.32, 1.30, -0.34, 1.02],
    [0.30, 1.28, -0.28, 0.96],
    [0, 1.54, -0.06, 0.92],
  ] as [number, number, number, number][]) {
    const nugget = new THREE.Mesh(nuggetGeo, ny > 1.5 ? goldBrightMat : goldMat);
    nugget.position.set(nx, ny, nz);
    nugget.scale.setScalar(sN);
    addCartoonOutline(nugget, 1.07);
    mineCartVisual.add(nugget);
  }

  // Front brass headlamp & soft light cone (+Z)
  const lampHousing = new THREE.Mesh(
    getSharedGeometry('obs:mcart_lamp', () => new THREE.CylinderGeometry(0.18, 0.14, 0.16, 10)),
    goldMat
  );
  lampHousing.rotation.x = Math.PI / 2;
  lampHousing.position.set(0, 0.86, 0.86);
  addCartoonOutline(lampHousing, 1.08);
  mineCartVisual.add(lampHousing);

  const lampBulb = new THREE.Mesh(
    getSharedGeometry('obs:mcart_bulb', () => new THREE.SphereGeometry(0.13, 8, 8)),
    goldBrightMat
  );
  lampBulb.position.set(0, 0.86, 0.92);
  mineCartVisual.add(lampBulb);

  const beam = new THREE.Mesh(
    getSharedGeometry('obs:mcart_beam', () => new THREE.ConeGeometry(0.42, 1.45, 10, 1, true)),
    getSharedBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    })
  );
  beam.rotation.x = -Math.PI / 2;
  beam.position.set(0, 0.72, 1.62);
  mineCartVisual.add(beam);

  // 4 flanged iron mine-cart wheels
  const mineCartWheels: THREE.Object3D[] = [];
  const wheelGeo = getSharedGeometry('obs:mcart_wheel', () => new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12));
  const hubGeo = getSharedGeometry('obs:mcart_hub', () => new THREE.CylinderGeometry(0.10, 0.10, 0.16, 8));
  for (const [wx, wz] of [
    [-0.62, 0.48],
    [0.62, 0.48],
    [-0.62, -0.48],
    [0.62, -0.48],
  ] as [number, number][]) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.24, wz);
    const tire = new THREE.Mesh(wheelGeo, ironMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    addCartoonOutline(tire, 1.08);
    const hub = new THREE.Mesh(hubGeo, goldMat);
    hub.rotation.z = Math.PI / 2;
    pivot.add(tire, hub);
    mineCartVisual.add(pivot);
    mineCartWheels.push(pivot);
  }

  group.add(mineCartVisual);

  return {
    id: nextObstacleId++,
    kind: 'minecart',
    mesh: group,
    s,
    prevS: s,
    lane,
    centerX,
    halfWidth: 0.72,
    halfDepth: 0.86,
    minY: 0,
    maxY: 1.95,
    severity: 'hard',
    action: 'dodge',
    speed,
    activated: false,
    warned: false,
    hit: false,
    mineCartVisual,
    mineCartWheels,
    mineCartGlow,
    mineCartDustTimer: 0,
  };
}

// =====================================================================
// STAGE 3: MOONLIT ALLEY — MIDNIGHT CITY CARTOON OBSTACLES
// =====================================================================

export function createTrashbagsObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const tealBagMat = getToonMaterial(0x1f3a52);
  const navyBagMat = getToonMaterial(0x283655);
  const tieMat = getToonMaterial(0xfbbf24);
  const canMat = getToonMaterial(0xcbd5e1);
  const labelMat = getToonMaterial(0xef4444);

  const bagGeo = getSharedGeometry('obs:tbag_body', () => new THREE.DodecahedronGeometry(0.42, 1));
  const knotGeo = getSharedGeometry('obs:tbag_knot', () => new THREE.ConeGeometry(0.14, 0.24, 6));
  const ringGeo = getSharedGeometry('obs:tbag_tie', () => new THREE.TorusGeometry(0.11, 0.028, 6, 10));
  const canGeo = getSharedGeometry('obs:tbag_can', () => new THREE.CylinderGeometry(0.10, 0.10, 0.24, 10));

  for (const [bx, by, bz, sx, sy, sz, mat] of [
    [-0.28, 0.36, 0.08, 1.05, 0.90, 0.98, tealBagMat],
    [0.30, 0.34, -0.05, 0.98, 0.86, 0.94, navyBagMat],
    [0.02, 0.50, -0.18, 0.88, 0.82, 0.86, tealBagMat],
  ] as [number, number, number, number, number, number, THREE.MeshToonMaterial][]) {
    const bag = new THREE.Mesh(bagGeo, mat);
    bag.position.set(bx, by, bz);
    bag.scale.set(sx, sy, sz);
    bag.castShadow = true;
    bag.receiveShadow = true;
    addCartoonOutline(bag, 1.06);
    group.add(bag);

    const knot = new THREE.Mesh(knotGeo, mat);
    knot.position.set(bx, by + sy * 0.42 + 0.06, bz);
    knot.rotation.z = bx * -0.45;
    addCartoonOutline(knot, 1.08);
    group.add(knot);

    const tie = new THREE.Mesh(ringGeo, tieMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.set(bx, by + sy * 0.35, bz);
    group.add(tie);
  }

  // Spilled tin can detail near front edge for Looney Tunes alley charm
  const can = new THREE.Mesh(canGeo, canMat);
  can.rotation.z = Math.PI / 2;
  can.rotation.y = 0.45;
  can.position.set(0.32, 0.10, 0.48);
  addCartoonOutline(can, 1.09);
  const label = new THREE.Mesh(
    getSharedGeometry('obs:tbag_label', () => new THREE.CylinderGeometry(0.104, 0.104, 0.11, 10)),
    labelMat
  );
  can.add(label);
  group.add(can);

  return {
    id: nextObstacleId++,
    kind: 'trashbags',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.72,
    halfDepth: 0.56,
    minY: 0,
    maxY: 0.94,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createMilkCratesObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const colors = [
    getToonMaterial(0x2563eb),
    getToonMaterial(0xf97316),
    getToonMaterial(0x10b981),
  ];
  const trimMat = getToonMaterial(0x1e293b);
  const bottleMat = getToonMaterial(0xf8fafc);

  const crateGeo = getSharedGeometry('obs:mcrate_box', () => new THREE.BoxGeometry(0.62, 0.44, 0.62));
  const rimGeo = getSharedGeometry('obs:mcrate_rim', () => new THREE.BoxGeometry(0.66, 0.08, 0.66));
  const bottleGeo = getSharedGeometry('obs:mcrate_bot', () => new THREE.CylinderGeometry(0.08, 0.08, 0.24, 8));

  const offsets = spanLanes === 2 ? [-1.15, -0.38, 0.40, 1.15] : [-0.34, 0.34];
  offsets.forEach((ox, idx) => {
    const mat = colors[idx % colors.length];
    const base = new THREE.Mesh(crateGeo, mat);
    base.position.set(ox, 0.22, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    addCartoonOutline(base, 1.06);
    const rim = new THREE.Mesh(rimGeo, trimMat);
    rim.position.set(0, 0.19, 0);
    base.add(rim);
    group.add(base);

    if (idx % 2 === 0) {
      const top = new THREE.Mesh(crateGeo, colors[(idx + 1) % colors.length]);
      top.position.set(ox, 0.66, 0);
      top.rotation.y = (idx - 0.5) * 0.16;
      top.castShadow = true;
      addCartoonOutline(top, 1.06);
      const tRim = new THREE.Mesh(rimGeo, trimMat);
      tRim.position.set(0, 0.19, 0);
      top.add(tRim);
      group.add(top);
    } else {
      for (const bx of [-0.12, 0.12]) {
        const bottle = new THREE.Mesh(bottleGeo, bottleMat);
        bottle.position.set(ox + bx, 0.54, 0);
        addCartoonOutline(bottle, 1.08);
        group.add(bottle);
      }
    }
  });

  return {
    id: nextObstacleId++,
    kind: 'milkcrates',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: spanLanes === 2 ? 1.56 : 0.72,
    halfDepth: 0.46,
    minY: 0,
    maxY: 0.92,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createSawhorseObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const totalWidth = spanLanes === 2 ? 3.55 : 1.52;
  const yellowMat = getToonMaterial(0xfacc15);
  const blackMat = getToonMaterial(0x1f2937);
  const woodMat = getToonMaterial(0xd97706);
  const beaconMat = getSharedBasicMaterial({ color: 0xff922b });

  const legGeo = getSharedGeometry('obs:saw_leg', () => new THREE.BoxGeometry(0.11, 0.98, 0.11));
  const stripeGeo = getSharedGeometry('obs:saw_stripe', () => new THREE.BoxGeometry(0.28, 0.28, 0.15));
  const beaconGeo = getSharedGeometry('obs:saw_beacon', () => new THREE.SphereGeometry(0.12, 8, 8));
  const boardGeo = getSharedGeometry(
    `obs:saw_board_${spanLanes}`,
    () => new THREE.BoxGeometry(totalWidth, 0.26, 0.12)
  );

  const board = new THREE.Mesh(boardGeo, yellowMat);
  board.position.set(0, 0.72, 0);
  board.castShadow = true;
  addCartoonOutline(board, 1.045);
  group.add(board);

  // Diagonal-feel alternating black hazard stripes along top bar
  const stripeCount = spanLanes === 2 ? 7 : 3;
  for (let i = 0; i < stripeCount; i++) {
    const sx = -totalWidth / 2 + 0.28 + (i * (totalWidth - 0.56)) / Math.max(1, stripeCount - 1);
    const st = new THREE.Mesh(stripeGeo, blackMat);
    st.position.set(sx, 0.72, 0);
    st.rotation.z = 0.24;
    st.scale.set(0.75, 0.92, 1.04);
    group.add(st);
  }

  for (const side of [-1, 1]) {
    const lx = side * (totalWidth / 2 - 0.20);
    for (const zDir of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, woodMat);
      leg.position.set(lx, 0.45, zDir * 0.22);
      leg.rotation.x = zDir * -0.26;
      leg.castShadow = true;
      addCartoonOutline(leg, 1.06);
      group.add(leg);
    }
    const beacon = new THREE.Mesh(beaconGeo, beaconMat);
    beacon.position.set(lx, 0.94, 0);
    addCartoonOutline(beacon, 1.12);
    group.add(beacon);
  }

  return {
    id: nextObstacleId++,
    kind: 'sawhorse',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: spanLanes === 2 ? 1.68 : 0.74,
    halfDepth: 0.36,
    minY: 0,
    maxY: 0.96,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createAlleyPipeObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const totalWidth = spanLanes === 2 ? 3.85 : 1.92;
  const rustMat = getToonMaterial(0x9a4a2c);
  const ironMat = getToonMaterial(0x334155);
  const flangeMat = getToonMaterial(0x64748b);
  const neonMat = getSharedBasicMaterial({ color: 0xfde047 });
  const valveMat = getToonMaterial(0xef4444);

  const postGeo = getSharedGeometry('obs:apipe_post', () => new THREE.CylinderGeometry(0.095, 0.12, 2.38, 8));
  const footGeo = getSharedGeometry('obs:apipe_foot', () => new THREE.BoxGeometry(0.32, 0.14, 0.32));
  const pipeGeo = getSharedGeometry(
    `obs:apipe_bar_${spanLanes}`,
    () => new THREE.CylinderGeometry(0.24, 0.24, totalWidth + 0.18, 12)
  );
  const flangeGeo = getSharedGeometry('obs:apipe_flange', () => new THREE.CylinderGeometry(0.31, 0.31, 0.12, 10));
  const signGeo = getSharedGeometry(
    `obs:apipe_sign_${spanLanes}`,
    () => new THREE.BoxGeometry(totalWidth - 0.30, 0.42, 0.10)
  );
  const valveGeo = getSharedGeometry('obs:apipe_valve', () => new THREE.TorusGeometry(0.20, 0.045, 6, 12));

  for (const side of [-1, 1]) {
    const px = side * (totalWidth / 2);
    const post = new THREE.Mesh(postGeo, ironMat);
    post.position.set(px, 1.19, 0);
    post.castShadow = true;
    addCartoonOutline(post, 1.06);
    group.add(post);

    const foot = new THREE.Mesh(footGeo, flangeMat);
    foot.position.set(px, 0.07, 0);
    addCartoonOutline(foot, 1.06);
    group.add(foot);
  }

  // Heavy overhead rusty fire-escape steam pipe (bottom edge cleanly above y = 0.75!)
  const pipe = new THREE.Mesh(pipeGeo, rustMat);
  pipe.rotation.z = Math.PI / 2;
  pipe.position.set(0, 1.48, 0);
  pipe.castShadow = true;
  addCartoonOutline(pipe, 1.05);
  group.add(pipe);

  const flangePositions = spanLanes === 2 ? [-1.2, 0, 1.2] : [-0.45, 0.45];
  for (const fx of flangePositions) {
    const flange = new THREE.Mesh(flangeGeo, flangeMat);
    flange.rotation.z = Math.PI / 2;
    flange.position.set(fx, 1.48, 0);
    addCartoonOutline(flange, 1.06);
    group.add(flange);
  }

  // Bright overhead neon/amber arch strip so slide clearance reads instantly on mobile twilight screens
  const sign = new THREE.Mesh(signGeo, ironMat);
  sign.position.set(0, 2.08, 0.06);
  addCartoonOutline(sign, 1.045);
  group.add(sign);
  const glow = new THREE.Mesh(
    getSharedGeometry(
      `obs:apipe_glow_${spanLanes}`,
      () => new THREE.BoxGeometry(totalWidth - 0.48, 0.14, 0.12)
    ),
    neonMat
  );
  glow.position.set(0, 2.08, 0.08);
  group.add(glow);

  // Red cartoon shutoff valve wheel on right side
  const valve = new THREE.Mesh(valveGeo, valveMat);
  valve.position.set(totalWidth / 2 - 0.34, 1.50, 0.30);
  addCartoonOutline(valve, 1.09);
  group.add(valve);

  return {
    id: nextObstacleId++,
    kind: 'alley_pipe',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: spanLanes === 2 ? 1.82 : 0.88,
    halfDepth: 0.34,
    minY: 0.75,
    maxY: 2.42,
    severity: 'stumble',
    action: 'slide',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createDumpsterObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const bodyMat = getToonMaterial(0x1f8a70);
  const ribMat = getToonMaterial(0x166353);
  const lidMat = getToonMaterial(0x273043);
  const bagMat = getToonMaterial(0x1e293b);
  const stripeMat = getToonMaterial(0xfacc15);

  const body = new THREE.Mesh(
    getSharedGeometry('obs:dump_body', () => new THREE.BoxGeometry(1.56, 1.54, 1.38)),
    bodyMat
  );
  body.position.set(0, 0.90, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  addCartoonOutline(body, 1.045);
  group.add(body);

  // Side reinforcement ribs & safety stripe
  const stripe = new THREE.Mesh(
    getSharedGeometry('obs:dump_stripe', () => new THREE.BoxGeometry(1.60, 0.14, 1.42)),
    stripeMat
  );
  stripe.position.set(0, 0.62, 0);
  group.add(stripe);

  const rim = new THREE.Mesh(
    getSharedGeometry('obs:dump_rim', () => new THREE.BoxGeometry(1.66, 0.14, 1.48)),
    ribMat
  );
  rim.position.set(0, 1.66, 0);
  addCartoonOutline(rim, 1.045);
  group.add(rim);

  // Propped-open dark steel lid showing overflowing alley trash bags!
  const lid = new THREE.Mesh(
    getSharedGeometry('obs:dump_lid', () => new THREE.BoxGeometry(1.60, 0.10, 1.36)),
    lidMat
  );
  lid.position.set(0, 2.04, -0.34);
  lid.rotation.x = 0.56;
  addCartoonOutline(lid, 1.05);
  group.add(lid);

  const puffGeo = getSharedGeometry('obs:dump_bag', () => new THREE.DodecahedronGeometry(0.32, 0));
  for (const [bx, by, bz] of [
    [-0.36, 1.84, 0.22],
    [0.28, 1.88, 0.14],
    [0.02, 1.96, 0.04],
  ] as [number, number, number][]) {
    const b = new THREE.Mesh(puffGeo, bagMat);
    b.position.set(bx, by, bz);
    addCartoonOutline(b, 1.07);
    group.add(b);
  }

  // 4 stubby steel caster wheels
  const wheelGeo = getSharedGeometry('obs:dump_wheel', () => new THREE.CylinderGeometry(0.14, 0.14, 0.12, 8));
  for (const [wx, wz] of [
    [-0.58, 0.48],
    [0.58, 0.48],
    [-0.58, -0.48],
    [0.58, -0.48],
  ] as [number, number][]) {
    const w = new THREE.Mesh(wheelGeo, lidMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.14, wz);
    group.add(w);
  }

  return {
    id: nextObstacleId++,
    kind: 'dumpster',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.72,
    minY: 0,
    maxY: 2.38,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createCardboardStackObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const boxMats = [
    getToonMaterial(0xc8935b),
    getToonMaterial(0xb87e48),
    getToonMaterial(0xd7a670),
  ];
  const tapeMat = getToonMaterial(0xfef08a);
  const labelMat = getToonMaterial(0xef4444);

  const unitBox = getSharedGeometry('obs:cbox_unit', () => new THREE.BoxGeometry(1, 1, 1));
  const tapeGeo = getSharedGeometry('obs:cbox_tape', () => new THREE.BoxGeometry(1.03, 0.12, 0.22));
  const labelGeo = getSharedGeometry('obs:cbox_label', () => new THREE.BoxGeometry(0.28, 0.22, 1.03));

  const layers: [number, number, number, number, number, number, number][] = [
    [0, 0.42, 0, 1.38, 0.84, 1.18, 0.0],
    [0.08, 1.22, -0.04, 1.16, 0.76, 1.02, 0.14],
    [-0.10, 1.94, 0.05, 0.94, 0.68, 0.88, -0.18],
  ];
  layers.forEach(([x, y, z, w, h, d, ry], idx) => {
    const b = new THREE.Mesh(unitBox, boxMats[idx % boxMats.length]);
    b.position.set(x, y, z);
    b.scale.set(w, h, d);
    b.rotation.y = ry;
    b.castShadow = true;
    b.receiveShadow = true;
    addCartoonOutline(b, 1.05);
    group.add(b);

    const tape = new THREE.Mesh(tapeGeo, tapeMat);
    tape.position.set(x, y + h * 0.44, z);
    tape.scale.set(w, 1, 1);
    tape.rotation.y = ry;
    group.add(tape);

    if (idx === 1) {
      const label = new THREE.Mesh(labelGeo, labelMat);
      label.position.set(x, y, z);
      label.scale.set(1, 1, d);
      label.rotation.y = ry;
      group.add(label);
    }
  });

  return {
    id: nextObstacleId++,
    kind: 'cardboard_stack',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.72,
    halfDepth: 0.66,
    minY: 0,
    maxY: 2.36,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createNewsstandObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const baseMat = getToonMaterial(0x1f3a52);
  const shutterMat = getToonMaterial(0x94a3b8);
  const awningRedMat = getToonMaterial(0xd62828);
  const awningCreamMat = getToonMaterial(0xfff3d1);
  const signGlowMat = getSharedBasicMaterial({ color: 0xfde68a });
  const trimMat = getToonMaterial(0x283044);

  const kiosk = new THREE.Mesh(
    getSharedGeometry('obs:news_body', () => new THREE.BoxGeometry(1.56, 1.98, 1.24)),
    baseMat
  );
  kiosk.position.set(0, 0.99, 0);
  kiosk.castShadow = true;
  kiosk.receiveShadow = true;
  addCartoonOutline(kiosk, 1.045);
  group.add(kiosk);

  // Roll-down steel shutter facing Totoro (+Z)
  const shutter = new THREE.Mesh(
    getSharedGeometry('obs:news_shutter', () => new THREE.BoxGeometry(1.26, 1.08, 0.10)),
    shutterMat
  );
  shutter.position.set(0, 1.20, 0.61);
  addCartoonOutline(shutter, 1.05);
  group.add(shutter);

  // Striped red/cream awning overhanging the shutter
  const stripeGeo = getSharedGeometry('obs:news_stripe', () => new THREE.BoxGeometry(0.32, 0.34, 0.56));
  for (let i = 0; i < 5; i++) {
    const aw = new THREE.Mesh(stripeGeo, i % 2 === 0 ? awningRedMat : awningCreamMat);
    aw.position.set(-0.64 + i * 0.32, 1.96, 0.68);
    aw.rotation.x = 0.34;
    addCartoonOutline(aw, 1.05);
    group.add(aw);
  }

  // Glowing midnight "NEWS" roof lightbox sign
  const signBox = new THREE.Mesh(
    getSharedGeometry('obs:news_sign', () => new THREE.BoxGeometry(1.36, 0.38, 0.44)),
    trimMat
  );
  signBox.position.set(0, 2.24, 0.12);
  addCartoonOutline(signBox, 1.05);
  group.add(signBox);
  const signFace = new THREE.Mesh(
    getSharedGeometry('obs:news_face', () => new THREE.BoxGeometry(1.20, 0.24, 0.48)),
    signGlowMat
  );
  signFace.position.set(0, 2.24, 0.12);
  group.add(signFace);

  return {
    id: nextObstacleId++,
    kind: 'newsstand',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.70,
    minY: 0,
    maxY: 2.44,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createSteamVentObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const maxHalfWidth = spanLanes === 2 ? 1.72 : 0.90;

  const ironMat = getToonMaterial(0x334155);
  const grateRimMat = getToonMaterial(0x64748b);
  const warnOuterMat = getSharedBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const warnInnerMat = getSharedBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });

  // Ground warning ring(s) clearly telegraphing steam eruption zone before geyser triggers
  const warningRing = new THREE.Group();
  const laneOffsets = spanLanes === 2 ? [-1.05, 1.05] : [0];
  const outerRetGeo = getSharedGeometry('obs:steam_ret_o', () => new THREE.RingGeometry(0.68, 0.86, 24));
  const innerRetGeo = getSharedGeometry('obs:steam_ret_i', () => new THREE.RingGeometry(0.28, 0.42, 20));
  for (const ox of laneOffsets) {
    const reticle = new THREE.Group();
    reticle.position.set(ox, 0.036, 0);
    const ro = new THREE.Mesh(outerRetGeo, warnOuterMat);
    ro.rotation.x = -Math.PI / 2;
    const ri = new THREE.Mesh(innerRetGeo, warnInnerMat);
    ri.rotation.x = -Math.PI / 2;
    reticle.add(ro, ri);
    warningRing.add(reticle);
  }
  group.add(warningRing);

  // Dark iron manhole grate rim + bars embedded flush in cobblestones
  const rimGeo = getSharedGeometry('obs:steam_rim', () => new THREE.CylinderGeometry(0.56, 0.60, 0.14, 14));
  const barGeo = getSharedGeometry('obs:steam_bar', () => new THREE.BoxGeometry(0.92, 0.05, 0.08));
  const grateGroup = new THREE.Group();
  for (const ox of laneOffsets) {
    const rim = new THREE.Mesh(rimGeo, grateRimMat);
    rim.position.set(ox, 0.05, 0);
    addCartoonOutline(rim, 1.06);
    grateGroup.add(rim);
    for (const bz of [-0.22, 0, 0.22]) {
      const bar = new THREE.Mesh(barGeo, ironMat);
      bar.position.set(ox, 0.12, bz);
      grateGroup.add(bar);
    }
  }
  group.add(grateGroup);

  // Bright white cartoon pressurized steam geyser plumes (shown during 'spraying')
  const steamJets: THREE.Object3D[] = [];
  const plumeMat = getSharedBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
  });
  const coneGeo = getSharedGeometry('obs:steam_cone', () => new THREE.ConeGeometry(0.46, 0.90, 10));
  const puffGeo = getSharedGeometry('obs:steam_puff', () => new THREE.DodecahedronGeometry(0.32, 0));
  for (const ox of laneOffsets) {
    const jg = new THREE.Group();
    jg.position.set(ox, 0.12, 0);
    const plume = new THREE.Mesh(coneGeo, plumeMat);
    plume.rotation.x = Math.PI;
    plume.position.y = 0.44;
    plume.renderOrder = 5;
    jg.add(plume);
    for (const [px, py, pz, ps] of [
      [-0.22, 0.62, 0.08, 0.85],
      [0.24, 0.56, -0.06, 0.82],
      [0, 0.72, 0, 1.0],
    ] as [number, number, number, number][]) {
      const puff = new THREE.Mesh(puffGeo, plumeMat);
      puff.position.set(px, py, pz);
      puff.scale.setScalar(ps);
      puff.renderOrder = 6;
      jg.add(puff);
    }
    jg.visible = false;
    group.add(jg);
    steamJets.push(jg);
  }

  // Two staggered expanding bright white steam rings (per-ring mats disposed on segment cleanup)
  const sprinklerRings: THREE.Mesh[] = [];
  const ringGeo = getSharedGeometry('obs:steam_ring', () => new THREE.TorusGeometry(0.92, 0.095, 8, 24));
  for (let i = 0; i < 2; i++) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: i === 0 ? 0xf8fafc : 0xfef08a,
      transparent: true,
      opacity: 0.90,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.30;
    ring.visible = false;
    ring.renderOrder = 4;
    group.add(ring);
    sprinklerRings.push(ring);
  }

  return {
    id: nextObstacleId++,
    kind: 'steamvent',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.46,
    halfDepth: 0.48,
    minY: 0,
    maxY: 0.42,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: false,
    hit: false,
    sprinklerState: 'idle',
    sprinklerTimer: 0,
    sprinklerHead: grateGroup,
    sprinklerWarningRing: warningRing,
    sprinklerRings,
    sprinklerMaxHalfWidth: maxHalfWidth,
    sprinklerJets: steamJets,
    sprinklerSprayAccum: 0,
  };
}

// ============================================================================
// Stage 4: Snowy Alps ('alps') — 11 Unique Alpine Obstacles (100% shared cache)
// ============================================================================

export function createSnowmanObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const snowMat = getToonMaterial(0xf8fbff);
  const scarfMat = getToonMaterial(0xe63946);
  const carrotMat = getToonMaterial(0xff7a18);
  const coalMat = getToonMaterial(0x1f2433);
  const hatMat = getToonMaterial(0x2a2f42);
  const brimMat = getToonMaterial(0xd62828);

  // Cute chubby cartoon snowman low enough for clean jumping (maxY = 1.00)
  const bottom = new THREE.Mesh(
    getSharedGeometry('obs:alps_snow_bot', () => new THREE.SphereGeometry(0.46, 12, 10)),
    snowMat
  );
  bottom.position.set(0, 0.34, 0);
  bottom.scale.set(1.06, 0.80, 1.0);
  bottom.castShadow = true;
  addCartoonOutline(bottom, 1.07);
  group.add(bottom);

  const scarf = new THREE.Mesh(
    getSharedGeometry('obs:alps_snow_scarf', () => new THREE.TorusGeometry(0.30, 0.08, 8, 16)),
    scarfMat
  );
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0, 0.62, 0);
  addCartoonOutline(scarf, 1.08);
  group.add(scarf);

  const scarfTail = new THREE.Mesh(
    getSharedGeometry('obs:alps_snow_tail', () => new THREE.BoxGeometry(0.14, 0.28, 0.08)),
    scarfMat
  );
  scarfTail.position.set(0.24, 0.50, 0.22);
  scarfTail.rotation.z = 0.28;
  addCartoonOutline(scarfTail, 1.09);
  group.add(scarfTail);

  const head = new THREE.Mesh(
    getSharedGeometry('obs:alps_snow_head', () => new THREE.SphereGeometry(0.28, 12, 10)),
    snowMat
  );
  head.position.set(0, 0.78, 0);
  head.castShadow = true;
  addCartoonOutline(head, 1.08);
  group.add(head);

  const nose = new THREE.Mesh(
    getSharedGeometry('obs:alps_snow_nose', () => new THREE.ConeGeometry(0.06, 0.28, 8)),
    carrotMat
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.78, 0.32);
  addCartoonOutline(nose, 1.1);
  group.add(nose);

  const eyeGeo = getSharedGeometry('obs:alps_snow_eye', () => new THREE.SphereGeometry(0.04, 8, 6));
  for (const sx of [-0.10, 0.10]) {
    const eye = new THREE.Mesh(eyeGeo, coalMat);
    eye.position.set(sx, 0.85, 0.24);
    group.add(eye);
  }

  // Jaunty tilted mini-beanie
  const hatBand = new THREE.Mesh(
    getSharedGeometry('obs:alps_snow_band', () => new THREE.CylinderGeometry(0.20, 0.23, 0.10, 10)),
    brimMat
  );
  hatBand.position.set(0.04, 1.00, 0);
  hatBand.rotation.z = -0.18;
  addCartoonOutline(hatBand, 1.08);
  group.add(hatBand);

  const hatTop = new THREE.Mesh(
    getSharedGeometry('obs:alps_snow_hat', () => new THREE.CylinderGeometry(0.16, 0.19, 0.18, 10)),
    hatMat
  );
  hatTop.position.set(0.07, 1.11, 0);
  hatTop.rotation.z = -0.18;
  addCartoonOutline(hatTop, 1.08);
  group.add(hatTop);

  return {
    id: nextObstacleId++,
    kind: 'snowman',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.52,
    halfDepth: 0.46,
    minY: 0,
    maxY: 1.00,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createSkiRackObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.48 : 1.56;
  const woodMat = getToonMaterial(0x9a5c2c);
  const redSkiMat = getToonMaterial(0xe63946);
  const yellowSkiMat = getToonMaterial(0xfacc15);
  const tealSkiMat = getToonMaterial(0x0ea5e9);
  const skiMats = [redSkiMat, yellowSkiMat, tealSkiMat];

  const legGeo = getSharedGeometry('obs:alps_rack_leg', () => new THREE.BoxGeometry(0.15, 0.88, 0.15));
  for (const side of [-1, 1]) {
    const legF = new THREE.Mesh(legGeo, woodMat);
    legF.position.set(side * (width / 2 - 0.12), 0.44, 0.18);
    legF.rotation.x = -0.18;
    legF.castShadow = true;
    addCartoonOutline(legF, 1.08);
    group.add(legF);

    const legB = new THREE.Mesh(legGeo, woodMat);
    legB.position.set(side * (width / 2 - 0.12), 0.44, -0.18);
    legB.rotation.x = 0.18;
    legB.castShadow = true;
    addCartoonOutline(legB, 1.08);
    group.add(legB);
  }

  const bar = new THREE.Mesh(
    getSharedGeometry(`obs:alps_rack_bar_${spanLanes}`, () => new THREE.BoxGeometry(width, 0.18, 0.22)),
    woodMat
  );
  bar.position.set(0, 0.78, 0);
  bar.castShadow = true;
  addCartoonOutline(bar, 1.05);
  group.add(bar);

  // Horizontal crossed bright skis resting on the low wooden rack
  const skiGeo = getSharedGeometry(
    `obs:alps_rack_ski_${spanLanes}`,
    () => new THREE.BoxGeometry(width + 0.14, 0.08, 0.16)
  );
  const skiOffsets: [number, number, number][] = [
    [0.54, 0.22, 0.06],
    [0.34, 0.26, -0.05],
    [0.86, 0.12, 0.0],
  ];
  skiOffsets.forEach(([sy, sz, rz], idx) => {
    const ski = new THREE.Mesh(skiGeo, skiMats[idx % skiMats.length]);
    ski.position.set(0, sy, sz);
    ski.rotation.z = rz;
    ski.castShadow = true;
    addCartoonOutline(ski, 1.05);
    group.add(ski);
  });

  return {
    id: nextObstacleId++,
    kind: 'skirack',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.06,
    halfDepth: 0.36,
    minY: 0,
    maxY: 0.96,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createIceBlockObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const iceMat = getToonMaterial(0x7dd3fc);
  const deepIceMat = getToonMaterial(0x38bdf8);
  const snowCapMat = getToonMaterial(0xf0f9ff);

  const main = new THREE.Mesh(
    getSharedGeometry('obs:alps_ice_main', () => new THREE.BoxGeometry(1.18, 0.80, 0.92)),
    iceMat
  );
  main.position.set(0, 0.40, 0);
  main.castShadow = true;
  addCartoonOutline(main, 1.06);
  group.add(main);

  // Faceted crystal bevel chunks
  const chipGeo = getSharedGeometry('obs:alps_ice_chip', () => new THREE.DodecahedronGeometry(0.32, 0));
  for (const [cx, cy, cz, sx, sy, sz] of [
    [-0.44, 0.28, 0.24, 1.0, 0.85, 0.8],
    [0.42, 0.34, -0.18, 0.95, 1.05, 0.85],
    [0.08, 0.72, 0.05, 1.35, 0.42, 1.15],
  ] as [number, number, number, number, number, number][]) {
    const chip = new THREE.Mesh(chipGeo, cy > 0.6 ? snowCapMat : deepIceMat);
    chip.position.set(cx, cy, cz);
    chip.scale.set(sx, sy, sz);
    addCartoonOutline(chip, 1.06);
    group.add(chip);
  }

  // Sparkling top ice sheen
  const cap = new THREE.Mesh(
    getSharedGeometry('obs:alps_ice_cap', () => new THREE.BoxGeometry(1.22, 0.14, 0.96)),
    snowCapMat
  );
  cap.position.set(0, 0.84, 0);
  addCartoonOutline(cap, 1.05);
  group.add(cap);

  return {
    id: nextObstacleId++,
    kind: 'iceblock',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.64,
    halfDepth: 0.48,
    minY: 0,
    maxY: 0.95,
    severity: 'stumble',
    action: 'jump',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createSkiLiftArchObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 2
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.75 : 1.98;
  const timberMat = getToonMaterial(0x7c4a21);
  const redChairMat = getToonMaterial(0xe63946);
  const steelMat = getToonMaterial(0x334155);
  const snowMat = getToonMaterial(0xf0f9ff);
  const goldMat = getToonMaterial(0xfacc15);

  const postGeo = getSharedGeometry('obs:alps_lift_post', () => new THREE.BoxGeometry(0.24, 2.38, 0.24));
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, timberMat);
    post.position.set(side * (width / 2), 1.19, 0);
    post.castShadow = true;
    addCartoonOutline(post, 1.06);
    group.add(post);
  }

  // Heavy overhead steel crossbar with hanging low red ski-lift bar (clear slide-under gap y=0..0.75)
  const cross = new THREE.Mesh(
    getSharedGeometry(`obs:alps_lift_cross_${spanLanes}`, () => new THREE.BoxGeometry(width + 0.36, 0.28, 0.34)),
    steelMat
  );
  cross.position.set(0, 2.24, 0);
  cross.castShadow = true;
  addCartoonOutline(cross, 1.05);
  group.add(cross);

  const snowTop = new THREE.Mesh(
    getSharedGeometry(`obs:alps_lift_snow_${spanLanes}`, () => new THREE.BoxGeometry(width + 0.38, 0.12, 0.36)),
    snowMat
  );
  snowTop.position.set(0, 2.42, 0);
  group.add(snowTop);

  // Hanging red ski-lift seat benches hanging cleanly from y=0.80..2.18
  const chairCount = spanLanes === 2 ? 2 : 1;
  const hangerGeo = getSharedGeometry('obs:alps_lift_hanger', () => new THREE.BoxGeometry(0.10, 0.68, 0.10));
  const seatBackGeo = getSharedGeometry('obs:alps_lift_back', () => new THREE.BoxGeometry(1.18, 0.88, 0.22));
  const seatBaseGeo = getSharedGeometry('obs:alps_lift_seat', () => new THREE.BoxGeometry(1.18, 0.18, 0.56));
  const barGeo = getSharedGeometry('obs:alps_lift_bar', () => new THREE.BoxGeometry(1.24, 0.11, 0.11));

  for (let i = 0; i < chairCount; i++) {
    const cx = chairCount === 2 ? (i === 0 ? -width * 0.25 : width * 0.25) : 0;
    const hanger = new THREE.Mesh(hangerGeo, steelMat);
    hanger.position.set(cx, 1.92, 0);
    group.add(hanger);

    const back = new THREE.Mesh(seatBackGeo, redChairMat);
    back.position.set(cx, 1.38, -0.08);
    back.castShadow = true;
    addCartoonOutline(back, 1.06);
    group.add(back);

    const seat = new THREE.Mesh(seatBaseGeo, redChairMat);
    seat.position.set(cx, 0.90, 0.14);
    seat.castShadow = true;
    addCartoonOutline(seat, 1.06);
    group.add(seat);

    const safety = new THREE.Mesh(barGeo, goldMat);
    safety.position.set(cx, 1.08, 0.36);
    addCartoonOutline(safety, 1.07);
    group.add(safety);
  }

  return {
    id: nextObstacleId++,
    kind: 'skilift_arch',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.14,
    halfDepth: 0.42,
    minY: 0.75,
    maxY: 2.48,
    severity: 'stumble',
    action: 'slide',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createSlalomBannerObstacle(
  s: number,
  lane: number,
  centerX: number,
  spanLanes: 1 | 2 = 1
): ObstacleInstance {
  const group = new THREE.Group();
  const width = spanLanes === 2 ? LANE_WIDTH + 1.72 : 1.94;
  const redPoleMat = getToonMaterial(0xe63946);
  const bluePoleMat = getToonMaterial(0x1d4ed8);
  const bannerRedMat = getToonMaterial(0xef4444);
  const bannerGoldMat = getToonMaterial(0xfacc15);
  const bannerWhiteMat = getToonMaterial(0xf8fbff);

  const postGeo = getSharedGeometry('obs:alps_slalom_post', () => new THREE.CylinderGeometry(0.08, 0.10, 2.38, 8));
  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(postGeo, side < 0 ? redPoleMat : bluePoleMat);
    pole.position.set(side * (width / 2), 1.19, 0);
    pole.castShadow = true;
    addCartoonOutline(pole, 1.08);
    group.add(pole);
  }

  // Hanging low striped alpine slalom banner spanning y=0.78..2.32
  const stripeCount = spanLanes === 2 ? 6 : 4;
  const stripeW = (width - 0.10) / stripeCount;
  const stripeGeo = getSharedGeometry(
    `obs:alps_slalom_stripe_${spanLanes}`,
    () => new THREE.BoxGeometry(stripeW, 1.12, 0.12)
  );
  for (let i = 0; i < stripeCount; i++) {
    const sx = -width / 2 + 0.05 + (i + 0.5) * stripeW;
    const mat = i % 3 === 0 ? bannerRedMat : i % 3 === 1 ? bannerWhiteMat : bannerGoldMat;
    const panel = new THREE.Mesh(stripeGeo, mat);
    panel.position.set(sx, 1.56, 0);
    panel.castShadow = true;
    addCartoonOutline(panel, 1.04);
    group.add(panel);
  }

  const bottomTrim = new THREE.Mesh(
    getSharedGeometry(`obs:alps_slalom_trim_${spanLanes}`, () => new THREE.BoxGeometry(width + 0.12, 0.18, 0.16)),
    redPoleMat
  );
  bottomTrim.position.set(0, 0.90, 0);
  addCartoonOutline(bottomTrim, 1.06);
  group.add(bottomTrim);

  const topBar = new THREE.Mesh(
    getSharedGeometry(`obs:alps_slalom_top_${spanLanes}`, () => new THREE.BoxGeometry(width + 0.24, 0.18, 0.18)),
    bluePoleMat
  );
  topBar.position.set(0, 2.22, 0);
  addCartoonOutline(topBar, 1.06);
  group.add(topBar);

  return {
    id: nextObstacleId++,
    kind: 'slalom_banner',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: width / 2 - 0.14,
    halfDepth: 0.34,
    minY: 0.75,
    maxY: 2.45,
    severity: 'stumble',
    action: 'slide',
    speed: 0,
    activated: true,
    hit: false,
  };
}

export function createIglooObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const snowMat = getToonMaterial(0xf0f9ff);
  const iceBandMat = getToonMaterial(0xbae6fd);
  const darkEntryMat = getToonMaterial(0x162238);

  // Chunky cartoon dome igloo blocking the lane (hard blocker)
  const dome = new THREE.Mesh(
    getSharedGeometry('obs:alps_igloo_dome', () => new THREE.SphereGeometry(0.92, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    snowMat
  );
  dome.position.set(0, 0.0, -0.06);
  dome.scale.set(0.96, 2.15, 0.94);
  dome.castShadow = true;
  dome.receiveShadow = true;
  addCartoonOutline(dome, 1.045);
  group.add(dome);

  // Decorative blue ice block band wrapping base
  const band = new THREE.Mesh(
    getSharedGeometry('obs:alps_igloo_band', () => new THREE.TorusGeometry(0.84, 0.12, 8, 18)),
    iceBandMat
  );
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 0.48, -0.06);
  addCartoonOutline(band, 1.06);
  group.add(band);

  // Protruding arched tunnel doorway facing Totoro (+Z)
  const arch = new THREE.Mesh(
    getSharedGeometry('obs:alps_igloo_arch', () => new THREE.CylinderGeometry(0.46, 0.46, 0.56, 12, 1, false, 0, Math.PI)),
    iceBandMat
  );
  arch.rotation.z = -Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0.36, 0.62);
  addCartoonOutline(arch, 1.06);
  group.add(arch);

  const hole = new THREE.Mesh(
    getSharedGeometry('obs:alps_igloo_hole', () => new THREE.CircleGeometry(0.36, 12, 0, Math.PI)),
    darkEntryMat
  );
  hole.position.set(0, 0.24, 0.92);
  group.add(hole);

  return {
    id: nextObstacleId++,
    kind: 'igloo',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.72,
    minY: 0,
    maxY: 2.38,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createLogPileObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const barkMat = getToonMaterial(0x6b3f1d);
  const barkDarkMat = getToonMaterial(0x523015);
  const endGrainMat = getToonMaterial(0xe9c496);
  const snowMat = getToonMaterial(0xf0f9ff);

  const logGeo = getSharedGeometry('obs:alps_log_cyl', () => new THREE.CylinderGeometry(0.28, 0.28, 1.38, 10));
  const capGeo = getSharedGeometry('obs:alps_log_cap', () => new THREE.CircleGeometry(0.24, 10));

  const positions: [number, number][] = [
    [-0.50, 0.28],
    [0.0, 0.28],
    [0.50, 0.28],
    [-0.25, 0.76],
    [0.25, 0.76],
    [-0.44, 1.24],
    [0.0, 1.24],
    [0.44, 1.24],
    [-0.22, 1.72],
    [0.22, 1.72],
    [0.0, 2.08],
  ];
  positions.forEach(([lx, ly], idx) => {
    const log = new THREE.Mesh(logGeo, idx % 2 === 0 ? barkMat : barkDarkMat);
    log.rotation.x = Math.PI / 2;
    log.position.set(lx, ly, 0);
    log.castShadow = true;
    addCartoonOutline(log, 1.05);
    group.add(log);

    const cap = new THREE.Mesh(capGeo, endGrainMat);
    cap.position.set(lx, ly, 0.70);
    group.add(cap);
  });

  // Snowy blanket perched on the stacked firewood
  const snowTop = new THREE.Mesh(
    getSharedGeometry('obs:alps_log_snow', () => new THREE.BoxGeometry(1.18, 0.16, 1.30)),
    snowMat
  );
  snowTop.position.set(0, 2.28, 0);
  addCartoonOutline(snowTop, 1.05);
  group.add(snowTop);

  return {
    id: nextObstacleId++,
    kind: 'logpile',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.76,
    halfDepth: 0.70,
    minY: 0,
    maxY: 2.36,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createCocoaBarrelsObstacle(
  s: number,
  lane: number,
  centerX: number
): ObstacleInstance {
  const group = new THREE.Group();
  const barrelMat = getToonMaterial(0x8d5524);
  const hoopMat = getToonMaterial(0x334155);
  const cocoaMat = getToonMaterial(0x4b2814);
  const whipMat = getToonMaterial(0xfffbeb);
  const mugRedMat = getToonMaterial(0xe63946);

  const barrelGeo = getSharedGeometry('obs:alps_barrel_body', () => new THREE.CylinderGeometry(0.42, 0.38, 1.06, 12));
  const hoopGeo = getSharedGeometry('obs:alps_barrel_hoop', () => new THREE.TorusGeometry(0.42, 0.04, 6, 14));
  const positions: [number, number, number][] = [
    [-0.42, 0.53, 0.12],
    [0.42, 0.53, -0.10],
    [0.0, 1.54, 0.02],
  ];
  positions.forEach(([bx, by, bz]) => {
    const b = new THREE.Mesh(barrelGeo, barrelMat);
    b.position.set(bx, by, bz);
    b.castShadow = true;
    addCartoonOutline(b, 1.06);
    group.add(b);

    for (const hy of [-0.30, 0.30]) {
      const hoop = new THREE.Mesh(hoopGeo, hoopMat);
      hoop.rotation.x = Math.PI / 2;
      hoop.position.set(bx, by + hy, bz);
      group.add(hoop);
    }
  });

  // Giant cartoon hot-cocoa foam puff & red scarf ring perched on top barrel
  const lid = new THREE.Mesh(
    getSharedGeometry('obs:alps_cocoa_top', () => new THREE.CylinderGeometry(0.36, 0.36, 0.10, 12)),
    cocoaMat
  );
  lid.position.set(0, 2.08, 0.02);
  group.add(lid);

  const whip = new THREE.Mesh(
    getSharedGeometry('obs:alps_cocoa_whip', () => new THREE.SphereGeometry(0.28, 10, 8)),
    whipMat
  );
  whip.position.set(0, 2.20, 0.02);
  whip.scale.set(1.15, 0.72, 1.15);
  addCartoonOutline(whip, 1.07);
  group.add(whip);

  const band = new THREE.Mesh(
    getSharedGeometry('obs:alps_cocoa_band', () => new THREE.TorusGeometry(0.41, 0.06, 8, 16)),
    mugRedMat
  );
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 1.56, 0.02);
  group.add(band);

  return {
    id: nextObstacleId++,
    kind: 'cocoabarrels',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.66,
    minY: 0,
    maxY: 2.36,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: false,
    hit: false,
  };
}

export function createPenguinObstacle(
  s: number,
  lane: number,
  centerX: number,
  speedOverride?: number
): ObstacleInstance {
  const group = new THREE.Group();
  const blackMat = getToonMaterial(0x181c28);
  const bellyMat = getToonMaterial(0xf8fbff);
  const orangeMat = getToonMaterial(0xff7a18);
  const scarfMat = getToonMaterial(0xe63946);
  const glowMat = getSharedBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  // Glowing cyan icy warning halo under the belly-sliding penguin
  const penguinGlow = new THREE.Mesh(
    getSharedGeometry('obs:alps_peng_glow', () => new THREE.RingGeometry(0.50, 0.72, 20)),
    glowMat
  );
  penguinGlow.rotation.x = -Math.PI / 2;
  penguinGlow.position.y = 0.04;
  group.add(penguinGlow);

  const penguinVisual = new THREE.Group();
  // Chubby sleek cartoon penguin sliding headfirst on its belly toward Totoro (+Z)
  const body = new THREE.Mesh(
    getSharedGeometry('obs:alps_peng_body', () => new THREE.SphereGeometry(0.38, 12, 10)),
    blackMat
  );
  body.scale.set(0.95, 0.74, 1.55);
  body.position.set(0, 0.30, 0);
  body.castShadow = true;
  addCartoonOutline(body, 1.07);
  penguinVisual.add(body);

  const belly = new THREE.Mesh(
    getSharedGeometry('obs:alps_peng_belly', () => new THREE.SphereGeometry(0.30, 10, 8)),
    bellyMat
  );
  belly.scale.set(0.90, 0.56, 1.38);
  belly.position.set(0, 0.21, 0.04);
  penguinVisual.add(belly);

  // Cute upturned penguin head facing +Z
  const head = new THREE.Mesh(
    getSharedGeometry('obs:alps_peng_head', () => new THREE.SphereGeometry(0.25, 12, 10)),
    blackMat
  );
  head.position.set(0, 0.48, 0.50);
  head.castShadow = true;
  addCartoonOutline(head, 1.08);
  penguinVisual.add(head);

  const facePatch = new THREE.Mesh(
    getSharedGeometry('obs:alps_peng_face', () => new THREE.SphereGeometry(0.18, 10, 8)),
    bellyMat
  );
  facePatch.position.set(0, 0.48, 0.61);
  penguinVisual.add(facePatch);

  const eyeGeo = getSharedGeometry('obs:alps_peng_eye', () => new THREE.SphereGeometry(0.036, 8, 6));
  for (const sx of [-0.08, 0.08]) {
    const eye = new THREE.Mesh(eyeGeo, blackMat);
    eye.position.set(sx, 0.54, 0.74);
    penguinVisual.add(eye);
  }

  const beak = new THREE.Mesh(
    getSharedGeometry('obs:alps_peng_beak', () => new THREE.ConeGeometry(0.085, 0.22, 8)),
    orangeMat
  );
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.46, 0.80);
  addCartoonOutline(beak, 1.1);
  penguinVisual.add(beak);

  const scarf = new THREE.Mesh(
    getSharedGeometry('obs:alps_peng_scarf', () => new THREE.TorusGeometry(0.22, 0.06, 6, 12)),
    scarfMat
  );
  scarf.position.set(0, 0.38, 0.36);
  scarf.rotation.x = Math.PI * 0.42;
  penguinVisual.add(scarf);

  // Flapping left & right flippers
  const flipperGeo = getSharedGeometry('obs:alps_peng_flip', () => new THREE.BoxGeometry(0.46, 0.08, 0.24));
  const penguinLeftFlipper = new THREE.Mesh(flipperGeo, blackMat);
  penguinLeftFlipper.position.set(-0.44, 0.32, 0.14);
  addCartoonOutline(penguinLeftFlipper, 1.09);
  penguinVisual.add(penguinLeftFlipper);

  const penguinRightFlipper = new THREE.Mesh(flipperGeo, blackMat);
  penguinRightFlipper.position.set(0.44, 0.32, 0.14);
  addCartoonOutline(penguinRightFlipper, 1.09);
  penguinVisual.add(penguinRightFlipper);

  // Cute orange feet trailing behind (-Z)
  const footGeo = getSharedGeometry('obs:alps_peng_foot', () => new THREE.BoxGeometry(0.18, 0.08, 0.26));
  for (const fx of [-0.18, 0.18]) {
    const foot = new THREE.Mesh(footGeo, orangeMat);
    foot.position.set(fx, 0.20, -0.58);
    addCartoonOutline(foot, 1.1);
    penguinVisual.add(foot);
  }

  group.add(penguinVisual);

  return {
    id: nextObstacleId++,
    kind: 'penguin',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.56,
    halfDepth: 0.66,
    minY: 0,
    maxY: 0.72,
    severity: 'stumble',
    action: 'jump',
    speed: speedOverride ?? ONCOMING_BASE_SPEEDS.penguin,
    activated: true,
    hit: false,
    penguinVisual,
    penguinLeftFlipper,
    penguinRightFlipper,
    penguinGlow,
    penguinDustTimer: 0,
  };
}

export function createSnowballObstacle(
  s: number,
  lane: number,
  centerX: number,
  speedOverride?: number
): ObstacleInstance {
  const group = new THREE.Group();
  const snowMat = getToonMaterial(0xf0f9ff);
  const frostPatchMat = getToonMaterial(0xbae6fd);
  const twigMat = getToonMaterial(0x6b3f1d);
  const glowMat = getSharedBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  // High-contrast warning ground halo so oncoming snowball reads far down the ski road
  const snowballGlow = new THREE.Mesh(
    getSharedGeometry('obs:alps_sball_glow', () => new THREE.RingGeometry(0.76, 1.02, 22)),
    glowMat
  );
  snowballGlow.rotation.x = -Math.PI / 2;
  snowballGlow.position.y = 0.04;
  group.add(snowballGlow);

  const snowballVisual = new THREE.Group();
  snowballVisual.position.set(0, 0.92, 0);

  const sphere = new THREE.Mesh(
    getSharedGeometry('obs:alps_sball_main', () => new THREE.DodecahedronGeometry(0.90, 1)),
    snowMat
  );
  sphere.castShadow = true;
  addCartoonOutline(sphere, 1.055);
  snowballVisual.add(sphere);

  // Frost patches & tiny trapped cartoon pine twigs so tumbling rotation is super readable
  const patchGeo = getSharedGeometry('obs:alps_sball_patch', () => new THREE.DodecahedronGeometry(0.28, 0));
  for (const [px, py, pz] of [
    [0.52, 0.42, 0.46],
    [-0.50, -0.35, 0.50],
    [0.10, -0.58, -0.54],
    [-0.36, 0.56, -0.44],
  ] as [number, number, number][]) {
    const patch = new THREE.Mesh(patchGeo, frostPatchMat);
    patch.position.set(px, py, pz);
    snowballVisual.add(patch);
  }

  const twigGeo = getSharedGeometry('obs:alps_sball_twig', () => new THREE.BoxGeometry(0.08, 0.48, 0.08));
  for (const [tx, ty, tz, rz] of [
    [0.72, 0.16, 0.28, 0.72],
    [-0.68, -0.22, -0.30, -0.66],
  ] as [number, number, number, number][]) {
    const twig = new THREE.Mesh(twigGeo, twigMat);
    twig.position.set(tx, ty, tz);
    twig.rotation.z = rz;
    addCartoonOutline(twig, 1.12);
    snowballVisual.add(twig);
  }

  group.add(snowballVisual);

  return {
    id: nextObstacleId++,
    kind: 'snowball',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.78,
    halfDepth: 0.78,
    minY: 0,
    maxY: 1.88,
    severity: 'hard',
    action: 'dodge',
    speed: speedOverride ?? ONCOMING_BASE_SPEEDS.snowball,
    activated: true,
    hit: false,
    snowballVisual,
    snowballGlow,
    snowballDustTimer: 0,
  };
}

export function createFallingIcicleObstacle(
  s: number,
  lane: number,
  centerX: number,
  playAudio = true
): ObstacleInstance {
  const group = new THREE.Group();

  // Growing ground shadow telegraphing the falling giant icicle
  const shadow = new THREE.Mesh(
    getSharedGeometry('obs:alps_ici_shadow', () => new THREE.CircleGeometry(0.84, 20)),
    getSharedBasicMaterial({
      color: 0x0f2540,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.036;
  shadow.scale.setScalar(0.25);
  group.add(shadow);

  // Looney Tunes danger target reticle on the icy ski road
  const warningRing = new THREE.Mesh(
    getSharedGeometry('obs:alps_ici_target', () => new THREE.PlaneGeometry(1.92, 1.92)),
    getSharedBasicMaterial({
      map: createAnvilTargetTexture(),
      transparent: true,
      depthWrite: false,
    })
  );
  warningRing.rotation.x = -Math.PI / 2;
  warningRing.position.y = 0.048;
  warningRing.renderOrder = 3;
  group.add(warningRing);

  // Giant razor-sharp cartoon crystal icicle spear dropping from the alpine sky
  const icicleVisual = new THREE.Group();
  const iceMainMat = getToonMaterial(0x38bdf8);
  const iceTipMat = getToonMaterial(0xbae6fd);
  const frostBaseMat = getToonMaterial(0xf0f9ff);

  const mainSpike = new THREE.Mesh(
    getSharedGeometry('obs:alps_ici_spike', () => new THREE.ConeGeometry(0.58, 2.35, 7)),
    iceMainMat
  );
  mainSpike.rotation.x = Math.PI;
  mainSpike.position.y = 1.24;
  mainSpike.castShadow = true;
  addCartoonOutline(mainSpike, 1.055);
  icicleVisual.add(mainSpike);

  const innerShard = new THREE.Mesh(
    getSharedGeometry('obs:alps_ici_shard', () => new THREE.ConeGeometry(0.26, 1.50, 6)),
    iceTipMat
  );
  innerShard.rotation.x = Math.PI;
  innerShard.position.set(0.30, 1.54, 0.20);
  innerShard.rotation.z = -0.14;
  addCartoonOutline(innerShard, 1.07);
  icicleVisual.add(innerShard);

  const capSnow = new THREE.Mesh(
    getSharedGeometry('obs:alps_ici_cap', () => new THREE.DodecahedronGeometry(0.56, 0)),
    frostBaseMat
  );
  capSnow.position.y = 2.32;
  capSnow.scale.set(1.12, 0.44, 1.12);
  addCartoonOutline(capSnow, 1.06);
  icicleVisual.add(capSnow);

  icicleVisual.position.set(0, 22, 0);
  icicleVisual.visible = false;
  group.add(icicleVisual);

  return {
    id: nextObstacleId++,
    kind: 'icicle',
    mesh: group,
    s,
    lane,
    centerX,
    halfWidth: 0.72,
    halfDepth: 0.68,
    minY: 10,
    maxY: 12,
    severity: 'hard',
    action: 'dodge',
    speed: 0,
    activated: false,
    hit: false,
    anvilState: 'idle',
    anvilTimer: 0,
    anvilY: 22,
    anvilBounce: 0,
    anvilVisual: icicleVisual,
    anvilWarningRing: warningRing,
    anvilShadow: shadow,
    anvilPlayAudio: playAudio,
  };
}



