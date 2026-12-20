import * as THREE from 'three';
import { FOOTWEAR_CATALOG } from './catalog';
import type { CharacterConfig } from './types';

export interface ArticulatedCharacter {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftForearm: THREE.Group;
  rightForearm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftShin: THREE.Group;
  rightShin: THREE.Group;
  dupattaGroup: THREE.Group;
  hairContainer: THREE.Group;
  outfitContainer: THREE.Group;
  leftShoe: THREE.Group;
  rightShoe: THREE.Group;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  topMat: THREE.MeshStandardMaterial;
  bottomMat: THREE.MeshStandardMaterial;
  dupattaMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  applyConfig: (cfg: CharacterConfig) => void;
  updateAnimation: (
    dt: number,
    elapsed: number,
    speed: number,
    isRunning: boolean,
    isGrounded: boolean,
    isSitting: boolean,
    isDriving: boolean,
    waveTimer: number,
  ) => void;
}

function makeHair(style: CharacterConfig['hairStyle'], hairMat: THREE.MeshStandardMaterial): THREE.Group {
  const g = new THREE.Group();
  // Hair cap
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.145, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.68),
    hairMat,
  );
  cap.position.y = 0.015;
  cap.castShadow = true;
  g.add(cap);

  // Side swept bangs
  const bangL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), hairMat);
  bangL.scale.set(1.2, 0.75, 0.9);
  bangL.position.set(-0.075, 0.07, 0.092);
  g.add(bangL);

  const bangR = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), hairMat);
  bangR.scale.set(1.2, 0.75, 0.9);
  bangR.position.set(0.075, 0.07, 0.092);
  g.add(bangR);

  if (style === 'ponytail') {
    const tie = new THREE.Mesh(
      new THREE.TorusGeometry(0.042, 0.014, 8, 14),
      new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35, metalness: 0.6 }),
    );
    tie.position.set(0, 0.03, -0.145);
    g.add(tie);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.32, 12), hairMat);
    tail.rotation.x = Math.PI - 0.32;
    tail.position.set(0, -0.09, -0.2);
    tail.castShadow = true;
    g.add(tail);
  } else if (style === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), hairMat);
    bun.position.set(0, 0.06, -0.155);
    bun.castShadow = true;
    g.add(bun);

    // Subtle marigold gajra ring
    const gajra = new THREE.Mesh(
      new THREE.TorusGeometry(0.078, 0.017, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.85 }),
    );
    gajra.position.set(0, 0.06, -0.14);
    g.add(gajra);
  } else {
    // long flowing hair
    const back = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.145, 0.38, 14), hairMat);
    back.scale.set(1.05, 1, 0.55);
    back.position.set(0, -0.14, -0.095);
    back.castShadow = true;
    g.add(back);
  }
  return g;
}

function buildFootShoe(shoeId: string): THREE.Group {
  const item = FOOTWEAR_CATALOG.find((s) => s.id === shoeId) ?? FOOTWEAR_CATALOG[0];
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: item.primaryColor, roughness: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({ color: item.accentColor, roughness: 0.35, metalness: 0.25 });
  const soleMat = new THREE.MeshStandardMaterial({ color: item.soleColor, roughness: 0.85 });

  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.032, 0.24), soleMat);
  sole.position.set(0, 0.016, 0.045);
  sole.castShadow = true;
  g.add(sole);

  const upperHeight = item.category === 'sandals' || item.category === 'slippers' ? 0.035 : 0.065;
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.094, upperHeight, 0.21), bodyMat);
  upper.position.set(0, 0.032 + upperHeight / 2, 0.04);
  g.add(upper);

  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.025, 0.06), accentMat);
  strap.position.set(0, 0.062, 0.07);
  g.add(strap);

  return g;
}

