import * as THREE from 'three';
import {
  BONE_PICKUP_RING_DURATION_SEC,
  BONE_PICKUP_RING_END_SCALE,
  BONE_PICKUP_RING_POOL_SIZE,
  BONE_PICKUP_RING_START_SCALE,
} from '../game/config';
import {
  createSnowPawPrintTexture,
  getSharedBasicMaterial,
  getSharedGeometry,
} from '../rendering/ToonMaterials';

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  life: number;
  startScale: number;
  endScale: number;
  gravity: number;
  active: boolean;
}

interface SonicWave {
  group: THREE.Group;
  outerMat: THREE.MeshBasicMaterial;
  innerMat: THREE.MeshBasicMaterial;
  inkMat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  age: number;
  life: number;
  baseY: number;
  active: boolean;
}

interface SnowPawPrint {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  active: boolean;
}

interface PickupRing {
  mesh: THREE.Mesh;
  age: number;
  life: number;
  active: boolean;
}

const PICKUP_RING_FADE_OPACITIES = [0.60, 0.52, 0.44, 0.36, 0.28, 0.20, 0.12, 0.05] as const;

export const SONIC_WAVE_POOL_SIZE = 12;
export const PAW_PRINT_POOL_SIZE = 30;
const PAW_PRINT_BASE_OPACITY = 0.72;
const PAW_PRINT_LIFETIME_SEC = 1.4;

export class ParticleSystem {
  private readonly particles: Particle[] = [];
  private readonly sonicWaves: SonicWave[] = [];
  private readonly pawPrints: SnowPawPrint[] = [];
  private readonly pickupRings: PickupRing[] = [];
  private readonly pickupRingFadeMats: THREE.MeshBasicMaterial[] = [];
  private readonly ownedGeometries: THREE.BufferGeometry[] = [];
  private readonly scene: THREE.Scene;
  private pawPrintCursor = 0;
  private pickupRingCursor = 0;
  private readonly tmpDir = new THREE.Vector3();

  constructor(scene: THREE.Scene, poolSize = 116) {
    this.scene = scene;
    const sphereGeo = new THREE.SphereGeometry(0.18, 6, 6);
    this.ownedGeometries.push(sphereGeo);
    for (let i = 0; i < poolSize; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const mesh = new THREE.Mesh(sphereGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.5,
        startScale: 1,
        endScale: 0.05,
        gravity: 0,
        active: false,
      });
    }

    // Shared geometries across pre-allocated shockwave pool (zero per-cast GPU leaks)
    const outerGeo = new THREE.TorusGeometry(0.95, 0.13, 8, 28);
    const innerGeo = new THREE.TorusGeometry(0.68, 0.085, 8, 24);
    const inkGeo = new THREE.TorusGeometry(0.95, 0.175, 8, 28);
    this.ownedGeometries.push(outerGeo, innerGeo, inkGeo);

