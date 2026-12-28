import * as THREE from 'three';
import type { AccessoryId } from '../game/types';
import {
  addCartoonOutline,
  createTotoroBlackFurTexture,
  createTotoroTanFurTexture,
  getSharedBasicMaterial,
  getSharedGeometry,
  getToonMaterial,
} from '../rendering/ToonMaterials';

export type TotoroMood = 'happy' | 'excited' | 'nervous' | 'panicked';

export class Totoro {
  public readonly root: THREE.Group;
  public readonly squashPivot: THREE.Group;
  public readonly bodyGroup: THREE.Group;

  private readonly headGroup: THREE.Group;
  private readonly leftEarPivot: THREE.Group;
  private readonly rightEarPivot: THREE.Group;
  private readonly tailPivot: THREE.Group;
  private readonly tailTipPivot: THREE.Group;
  private readonly frontLeftLeg: THREE.Group;
  private readonly frontRightLeg: THREE.Group;
  private readonly backLeftLeg: THREE.Group;
  private readonly backRightLeg: THREE.Group;

  private readonly leftEyeSclera: THREE.Mesh;
  private readonly rightEyeSclera: THREE.Mesh;
  private readonly leftPupilGroup: THREE.Group;
  private readonly rightPupilGroup: THREE.Group;
  private readonly leftBrow: THREE.Mesh;
  private readonly rightBrow: THREE.Mesh;
  private readonly leftBlush: THREE.Mesh;
  private readonly rightBlush: THREE.Mesh;

  private readonly happyMouthGroup: THREE.Group;
  private readonly happyTongue: THREE.Mesh;
  private readonly shockedMouthGroup: THREE.Group;
  private readonly surpriseBrowsGroup: THREE.Group;
  private readonly sweatDropsGroup: THREE.Group;

  private readonly exclamationGroup: THREE.Group;
  private readonly starHaloGroup: THREE.Group;
  private readonly auraRing: THREE.Mesh;
  private readonly bubbleShieldGroup: THREE.Group;
  private readonly bubbleShellMat: THREE.MeshBasicMaterial;
  private readonly bubbleRimMat: THREE.MeshBasicMaterial;
  private readonly bubbleGlossMat: THREE.MeshBasicMaterial;
  private readonly groundShadow: THREE.Mesh;
  private readonly noseMesh: THREE.Mesh;
  private readonly noseGlint: THREE.Mesh;
  private readonly burrowMoundGroup: THREE.Group;
  private readonly burrowLumps: THREE.Mesh[] = [];
  private readonly burrowClods: THREE.Mesh[] = [];
  private readonly burrowTailPivot: THREE.Group;
  private readonly acmeRocketGroup: THREE.Group;
  private readonly rocketFlameOuter: THREE.Mesh;
  private readonly rocketFlameCore: THREE.Mesh;

  // 3D Cosmetic Accessories
  private readonly accessoryGroups = new Map<AccessoryId, THREE.Group>();
  private readonly propellerRotor: THREE.Group;
  private currentAccessory: AccessoryId = 'none';

  private runPhase = 0;
  private earLag = 0;
  private sniffPhase = 0;
  private glideFlapPhase = 0;
  private burrowPhase = 0;
  private rocketPhase = 0;
  private iceSkatePhase = 0;
  private isIceSkatingVisual = false;
  private squashScale = new THREE.Vector3(1, 1, 1);