export function createDivyanshu(initialConfig: CharacterConfig): ArticulatedCharacter {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({
    color: initialConfig.skinColor,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: initialConfig.hairColor,
    roughness: 0.48,
    metalness: 0.12,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: initialConfig.topColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const bottomMat = new THREE.MeshStandardMaterial({
    color: initialConfig.bottomColor,
    roughness: 0.76,
    metalness: 0.02,
  });
  const dupattaMat = new THREE.MeshStandardMaterial({
    color: initialConfig.dupattaColor,
    roughness: 0.58,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#eab308',
    roughness: 0.25,
    metalness: 0.85,
  });

  // Torso (hips at y=0.92, shoulders at y=1.38)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.132, 0.42, 16), topMat);
  torso.scale.set(1.18, 1, 0.74);
  torso.position.y = 1.15;
  torso.castShadow = true;
  bodyPivot.add(torso);

  // Outfit accents container (kurti flare vs fusion jacket vs street belt)
  const outfitContainer = new THREE.Group();
  bodyPivot.add(outfitContainer);

  // Gold embroidered neckline trim
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.012, 8, 18), goldMat);
  collar.rotation.x = Math.PI / 2 - 0.1;
  collar.position.set(0, 1.345, 0.018);
  bodyPivot.add(collar);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.11, 12), skinMat);
  neck.position.y = 1.405;
  bodyPivot.add(neck);

  // Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.56, 0);
  bodyPivot.add(headGroup);

  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.132, 18, 16), skinMat);
  headMesh.scale.set(0.95, 1.08, 0.96);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Eyes, brows, smile & traditional bindi
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: '#1c120d', roughness: 0.15 });
  const lipMat = new THREE.MeshStandardMaterial({ color: '#b5455b', roughness: 0.45 });
  const bindiMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.35 });

  [-0.046, 0.046].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.019, 10, 8), eyeWhiteMat);
    eye.position.set(ex, 0.014, 0.114);
    headGroup.add(eye);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), pupilMat);
    pupil.position.set(ex, 0.014, 0.128);
    headGroup.add(pupil);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.008), hairMat);
    brow.position.set(ex, 0.044, 0.118);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    headGroup.add(brow);
  });

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.036, 8), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, -0.006, 0.13);
  headGroup.add(nose);

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.006, 8, 12, Math.PI),
    lipMat,
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.036, 0.117);
  headGroup.add(smile);

  const bindi = new THREE.Mesh(new THREE.CircleGeometry(0.009, 12), bindiMat);
  bindi.position.set(0, 0.056, 0.126);
  headGroup.add(bindi);

  // Jhumka gold earrings
  [-0.128, 0.128].forEach((x) => {
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), goldMat);
    stud.position.set(x, -0.018, 0.01);
    headGroup.add(stud);
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.028, 10), goldMat);
    bell.position.set(x, -0.045, 0.01);
    headGroup.add(bell);
  });

  // Hair container
  const hairContainer = new THREE.Group();
  headGroup.add(hairContainer);

  // Dupatta (scarf) draped over shoulders with sway
  const dupattaGroup = new THREE.Group();
  dupattaGroup.position.set(0, 1.34, 0);
  bodyPivot.add(dupattaGroup);

  const shoulderWrap = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.036, 8, 20), dupattaMat);
  shoulderWrap.rotation.x = Math.PI / 2 + 0.15;
  shoulderWrap.scale.set(1.12, 0.72, 1);
  dupattaGroup.add(shoulderWrap);

  const drapeTailL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.56, 0.022), dupattaMat);
  drapeTailL.position.set(-0.14, -0.26, -0.095);
  drapeTailL.rotation.x = 0.16;
  drapeTailL.castShadow = true;
  dupattaGroup.add(drapeTailL);

  const drapeTailR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.5, 0.022), dupattaMat);
  drapeTailR.position.set(0.14, -0.23, -0.095);
  drapeTailR.rotation.x = 0.14;
  drapeTailR.castShadow = true;
  dupattaGroup.add(drapeTailR);

  // Arms
  function createArm(side: -1 | 1) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.21, 1.31, 0);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.26, 10), topMat);
    sleeve.position.y = -0.11;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.25, 0);
    shoulder.add(forearm);

    const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.031, 0.24, 10), skinMat);
    armMesh.position.y = -0.12;
    armMesh.castShadow = true;
    forearm.add(armMesh);

    const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.006, 6, 12), goldMat);
    bangle.rotation.x = Math.PI / 2;
    bangle.position.y = -0.19;
    forearm.add(bangle);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), skinMat);
    hand.position.y = -0.25;
    forearm.add(hand);

    bodyPivot.add(shoulder);
    return { shoulder, forearm };
  }

  const armL = createArm(-1);
  const armR = createArm(1);

  // Legs
  function createLeg(side: -1 | 1) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, 0.92, 0);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.06, 0.44, 12), bottomMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hip.add(thigh);

    const shin = new THREE.Group();
    shin.position.set(0, -0.44, 0);
    hip.add(shin);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.41, 12), bottomMat);
    calf.position.y = -0.205;
    calf.castShadow = true;
    shin.add(calf);

    const shoeSocket = new THREE.Group();
    shoeSocket.position.set(0, -0.475, 0);
    shin.add(shoeSocket);

    bodyPivot.add(hip);
    return { hip, shin, shoeSocket };
  }

  const legL = createLeg(-1);
  const legR = createLeg(1);

  const leftShoe = new THREE.Group();
  const rightShoe = new THREE.Group();
  legL.shoeSocket.add(leftShoe);
  legR.shoeSocket.add(rightShoe);

  const rebuildOutfit = (cfg: CharacterConfig) => {
    while (outfitContainer.children.length > 0) {
      outfitContainer.remove(outfitContainer.children[0]);
    }
    if (cfg.outfitStyle === 'kurti') {
      // Flared modern Indian kurti skirt hem
      const flare = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.24, 0.34, 18, 1, false),
        topMat,
      );
      flare.scale.set(1.12, 1, 0.82);
      flare.position.y = 0.82;
      flare.castShadow = true;
      outfitContainer.add(flare);

      const border = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.012, 6, 20), goldMat);
      border.rotation.x = Math.PI / 2;
      border.scale.set(1.12, 0.82, 1);
      border.position.y = 0.655;
      outfitContainer.add(border);
      dupattaGroup.visible = true;
    } else if (cfg.outfitStyle === 'fusion') {
      // Indo-western peplum & wide palazzo sash
      const peplum = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.16, 16), topMat);
      peplum.scale.set(1.12, 1, 0.8);
      peplum.position.y = 0.92;
      outfitContainer.add(peplum);

      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.22), dupattaMat);
      sash.position.y = 1.0;
      outfitContainer.add(sash);
      dupattaGroup.visible = true;
    } else {
      // Modern city chic belt & cropped jacket edge
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.018, 8, 18), goldMat);
      belt.rotation.x = Math.PI / 2;
      belt.scale.set(1.14, 0.78, 1);
      belt.position.y = 0.96;
      outfitContainer.add(belt);
      dupattaGroup.visible = false;
    }
  };

  const applyConfig = (cfg: CharacterConfig) => {
    skinMat.color.set(cfg.skinColor);
    hairMat.color.set(cfg.hairColor);
    topMat.color.set(cfg.topColor);
    bottomMat.color.set(cfg.bottomColor);
    dupattaMat.color.set(cfg.dupattaColor);

    while (hairContainer.children.length > 0) {
      hairContainer.remove(hairContainer.children[0]);
    }
    hairContainer.add(makeHair(cfg.hairStyle, hairMat));

    rebuildOutfit(cfg);

    while (leftShoe.children.length > 0) leftShoe.remove(leftShoe.children[0]);
    while (rightShoe.children.length > 0) rightShoe.remove(rightShoe.children[0]);
    leftShoe.add(buildFootShoe(cfg.equippedShoeId));
    rightShoe.add(buildFootShoe(cfg.equippedShoeId));
  };

  applyConfig(initialConfig);

  let phase = 0;

  const updateAnimation = (
    dt: number,
    elapsed: number,
    speed: number,
    isRunning: boolean,
    isGrounded: boolean,
    isSitting: boolean,
    isDriving: boolean,
    waveTimer: number,
  ) => {
    if (isDriving) {
      bodyPivot.position.y = -0.35;
      legL.hip.rotation.x = -1.25;
      legR.hip.rotation.x = -1.25;
      legL.shin.rotation.x = 1.25;
      legR.shin.rotation.x = 1.25;
      armL.shoulder.rotation.x = -0.95;
      armR.shoulder.rotation.x = -0.95;
      armL.forearm.rotation.x = -0.35;
      armR.forearm.rotation.x = -0.35;
      return;
    }

    if (isSitting) {
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, -0.34, 10, dt);
      torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, -0.06, 10, dt);
      legL.hip.rotation.x = THREE.MathUtils.damp(legL.hip.rotation.x, -1.48, 10, dt);
      legR.hip.rotation.x = THREE.MathUtils.damp(legR.hip.rotation.x, -1.48, 10, dt);
      legL.shin.rotation.x = THREE.MathUtils.damp(legL.shin.rotation.x, 1.48, 10, dt);
      legR.shin.rotation.x = THREE.MathUtils.damp(legR.shin.rotation.x, 1.48, 10, dt);
      armL.shoulder.rotation.x = THREE.MathUtils.damp(armL.shoulder.rotation.x, -0.42, 8, dt);
      armR.shoulder.rotation.x = THREE.MathUtils.damp(armR.shoulder.rotation.x, -0.42, 8, dt);
      armL.shoulder.rotation.z = THREE.MathUtils.damp(armL.shoulder.rotation.z, 0.14, 8, dt);
      armR.shoulder.rotation.z = THREE.MathUtils.damp(armR.shoulder.rotation.z, -0.14, 8, dt);
      armL.forearm.rotation.x = THREE.MathUtils.damp(armL.forearm.rotation.x, -0.5, 8, dt);
      armR.forearm.rotation.x = THREE.MathUtils.damp(armR.forearm.rotation.x, -0.5, 8, dt);
      headGroup.rotation.y = Math.sin(elapsed * 0.8) * 0.14;
      dupattaGroup.rotation.x = 0.05;
      return;
    }

    const moving = speed > 0.2;
    if (moving && isGrounded) {
      phase += dt * (isRunning ? 12.5 : 7.8) * THREE.MathUtils.clamp(speed / (isRunning ? 7.5 : 4.2), 0.5, 1.25);
    }

    const amp = moving ? (isRunning ? 0.82 : 0.48) : 0;
    const bounce = moving && isGrounded ? Math.abs(Math.sin(phase)) * (isRunning ? 0.085 : 0.04) : Math.sin(elapsed * 2.2) * 0.012;

    bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, bounce, 14, dt);
    torso.rotation.x = THREE.MathUtils.damp(torso.rotation.x, isRunning && moving ? 0.14 : 0, 10, dt);

    if (!isGrounded) {
      // Mid-air jump pose
      legL.hip.rotation.x = THREE.MathUtils.damp(legL.hip.rotation.x, -0.42, 10, dt);
      legR.hip.rotation.x = THREE.MathUtils.damp(legR.hip.rotation.x, 0.35, 10, dt);
      legL.shin.rotation.x = THREE.MathUtils.damp(legL.shin.rotation.x, 0.55, 10, dt);
      legR.shin.rotation.x = THREE.MathUtils.damp(legR.shin.rotation.x, 0.4, 10, dt);
      armL.shoulder.rotation.x = THREE.MathUtils.damp(armL.shoulder.rotation.x, -0.7, 10, dt);
      armR.shoulder.rotation.x = THREE.MathUtils.damp(armR.shoulder.rotation.x, -0.7, 10, dt);
      dupattaGroup.rotation.x = THREE.MathUtils.damp(dupattaGroup.rotation.x, 0.5, 10, dt);
    } else {
      const targetL = Math.sin(phase) * amp;
      const targetR = -Math.sin(phase) * amp;
      legL.hip.rotation.x = THREE.MathUtils.damp(legL.hip.rotation.x, targetL, 14, dt);
      legR.hip.rotation.x = THREE.MathUtils.damp(legR.hip.rotation.x, targetR, 14, dt);
      legL.shin.rotation.x = THREE.MathUtils.damp(legL.shin.rotation.x, Math.max(0, -targetL * 0.8), 14, dt);
      legR.shin.rotation.x = THREE.MathUtils.damp(legR.shin.rotation.x, Math.max(0, -targetR * 0.8), 14, dt);

      armL.shoulder.rotation.x = THREE.MathUtils.damp(armL.shoulder.rotation.x, -targetL * 0.78, 14, dt);
      armL.shoulder.rotation.z = THREE.MathUtils.damp(armL.shoulder.rotation.z, 0.08, 10, dt);
      armL.forearm.rotation.x = THREE.MathUtils.damp(armL.forearm.rotation.x, moving ? -0.35 : -0.1, 10, dt);

      if (waveTimer > 0) {
        armR.shoulder.rotation.x = -0.3;
        armR.shoulder.rotation.z = -2.3 + Math.sin(elapsed * 14) * 0.28;
        armR.forearm.rotation.x = -0.3;
      } else {
        armR.shoulder.rotation.x = THREE.MathUtils.damp(armR.shoulder.rotation.x, -targetR * 0.78, 14, dt);
        armR.shoulder.rotation.z = THREE.MathUtils.damp(armR.shoulder.rotation.z, -0.08, 10, dt);
        armR.forearm.rotation.x = THREE.MathUtils.damp(armR.forearm.rotation.x, moving ? -0.35 : -0.1, 10, dt);
      }

      dupattaGroup.rotation.x = THREE.MathUtils.damp(
        dupattaGroup.rotation.x,
        (moving ? (isRunning ? 0.36 : 0.16) : 0.04) + Math.sin(elapsed * 3) * 0.04,
        8,
        dt,
      );
    }

    headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, 0, 6, dt);
  };

  return {
    root,
    bodyPivot,
    headGroup,
    leftArm: armL.shoulder,
    rightArm: armR.shoulder,
    leftForearm: armL.forearm,
    rightForearm: armR.forearm,
    leftLeg: legL.hip,
    rightLeg: legR.hip,
    leftShin: legL.shin,
    rightShin: legR.shin,
    dupattaGroup,
    hairContainer,
    outfitContainer,
    leftShoe,
    rightShoe,
    skinMat,
    hairMat,
    topMat,
    bottomMat,
    dupattaMat,
    goldMat,
    applyConfig,
    updateAnimation,
  };
}

