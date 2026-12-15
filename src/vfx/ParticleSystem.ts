import * as THREE from 'three';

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

export class ParticleSystem {
  private readonly particles: Particle[] = [];

  constructor(scene: THREE.Scene, poolSize = 116) {
    const sphereGeo = new THREE.SphereGeometry(0.18, 6, 6);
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

  public update(dt: number): void {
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
  }

  public clear(): void {
    for (const p of this.particles) {
      p.active = false;
      p.mesh.visible = false;
    }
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