  constructor() {
    this.root = new THREE.Group();
    this.squashPivot = new THREE.Group();
    this.bodyGroup = new THREE.Group();
    this.root.add(this.squashPivot);
    this.squashPivot.add(this.bodyGroup);

    const blackMat = getToonMaterial(0xffffff, { map: createTotoroBlackFurTexture() });
    const tanMat = getToonMaterial(0xffffff, { map: createTotoroTanFurTexture() });
    const innerEarMat = getToonMaterial(0xc57d47);
    const darkPadMat = getToonMaterial(0x14121c);
    const blushMat = getToonMaterial(0xf26b7a);
    const whiteMat = getToonMaterial(0xffffff);
    const noseMat = getToonMaterial(0x110f17);
    const mouthInteriorMat = getToonMaterial(0x7a1622);
    const tongueMat = getToonMaterial(0xff6b8b);
    const dropMat = getToonMaterial(0xbef0ff, { emissive: 0x7bdff2, emissiveIntensity: 0.25 });
    const inkLineMat = getToonMaterial(0x161221);

    // Subtle ground contact shadow disc beneath Totoro (stays on ground during jumps!)
    this.groundShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 20),
      new THREE.MeshBasicMaterial({ color: 0x161221, transparent: true, opacity: 0.28 })
    );
    this.groundShadow.rotation.x = -Math.PI / 2;
    this.groundShadow.position.set(0, 0.03, 0.04);
    this.root.add(this.groundShadow);

    // Sleek, long low-slung black miniature dachshund torso (NO collar)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.245, 1.02, 10, 18), blackMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, 0.42, 0.05);
    torso.castShadow = true;
    addCartoonOutline(torso, 1.07);
    this.bodyGroup.add(torso);

    // Sculpted chest barrel & rounded hindquarters
    const chestBarrel = new THREE.Mesh(new THREE.SphereGeometry(0.258, 14, 12), blackMat);
    chestBarrel.scale.set(0.98, 1.02, 1.06);
    chestBarrel.position.set(0, 0.44, -0.36);
    chestBarrel.castShadow = true;
    addCartoonOutline(chestBarrel, 1.06);
    this.bodyGroup.add(chestBarrel);

    const rump = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), blackMat);
    rump.scale.set(0.98, 0.96, 1.05);
    rump.position.set(0, 0.41, 0.48);
    rump.castShadow = true;
    addCartoonOutline(rump, 1.06);
    this.bodyGroup.add(rump);

    // Distinct caramel-tan two-lobe chest V-patch sweeping up to throat
    for (const side of [-1, 1]) {
      const chestLobe = new THREE.Mesh(new THREE.SphereGeometry(0.148, 10, 10), tanMat);
      chestLobe.scale.set(0.95, 1.15, 0.78);
      chestLobe.position.set(side * 0.10, 0.36, -0.50);
      chestLobe.rotation.z = side * -0.22;
      this.bodyGroup.add(chestLobe);
    }
    const throatPatch = new THREE.Mesh(new THREE.CapsuleGeometry(0.112, 0.20, 6, 10), tanMat);
    throatPatch.rotation.x = 0.42;
    throatPatch.position.set(0, 0.48, -0.49);
    this.bodyGroup.add(throatPatch);

    // Subtle caramel-tan underside highlights on inner thighs
    for (const side of [-1, 1]) {
      const thighTan = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), tanMat);
      thighTan.scale.set(0.7, 0.9, 1.1);
      thighTan.position.set(side * 0.12, 0.28, 0.34);
      this.bodyGroup.add(thighTan);
    }

    // Head assembly (slightly larger expressive cartoon proportions matching reference art)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.69, -0.54);
    this.headGroup.scale.setScalar(1.07);
    this.bodyGroup.add(this.headGroup);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), blackMat);
    skull.scale.set(0.96, 0.96, 1.06);
    skull.castShadow = true;
    addCartoonOutline(skull, 1.07);
    this.headGroup.add(skull);

    // Elongated dachshund snout: caramel-tan muzzle with a black bridge along the top
    const muzzleLower = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.27, 8, 12), tanMat);
    muzzleLower.rotation.x = Math.PI * 0.49;
    muzzleLower.scale.set(1.06, 0.85, 1.0);
    muzzleLower.position.set(0, -0.055, -0.27);
    muzzleLower.castShadow = true;
    addCartoonOutline(muzzleLower, 1.07);
    this.headGroup.add(muzzleLower);

    const snoutBridge = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.25, 6, 10), blackMat);
    snoutBridge.rotation.x = Math.PI * 0.50;
    snoutBridge.scale.set(1.05, 0.65, 1.0);
    snoutBridge.position.set(0, 0.008, -0.27);
    addCartoonOutline(snoutBridge, 1.08);
    this.headGroup.add(snoutBridge);

    // Glossy rounded black button nose + specular glint dot
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), noseMat);
    nose.scale.set(1.18, 0.86, 0.92);
    nose.position.set(0, -0.005, -0.47);
    addCartoonOutline(nose, 1.08);
    this.headGroup.add(nose);
    this.noseMesh = nose;

    const noseGlint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), whiteMat);
    noseGlint.position.set(-0.022, 0.022, -0.525);
    this.headGroup.add(noseGlint);
    this.noseGlint = noseGlint;

    // Tan cheeks, rosy blush spots, whiskers, & caramel-tan eyebrow pips
    const makeCheekBlush = (side: number) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 10), tanMat);
      cheek.scale.set(0.95, 0.95, 1.1);
      cheek.position.set(side * 0.14, -0.08, -0.14);
      this.headGroup.add(cheek);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.064, 8, 8), blushMat);
      blush.scale.set(0.55, 0.72, 1.0);
      blush.position.set(side * 0.188, -0.06, -0.17);
      this.headGroup.add(blush);

      // Curved cartoon smile crease on cheek
      const smileCrease = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 4, 8, Math.PI * 0.8), inkLineMat);
      smileCrease.position.set(side * 0.148, -0.092, -0.22);
      smileCrease.rotation.y = side * 0.55;
      this.headGroup.add(smileCrease);

      for (let w = -1; w <= 1; w++) {
        const whisker = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.004, 0.16, 4), inkLineMat);
        whisker.rotation.z = Math.PI / 2 + side * (w * 0.14);
        whisker.rotation.y = side * -0.22;
        whisker.position.set(side * 0.16, -0.055 + w * 0.022, -0.34);
        this.headGroup.add(whisker);
      }
      return blush;
    };

    this.leftBlush = makeCheekBlush(-1);
    this.rightBlush = makeCheekBlush(1);

    const makeBrowPip = (side: number) => {
      const brow = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), tanMat);
      brow.scale.set(1.12, 0.72, 0.75);
      brow.position.set(side * 0.098, 0.175, -0.21);
      brow.rotation.z = side * -0.16;
      this.headGroup.add(brow);
      return brow;
    };
    this.leftBrow = makeBrowPip(-1);
    this.rightBrow = makeBrowPip(1);

    // Oversized expressive cartoon eyes
    const makeEye = (side: number): { sclera: THREE.Mesh; pupilGroup: THREE.Group } => {
      const holder = new THREE.Group();
      holder.position.set(side * 0.112, 0.072, -0.215);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.084, 12, 12), whiteMat);
      sclera.scale.set(0.95, 1.24, 0.62);
      addCartoonOutline(sclera, 1.11);
      holder.add(sclera);

      const pupilGroup = new THREE.Group();
      pupilGroup.position.set(side * -0.008, -0.004, -0.042);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), noseMat);
      pupil.scale.set(0.95, 1.18, 0.65);
      pupilGroup.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), whiteMat);
      glint.position.set(side * 0.014, 0.018, -0.022);
      pupilGroup.add(glint);

      holder.add(pupilGroup);
      this.headGroup.add(holder);
      return { sclera, pupilGroup };
    };

    const leftEye = makeEye(-1);
    const rightEye = makeEye(1);
    this.leftEyeSclera = leftEye.sclera;
    this.rightEyeSclera = rightEye.sclera;
    this.leftPupilGroup = leftEye.pupilGroup;
    this.rightPupilGroup = rightEye.pupilGroup;

    // HAPPY MOUTH (joyful wide vintage smile + upper teeth strip + bouncy pink tongue)
    this.happyMouthGroup = new THREE.Group();
    this.happyMouthGroup.position.set(0, -0.105, -0.255);
    const smileGap = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), mouthInteriorMat);
    smileGap.scale.set(1.22, 0.72, 1.05);
    smileGap.position.set(0, -0.012, -0.02);
    addCartoonOutline(smileGap, 1.08);
    this.happyMouthGroup.add(smileGap);

    const upperTeethStrip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.05), whiteMat);
    upperTeethStrip.position.set(0, 0.028, -0.09);
    this.happyMouthGroup.add(upperTeethStrip);

    this.happyTongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.10, 6, 8), tongueMat);
    this.happyTongue.rotation.x = 0.85;
    this.happyTongue.rotation.z = -0.18;
    this.happyTongue.scale.set(1.15, 1.0, 0.42);
    this.happyTongue.position.set(0.02, -0.06, -0.07);
    addCartoonOutline(this.happyTongue, 1.12);
    this.happyMouthGroup.add(this.happyTongue);
    this.headGroup.add(this.happyMouthGroup);

    // SHOCKED MOUTH (wide-open screaming jaw + cartoon teeth + curled tongue)
    this.shockedMouthGroup = new THREE.Group();
    this.shockedMouthGroup.position.set(0, -0.115, -0.24);
    this.shockedMouthGroup.visible = false;

    const openJaw = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), mouthInteriorMat);
    openJaw.scale.set(0.98, 1.18, 1.25);
    addCartoonOutline(openJaw, 1.10);
    this.shockedMouthGroup.add(openJaw);

    const shockedTongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.08, 6, 8), tongueMat);
    shockedTongue.rotation.x = 1.05;
    shockedTongue.scale.set(1.0, 1.0, 0.5);
    shockedTongue.position.set(0, -0.045, -0.08);
    this.shockedMouthGroup.add(shockedTongue);

    for (const side of [-1, 1]) {
      const upperTooth = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.042, 5), whiteMat);
      upperTooth.rotation.x = Math.PI;
      upperTooth.position.set(side * 0.052, 0.055, -0.10);
      this.shockedMouthGroup.add(upperTooth);

      const lowerTooth = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.036, 5), whiteMat);
      lowerTooth.position.set(side * 0.048, -0.075, -0.09);
      this.shockedMouthGroup.add(lowerTooth);
    }
    this.headGroup.add(this.shockedMouthGroup);

    // Floating arched comic surprise brows & sweat/motion drops
    this.surpriseBrowsGroup = new THREE.Group();
    this.surpriseBrowsGroup.position.set(0, 0.30, -0.14);
    this.surpriseBrowsGroup.visible = false;
    for (const side of [-1, 1]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 6, 10, Math.PI), inkLineMat);
      arch.position.set(side * 0.11, 0, 0);
      arch.rotation.z = side * -0.25;
      this.surpriseBrowsGroup.add(arch);
    }
    this.headGroup.add(this.surpriseBrowsGroup);

    this.sweatDropsGroup = new THREE.Group();
    this.sweatDropsGroup.visible = false;
    const dropPositions: [number, number, number, number][] = [
      [-0.36, 0.22, -0.1, -0.6],
      [0.36, 0.24, -0.1, 0.6],
      [-0.32, -0.02, -0.16, -1.1],
      [0.32, -0.02, -0.16, 1.1],
    ];
    for (const [dx, dy, dz, rz] of dropPositions) {
      const drop = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 6), dropMat);
      drop.position.set(dx, dy, dz);
      drop.rotation.z = rz;
      addCartoonOutline(drop, 1.14);
      this.sweatDropsGroup.add(drop);
    }
    this.headGroup.add(this.sweatDropsGroup);

    // Broader sweeping vintage floppy ears (black outer + warm tan inner lining)
    const makeEar = (side: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.22, 0.12, 0.03);

      const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 12), blackMat);
      earOuter.scale.set(0.32, 1.72, 1.05);
      earOuter.position.set(side * 0.08, -0.25, 0.05);
      earOuter.rotation.z = side * 0.28;
      earOuter.castShadow = true;
      addCartoonOutline(earOuter, [1.14, 1.06, 1.08]);
      pivot.add(earOuter);

      const earTip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), blackMat);
      earTip.scale.set(0.30, 1.08, 1.12);
      earTip.position.set(side * 0.125, -0.43, 0.09);
      addCartoonOutline(earTip, 1.1);
      pivot.add(earTip);

      const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 10), innerEarMat);
      earInner.scale.set(0.19, 1.50, 0.84);
      earInner.position.set(side * 0.048, -0.25, 0.05);
      earInner.rotation.z = side * 0.28;
      pivot.add(earInner);

      return pivot;
    };

    this.leftEarPivot = makeEar(-1);
    this.rightEarPivot = makeEar(1);
    this.headGroup.add(this.leftEarPivot, this.rightEarPivot);

    // Sleek, pronounced curved tapered dachshund "rat tail" (~1.04u arc length)
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.46, 0.63);

    const tailBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.072, 0.46, 10),
      blackMat
    );
    tailBase.position.set(0, 0.15, 0.17);
    tailBase.rotation.x = 0.84;
    tailBase.castShadow = true;
    addCartoonOutline(tailBase, 1.15);
    this.tailPivot.add(tailBase);

    // Subtle caramel-tan underside/base accent hugging the lower curve
    const tailTanUnder = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.048, 0.30, 8),
      tanMat
    );
    tailTanUnder.position.set(0, 0.068, 0.129);
    tailTanUnder.rotation.x = 0.84;
    this.tailPivot.add(tailTanUnder);

    this.tailTipPivot = new THREE.Group();
    this.tailTipPivot.position.set(0, 0.30, 0.34);

    const tailBaseJoint = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), blackMat);
    addCartoonOutline(tailBaseJoint, 1.15);
    this.tailTipPivot.add(tailBaseJoint);

    const tailMid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.026, 0.044, 0.30, 8),
      blackMat
    );
    tailMid.position.set(0, 0.13, 0.075);
    tailMid.rotation.x = 0.52;
    tailMid.castShadow = true;
    addCartoonOutline(tailMid, 1.17);
    this.tailTipPivot.add(tailMid);

    const tailMidJoint = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), blackMat);
    tailMidJoint.position.set(0, 0.26, 0.149);
    addCartoonOutline(tailMidJoint, 1.16);
    this.tailTipPivot.add(tailMidJoint);

    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.28, 8), blackMat);
    tailTip.position.set(0, 0.397, 0.180);
    tailTip.rotation.x = 0.22;
    tailTip.castShadow = true;
    addCartoonOutline(tailTip, 1.2);
    this.tailTipPivot.add(tailTip);

    this.tailPivot.add(this.tailTipPivot);
    this.bodyGroup.add(this.tailPivot);

    // Four short dachshund legs with tan lower legs, dark paw pads & front claws
    const makeLeg = (x: number, z: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.27, z);

      const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.08, 6, 8), blackMat);
      upper.position.set(0, -0.05, 0);
      upper.castShadow = true;
      addCartoonOutline(upper, 1.1);
      pivot.add(upper);

      const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.066, 0.10, 6, 8), tanMat);
      lower.position.set(0, -0.15, -0.01);
      lower.castShadow = true;
      addCartoonOutline(lower, 1.1);
      pivot.add(lower);

      const paw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), tanMat);
      paw.scale.set(1.02, 0.68, 1.35);
      paw.position.set(0, -0.23, -0.045);
      addCartoonOutline(paw, 1.09);
      pivot.add(paw);

      const mainPad = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), darkPadMat);
      mainPad.scale.set(1.0, 0.32, 1.05);
      mainPad.position.set(0, -0.282, -0.025);
      pivot.add(mainPad);

      for (let t = -1; t <= 1; t++) {
        const toeBean = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), darkPadMat);
        toeBean.scale.set(0.95, 0.4, 1.0);
        toeBean.position.set(t * 0.036, -0.282, -0.095);
        pivot.add(toeBean);

        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.035, 5), darkPadMat);
        claw.rotation.x = -Math.PI * 0.45;
        claw.position.set(t * 0.038, -0.245, -0.165);
        pivot.add(claw);
      }

      return pivot;
    };

    this.frontLeftLeg = makeLeg(-0.18, -0.32);
    this.frontRightLeg = makeLeg(0.18, -0.32);
    this.backLeftLeg = makeLeg(-0.18, 0.38);
    this.backRightLeg = makeLeg(0.18, 0.38);
    this.bodyGroup.add(
      this.frontLeftLeg,
      this.frontRightLeg,
      this.backLeftLeg,
      this.backRightLeg
    );

    // 3D COSMETIC ACCESSORIES
    this.propellerRotor = new THREE.Group();
    this.buildAccessories();

    // Looney Tunes "!" exclamation mark for double-take
    this.exclamationGroup = new THREE.Group();
    this.exclamationGroup.position.set(0, 1.62, -0.52);
    this.exclamationGroup.visible = false;
    const excMat = getToonMaterial(0xffd43b, { emissive: 0xff595e, emissiveIntensity: 0.45 });
    const excBar = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 8), excMat);
    excBar.rotation.x = Math.PI;
    excBar.position.y = 0.28;
    addCartoonOutline(excBar, 1.12);
    const excDot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), excMat);
    excDot.position.y = 0.0;
    addCartoonOutline(excDot, 1.12);
    this.exclamationGroup.add(excBar, excDot);
    this.bodyGroup.add(this.exclamationGroup);

    // Stumble dizzy stars halo
    this.starHaloGroup = new THREE.Group();
    this.starHaloGroup.position.set(0, 1.34, -0.48);
    this.starHaloGroup.visible = false;
    const starMat = getToonMaterial(0xffe066, { emissive: 0xffaa00, emissiveIntensity: 0.45 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.125, 0), starMat);
      star.position.set(Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44);
      addCartoonOutline(star, 1.14);
      this.starHaloGroup.add(star);
    }
    this.bodyGroup.add(this.starHaloGroup);

    // Power-up ground aura ring
    const auraGeo = new THREE.RingGeometry(0.55, 0.78, 24);
    const auraMat = new THREE.MeshBasicMaterial({
      color: 0xffd43b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    this.auraRing = new THREE.Mesh(auraGeo, auraMat);
    this.auraRing.rotation.x = -Math.PI / 2;
    this.auraRing.position.set(0, 0.05, 0);
    this.auraRing.visible = false;
    this.root.add(this.auraRing);

    // Pre-allocated translucent cartoon Bubble Guard shield (zero per-cast GPU allocations)
    this.bubbleShieldGroup = new THREE.Group();
    this.bubbleShieldGroup.position.set(0, 0.56, -0.08);
    this.bubbleShieldGroup.scale.set(1.02, 0.94, 1.24);
    this.bubbleShieldGroup.visible = false;

    this.bubbleShellMat = new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const bubbleShell = new THREE.Mesh(new THREE.SphereGeometry(0.92, 20, 16), this.bubbleShellMat);

    this.bubbleRimMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    const bubbleRim = new THREE.Mesh(new THREE.SphereGeometry(0.955, 20, 16), this.bubbleRimMat);

    const pinkSheenMat = new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const pinkSheen = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.032, 6, 20), pinkSheenMat);
    pinkSheen.rotation.set(Math.PI * 0.32, Math.PI * 0.18, 0);

    this.bubbleGlossMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const glossBig = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), this.bubbleGlossMat);
    glossBig.position.set(-0.42, 0.48, 0.52);
    glossBig.scale.set(1.15, 0.55, 0.7);
    const glossSmall = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), this.bubbleGlossMat);
    glossSmall.position.set(-0.24, 0.68, 0.44);

    this.bubbleShieldGroup.add(bubbleRim, bubbleShell, pinkSheen, glossBig, glossSmall);
    this.root.add(this.bubbleShieldGroup);

    // Pre-allocated cartoon Looney Tunes underground tunnel mound (zero per-cast GPU allocations)
    this.burrowMoundGroup = new THREE.Group();
    this.burrowMoundGroup.visible = false;

    const soilDarkMat = getToonMaterial(0x5c3317);
    const soilMidMat = getToonMaterial(0x8b5a2b);
    const soilWarmMat = getToonMaterial(0xc68b59);

    const lumpSpecs: Array<[number, number, number, number, number, number, THREE.Material]> = [
      [0, 0.14, -0.34, 0.44, 0.34, 0.56, soilDarkMat],
      [-0.36, 0.10, -0.02, 0.34, 0.25, 0.42, soilMidMat],
      [0.36, 0.10, 0.02, 0.35, 0.26, 0.40, soilMidMat],
      [0, 0.16, 0.24, 0.50, 0.36, 0.58, soilMidMat],
      [-0.24, 0.09, 0.58, 0.32, 0.24, 0.36, soilWarmMat],
      [0.24, 0.09, 0.62, 0.30, 0.22, 0.36, soilWarmMat],
    ];
    const lumpGeo = new THREE.SphereGeometry(1, 10, 8);
    for (const [lx, ly, lz, sx, sy, sz, mat] of lumpSpecs) {
      const lump = new THREE.Mesh(lumpGeo, mat);
      lump.position.set(lx, ly, lz);
      lump.scale.set(sx, sy, sz);
      lump.castShadow = true;
      addCartoonOutline(lump, 1.09);
      this.burrowMoundGroup.add(lump);
      this.burrowLumps.push(lump);
    }

    const clodGeo = new THREE.DodecahedronGeometry(0.11, 0);
    for (let i = 0; i < 6; i++) {
      const clod = new THREE.Mesh(clodGeo, i % 2 === 0 ? soilDarkMat : soilWarmMat);
      clod.scale.set(1.15, 0.85, 0.95);
      addCartoonOutline(clod, 1.12);
      this.burrowMoundGroup.add(clod);
      this.burrowClods.push(clod);
    }

    // Sleek, longer tapered black-and-tan dachshund "rat tail" peeking & wagging out of the mound
    this.burrowTailPivot = new THREE.Group();
    this.burrowTailPivot.position.set(0, 0.36, 0.33);

    const peekBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.040, 0.064, 0.38, 10),
      blackMat
    );
    peekBase.position.set(0, 0.183, 0.052);
    peekBase.rotation.x = 0.28;
    peekBase.castShadow = true;
    addCartoonOutline(peekBase, 1.15);

    const peekTan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.020, 0.044, 0.24, 8),
      tanMat
    );
    peekTan.position.set(0, 0.106, 0.063);
    peekTan.rotation.x = 0.28;

    const peekJoint = new THREE.Mesh(new THREE.SphereGeometry(0.040, 8, 8), blackMat);
    peekJoint.position.set(0, 0.365, 0.105);
    addCartoonOutline(peekJoint, 1.15);

    const peekMid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.040, 0.26, 8),
      blackMat
    );
    peekMid.position.set(0, 0.495, 0.108);
    peekMid.rotation.x = 0.02;
    peekMid.castShadow = true;
    addCartoonOutline(peekMid, 1.17);

    const peekMidJoint = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), blackMat);
    peekMidJoint.position.set(0, 0.625, 0.110);
    addCartoonOutline(peekMidJoint, 1.16);

    const peekTip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.24, 8), blackMat);
    peekTip.position.set(0, 0.740, 0.077);
    peekTip.rotation.x = -0.28;
    peekTip.castShadow = true;
    addCartoonOutline(peekTip, 1.2);

    this.burrowTailPivot.add(peekBase, peekTan, peekJoint, peekMid, peekMidJoint, peekTip);
    this.burrowMoundGroup.add(this.burrowTailPivot);

    this.root.add(this.burrowMoundGroup);

    // Pre-allocated Looney Tunes ACME Rocket Backpack (shared cached geometries/materials -> 0 GPU leaks)
    this.acmeRocketGroup = new THREE.Group();
    this.acmeRocketGroup.name = 'acmeRocketGroup';
    this.acmeRocketGroup.visible = false;

    const rocketRedMat = getToonMaterial(0xe63946);
    const rocketYellowMat = getToonMaterial(0xffd43b);
    const rocketStrapMat = getToonMaterial(0x5c3317);
    const rocketNozzleMat = getToonMaterial(0x3f3f46);
    const rocketFlameOuterMat = getSharedBasicMaterial({
      color: 0xff6b00,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });
    const rocketFlameCoreMat = getSharedBasicMaterial({
      color: 0xfff3bf,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });

    const strapGeo = getSharedGeometry('totoro:rocket_strap', () => {
      const g = new THREE.TorusGeometry(0.262, 0.032, 6, 18);
      return g;
    });
    for (const sz of [-0.14, 0.22]) {
      const strap = new THREE.Mesh(strapGeo, rocketStrapMat);
      strap.position.set(0, 0.43, sz);
      addCartoonOutline(strap, 1.09);
      this.acmeRocketGroup.add(strap);
    }

    const rocketBodyGeo = getSharedGeometry('totoro:rocket_body', () => {
      const g = new THREE.CylinderGeometry(0.185, 0.195, 1.08, 16);
      g.rotateX(Math.PI / 2);
      return g;
    });
    const rocketBody = new THREE.Mesh(rocketBodyGeo, rocketRedMat);
    rocketBody.position.set(0, 0.78, 0.06);
    rocketBody.castShadow = true;
    addCartoonOutline(rocketBody, 1.07);
    this.acmeRocketGroup.add(rocketBody);

    const stripeGeo = getSharedGeometry('totoro:rocket_stripe', () => {
      const g = new THREE.CylinderGeometry(0.194, 0.198, 0.11, 16);
      g.rotateX(Math.PI / 2);
      return g;
    });
    for (const sz of [-0.22, 0.20]) {
      const stripe = new THREE.Mesh(stripeGeo, rocketYellowMat);
      stripe.position.set(0, 0.78, sz);
      this.acmeRocketGroup.add(stripe);
    }

    const noseGeo = getSharedGeometry('totoro:rocket_nose', () => {
      const g = new THREE.ConeGeometry(0.188, 0.42, 16);
      g.rotateX(-Math.PI / 2);
      return g;
    });
    const rocketNose = new THREE.Mesh(noseGeo, rocketYellowMat);
    rocketNose.position.set(0, 0.78, -0.69);
    rocketNose.castShadow = true;
    addCartoonOutline(rocketNose, 1.07);
    this.acmeRocketGroup.add(rocketNose);

    const finGeo = getSharedGeometry('totoro:rocket_fin', () => new THREE.BoxGeometry(0.055, 0.28, 0.34));
    for (const side of [-1, 1] as const) {
      const fin = new THREE.Mesh(finGeo, rocketRedMat);
      fin.position.set(side * 0.23, 0.80, 0.44);
      fin.rotation.z = side * -0.52;
      fin.rotation.x = 0.12;
      addCartoonOutline(fin, 1.08);
      this.acmeRocketGroup.add(fin);
    }

    const nozzleGeo = getSharedGeometry('totoro:rocket_nozzle', () => {
      const g = new THREE.ConeGeometry(0.165, 0.24, 14);
      g.rotateX(Math.PI / 2);
      return g;
    });
    const nozzle = new THREE.Mesh(nozzleGeo, rocketNozzleMat);
    nozzle.position.set(0, 0.78, 0.66);
    addCartoonOutline(nozzle, 1.08);
    this.acmeRocketGroup.add(nozzle);

    const flameOuterGeo = getSharedGeometry('totoro:rocket_flame_outer', () => {
      const g = new THREE.ConeGeometry(0.18, 0.88, 12);
      g.translate(0, 0.44, 0);
      g.rotateX(Math.PI / 2);
      return g;
    });
    this.rocketFlameOuter = new THREE.Mesh(flameOuterGeo, rocketFlameOuterMat);
    this.rocketFlameOuter.position.set(0, 0.78, 0.76);
    this.acmeRocketGroup.add(this.rocketFlameOuter);

    const flameCoreGeo = getSharedGeometry('totoro:rocket_flame_core', () => {
      const g = new THREE.ConeGeometry(0.105, 0.56, 10);
      g.translate(0, 0.28, 0);
      g.rotateX(Math.PI / 2);
      return g;
    });
    this.rocketFlameCore = new THREE.Mesh(flameCoreGeo, rocketFlameCoreMat);
    this.rocketFlameCore.position.set(0, 0.78, 0.76);
    this.acmeRocketGroup.add(this.rocketFlameCore);

    this.bodyGroup.add(this.acmeRocketGroup);
  }

  private buildAccessories(): void {
    const redMat = getToonMaterial(0xe63946);
    const whiteMat = getToonMaterial(0xffffff);
    const leatherMat = getToonMaterial(0x6b3e1b);
    const brassMat = getToonMaterial(0xffc93c);
    const lensMat = getToonMaterial(0x5ce1e6, { emissive: 0x1aa7ec, emissiveIntensity: 0.25 });
    const blueMat = getToonMaterial(0x2f80ed);
    const greenMat = getToonMaterial(0x38b000);
    const goldMat = getToonMaterial(0xffd43b, { emissive: 0x664400, emissiveIntensity: 0.22 });

    // 1. Red Polka-Dot Bandana (around neck/chest)
    const bandanaGroup = new THREE.Group();
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.048, 8, 18), redMat);
    wrap.rotation.x = Math.PI * 0.36;
    wrap.position.set(0, 0.56, -0.39);
    addCartoonOutline(wrap, 1.09);
    bandanaGroup.add(wrap);

    const bib = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.25, 4), redMat);
    bib.rotation.x = Math.PI * 0.92;
    bib.rotation.y = Math.PI / 4;
    bib.scale.set(1.15, 1.0, 0.36);
    bib.position.set(0, 0.36, -0.56);
    addCartoonOutline(bib, 1.08);
    bandanaGroup.add(bib);

    for (const [dx, dy, dz] of [
      [-0.05, 0.38, -0.60],
      [0.05, 0.37, -0.60],
      [0, 0.30, -0.58],
    ]) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), whiteMat);
      dot.position.set(dx, dy, dz);
      bandanaGroup.add(dot);
    }

    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5), redMat);
    knot.position.set(0, 0.63, -0.18);
    knot.rotation.x = -0.9;
    addCartoonOutline(knot, 1.1);
    bandanaGroup.add(knot);
    bandanaGroup.visible = false;
    this.bodyGroup.add(bandanaGroup);
    this.accessoryGroups.set('bandana', bandanaGroup);

    // 2. Vintage Aviator Goggles (on headGroup!)
    const gogglesGroup = new THREE.Group();
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.028, 6, 18), leatherMat);
    strap.rotation.x = Math.PI * 0.44;
    strap.position.set(0, 0.18, -0.02);
    gogglesGroup.add(strap);

    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.048, 12), brassMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(side * 0.095, 0.21, -0.22);
      addCartoonOutline(rim, 1.1);
      gogglesGroup.add(rim);

      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.054, 10), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(side * 0.095, 0.21, -0.222);
      gogglesGroup.add(lens);
    }
    gogglesGroup.visible = false;
    this.headGroup.add(gogglesGroup);
    this.accessoryGroups.set('goggles', gogglesGroup);

    // 3. Dapper Red Cartoon Bowtie (at chest)
    const bowtieGroup = new THREE.Group();
    bowtieGroup.position.set(0, 0.45, -0.57);
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), redMat);
    addCartoonOutline(bowCenter, 1.12);
    bowtieGroup.add(bowCenter);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.16, 4), redMat);
      wing.rotation.z = side * (Math.PI / 2);
      wing.scale.set(1.0, 1.0, 0.45);
      wing.position.set(side * 0.095, 0, 0);
      addCartoonOutline(wing, 1.1);
      bowtieGroup.add(wing);
    }
    bowtieGroup.visible = false;
    this.bodyGroup.add(bowtieGroup);
    this.accessoryGroups.set('bowtie', bowtieGroup);

    // 4. Spinning Propeller Cap (on headGroup)
    const propGroup = new THREE.Group();
    propGroup.position.set(0, 0.22, -0.02);
    const domeColors = [redMat, blueMat, brassMat, greenMat];
    for (let i = 0; i < 4; i++) {
      const panel = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 10, 8, (i * Math.PI) / 2, Math.PI / 2, 0, Math.PI / 2),
        domeColors[i]
      );
      propGroup.add(panel);
    }
    const capOutline = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x161221, side: THREE.BackSide })
    );
    capOutline.scale.setScalar(1.09);
    propGroup.add(capOutline);

    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.024, 12, 1, false, -0.9, 1.8), blueMat);
    visor.position.set(0, 0.015, -0.08);
    visor.rotation.y = Math.PI;
    addCartoonOutline(visor, 1.08);
    propGroup.add(visor);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 6), brassMat);
    stem.position.y = 0.19;
    propGroup.add(stem);

    this.propellerRotor.position.y = 0.22;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.045), brassMat);
    addCartoonOutline(blade, 1.1);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), redMat);
    this.propellerRotor.add(blade, hub);
    propGroup.add(this.propellerRotor);

    propGroup.visible = false;
    this.headGroup.add(propGroup);
    this.accessoryGroups.set('propeller', propGroup);

    // 5. Golden Crown (on headGroup)
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0.03, 0.24, -0.02);
    crownGroup.rotation.z = -0.15;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.11, 0.09, 10), goldMat);
    addCartoonOutline(band, 1.09);
    crownGroup.add(band);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.09, 5), goldMat);
      spike.position.set(Math.cos(a) * 0.115, 0.08, Math.sin(a) * 0.115);
      addCartoonOutline(spike, 1.12);
      crownGroup.add(spike);

      const jewel = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), redMat);
      jewel.position.set(Math.cos(a) * 0.128, 0.01, Math.sin(a) * 0.128);
      crownGroup.add(jewel);
    }
    crownGroup.visible = false;
    this.headGroup.add(crownGroup);
    this.accessoryGroups.set('crown', crownGroup);
  }

  public setAccessory(id: AccessoryId): void {
    this.currentAccessory = id;
    for (const [key, grp] of this.accessoryGroups) {
      grp.visible = key === id;
    }
  }

  public setJumpHeight(posY: number): void {
    const scale = Math.max(0.35, 1 - posY * 0.22);
    this.groundShadow.scale.setScalar(scale);
    (this.groundShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(
      0.08,
      0.28 - posY * 0.07
    );
  }

  public triggerSquash(sx: number, sy: number, sz: number): void {
    this.squashScale.set(sx, sy, sz);
  }

  public setBubbleShieldVisual(hitsLeft: number, time: number, iFrames = 0): void {
    if (hitsLeft <= 0) {
      this.bubbleShieldGroup.visible = false;
      return;
    }

    this.bubbleShieldGroup.visible = true;
    const isWarn = hitsLeft === 1;
    this.bubbleShellMat.color.setHex(isWarn ? 0xfbbf24 : 0x38e8ff);
    this.bubbleRimMat.color.setHex(isWarn ? 0xf59e0b : 0x06b6d4);

    if (isWarn) {
      this.bubbleShellMat.opacity = 0.28 + Math.sin(time * 13.5) * 0.06;
      this.bubbleRimMat.opacity = 0.64 + Math.sin(time * 13.5) * 0.16;
    } else {
      this.bubbleShellMat.opacity = 0.24;
      this.bubbleRimMat.opacity = 0.56;
    }

    const basePulse = isWarn
      ? 1 + Math.sin(time * 13.5) * 0.065
      : 1 + Math.sin(time * 5.2) * 0.03;
    const bounceWobble = iFrames > 0 ? Math.sin(iFrames * 32) * 0.09 : 0;
    this.bubbleShieldGroup.scale.set(
      1.02 * (basePulse - bounceWobble),
      0.94 * (basePulse + bounceWobble),
      1.24 * (basePulse - bounceWobble * 0.5)
    );
    this.bubbleShieldGroup.rotation.y = Math.sin(time * 1.9) * 0.14;
  }

  public getBubbleShieldVisualState(): {
    visible: boolean;
    shellColorHex: number;
    rimColorHex: number;
  } {
    return {
      visible: this.bubbleShieldGroup.visible,
      shellColorHex: this.bubbleShellMat.color.getHex(),
      rimColorHex: this.bubbleRimMat.color.getHex(),
    };
  }

  public getBurrowVisualState(): {
    moundVisible: boolean;
    bodyVisible: boolean;
    tailRotationZ: number;
  } {
    return {
      moundVisible: this.burrowMoundGroup.visible,
      bodyVisible: this.squashPivot.visible,
      tailRotationZ: this.burrowTailPivot.rotation.z,
    };
  }

  private resetNosePose(): void {
    this.noseMesh.position.set(0, -0.005, -0.47);
    this.noseMesh.scale.set(1.18, 0.86, 0.92);
    this.noseGlint.position.set(-0.022, 0.022, -0.525);
  }

  public getIceSkatingVisualState(): {
    active: boolean;
    bodyRollZ: number;
    bodyYawY: number;
  } {
    return {
      active: this.isIceSkatingVisual,
      bodyRollZ: this.bodyGroup.rotation.z,
      bodyYawY: this.bodyGroup.rotation.y,
    };
  }

  public getAcmeRocketGroup(): THREE.Group {
    return this.acmeRocketGroup;
  }

  public isAcmeRocketVisible(): boolean {
    return this.acmeRocketGroup.visible;
  }

  public setPoseReady(t: number): void {
    this.isIceSkatingVisual = false;
    this.applyFacialExpression('happy', t);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y = t * 6.0;
    }

    this.squashScale.lerp(new THREE.Vector3(1, 1, 1), 0.2);
    this.squashPivot.scale.copy(this.squashScale);

    const breathe = Math.sin(t * 3.2) * 0.024;
    this.bodyGroup.position.set(0, 0.14 + breathe, 0);
    this.bodyGroup.rotation.set(0.42, 0, 0);

    this.headGroup.position.set(0, 0.70, -0.54);
    this.headGroup.rotation.set(-0.34 + Math.sin(t * 2.1) * 0.04, 0, Math.sin(t * 1.4) * 0.07);

    this.frontLeftLeg.rotation.set(-0.42, 0, 0.06);
    this.frontRightLeg.rotation.set(-0.42, 0, -0.06);
    this.backLeftLeg.rotation.set(-1.18, 0.25, 0.15);
    this.backRightLeg.rotation.set(-1.18, -0.25, -0.15);

    const wag = Math.sin(t * 12) * 0.52;
    this.tailPivot.rotation.set(0.18, wag, 0);
    this.tailTipPivot.rotation.set(0, wag * 0.55, 0);
    const earTwitch = Math.sin(t * 3.5) * 0.08;
    this.leftEarPivot.rotation.set(0.08, 0, -0.14 - earTwitch);
    this.rightEarPivot.rotation.set(0.08, 0, 0.14 + earTwitch);
  }

  public setPoseIntroDash(t: number): void {
    this.applyFacialExpression('excited', t);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y = t * 18;
    }

    this.squashPivot.scale.set(0.92, 1.06, 1.12);
    this.bodyGroup.position.set(0, Math.abs(Math.sin(t * 24)) * 0.12, 0);
    this.bodyGroup.rotation.set(-0.08, 0, 0);
    this.headGroup.position.set(0, 0.69, -0.54);
    this.headGroup.rotation.set(0.08, 0, 0);

    const stride = Math.sin(t * 26) * 0.95;
    this.frontLeftLeg.rotation.set(stride, 0, 0);
    this.frontRightLeg.rotation.set(-stride, 0, 0);
    this.backLeftLeg.rotation.set(-stride, 0, 0);
    this.backRightLeg.rotation.set(stride, 0, 0);

    this.leftEarPivot.rotation.set(0.72, 0, -0.28);
    this.rightEarPivot.rotation.set(0.72, 0, 0.28);
    const wag = Math.sin(t * 18) * 0.45;
    this.tailPivot.rotation.set(-0.22, wag, 0);
    this.tailTipPivot.rotation.set(0, wag * 0.5, 0);
  }

  public setPoseDoubleTake(t: number): void {
    this.applyFacialExpression('panicked', t);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.exclamationGroup.visible = true;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y = t * 22;
    }

    const pop = Math.min(1, t * 4.5);
    const bounce = Math.sin(t * 18) * 0.05;
    this.squashPivot.scale.set(0.88, 1.24, 0.92);
    this.bodyGroup.position.set(0, 0.22 + bounce, 0);
    this.bodyGroup.rotation.set(0.12, 0, 0);

    this.headGroup.position.set(0, 0.72, -0.52);
    this.headGroup.rotation.set(-0.15, Math.sin(pop * Math.PI * 0.5) * 1.45, 0.15);

    this.leftEarPivot.rotation.set(0.35, 0, -2.35);
    this.rightEarPivot.rotation.set(0.35, 0, 2.35);

    const spin = t * 42;
    this.frontLeftLeg.rotation.set(spin, 0, 0);
    this.frontRightLeg.rotation.set(spin + Math.PI, 0, 0);
    this.backLeftLeg.rotation.set(spin + Math.PI * 0.5, 0, 0);
    this.backRightLeg.rotation.set(spin + Math.PI * 1.5, 0, 0);

    this.tailPivot.rotation.set(-0.35, 0, 0);
    this.tailTipPivot.rotation.set(-0.15, 0, 0);
    this.exclamationGroup.scale.setScalar(0.85 + Math.sin(t * 24) * 0.18);
  }

  public updateRunAnimation(
    dt: number,
    speed: number,
    isJumping: boolean,
    isSliding: boolean,
    laneVelocity: number,
    mood: TotoroMood,
    magnetActive: boolean,
    multiplierActive: boolean,
    goldenTrailActive = false,
    zoomiesActive = false,
    barkActive = false,
    barkPulseStrength = 0,
    bubbleHitsLeft = 0,
    slowmoActive = false,
    glideActive = false,
    glideFlapBoost = 0,
    burrowActive = false,
    iceSkating = false,
    headstartActive = false
  ): void {
    this.exclamationGroup.visible = false;
    this.squashPivot.rotation.set(0, 0, 0);

    if (burrowActive) {
      this.isIceSkatingVisual = false;
      this.squashPivot.visible = false;
      this.burrowMoundGroup.visible = true;
      this.acmeRocketGroup.visible = false;
      this.burrowPhase += dt * (14 + speed * 0.45);
      this.starHaloGroup.visible = false;

      // Rumbling cartoon dirt ridge pulsing as Totoro tunnels forward
      this.burrowMoundGroup.rotation.z = -laneVelocity * 0.018 + Math.sin(this.burrowPhase * 1.1) * 0.03;
      for (let i = 0; i < this.burrowLumps.length; i++) {
        const lump = this.burrowLumps[i];
        const pulse = 1 + Math.sin(this.burrowPhase * 1.35 + i * 1.1) * 0.14;
        lump.position.y = (i % 3 === 0 ? 0.14 : 0.10) + Math.abs(Math.sin(this.burrowPhase + i)) * 0.055;
        lump.scale.y = (i === 3 ? 0.36 : i === 0 ? 0.34 : 0.24) * pulse;
      }

      // Orbiting flying dirt clods above the moving mound
      for (let i = 0; i < this.burrowClods.length; i++) {
        const clod = this.burrowClods[i];
        const a = this.burrowPhase * 0.8 + (i / this.burrowClods.length) * Math.PI * 2;
        const lift = Math.abs(Math.sin(this.burrowPhase * 0.95 + i * 1.7));
        clod.position.set(
          Math.cos(a) * (0.42 + lift * 0.14),
          0.18 + lift * 0.42,
          Math.sin(a) * 0.48
        );
        clod.rotation.set(a * 1.6, a * 2.1, a * 0.9);
      }

      // Fast happy wagging tail peeking right out of the dirt!
      const wag = Math.sin(this.burrowPhase * 1.6) * 0.58;
      this.burrowTailPivot.rotation.set(Math.sin(this.burrowPhase * 0.8) * 0.14, 0, wag);

      this.auraRing.visible = true;
      const mat = this.auraRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0xd97706);
      this.auraRing.scale.setScalar(1.08 + Math.sin(this.burrowPhase * 0.9) * 0.14);
      return;
    }

    this.squashPivot.visible = true;
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = headstartActive;

    const phaseMult = headstartActive
      ? 1.45
      : zoomiesActive
        ? 1.38
        : mood === 'panicked'
          ? 1.24
          : mood === 'excited' || barkActive || slowmoActive || glideActive
            ? 1.12
            : 1.0;
    this.runPhase += dt * (speed * 0.95 * phaseMult);
    this.applyFacialExpression(
      headstartActive || zoomiesActive || barkActive || slowmoActive || glideActive ? 'excited' : mood,
      this.runPhase * 0.25,
      barkActive || barkPulseStrength > 0.05
    );

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y += dt * (headstartActive ? 36 : 8 + speed * 0.75);
    }

    if (headstartActive) {
      this.isIceSkatingVisual = false;
      this.rocketPhase += dt * 34;
      this.resetNosePose();
      this.starHaloGroup.visible = false;

      const flickerOuter = 0.88 + Math.sin(this.rocketPhase) * 0.22 + Math.cos(this.rocketPhase * 1.7) * 0.12;
      const flickerCore = 0.86 + Math.cos(this.rocketPhase * 1.4) * 0.24;
      this.rocketFlameOuter.scale.set(
        0.92 + Math.cos(this.rocketPhase * 1.2) * 0.14,
        0.92 + Math.sin(this.rocketPhase * 1.3) * 0.14,
        flickerOuter
      );
      this.rocketFlameCore.scale.set(1.0, 1.0, flickerCore);

      const targetRocketSquash = new THREE.Vector3(0.94, 0.98, 1.12);
      this.squashScale.lerp(targetRocketSquash, Math.min(1, dt * 14));
      this.squashPivot.scale.copy(this.squashScale);

      const hoverOsc = Math.sin(this.rocketPhase * 0.22) * 0.05;
      this.bodyGroup.position.set(0, 0.08 + hoverOsc, 0);
      this.bodyGroup.rotation.set(-0.08, 0, -laneVelocity * 0.045);
      this.headGroup.position.set(0, 0.69, -0.58);
      this.headGroup.rotation.set(0.12, 0, -laneVelocity * 0.03);

      // Heroic Superman-dachshund flight pose: front paws stretched ahead, hind paws streamlined back
      this.frontLeftLeg.rotation.set(-1.38, 0.08, 0.18);
      this.frontRightLeg.rotation.set(-1.38, -0.08, -0.18);
      this.backLeftLeg.rotation.set(1.38, 0.06, 0.16);
      this.backRightLeg.rotation.set(1.38, -0.06, -0.16);

      // Ears streaming back in the slipstream
      const earFlutter = Math.sin(this.rocketPhase * 0.9) * 0.18;
      this.leftEarPivot.rotation.set(1.18 + earFlutter, 0, -0.45 - Math.abs(earFlutter) * 0.5);
      this.rightEarPivot.rotation.set(1.18 - earFlutter, 0, 0.45 + Math.abs(earFlutter) * 0.5);

      const wag = Math.sin(this.rocketPhase * 0.65) * 0.35;
      this.tailPivot.rotation.set(-0.28, wag, 0);
      this.tailTipPivot.rotation.set(0, wag * 0.6, 0);

      this.auraRing.visible = true;
      const mat = this.auraRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(0xff6b00);
      this.auraRing.scale.setScalar(1.12 + Math.sin(this.rocketPhase * 0.55) * 0.16);
      return;
    }

    const targetSquash = isSliding
      ? new THREE.Vector3(1.18, 0.56, 1.15)
      : isJumping
        ? new THREE.Vector3(0.92, 1.12, 0.96)
        : zoomiesActive
          ? new THREE.Vector3(0.95, 1.02, 1.08)
          : new THREE.Vector3(1, 1, 1);

    this.squashScale.lerp(targetSquash, Math.min(1, dt * 12));
    this.squashPivot.scale.copy(this.squashScale);

    if (isSliding) {
      this.isIceSkatingVisual = false;
      this.bodyGroup.position.set(0, -0.05, 0);
      this.bodyGroup.rotation.set(0.02, 0, -laneVelocity * 0.025);
      this.headGroup.position.set(0, 0.58, -0.60);
      this.headGroup.rotation.set(0.08, 0, 0);

      this.frontLeftLeg.rotation.set(-1.35, 0, 0.18);
      this.frontRightLeg.rotation.set(-1.35, 0, -0.18);
      this.backLeftLeg.rotation.set(1.38, 0, 0.22);
      this.backRightLeg.rotation.set(1.38, 0, -0.22);

      this.leftEarPivot.rotation.set(1.25, 0, -0.45);
      this.rightEarPivot.rotation.set(1.25, 0, 0.45);
      const wag = Math.sin(this.runPhase * 1.4) * 0.2;
      this.tailPivot.rotation.set(-0.35, wag, 0);
      this.tailTipPivot.rotation.set(0, wag * 0.4, 0);
    } else if (isJumping) {
      this.isIceSkatingVisual = false;
      if (glideActive) {
        this.glideFlapPhase += dt * (11 + glideFlapBoost * 16);
        const flap = Math.sin(this.glideFlapPhase);
        const flapAmp = 0.42 + glideFlapBoost * 0.35;
        this.bodyGroup.position.set(0, 0.08 + flap * 0.03, 0);
        this.bodyGroup.rotation.set(-0.08, 0, -laneVelocity * 0.04);
        this.headGroup.position.set(0, 0.72, -0.56);
        this.headGroup.rotation.set(0.06, 0, -laneVelocity * 0.02);

        // Outstretched joyful soaring superdog paws
        this.frontLeftLeg.rotation.set(-1.12, 0, 0.24);
        this.frontRightLeg.rotation.set(-1.05, 0, -0.24);
        this.backLeftLeg.rotation.set(1.12, 0, 0.16);
        this.backRightLeg.rotation.set(1.16, 0, -0.16);

        // Airplane-wing floppy ear flap
        this.leftEarPivot.rotation.set(0.22, 0.18, -1.48 - flap * flapAmp);
        this.rightEarPivot.rotation.set(0.22, -0.18, 1.48 + flap * flapAmp);
        const wag = Math.sin(this.runPhase * 1.4) * 0.35;
        this.tailPivot.rotation.set(-0.08, wag, 0);
        this.tailTipPivot.rotation.set(0, wag * 0.45, 0);
      } else {
        this.bodyGroup.position.set(0, 0.06, 0);
        this.bodyGroup.rotation.set(-0.18, 0, -laneVelocity * 0.03);
        this.headGroup.position.set(0, 0.70, -0.54);
        this.headGroup.rotation.set(0.12, 0, 0);

        this.frontLeftLeg.rotation.set(-0.78, 0, 0.08);
        this.frontRightLeg.rotation.set(-0.64, 0, -0.08);
        this.backLeftLeg.rotation.set(0.88, 0, 0.08);
        this.backRightLeg.rotation.set(0.98, 0, -0.08);

        const earLift = mood === 'panicked' ? -1.45 : -0.62;
        const earSweep = mood === 'panicked' ? 0.95 : 0.42;
        this.leftEarPivot.rotation.set(earSweep, 0, earLift);
        this.rightEarPivot.rotation.set(earSweep, 0, -earLift);
        const wag = Math.sin(this.runPhase) * 0.3;
        this.tailPivot.rotation.set(-0.2, wag, 0);
        this.tailTipPivot.rotation.set(0, wag * 0.5, 0);
      }
    } else if (iceSkating) {
      // Goofy Looney Tunes slipping/ice-skating comedy pose on Alps Frozen Glacier bridge!
      this.isIceSkatingVisual = true;
      this.iceSkatePhase += dt * (9.5 + speed * 0.22);
      const skate = this.iceSkatePhase;
      const sway = Math.sin(skate);
      const windmill = Math.sin(skate * 2.1);

      this.bodyGroup.position.set(sway * 0.14, 0.04 + Math.abs(Math.cos(skate)) * 0.09, 0);
      this.bodyGroup.rotation.set(
        -0.06 + Math.cos(skate * 2.0) * 0.06,
        sway * 0.18,
        sway * 0.26 - laneVelocity * 0.045
      );
      this.headGroup.position.set(sway * 0.05, 0.72, -0.54);
      this.headGroup.rotation.set(
        0.10 + Math.sin(skate * 2.2) * 0.06,
        -sway * 0.22,
        -sway * 0.20 - laneVelocity * 0.03
      );

      // Wide splayed slipping paws windmill-kicking furiously for balance
      this.frontLeftLeg.rotation.set(windmill * 1.15 - 0.35, 0, 0.58 + Math.abs(sway) * 0.24);
      this.frontRightLeg.rotation.set(-windmill * 1.15 - 0.35, 0, -0.58 - Math.abs(sway) * 0.24);
      this.backLeftLeg.rotation.set(-windmill * 1.05 + 0.32, 0, 0.52 + Math.abs(sway) * 0.20);
      this.backRightLeg.rotation.set(windmill * 1.05 + 0.32, 0, -0.52 - Math.abs(sway) * 0.20);

      // Asymmetrical flopping ears whipping out sideways with each slide
      this.leftEarPivot.rotation.set(
        0.35 + Math.abs(sway) * 0.38,
        0,
        -0.78 - Math.max(0, sway) * 0.65
      );
      this.rightEarPivot.rotation.set(
        0.35 + Math.abs(sway) * 0.38,
        0,
        0.78 + Math.max(0, -sway) * 0.65
      );

      // Helicopter balance spin on the tapered dachshund rat tail!
      const tailSpin = skate * 2.6;
      this.tailPivot.rotation.set(
        -0.18 + Math.sin(tailSpin) * 0.36,
        Math.cos(tailSpin) * 0.85,
        Math.sin(tailSpin) * 0.68
      );
      this.tailTipPivot.rotation.set(0, Math.sin(tailSpin) * 0.55, Math.cos(tailSpin) * 0.45);
    } else {
      this.isIceSkatingVisual = false;
      const gallop = Math.sin(this.runPhase);
      const gallopOpp = Math.sin(this.runPhase + 0.55);
      const bounce = Math.abs(Math.cos(this.runPhase)) * 0.105;

      this.bodyGroup.position.set(0, bounce, 0);
      this.bodyGroup.rotation.set(
        Math.cos(this.runPhase) * 0.08,
        0,
        -laneVelocity * 0.035
      );
      const headBob =
        mood === 'excited' || zoomiesActive || barkActive ? Math.sin(this.runPhase * 0.8) * 0.08 : 0;
      const headGlance =
        mood === 'nervous' && !zoomiesActive ? Math.sin(this.runPhase * 0.28) * 0.22 : 0;
      this.headGroup.position.set(0, 0.69 + bounce * 0.35, -0.54);
      this.headGroup.rotation.set(
        -Math.cos(this.runPhase) * 0.06 + headBob,
        headGlance,
        -laneVelocity * 0.025
      );

      this.frontLeftLeg.rotation.set(gallop * 0.95, 0, 0);
      this.frontRightLeg.rotation.set(gallopOpp * 0.95, 0, 0);
      this.backLeftLeg.rotation.set(-gallop * 0.92, 0, 0);
      this.backRightLeg.rotation.set(-gallopOpp * 0.92, 0, 0);

      const targetEarFlap =
        mood === 'panicked' && !zoomiesActive
          ? 0.95 + Math.abs(gallop) * 0.45
          : mood === 'nervous' && !zoomiesActive
            ? 0.55 + Math.abs(gallop) * 0.4
            : 0.25 + Math.abs(gallop) * 0.52;
      this.earLag += (targetEarFlap - this.earLag) * Math.min(1, dt * 14);
      const sweepPitch = mood === 'panicked' && !zoomiesActive ? 1.15 : mood === 'nervous' && !zoomiesActive ? 0.78 : 0.52;
      this.leftEarPivot.rotation.set(sweepPitch, 0, -0.26 - this.earLag);
      this.rightEarPivot.rotation.set(sweepPitch, 0, 0.26 + this.earLag);

      const wagSpeed = zoomiesActive ? 2.2 : mood === 'excited' || barkActive ? 1.9 : mood === 'happy' ? 1.45 : 0.9;
      const wagAmp = zoomiesActive ? 0.72 : mood === 'excited' || barkActive ? 0.65 : mood === 'happy' ? 0.48 : 0.14;
      const tailPitch = mood === 'panicked' && !zoomiesActive ? -0.45 : -0.15;
      const wag = Math.sin(this.runPhase * wagSpeed) * wagAmp;
      this.tailPivot.rotation.set(tailPitch, wag, 0);
      this.tailTipPivot.rotation.set(0, wag * 0.55, 0);
    }

    const sustainedBark = barkActive
      ? Math.max(barkPulseStrength, 0.58 + Math.sin(this.runPhase * 2.2) * 0.16)
      : barkPulseStrength;
    if (sustainedBark > 0.01) {
      this.headGroup.rotation.x += sustainedBark * 0.32;
      this.leftEarPivot.rotation.x += sustainedBark * 0.4;
      this.leftEarPivot.rotation.z -= sustainedBark * 0.22;
      this.rightEarPivot.rotation.x += sustainedBark * 0.4;
      this.rightEarPivot.rotation.z += sustainedBark * 0.22;
    }

    if (slowmoActive) {
      this.sniffPhase += dt * 34;
      const sniffBob = Math.sin(this.sniffPhase) * 0.024;
      this.noseMesh.position.set(0, -0.005 + sniffBob, -0.47);
      this.noseMesh.scale.set(
        1.18 + Math.sin(this.sniffPhase) * 0.12,
        0.86 - Math.sin(this.sniffPhase) * 0.08,
        0.92 + Math.cos(this.sniffPhase) * 0.08
      );
      this.noseGlint.position.set(-0.022, 0.022 + sniffBob, -0.525);
      this.headGroup.rotation.x -= 0.06 + Math.sin(this.sniffPhase * 0.5) * 0.05;
    } else {
      this.resetNosePose();
    }

    this.starHaloGroup.visible = mood === 'panicked' && !zoomiesActive;
    if (this.starHaloGroup.visible) {
      this.starHaloGroup.rotation.y += dt * 8.5;
      this.bodyGroup.rotation.z += Math.sin(this.runPhase * 1.5) * 0.14;
    }

    if (
      zoomiesActive ||
      barkActive ||
      bubbleHitsLeft > 0 ||
      slowmoActive ||
      glideActive ||
      multiplierActive ||
      magnetActive ||
      goldenTrailActive
    ) {
      this.auraRing.visible = true;
      const mat = this.auraRing.material as THREE.MeshBasicMaterial;
      mat.color.setHex(
        zoomiesActive
          ? 0x38bdf8
          : barkActive
            ? 0xa855f7
            : bubbleHitsLeft >= 2
              ? 0x22d3ee
              : bubbleHitsLeft === 1
                ? 0xfbbf24
                : slowmoActive
                  ? 0x818cf8
                  : glideActive
                    ? 0x38bdf8
                    : multiplierActive || goldenTrailActive
                      ? 0xffd43b
                      : 0xff7b54
      );
      const fastAura = zoomiesActive || barkActive || bubbleHitsLeft === 1;
      const pulse = 1 + Math.sin(this.runPhase * (fastAura ? 1.4 : 0.8)) * (fastAura ? 0.18 : 0.12);
      this.auraRing.scale.setScalar(pulse);
    } else {
      this.auraRing.visible = false;
    }
  }

  public setPosePinnedOnFloor(t: number): void {
    this.isIceSkatingVisual = false;
    this.applyFacialExpression('panicked', t);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = true;
    this.starHaloGroup.rotation.y = t * 9;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y = t * 14;
    }

    // Cartoon bounce right as net slams down (0.54s-0.95s), followed by frantic wiggling inside
    const scramble = Math.sin(t * 24);
    const squirm = Math.sin(t * 14);
    let impactHop = 0;
    let landSquash = 0;
    if (t >= 0.54 && t < 0.95) {
      const hopP = (t - 0.54) / 0.41;
      impactHop = Math.sin(hopP * Math.PI) * 0.26;
      if (hopP > 0.72) {
        landSquash = Math.sin(((hopP - 0.72) / 0.28) * Math.PI) * 0.18;
      }
    }

    this.squashPivot.scale.set(1.06 + landSquash, 0.88 - landSquash * 0.65, 1.04 + landSquash);
    this.bodyGroup.position.set(0, 0.06 + impactHop, 0.12);
    this.bodyGroup.rotation.set(0.08, squirm * 0.22, squirm * 0.10);

    this.headGroup.position.set(0, 0.64, -0.54);
    this.headGroup.rotation.set(-0.34, squirm * 0.34, squirm * -0.08);

    this.leftEarPivot.rotation.set(0.55, 0, -1.35 + squirm * 0.24);
    this.rightEarPivot.rotation.set(0.55, 0, 1.35 - squirm * 0.24);

    // Paws splayed out scrambling inside the clear net
    this.frontLeftLeg.rotation.set(-0.85 + scramble * 0.45, 0, 0.42);
    this.frontRightLeg.rotation.set(-0.85 - scramble * 0.45, 0, -0.42);
    this.backLeftLeg.rotation.set(0.85 - scramble * 0.45, 0, 0.42);
    this.backRightLeg.rotation.set(0.85 + scramble * 0.45, 0, -0.42);

    this.tailPivot.rotation.set(-0.45, squirm * 0.28, 0);
    this.tailTipPivot.rotation.set(0, squirm * 0.2, 0);
  }

  public resetPose(): void {
    this.isIceSkatingVisual = false;
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.squashScale.set(1, 1, 1);
    this.squashPivot.scale.set(1, 1, 1);
    this.bodyGroup.position.set(0, 0, 0);
    this.bodyGroup.rotation.set(0, 0, 0);
    this.headGroup.position.set(0, 0.69, -0.54);
    this.headGroup.rotation.set(0, 0, 0);
    this.leftEarPivot.rotation.set(0.18, 0, -0.22);
    this.rightEarPivot.rotation.set(0.18, 0, 0.22);
    this.frontLeftLeg.rotation.set(0, 0, 0);
    this.frontRightLeg.rotation.set(0, 0, 0);
    this.backLeftLeg.rotation.set(0, 0, 0);
    this.backRightLeg.rotation.set(0, 0, 0);
    this.tailPivot.rotation.set(-0.15, 0, 0);
    this.tailTipPivot.rotation.set(0, 0, 0);
  }

  /**
   * Hilarious Looney Tunes head-to-tail "wet-dog" ripple shake used during Continue countdown.
   * Turns Totoro broadside (~82°) so the camera sees his full stretched silhouette & whippy rat tail,
   * then smoothly snaps straight forward (0°) right before "GO!".
   */
  public setPoseWetDogShake(progress01: number, dt: number): void {
    this.isIceSkatingVisual = false;
    const p = Math.max(0, Math.min(1, progress01));
    this.applyFacialExpression(p > 0.35 ? 'excited' : 'nervous', p * 10);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y += dt * 16;
    }

    if (p >= 0.98) {
      this.resetPose();
      this.applyFacialExpression('excited', p * 10);
      return;
    }

    const smoothstep01 = (t: number): number => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };
    const sideEase =
      p < 0.12
        ? smoothstep01(p / 0.12)
        : p <= 0.80
          ? 1
          : 1 - smoothstep01((p - 0.80) / 0.18);
    // +1.43 rad (~82°) puts Totoro broadside (nose left, long rat tail right) to the chase camera
    this.squashPivot.rotation.set(0, 1.43 * sideEase, 0);

    const env = Math.sin(p * Math.PI);
    const wave = p * Math.PI * 12;

    const headRoll = Math.sin(wave) * 0.56 * env;
    const headYaw = Math.sin(wave * 0.9 + 0.4) * 0.30 * env;
    const earWhip = Math.sin(wave - 0.65) * 1.15 * env;
    const bodyRoll = Math.sin(wave - 1.1) * 0.30 * env;
    const tailWag = Math.sin(wave - 1.9) * 1.15 * env;
    const tailWhipPitch = Math.sin(wave * 1.5 - 2.1) * 0.22 * env;

    // Gentle drop onto the road in the opening 15% of the shake + snappy sprint-ready hop returning forward
    const dropSettle = p < 0.15 ? (1 - p / 0.15) * 0.14 : 0;
    const turnBackHop =
      p >= 0.80 ? Math.sin(((p - 0.80) / 0.18) * Math.PI) * 0.16 : 0;
    const squashPulse = Math.abs(Math.sin(wave * 0.5)) * 0.08 * env;
    const crouchReady = p >= 0.80 ? Math.sin(((p - 0.80) / 0.18) * Math.PI) * 0.06 : 0;
    this.squashPivot.scale.set(
      1 + squashPulse + crouchReady,
      1 - squashPulse * 0.6 - crouchReady * 0.5,
      1 + squashPulse * 0.5 + crouchReady
    );

    this.bodyGroup.position.set(
      0,
      dropSettle + turnBackHop + Math.abs(Math.sin(wave * 0.5)) * 0.04 * env,
      0
    );
    this.bodyGroup.rotation.set(0.06 * env - crouchReady * 0.9, bodyRoll * 0.4, bodyRoll);

    this.headGroup.position.set(0, 0.69 + dropSettle * 0.5, -0.54);
    this.headGroup.rotation.set(-0.08 * env, headYaw, headRoll);

    this.leftEarPivot.rotation.set(0.28 + 0.35 * env, 0, -0.26 - Math.max(-0.5, earWhip));
    this.rightEarPivot.rotation.set(0.28 + 0.35 * env, 0, 0.26 - Math.min(0.5, earWhip));

    // Sturdy braced paws during the shake-off
    this.frontLeftLeg.rotation.set(-0.18 * env, 0, 0.14 * env);
    this.frontRightLeg.rotation.set(-0.18 * env, 0, -0.14 * env);
    this.backLeftLeg.rotation.set(0.16 * env, 0, 0.12 * env);
    this.backRightLeg.rotation.set(0.16 * env, 0, -0.12 * env);

    this.tailPivot.rotation.set(-0.22 + tailWhipPitch * 0.4, tailWag, 0);
    this.tailTipPivot.rotation.set(tailWhipPitch, tailWag * 0.78, 0);
  }

  /**
   * Cute dachshund ear-scratch + quick final shake-off used during Minigame Exit countdown.
   * Turns to a readable 3/4 side profile (-60°) showing his right ear & hind leg clearly,
   * then pivots smoothly back to 0° for the final shake/hop into "GO!".
   */
  public setPoseEarScratch(progress01: number, dt: number): void {
    this.isIceSkatingVisual = false;
    const p = Math.max(0, Math.min(1, progress01));
    this.applyFacialExpression(p >= 0.7 ? 'excited' : 'happy', p * 12);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;
    this.auraRing.visible = false;
    this.bubbleShieldGroup.visible = false;
    this.setJumpHeight(0);

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y += dt * 10;
    }

    if (p >= 0.98) {
      this.resetPose();
      this.applyFacialExpression('excited', p * 12);
      return;
    }

    const smoothstep01 = (t: number): number => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };
    // -1.05 rad (~-60°) rotates Totoro's right side (rightEarPivot & backRightLeg) toward the chase camera
    const sideEase =
      p < 0.12
        ? smoothstep01(p / 0.12)
        : p <= 0.70
          ? 1
          : 1 - smoothstep01((p - 0.70) / 0.26);
    this.squashPivot.rotation.set(0, -1.05 * sideEase, 0);

    if (p < 0.70) {
      // Phase 1: Adorable tilted ear-scratch with hind right paw
      const sp = p / 0.70;
      const blendIn = Math.min(1, sp * 5);
      const blendOut = sp > 0.85 ? (1 - sp) / 0.15 : 1;
      const w = blendIn * blendOut;
      const scratchOsc = Math.sin(p * Math.PI * 16);

      this.squashPivot.scale.set(1 + 0.04 * w, 1 - 0.04 * w, 1);
      this.bodyGroup.position.set(0, 0.06 * w, 0);
      this.bodyGroup.rotation.set(0.18 * w, -0.06 * w, -0.14 * w);

      this.headGroup.position.set(0.03 * w, 0.67, -0.54);
      this.headGroup.rotation.set(0.08 * w, -0.18 * w, 0.28 * w);

      this.leftEarPivot.rotation.set(0.18, 0, -0.22 - 0.10 * w);
      this.rightEarPivot.rotation.set(0.28 + scratchOsc * 0.20 * w, 0, 0.34 + Math.abs(scratchOsc) * 0.28 * w);

      this.frontLeftLeg.rotation.set(-0.22 * w, 0, 0.08 * w);
      this.frontRightLeg.rotation.set(-0.18 * w, 0, -0.08 * w);
      this.backLeftLeg.rotation.set(-0.48 * w, 0.12 * w, 0.12 * w);
      this.backRightLeg.rotation.set(-1.32 * w + scratchOsc * 0.28 * w, -0.12 * w, -0.42 * w);

      const wag = Math.sin(p * Math.PI * 8) * 0.46;
      this.tailPivot.rotation.set(-0.12, wag, 0);
      this.tailTipPivot.rotation.set(0, wag * 0.6, 0);
    } else {
      // Phase 2: Quick happy head shake-off & eager little hop right on "1 -> GO!"
      const hp = (p - 0.70) / 0.28;
      const env = Math.sin(Math.min(1, hp) * Math.PI);
      const hopY = Math.sin(Math.min(1, hp) * Math.PI) * 0.22;
      const shake = Math.sin(hp * Math.PI * 8) * 0.36 * env;

      this.squashPivot.scale.set(1 - 0.06 * env, 1 + 0.10 * env, 1);
      this.bodyGroup.position.set(0, hopY, 0);
      this.bodyGroup.rotation.set(-0.08 * env, 0, shake * 0.25);

      this.headGroup.position.set(0, 0.69, -0.54);
      this.headGroup.rotation.set(0.06 * env, shake * 0.4, shake);

      this.leftEarPivot.rotation.set(0.32, 0, -0.26 - Math.abs(shake) * 0.75);
      this.rightEarPivot.rotation.set(0.32, 0, 0.26 + Math.abs(shake) * 0.75);

      this.frontLeftLeg.rotation.set(-0.35 * env, 0, 0);
      this.frontRightLeg.rotation.set(-0.35 * env, 0, 0);
      this.backLeftLeg.rotation.set(0.35 * env, 0, 0);
      this.backRightLeg.rotation.set(0.35 * env, 0, 0);

      const wag = Math.sin(hp * Math.PI * 10) * 0.85 * env;
      this.tailPivot.rotation.set(-0.22, wag, 0);
      this.tailTipPivot.rotation.set(0, wag * 0.65, 0);
    }
  }

  /**
   * Eager ready-bounce pose used during Pause resume countdown.
   * Respects airborne posture without snapping Totoro to ground y=0.
   */
  public setPoseReadyBounce(progress01: number, dt: number, isAirborne: boolean): void {
    this.isIceSkatingVisual = false;
    const p = Math.max(0, Math.min(1, progress01));
    const beatOsc = Math.abs(Math.sin(p * Math.PI * 3));
    this.applyFacialExpression('happy', p * 6);
    this.resetNosePose();
    this.squashPivot.visible = true;
    this.squashPivot.rotation.set(0, 0, 0);
    this.burrowMoundGroup.visible = false;
    this.acmeRocketGroup.visible = false;
    this.exclamationGroup.visible = false;
    this.starHaloGroup.visible = false;

    if (this.currentAccessory === 'propeller') {
      this.propellerRotor.rotation.y += dt * 10;
    }

    if (isAirborne) {
      // Hold mid-jump eager pose with gentle bob so unpausing mid-air feels seamless
      const earBob = Math.sin(p * Math.PI * 6) * 0.14;
      this.squashPivot.scale.set(0.94, 1.08, 0.96);
      this.bodyGroup.position.set(0, 0.06 + beatOsc * 0.03, 0);
      this.bodyGroup.rotation.set(-0.16, 0, 0);
      this.headGroup.position.set(0, 0.70, -0.54);
      this.headGroup.rotation.set(0.10, 0, 0);
      this.frontLeftLeg.rotation.set(-0.75, 0, 0.08);
      this.frontRightLeg.rotation.set(-0.62, 0, -0.08);
      this.backLeftLeg.rotation.set(0.84, 0, 0.08);
      this.backRightLeg.rotation.set(0.94, 0, -0.08);
      this.leftEarPivot.rotation.set(0.42, 0, -0.62 - earBob);
      this.rightEarPivot.rotation.set(0.42, 0, 0.62 + earBob);
      const wag = Math.sin(p * Math.PI * 8) * 0.32;
      this.tailPivot.rotation.set(-0.2, wag, 0);
      this.tailTipPivot.rotation.set(0, wag * 0.5, 0);
      return;
    }

    this.squashPivot.scale.set(1 + beatOsc * 0.06, 1 - beatOsc * 0.06, 1 + beatOsc * 0.04);
    this.bodyGroup.position.set(0, beatOsc * 0.06, 0);
    this.bodyGroup.rotation.set(0.06 * beatOsc, 0, 0);
    this.headGroup.position.set(0, 0.69 + beatOsc * 0.03, -0.54);
    this.headGroup.rotation.set(-0.08 * beatOsc, 0, 0);
    this.frontLeftLeg.rotation.set(-0.28 * beatOsc, 0, 0);
    this.frontRightLeg.rotation.set(-0.28 * beatOsc, 0, 0);
    this.backLeftLeg.rotation.set(0.26 * beatOsc, 0, 0);
    this.backRightLeg.rotation.set(0.26 * beatOsc, 0, 0);
    this.leftEarPivot.rotation.set(0.22 + beatOsc * 0.14, 0, -0.24 - beatOsc * 0.18);
    this.rightEarPivot.rotation.set(0.22 + beatOsc * 0.14, 0, 0.24 + beatOsc * 0.18);
    const wag = Math.sin(p * Math.PI * 9) * 0.48;
    this.tailPivot.rotation.set(-0.18, wag, 0);
    this.tailTipPivot.rotation.set(0, wag * 0.5, 0);
  }

  private applyFacialExpression(mood: TotoroMood, animTime: number, isBarking = false): void {
    const isShocked = mood === 'panicked';
    const isNervous = mood === 'nervous';

    const scleraScale = isShocked ? 1.36 : isNervous ? 1.20 : 1.0;
    const pupilScale = isShocked ? 0.48 : isNervous ? 0.68 : 1.0;

    this.leftEyeSclera.scale.set(0.95 * scleraScale, 1.24 * scleraScale, 0.62 * scleraScale);
    this.rightEyeSclera.scale.set(0.95 * scleraScale, 1.24 * scleraScale, 0.62 * scleraScale);
    this.leftPupilGroup.scale.setScalar(pupilScale);
    this.rightPupilGroup.scale.setScalar(pupilScale);

    const browLift = isShocked ? 0.045 : isNervous ? 0.025 : 0;
    this.leftBrow.position.y = 0.175 + browLift;
    this.rightBrow.position.y = 0.175 + browLift;

    const showOpenMouth = isShocked || isBarking;
    this.happyMouthGroup.visible = !showOpenMouth;
    this.shockedMouthGroup.visible = showOpenMouth;
    if (isBarking && !isShocked) {
      const barkPulse = 1.06 + Math.sin(animTime * 26) * 0.16;
      this.shockedMouthGroup.scale.set(1.12, barkPulse, 1.12);
    } else {
      this.shockedMouthGroup.scale.set(1, 1, 1);
    }

    this.leftBlush.visible = !isShocked && !isNervous;
    this.rightBlush.visible = !isShocked && !isNervous;

    if (!showOpenMouth) {
      const tongueBounce =
        mood === 'excited' ? Math.sin(animTime * 16) * 0.25 : Math.sin(animTime * 8) * 0.1;
      this.happyTongue.rotation.x = 0.85 + tongueBounce;
      this.happyTongue.scale.set(1.15, mood === 'excited' ? 1.26 : 1.0, 0.42);
    }

    this.surpriseBrowsGroup.visible = isShocked;
    this.sweatDropsGroup.visible = isShocked;
    if (isShocked) {
      this.surpriseBrowsGroup.position.y = 0.30 + Math.sin(animTime * 20) * 0.025;
      this.sweatDropsGroup.scale.setScalar(0.95 + Math.sin(animTime * 18) * 0.12);
    }
  }
}
