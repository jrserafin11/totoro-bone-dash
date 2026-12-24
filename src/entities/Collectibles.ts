import * as THREE from 'three';
import {
  addCartoonOutline,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonMaterial,
} from '../rendering/ToonMaterials';

export function createBoneMesh(): THREE.Group {
  const group = new THREE.Group();
  const boneMat = getToonMaterial(0xfff3d1, { emissive: 0xffdfa0, emissiveIntensity: 0.15 });

  const shaftGeo = getSharedGeometry('col:bone_shaft', () => new THREE.CylinderGeometry(0.11, 0.11, 0.68, 10));
  const shaft = new THREE.Mesh(shaftGeo, boneMat);
  shaft.rotation.z = Math.PI / 2;
  shaft.castShadow = true;
  addCartoonOutline(shaft, 1.14);
  group.add(shaft);

  const knobGeo = getSharedGeometry('col:bone_knob', () => new THREE.SphereGeometry(0.145, 10, 10));
  const offsets: [number, number][] = [
    [-0.36, 0.11],
    [-0.36, -0.11],
    [0.36, 0.11],
    [0.36, -0.11],
  ];
  for (const [x, y] of offsets) {
    const knob = new THREE.Mesh(knobGeo, boneMat);
    knob.position.set(x, y, 0);
    knob.castShadow = true;
    addCartoonOutline(knob, 1.14);
    group.add(knob);
  }

  group.rotation.z = 0.22;
  return group;
}

export function createReadyBone(): { group: THREE.Group; hitSphere: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();

  const boneVisual = createBoneMesh();
  boneVisual.scale.setScalar(1.55);
  boneVisual.position.y = 0.95;
  group.add(boneVisual);

  // Pulsing ground glow ring beneath the ready bone
  const ringGeo = getSharedGeometry('col:ready_ring', () => new THREE.RingGeometry(0.65, 1.05, 28));
  const ringMat = getSharedBasicMaterial({
    color: 0xffd43b,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  group.add(ring);

  // Generous invisible tap/click target sphere
  const hitGeo = getSharedGeometry('col:ready_hit', () => new THREE.SphereGeometry(1.75, 12, 12));
  const hitMat = getSharedBasicMaterial({ visible: false });
  const hitSphere = new THREE.Mesh(hitGeo, hitMat);
  hitSphere.position.y = 0.95;
  hitSphere.userData.isReadyBone = true;
  group.add(hitSphere);

  // Tag visible meshes too for raycast friendliness
  boneVisual.traverse((obj) => {
    obj.userData.isReadyBone = true;
  });

  return { group, hitSphere, ring };
}

export function createChickenMesh(): THREE.Group {
  const group = new THREE.Group();
  const roastMat = getToonMaterial(0xd87a24, { emissive: 0x552200, emissiveIntensity: 0.16 });
  const frillMat = getToonMaterial(0xfff9ee);

  const bodyGeo = getSharedGeometry('col:chicken_body', () => new THREE.SphereGeometry(0.36, 12, 10));
  const body = new THREE.Mesh(bodyGeo, roastMat);
  body.scale.set(1.25, 0.95, 1.0);
  body.castShadow = true;
  addCartoonOutline(body, 1.08);
  group.add(body);

  const legGeo = getSharedGeometry('col:chicken_leg', () => new THREE.CapsuleGeometry(0.11, 0.26, 6, 8));
  const tipGeo = getSharedGeometry('col:chicken_tip', () => new THREE.SphereGeometry(0.1, 8, 8));
  // Two cute drumsticks sticking up with white paper frills
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legGeo, roastMat);
    leg.position.set(0.24, 0.14, side * 0.24);
    leg.rotation.z = -0.68;
    leg.rotation.y = side * 0.35;
    addCartoonOutline(leg, 1.09);
    group.add(leg);

    const tip = new THREE.Mesh(tipGeo, frillMat);
    tip.position.set(0.42, 0.28, side * 0.30);
    addCartoonOutline(tip, 1.1);
    group.add(tip);
  }

  // Coral-orange glow ring
  const aura = new THREE.Mesh(
    getSharedGeometry('col:chicken_aura', () => new THREE.RingGeometry(0.44, 0.58, 20)),
    getSharedBasicMaterial({
      color: 0xff7b54,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = -0.35;
  group.add(aura);

  return group;
}

export function createSalmonMesh(): THREE.Group {
  const group = new THREE.Group();
  const salmonMat = getToonMaterial(0xff6b5b, { emissive: 0x661a14, emissiveIntensity: 0.18 });
  const bellyMat = getToonMaterial(0xffe7dc);
  const finMat = getToonMaterial(0xff8c78);
  const eyeMat = getToonMaterial(0x1e1b2e);
  const whiteMat = getToonMaterial(0xffffff);

  const body = new THREE.Mesh(
    getSharedGeometry('col:salmon_body', () => new THREE.CapsuleGeometry(0.20, 0.62, 8, 12)),
    salmonMat
  );
  body.rotation.z = Math.PI / 2;
  body.scale.set(1.0, 1.0, 0.68);
  body.castShadow = true;
  addCartoonOutline(body, 1.08);
  group.add(body);

  const belly = new THREE.Mesh(
    getSharedGeometry('col:salmon_belly', () => new THREE.CapsuleGeometry(0.14, 0.48, 6, 10)),
    bellyMat
  );
  belly.rotation.z = Math.PI / 2;
  belly.position.set(0, -0.07, 0);
  belly.scale.set(0.95, 0.95, 0.62);
  group.add(belly);

  // Forked cartoon tail fin
  const tail = new THREE.Mesh(
    getSharedGeometry('col:salmon_tail', () => new THREE.ConeGeometry(0.26, 0.32, 4)),
    finMat
  );
  tail.rotation.z = -Math.PI / 2;
  tail.scale.set(1.1, 1.0, 0.28);
  tail.position.set(0.49, 0, 0);
  addCartoonOutline(tail, 1.1);
  group.add(tail);

  // Dorsal fin
  const dorsal = new THREE.Mesh(
    getSharedGeometry('col:salmon_dorsal', () => new THREE.ConeGeometry(0.15, 0.22, 4)),
    finMat
  );
  dorsal.position.set(0.05, 0.24, 0);
  dorsal.rotation.z = -0.35;
  dorsal.scale.set(1.0, 1.0, 0.25);
  addCartoonOutline(dorsal, 1.1);
  group.add(dorsal);

  const eyeWGeo = getSharedGeometry('col:salmon_eye_w', () => new THREE.SphereGeometry(0.06, 8, 8));
  const pupilGeo = getSharedGeometry('col:salmon_pupil', () => new THREE.SphereGeometry(0.035, 6, 6));
  for (const side of [-1, 1]) {
    const eyeW = new THREE.Mesh(eyeWGeo, whiteMat);
    eyeW.position.set(-0.26, 0.06, side * 0.12);
    group.add(eyeW);

    const pupil = new THREE.Mesh(pupilGeo, eyeMat);
    pupil.position.set(-0.27, 0.06, side * 0.16);
    group.add(pupil);
  }

  // Golden 2x sparkle halo
  const aura = new THREE.Mesh(
    getSharedGeometry('col:salmon_aura', () => new THREE.RingGeometry(0.48, 0.64, 20)),
    getSharedBasicMaterial({
      color: 0xffd43b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
    })
  );
  aura.rotation.x = -Math.PI / 2;
  aura.position.y = -0.35;
  group.add(aura);

  return group;
}