    for (let i = 0; i < SONIC_WAVE_POOL_SIZE; i++) {
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0x2dd4bf,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xffd43b,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
      });
      const inkMat = new THREE.MeshBasicMaterial({
        color: 0x18181b,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
      });

      const group = new THREE.Group();
      const inkRing = new THREE.Mesh(inkGeo, inkMat);
      const outerRing = new THREE.Mesh(outerGeo, outerMat);
      const innerRing = new THREE.Mesh(innerGeo, innerMat);
      group.add(inkRing, outerRing, innerRing);
      group.visible = false;
      scene.add(group);

      this.sonicWaves.push({
        group,
        outerMat,
        innerMat,
        inkMat,
        vel: new THREE.Vector3(),
        age: 0,
        life: 0.78,
        baseY: 0.9,
        active: false,
      });
    }

    // Pre-allocated pooled snow paw-print decals (shared geometry + shared cached texture, per-slot fade material)
    const pawGeo = getSharedGeometry('vfx:paw_print', () => {
      const g = new THREE.PlaneGeometry(0.38, 0.44);
      g.rotateX(-Math.PI / 2);
      return g;
    });
    const pawTex = createSnowPawPrintTexture();
    for (let i = 0; i < PAW_PRINT_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: pawTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const mesh = new THREE.Mesh(pawGeo, mat);
      mesh.rotation.order = 'YXZ';
      mesh.visible = false;
      scene.add(mesh);
      this.pawPrints.push({
        mesh,
        mat,
        life: 0,
        maxLife: PAW_PRINT_LIFETIME_SEC,
        active: false,
      });
    }

    // Pre-allocated pooled bone pickup twinkle rings (strictly shared geo + shared fade-ramp mats -> disposedShared = 0)
    const pickupRingGeo = getSharedGeometry(
      'vfx:bone_pickup_ring',
      () => new THREE.RingGeometry(0.74, 1.0, 24)
    );
    for (const opacity of PICKUP_RING_FADE_OPACITIES) {
      this.pickupRingFadeMats.push(
        getSharedBasicMaterial({
          color: 0xffe066,
          side: THREE.DoubleSide,
          transparent: true,
          opacity,
          depthWrite: false,
        })
      );
    }
    for (let i = 0; i < BONE_PICKUP_RING_POOL_SIZE; i++) {
      const mesh = new THREE.Mesh(pickupRingGeo, this.pickupRingFadeMats[0]);
      mesh.visible = false;
      scene.add(mesh);
      this.pickupRings.push({
        mesh,
        age: 0,
        life: BONE_PICKUP_RING_DURATION_SEC,
        active: false,
      });
    }
  }

  public spawnSnowPawPrint(
    pos: THREE.Vector3,
    yaw: number,
    pitch: number,
    side: -1 | 1
  ): void {
    const slot = this.pawPrints[this.pawPrintCursor];
    this.pawPrintCursor = (this.pawPrintCursor + 1) % PAW_PRINT_POOL_SIZE;
    slot.active = true;
    slot.life = PAW_PRINT_LIFETIME_SEC;
    slot.maxLife = PAW_PRINT_LIFETIME_SEC;
    slot.mesh.position.copy(pos);
    slot.mesh.rotation.order = 'YXZ';
    slot.mesh.rotation.set(pitch, yaw + side * 0.08, 0);
    slot.mat.opacity = PAW_PRINT_BASE_OPACITY;
    slot.mesh.visible = true;
  }

  public getPawPrintStats(): { poolSize: number; activeCount: number } {
    let activeCount = 0;
    for (const p of this.pawPrints) {
      if (p.active) activeCount += 1;
    }
    return { poolSize: this.pawPrints.length, activeCount };
  }

  public spawnSonicWave(
    origin: THREE.Vector3,
    forwardDir: THREE.Vector3,
    yaw: number,
    runnerSpeed = 0
  ): void {
    const slot =
      this.sonicWaves.find((w) => !w.active) ??
      this.sonicWaves.reduce((oldest, w) => (w.age > oldest.age ? w : oldest), this.sonicWaves[0]);
    this.tmpDir.copy(forwardDir);
    if (this.tmpDir.lengthSq() < 1e-6) {
      this.tmpDir.set(0, 0, -1);
    } else {
      this.tmpDir.normalize();
    }

    slot.active = true;
    slot.age = 0;
    slot.life = 0.78;
    slot.baseY = Math.max(0.85, origin.y);
    slot.vel.copy(this.tmpDir).multiplyScalar(Math.max(0, runnerSpeed) + 72);
    slot.group.position.set(origin.x, slot.baseY, origin.z);
    slot.group.rotation.set(0, yaw, 0);
    slot.group.scale.set(0.55, 0.55, 1);
    slot.outerMat.opacity = 0.94;
    slot.innerMat.opacity = 0.92;
    slot.inkMat.opacity = 0.88;
    slot.group.visible = true;
  }

  public spawnSonicBlastBurst(pos: THREE.Vector3, isPinata = false): void {
    const palette = isPinata
      ? ([0xffd43b, 0xfff3bf, 0x2dd4bf, 0xa855f7] as const)
      : ([0x2dd4bf, 0xa855f7, 0xffd43b] as const);
    const count = isPinata ? 14 : 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const spd = (isPinata ? 4.4 : 4.0) + Math.random() * 2.8;
      this.spawnOne(
        pos.x,
        pos.y + 0.15,
        pos.z,
        Math.cos(a) * spd,
        (isPinata ? 3.2 : 2.6) + Math.random() * (isPinata ? 3.8 : 3.0),
        Math.sin(a) * spd,
        palette[i % palette.length],
        isPinata ? 0.58 : 0.52,
        isPinata ? 0.95 : 0.88,
        0.08,
        -11
      );
    }
  }

  public spawnBubbleBurst(pos: THREE.Vector3, isPop = false): void {
    const palette = isPop
      ? ([0xfbbf24, 0x38e8ff, 0xf472b6, 0xffffff] as const)
      : ([0x38e8ff, 0xa5f3fc, 0xf472b6, 0xffffff] as const);
    const count = isPop ? 14 : 12;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const spd = (isPop ? 4.2 : 3.4) + Math.random() * 2.4;
      this.spawnOne(
        pos.x + Math.cos(a) * 0.35,
        pos.y + 0.55 + Math.random() * 0.35,
        pos.z + Math.sin(a) * 0.35,
        Math.cos(a) * spd,
        2.4 + Math.random() * (isPop ? 3.2 : 2.6),
        Math.sin(a) * spd,
        palette[i % palette.length],
        isPop ? 0.58 : 0.48,
        isPop ? 0.96 : 0.82,
        0.06,
        -3.2
      );
    }
  }

  public spawnRocketExhaust(pos: THREE.Vector3, backwardDir: THREE.Vector3): void {
    const palette = [0xff6b00, 0xffd43b, 0xff3b30, 0xfff7ed] as const;
    this.tmpDir.copy(backwardDir);
    if (this.tmpDir.lengthSq() < 1e-6) {
      this.tmpDir.set(0, 0, 1);
    } else {
      this.tmpDir.normalize();
    }
    const count = 4;
    for (let i = 0; i < count; i++) {
      const spd = 7.5 + Math.random() * 6.5;
      const spreadX = (Math.random() - 0.5) * 2.2;
      const spreadY = 0.6 + Math.random() * 1.9;
      this.spawnOne(
        pos.x + (Math.random() - 0.5) * 0.24,
        pos.y + (Math.random() - 0.5) * 0.18,
        pos.z + (Math.random() - 0.5) * 0.24,
        this.tmpDir.x * spd + spreadX,
        this.tmpDir.y * spd + spreadY,
        this.tmpDir.z * spd + (Math.random() - 0.5) * 2.2,
        palette[i % palette.length],
        i === 3 ? 0.55 : 0.72 + Math.random() * 0.35,
        i === 3 ? 1.05 : 0.12,
        0.34 + Math.random() * 0.18,
        i === 3 ? 1.8 : -0.6
      );
    }
  }

  public spawnDustPuff(pos: THREE.Vector3, count = 6): void {
    for (let i = 0; i < count; i++) {
      this.spawnOne(
        pos.x + (Math.random() - 0.5) * 0.65,
        pos.y + 0.16 + Math.random() * 0.2,
        pos.z + (Math.random() - 0.5) * 0.65,
        (Math.random() - 0.5) * 3.5,
        1.2 + Math.random() * 2.1,
        (Math.random() - 0.5) * 3.5,
        0xfaf8f0,
        0.38,
        0.95,
        0.05,
        -2.5
      );
    }
  }

  public spawnWindPuff(pos: THREE.Vector3, count = 8): void {
    const palette = [0xffffff, 0xe0f2fe, 0x7dd3fc] as const;
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 2.6 + Math.random() * 2.2;
      this.spawnOne(
        pos.x + Math.cos(a) * 0.42,
        pos.y + 0.35 + (Math.random() - 0.3) * 0.28,
        pos.z + Math.sin(a) * 0.42,
        Math.cos(a) * spd,
        -1.2 - Math.random() * 1.4,
        Math.sin(a) * spd,
        palette[i % palette.length],
        0.48,
        1.05,
        0.06,
        -1.2
      );
    }
  }

  public spawnDirtBurst(pos: THREE.Vector3, count = 10, power = 1): void {
    const palette = [0x6b3e1b, 0x8b5a2b, 0xc68b59, 0xd97706] as const;
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.45;
      const spd = (2.4 + Math.random() * 2.8) * power;
      this.spawnOne(
        pos.x + Math.cos(a) * 0.36,
        pos.y + 0.14 + Math.random() * 0.18,
        pos.z + Math.sin(a) * 0.36,
        Math.cos(a) * spd,
        (2.8 + Math.random() * 3.8) * power,
        Math.sin(a) * spd,
        palette[i % palette.length],
        0.48 + Math.random() * 0.24,
        1.05 + Math.random() * 0.35,
        0.06,
        -16.5
      );
    }
  }

  public spawnBurrowTreasureBurst(pos: THREE.Vector3, isEruption = false): void {
    const dirtPalette = [0x6b3e1b, 0x8b5a2b] as const;
    const goldPalette = [0xffd43b, 0xfbbf24, 0xfff3b0] as const;
    const count = isEruption ? 18 : 10;
    const power = isEruption ? 1.45 : 1.0;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const isGold = i % 2 === 0;
      const spd = (isGold ? 2.6 + Math.random() * 3.0 : 2.2 + Math.random() * 2.5) * power;
      const color = isGold
        ? goldPalette[i % goldPalette.length]
        : dirtPalette[i % dirtPalette.length];
      this.spawnOne(
        pos.x + Math.cos(a) * (isEruption ? 0.46 : 0.34),
        pos.y + 0.16 + Math.random() * 0.22,
        pos.z + Math.sin(a) * (isEruption ? 0.46 : 0.34),
        Math.cos(a) * spd,
        (isGold ? 4.4 + Math.random() * 4.4 : 3.0 + Math.random() * 3.2) * power,
        Math.sin(a) * spd,
        color,
        isEruption ? 0.56 + Math.random() * 0.24 : 0.46 + Math.random() * 0.2,
        isGold ? 1.08 + Math.random() * 0.35 : 0.95 + Math.random() * 0.3,
        isGold ? 0.08 : 0.06,
        isGold ? -13.5 : -16.5
      );
    }
  }

  public spawnWaterSpray(pos: THREE.Vector3): void {
    for (let i = 0; i < 18; i++) {
      this.spawnOne(
        pos.x + (Math.random() - 0.5) * 0.4,
        pos.y + 0.9,
        pos.z + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 7.5,
        6.5 + Math.random() * 6.5,
        (Math.random() - 0.5) * 7.5,
        i % 2 === 0 ? 0x38bdf8 : 0xe0f2fe,
        0.72,
        0.95,
        0.18,
        -22
      );
    }
  }

  public spawnTreatBurst(pos: THREE.Vector3, colorHex: number): void {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      this.spawnOne(
        pos.x,
        pos.y + 0.25,
        pos.z,
        Math.cos(a) * 4.5,
        2.5 + Math.random() * 3.0,
        Math.sin(a) * 4.5,
        colorHex,
        0.42,
        0.78,
        0.05,
        -9
      );
    }
  }

  public spawnCrashStars(pos: THREE.Vector3): void {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      this.spawnOne(
        pos.x,
        pos.y + 0.9,
        pos.z,
        Math.cos(a) * (4.5 + Math.random() * 2.5),
        4.2 + Math.random() * 3.5,
        Math.sin(a) * (4.5 + Math.random() * 2.5),
        i % 2 === 0 ? 0xffd43b : 0xff595e,
        0.58,
        0.95,
        0.1,
        -16
      );
    }
  }

  public spawnGoldenSparkle(pos: THREE.Vector3): void {
    const count = 2;
    for (let i = 0; i < count; i++) {
      this.spawnOne(
        pos.x + (Math.random() - 0.5) * 0.7,
        pos.y + 0.22 + Math.random() * 0.28,
        pos.z + (Math.random() - 0.5) * 0.7,
        (Math.random() - 0.5) * 1.6,
        1.1 + Math.random() * 1.4,
        (Math.random() - 0.5) * 1.6,
        i % 2 === 0 ? 0xffd43b : 0xfff3bf,
        0.44,
        0.62,
        0.04,
        -1.2
      );
    }
  }

  public spawnBonePickupRing(pos: THREE.Vector3): void {
    if (this.pickupRings.length === 0) return;
    let slot = this.pickupRings.find((r) => !r.active);
    if (!slot) {
      slot = this.pickupRings[this.pickupRingCursor];
      this.pickupRingCursor = (this.pickupRingCursor + 1) % this.pickupRings.length;
    }
    slot.active = true;
    slot.age = 0;
    slot.life = BONE_PICKUP_RING_DURATION_SEC;
    slot.mesh.position.set(pos.x, pos.y + 0.14, pos.z);
    slot.mesh.scale.setScalar(BONE_PICKUP_RING_START_SCALE);
    slot.mesh.material = this.pickupRingFadeMats[0];
    slot.mesh.visible = true;
  }

  public getPickupRingStats(): { poolSize: number; activeCount: number } {
    let activeCount = 0;
    for (const r of this.pickupRings) {
      if (r.active) activeCount += 1;
    }
    return { poolSize: this.pickupRings.length, activeCount };
  }

  public spawnBoneGlint(pos: THREE.Vector3): void {
    this.spawnBonePickupRing(pos);
    const palette = [0xffd43b, 0xfff8d6, 0xffd43b, 0xfff8d6] as const;
    const baseAngle = Math.random() * Math.PI * 2;
    const count = 4;
    for (let i = 0; i < count; i++) {
      const a = baseAngle + (i / count) * Math.PI * 2;
      const spd = 1.35 + Math.random() * 0.75;
      this.spawnOne(
        pos.x,
        pos.y + 0.16,
        pos.z,
        Math.cos(a) * spd,
        1.45 + Math.random() * 0.9,
        Math.sin(a) * spd,
        palette[i % palette.length],
        0.20 + Math.random() * 0.04,
        0.28,
        0.03,
        -7.0
      );
    }
  }

  public spawnStageMasterTrail(pos: THREE.Vector3): void {
    this.spawnOne(
      pos.x + (Math.random() - 0.5) * 0.42,
      pos.y + 0.08 + Math.random() * 0.1,
      pos.z + (Math.random() - 0.5) * 0.42,
      (Math.random() - 0.5) * 0.7,
      0.35 + Math.random() * 0.45,
      (Math.random() - 0.5) * 0.7,
      Math.random() < 0.5 ? 0xffd43b : 0xfff3bf,
      0.24,
      0.28,
      0.03,
      -0.8
    );
  }

  public getActiveParticleCount(): number {
    let activeCount = 0;
    for (const p of this.particles) {
      if (p.active) activeCount += 1;
    }
    return activeCount;
  }

  public spawnAnvilImpact(pos: THREE.Vector3): void {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const spd = 4.6 + Math.random() * 2.8;
      this.spawnOne(
        pos.x,
        0.25,
        pos.z,
        Math.cos(a) * spd,
        2.6 + Math.random() * 3.4,
        Math.sin(a) * spd,
        i % 3 === 0 ? 0xffd43b : 0xf4e8c1,
        0.52,
        1.15,
        0.08,
        -12
      );
    }
  }

  public spawnPianoImpact(pos: THREE.Vector3): void {
    const colors = [0xfffdf7, 0x1c1c26, 0xffd43b];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const spd = 4.8 + Math.random() * 3.4;
      this.spawnOne(
        pos.x,
        0.32,
        pos.z,
        Math.cos(a) * spd,
        3.0 + Math.random() * 3.8,
        Math.sin(a) * spd,
        colors[i % colors.length],
        0.58,
        1.18,
        0.09,
        -13
      );
    }
  }

  public spawnIceShatter(pos: THREE.Vector3): void {
    const colors = [0xffffff, 0x7dd3fc, 0x38bdf8, 0xe0f2fe];
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const spd = 4.6 + Math.random() * 3.6;
      this.spawnOne(
        pos.x,
        pos.y + 0.28,
        pos.z,
        Math.cos(a) * spd,
        2.8 + Math.random() * 3.6,
        Math.sin(a) * spd,
        colors[i % colors.length],
        0.54,
        1.1,
        0.08,
        -12
      );
    }
  }

  public spawnIceSparkle(pos: THREE.Vector3, count = 6): void {
    const colors = [0xffffff, 0xbae6fd, 0x38bdf8];
    for (let i = 0; i < count; i++) {
      this.spawnOne(
        pos.x + (Math.random() - 0.5) * 0.75,
        pos.y + 0.16 + Math.random() * 0.26,
        pos.z + (Math.random() - 0.5) * 0.65,
        (Math.random() - 0.5) * 2.4,
        1.2 + Math.random() * 2.1,
        (Math.random() - 0.5) * 2.4,
        colors[i % colors.length],
        0.42,
        0.62,
        0.04,
        -4.5
      );
    }
  }

  public update(dt: number, cameraQuat?: THREE.Quaternion): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }

      p.vel.y += p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      const t = p.age / p.life;
      const scale = p.startScale + (p.endScale - p.startScale) * t;
      p.mesh.scale.setScalar(Math.max(0.01, scale));
    }

    for (const w of this.sonicWaves) {
      if (!w.active) continue;
      w.age += dt;
      if (w.age >= w.life) {
        w.active = false;
        w.group.visible = false;
        continue;
      }

      w.group.position.addScaledVector(w.vel, dt);
      const t = w.age / w.life;
      w.group.position.y = w.baseY + (1.45 - w.baseY) * t;
      w.group.scale.set(0.55 + (4.2 - 0.55) * t, 0.55 + (2.4 - 0.55) * t, 1 + 0.35 * t);
      const fade = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
      w.outerMat.opacity = 0.94 * fade;
      w.innerMat.opacity = 0.92 * fade;
      w.inkMat.opacity = 0.88 * fade;
    }

    for (const pp of this.pawPrints) {
      if (!pp.active) continue;
      pp.life -= dt;
      if (pp.life <= 0) {
        pp.active = false;
        pp.life = 0;
        pp.mat.opacity = 0;
        pp.mesh.visible = false;
        continue;
      }
      pp.mat.opacity = PAW_PRINT_BASE_OPACITY * Math.max(0, pp.life / pp.maxLife);
    }

    const fadeMaxIdx = this.pickupRingFadeMats.length - 1;
    for (const r of this.pickupRings) {
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = Math.min(1, r.age / r.life);
      const easeOut = 1 - (1 - t) * (1 - t);
      const scale =
        BONE_PICKUP_RING_START_SCALE +
        (BONE_PICKUP_RING_END_SCALE - BONE_PICKUP_RING_START_SCALE) * easeOut;
      r.mesh.scale.setScalar(scale);
      const matIdx = Math.min(fadeMaxIdx, Math.floor(t * this.pickupRingFadeMats.length));
      r.mesh.material = this.pickupRingFadeMats[matIdx];
      if (cameraQuat) {
        r.mesh.quaternion.copy(cameraQuat);
      }
    }
  }

  public clearPawPrints(): void {
    this.pawPrintCursor = 0;
    for (const pp of this.pawPrints) {
      pp.active = false;
      pp.life = 0;
      pp.mat.opacity = 0;
      pp.mesh.visible = false;
    }
  }

  public clear(): void {
    for (const p of this.particles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const w of this.sonicWaves) {
      w.active = false;
      w.group.visible = false;
    }
    this.pickupRingCursor = 0;
    for (const r of this.pickupRings) {
      r.active = false;
      r.mesh.visible = false;
    }
    this.clearPawPrints();
  }

  public dispose(): void {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    for (const w of this.sonicWaves) {
      this.scene.remove(w.group);
      w.outerMat.dispose();
      w.innerMat.dispose();
      w.inkMat.dispose();
    }
    for (const pp of this.pawPrints) {
      this.scene.remove(pp.mesh);
      // Do NOT dispose pp.mat.map — createSnowPawPrintTexture() is shared & cached
      pp.mat.dispose();
    }
    for (const r of this.pickupRings) {
      // Strictly shared geometry & fade-ramp materials — remove from scene only (disposedShared = 0)
      this.scene.remove(r.mesh);
    }
    for (const geo of this.ownedGeometries) {
      geo.dispose();
    }
    this.ownedGeometries.length = 0;
  }

  private spawnOne(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    life: number,
    startScale: number,
    endScale: number,
    gravity: number
  ): void {
    const slot = this.particles.find((p) => !p.active) ?? this.particles[0];
    slot.active = true;
    slot.age = 0;
    slot.life = life;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.gravity = gravity;
    slot.vel.set(vx, vy, vz);

    (slot.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(startScale);
    slot.mesh.visible = true;
  }
}
