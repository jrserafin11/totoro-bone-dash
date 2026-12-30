import * as THREE from 'three';
import {
  addCartoonOutline,
  createContactShadowTexture,
  createNetTexture,
  getSharedGeometry,
  getToonMaterial,
} from '../rendering/ToonMaterials';

export class Dogcatcher {
  public readonly root: THREE.Group;
  public readonly floorNetGroup: THREE.Group;

  private readonly bodyGroup: THREE.Group;
  private readonly leftArmPivot: THREE.Group;
  private readonly rightArmPivot: THREE.Group;
  private readonly rightHandAnchor: THREE.Object3D;
  private readonly leftLegPivot: THREE.Group;
  private readonly rightLegPivot: THREE.Group;
  private readonly netAssembly: THREE.Group;
  private readonly hoopBagGroup: THREE.Group;
  private readonly floorDome: THREE.Mesh;
  private readonly floorPolePivot: THREE.Group;
  private readonly sneerGroup: THREE.Group;
  private readonly contactShadow: THREE.Mesh;

  private phase = 0;

  constructor() {
    this.root = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    this.contactShadow = new THREE.Mesh(
      getSharedGeometry('shared:dogcatcher_contact_shadow', () => new THREE.PlaneGeometry(1.75, 1.75)),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
      })
    );
    this.contactShadow.rotation.x = -Math.PI / 2;
    this.contactShadow.position.set(0, 0.025, 0.05);
    this.root.add(this.contactShadow);

    const coatMat = getToonMaterial(0x1b2845);
    const shoulderMat = getToonMaterial(0x23345a);
    const pantsMat = getToonMaterial(0x141d33);
    const bootMat = getToonMaterial(0x110f17);
    const skinMat = getToonMaterial(0xf4b28e);
    const stubbleMat = getToonMaterial(0x9e7d74);
    const noseMat = getToonMaterial(0xd9485f);
    const villainHairMat = getToonMaterial(0x14121b);
    const capMat = getToonMaterial(0x16223d);
    const brimMat = getToonMaterial(0x0c0e17);
    const badgeMat = getToonMaterial(0xffd43b);
    const armbandMat = getToonMaterial(0xd92638);
    const poleMat = getToonMaterial(0x9e5e24);
    const hoopMat = getToonMaterial(0xd92638);
    const glareEyeMat = getToonMaterial(0xfff2b2);
    const whiteMat = getToonMaterial(0xffffff);
    const mouthDarkMat = getToonMaterial(0x2d0c12);

    // Bulkier hulking uniform torso + broad padded shoulders
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.46, 0.96, 12), coatMat);
    torso.position.set(0, 1.16, 0);
    torso.castShadow = true;
    addCartoonOutline(torso, 1.07);
    this.bodyGroup.add(torso);

    for (const side of [-1, 1]) {
      const shoulderPad = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), shoulderMat);
      shoulderPad.scale.set(1.15, 0.85, 1.0);
      shoulderPad.position.set(side * 0.44, 1.54, 0);
      addCartoonOutline(shoulderPad, 1.08);
      this.bodyGroup.add(shoulderPad);
    }

    // Thick black belt + gold buckle
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.14, 12), bootMat);
    belt.position.set(0, 0.78, 0);
    this.bodyGroup.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.08), badgeMat);
    buckle.position.set(0, 0.78, -0.47);
    this.bodyGroup.add(buckle);

    // Fierce villain head with heavy square bulldog jaw & 5-o'clock shadow
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), skinMat);
    head.position.set(0, 1.88, -0.04);
    head.castShadow = true;
    addCartoonOutline(head, 1.07);
    this.bodyGroup.add(head);

    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.25, 0.44), stubbleMat);
    jaw.position.set(0, 1.72, -0.10);
    jaw.castShadow = true;
    addCartoonOutline(jaw, 1.07);
    this.bodyGroup.add(jaw);

    // Bulbous red cartoon villain nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 10), noseMat);
    nose.position.set(0, 1.86, -0.37);
    addCartoonOutline(nose, 1.1);
    this.bodyGroup.add(nose);

    // Gritting toothy sneer across the heavy jaw (widens into a proud grin on capture!)
    this.sneerGroup = new THREE.Group();
    this.sneerGroup.position.set(0, 1.69, -0.31);
    const sneer = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.08), mouthDarkMat);
    sneer.rotation.z = -0.06;
    this.sneerGroup.add(sneer);

    for (let t = -1.5; t <= 1.5; t += 1) {
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.06), whiteMat);
      tooth.position.set(t * 0.072, 0, -0.02);
      this.sneerGroup.add(tooth);
    }
    this.bodyGroup.add(this.sneerGroup);

    // Spiky jet-black villain mustache + narrowed glaring yellow eyes + heavy V-slanted brows
    for (const side of [-1, 1]) {
      const stache = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.28, 6), villainHairMat);
      stache.rotation.z = side * -1.25;
      stache.position.set(side * 0.16, 1.77, -0.33);
      addCartoonOutline(stache, 1.1);
      this.bodyGroup.add(stache);

      // Glaring yellow-tinted narrowed eye
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), glareEyeMat);
      eye.scale.set(1.1, 0.65, 0.7);
      eye.position.set(side * 0.125, 1.94, -0.29);
      this.bodyGroup.add(eye);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), bootMat);
      pupil.position.set(side * 0.12, 1.94, -0.34);
      this.bodyGroup.add(pupil);

      // Thick V-slanted angry eyebrow crushing over eye!
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 0.08), villainHairMat);
      brow.position.set(side * 0.12, 1.995, -0.32);
      brow.rotation.z = side * 0.44;
      addCartoonOutline(brow, 1.1);
      this.bodyGroup.add(brow);
    }

    // Dark peaked cap pulled low & menacingly forward over brow
    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.35, 0.25, 12), capMat);
    capCrown.position.set(0, 2.15, -0.03);
    capCrown.rotation.x = 0.18;
    addCartoonOutline(capCrown, 1.07);
    this.bodyGroup.add(capCrown);

    const capBrim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.05, 12, 1, false, -1.25, 2.5),
      brimMat
    );
    capBrim.position.set(0, 2.02, -0.20);
    capBrim.rotation.y = Math.PI;
    capBrim.rotation.x = 0.16;
    this.bodyGroup.add(capBrim);

    const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), badgeMat);
    badge.position.set(0, 2.16, -0.39);
    this.bodyGroup.add(badge);

    // Legs & heavy boots
    const makeLeg = (x: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.68, 0);

      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.36, 5, 8), pantsMat);
      leg.position.set(0, -0.28, 0);
      leg.castShadow = true;
      addCartoonOutline(leg, 1.09);
      pivot.add(leg);

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.24, 0.46), bootMat);
      boot.position.set(0, -0.57, -0.08);
      addCartoonOutline(boot, 1.09);
      pivot.add(boot);

      return pivot;
    };

    this.leftLegPivot = makeLeg(-0.24);
    this.rightLegPivot = makeLeg(0.24);
    this.bodyGroup.add(this.leftLegPivot, this.rightLegPivot);

    // Left arm + sinister crimson armband
    this.leftArmPivot = new THREE.Group();
    this.leftArmPivot.position.set(-0.56, 1.50, 0);
    const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 5, 8), coatMat);
    lArm.position.set(0, -0.26, 0);
    addCartoonOutline(lArm, 1.1);
    const armband = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.12, 10), armbandMat);
    armband.position.set(0, -0.18, 0);
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat);
    lHand.position.set(0, -0.52, 0);
    addCartoonOutline(lHand, 1.1);
    this.leftArmPivot.add(lArm, armband, lHand);
    this.bodyGroup.add(this.leftArmPivot);

    // Right arm holding long catcher net pole
    this.rightArmPivot = new THREE.Group();
    this.rightArmPivot.position.set(0.56, 1.50, 0);
    const rArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.42, 5, 8), coatMat);
    rArm.position.set(0, -0.26, 0);
    addCartoonOutline(rArm, 1.1);
    const rBand = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.132, 0.12, 10), armbandMat);
    rBand.position.set(0, -0.18, 0);
    const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), skinMat);
    rHand.position.set(0, -0.52, -0.05);
    addCartoonOutline(rHand, 1.1);
    this.rightArmPivot.add(rArm, rBand, rHand);

    this.rightHandAnchor = new THREE.Object3D();
    this.rightHandAnchor.position.set(0, -0.52, -0.05);
    this.rightArmPivot.add(this.rightHandAnchor);

    this.netAssembly = new THREE.Group();
    this.netAssembly.position.set(0.04, -0.48, -0.10);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.85, 8), poleMat);
    pole.rotation.x = Math.PI * 0.46;
    pole.position.set(0, 0.16, -1.35);
    pole.castShadow = true;
    addCartoonOutline(pole, 1.12);
    this.netAssembly.add(pole);

    this.hoopBagGroup = new THREE.Group();
    this.hoopBagGroup.position.set(0, 0.28, -2.92);

    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.068, 10, 24), hoopMat);
    hoop.castShadow = true;
    addCartoonOutline(hoop, 1.09);
    this.hoopBagGroup.add(hoop);

    const netMeshMat = new THREE.MeshBasicMaterial({
      map: createNetTexture(),
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const netBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.66, 0.52, 1.05, 20, 1, true),
      netMeshMat
    );
    netBody.rotation.x = Math.PI / 2;
    netBody.position.set(0, 0, 0.52);
    netBody.renderOrder = 5;
    this.hoopBagGroup.add(netBody);

    const netDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.52, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      netMeshMat
    );
    netDome.rotation.x = Math.PI / 2;
    netDome.position.set(0, 0, 1.04);
    netDome.renderOrder = 6;
    this.hoopBagGroup.add(netDome);

    this.netAssembly.add(this.hoopBagGroup);
    this.rightArmPivot.add(this.netAssembly);
    this.bodyGroup.add(this.rightArmPivot);

    // WORLD-SPACE FLOOR-SLAM CATCHER NET (thin front-face translucent dome so Totoro stays crystal clear inside!)
    this.floorNetGroup = new THREE.Group();
    this.floorNetGroup.visible = false;

    const floorHoop = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.082, 10, 28), hoopMat);
    floorHoop.rotation.x = Math.PI / 2;
    floorHoop.position.set(0, 0.08, 0);
    floorHoop.castShadow = true;
    addCartoonOutline(floorHoop, 1.07);
    this.floorNetGroup.add(floorHoop);

    const floorNetMat = new THREE.MeshBasicMaterial({
      map: createNetTexture(),
      transparent: true,
      opacity: 0.44,
      side: THREE.FrontSide,
      depthWrite: false,
      alphaTest: 0.02,
    });

    this.floorDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.14, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      floorNetMat
    );
    this.floorDome.scale.set(1.0, 1.32, 1.0);
    this.floorDome.position.set(0, 0.075, 0);
    this.floorDome.renderOrder = 6;
    this.floorNetGroup.add(this.floorDome);

    this.floorPolePivot = new THREE.Group();
    this.floorPolePivot.position.set(0, 0.085, 1.14);
    const floorPole = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.062, 1.0, 8), poleMat);
    floorPole.rotation.x = Math.PI / 2;
    floorPole.position.set(0, 0, 0.5);
    floorPole.castShadow = true;
    addCartoonOutline(floorPole, 1.12);
    this.floorPolePivot.add(floorPole);
    this.floorNetGroup.add(this.floorPolePivot);
  }

  public resetNetMode(): void {
    this.netAssembly.visible = true;
    this.floorNetGroup.visible = false;
    this.floorDome.scale.set(1.0, 1.32, 1.0);
    this.sneerGroup.scale.set(1, 1, 1);
  }

  public setPosePeek(t: number): void {
    this.resetNetMode();
    this.bodyGroup.position.set(0, -0.08 + Math.sin(t * 2.5) * 0.04, 0);
    this.bodyGroup.rotation.set(0.1, -0.35, 0.14);
    this.leftLegPivot.rotation.set(-0.25, 0, 0);
    this.rightLegPivot.rotation.set(0.25, 0, 0);
    this.leftArmPivot.rotation.set(0.4, 0, 0.2);
    this.rightArmPivot.rotation.set(0.58 + Math.sin(t * 3.5) * 0.1, 0, -0.15);
    this.hoopBagGroup.rotation.set(0, 0, 0);
  }

  public updateChaseAnimation(dt: number, speed: number, urgency: number): void {
    this.resetNetMode();
    this.phase += dt * (speed * 0.72 + urgency * 4);
    const swing = Math.sin(this.phase);

    this.bodyGroup.position.set(0, Math.abs(Math.cos(this.phase)) * 0.16, 0);
    this.bodyGroup.rotation.set(
      0.16 + urgency * 0.12,
      Math.sin(this.phase * 0.5) * 0.08,
      Math.cos(this.phase) * 0.06
    );

    this.leftLegPivot.rotation.set(swing * 0.92, 0, 0);
    this.rightLegPivot.rotation.set(-swing * 0.92, 0, 0);

    this.leftArmPivot.rotation.set(-swing * 0.85, 0, 0.2);
    this.rightArmPivot.rotation.set(
      0.22 + urgency * 0.22 + Math.sin(this.phase * 1.4) * 0.26,
      0,
      -0.12 + Math.cos(this.phase) * 0.14
    );
    this.hoopBagGroup.rotation.set(0, 0, 0);
  }

  public setPoseCreep(dt: number, speed: number, dangerLevel: 1 | 2): void {
    this.resetNetMode();
    this.phase += dt * (speed * 0.78 + dangerLevel * 3.2);
    const swing = Math.sin(this.phase);

    this.bodyGroup.position.set(0, Math.abs(Math.cos(this.phase)) * 0.14, 0);
    this.bodyGroup.rotation.set(0.24, Math.sin(this.phase * 0.5) * 0.05, Math.cos(this.phase) * 0.04);

    this.leftLegPivot.rotation.set(swing * 0.92, 0, 0);
    this.rightLegPivot.rotation.set(-swing * 0.92, 0, 0);
    this.leftArmPivot.rotation.set(-swing * 0.85, 0, 0.2);

    const basePitch = dangerLevel === 1 ? 0.18 : 0.12;
    const sway = Math.sin(this.phase * 1.5) * (dangerLevel === 1 ? 0.07 : 0.12);
    this.rightArmPivot.rotation.set(basePitch + sway, -0.06, -0.06 + Math.cos(this.phase) * 0.08);
    this.hoopBagGroup.rotation.set(0.12, 0, 0);
  }

  public updateFloorSlam(
    t: number,
    floorTargetPos: THREE.Vector3,
    yaw: number,
    surfacePitch = 0
  ): boolean {
    let slammedJustNow = false;

    if (t < 0.34) {
      // Lunge behind Totoro and hoist the net HIGH overhead!
      this.netAssembly.visible = true;
      this.floorNetGroup.visible = false;
      this.sneerGroup.scale.set(1, 1, 1);
      const p = Math.min(1, t / 0.34);
      this.bodyGroup.position.set(0, Math.sin(p * Math.PI) * 0.20, 0);
      this.bodyGroup.rotation.set(-0.12, 0, 0);
      this.leftLegPivot.rotation.set(-0.4, 0, 0);
      this.rightLegPivot.rotation.set(0.45, 0, 0);
      this.leftArmPivot.rotation.set(0.75, 0, 0.35);
      this.rightArmPivot.rotation.set(0.35 + p * 0.92, 0, -0.1);
      this.hoopBagGroup.rotation.set(0.18, 0, 0);
    } else if (t < 0.54) {
      // Fast swooping downward SLAM onto Totoro on the floor!
      this.netAssembly.visible = true;
      this.floorNetGroup.visible = false;
      this.sneerGroup.scale.set(1.08, 1.05, 1.0);
      const p = (t - 0.34) / 0.20;
      this.bodyGroup.position.set(0, (1 - p) * 0.16, 0);
      this.bodyGroup.rotation.set(0.38 * p, 0, 0);
      this.leftLegPivot.rotation.set(-0.45, 0, 0);
      this.rightLegPivot.rotation.set(0.55, 0, 0);
      this.leftArmPivot.rotation.set(0.55, 0, 0.3);
      this.rightArmPivot.rotation.set(1.27 - p * 1.72, 0, -0.08);
      this.hoopBagGroup.rotation.set(-0.48 * p, 0, 0);
    } else {
      // Net pinned flat on the floor over Totoro with impact bounce & live wiggle!
      if (!this.floorNetGroup.visible) {
        slammedJustNow = true;
      }
      const dtAfterSlam = Math.max(0, t - 0.54);
      const impactSq = Math.max(0, 1 - dtAfterSlam / 0.24);
      this.floorNetGroup.visible = true;
      this.netAssembly.visible = false;
      this.floorNetGroup.rotation.order = 'YXZ';
      this.floorNetGroup.position.set(
        floorTargetPos.x,
        floorTargetPos.y + 0.03,
        floorTargetPos.z
      );
      this.floorNetGroup.rotation.set(surfacePitch, yaw, 0);

      this.floorDome.scale.set(
        1 + impactSq * 0.14 + Math.sin(dtAfterSlam * 16) * 0.04,
        1.24 - impactSq * 0.18 - Math.sin(dtAfterSlam * 16) * 0.05,
        1 + impactSq * 0.14 + Math.cos(dtAfterSlam * 16) * 0.04
      );

      // Mean Dogcatcher chuckling & grinning wide gripping the pinned pole!
      const gloat = Math.sin(dtAfterSlam * 8.5);
      this.sneerGroup.scale.set(1.22, 1.18 + Math.abs(gloat) * 0.08, 1.05);
      this.bodyGroup.position.set(0, gloat * 0.035, 0);
      this.bodyGroup.rotation.set(0.34, -0.14, 0);
      this.leftLegPivot.rotation.set(-0.35, 0, 0);
      this.rightLegPivot.rotation.set(0.42, 0, 0);
      this.leftArmPivot.rotation.set(0.30, 0, 0.38);
      this.rightArmPivot.rotation.set(-0.42 + gloat * 0.03, -0.16, -0.12);

      // Connect the floor-hoop pole cleanly right into the Dogcatcher's lowered right fist!
      this.root.updateMatrixWorld(true);
      this.floorNetGroup.updateMatrixWorld(true);
      const handWorld = new THREE.Vector3();
      const poleOriginWorld = new THREE.Vector3();
      this.rightHandAnchor.getWorldPosition(handWorld);
      this.floorPolePivot.getWorldPosition(poleOriginWorld);
      const dist = Math.max(0.2, poleOriginWorld.distanceTo(handWorld));
      this.floorPolePivot.lookAt(handWorld);
      this.floorPolePivot.scale.set(1, 1, dist);
    }

    return slammedJustNow;
  }
}