/**
 * Lightweight staff NPC model for DD Footwear reception, showroom floor, office & warehouse.
 */
export function createStaffNPC(shirtColor: string, pantColor: string, skinColor: string, isFemale: boolean): THREE.Group {
  const g = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
  const pantMat = new THREE.MeshStandardMaterial({ color: pantColor, roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#1b1412', roughness: 0.55 });
  const badgeMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.3, metalness: 0.6 });

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.145, 0.5, 12), shirtMat);
  torso.position.y = 1.15;
  torso.castShadow = true;
  g.add(torso);

  // Company badge
  const badge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.015), badgeMat);
  badge.position.set(0.07, 1.24, 0.145);
  g.add(badge);

  [-0.085, 0.085].forEach((x) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.88, 10), pantMat);
    leg.position.set(x, 0.46, 0);
    leg.castShadow = true;
    g.add(leg);
    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.095, 0.06, 0.2),
      new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.6 }),
    );
    shoe.position.set(x, 0.03, 0.03);
    g.add(shoe);
  });

  [-0.21, 0.21].forEach((x) => {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.036, 0.52, 8), shirtMat);
    arm.position.set(x, 1.1, 0);
    arm.rotation.z = x < 0 ? 0.08 : -0.08;
    g.add(arm);
  });

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), skinMat);
  head.position.y = 1.54;
  head.castShadow = true;
  g.add(head);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat,
  );
  hair.position.y = 1.555;
  g.add(hair);

  if (isFemale) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), hairMat);
    bun.position.set(0, 1.55, -0.14);
    g.add(bun);
  }

  return g;
}
