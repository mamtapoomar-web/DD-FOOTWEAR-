import * as THREE from 'three';
import type { VehicleSpec } from './types';

export interface VehicleInstance {
  spec: VehicleSpec;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Group[];
  headlightMeshes: THREE.Mesh[];
  brakeLightMeshes: THREE.Mesh[];
  headlightSpot: THREE.SpotLight;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  roll: number;
  pitch: number;
  isBraking: boolean;
  setLightsNightMode: (isNight: boolean) => void;
}

function makePlateTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fefce8';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 58);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(6, 6, 26, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IND', 19, 36);
  ctx.fillStyle = '#09090b';
  ctx.font = '700 28px monospace';
  ctx.fillText(text, 140, 42);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createVehicle(spec: VehicleSpec, shadowTex: THREE.CanvasTexture): VehicleInstance {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: spec.bodyColor,
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: spec.accentColor,
    roughness: 0.3,
    metalness: 0.8,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: '#18181b',
    roughness: 0.65,
    metalness: 0.2,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e5e7eb',
    roughness: 0.16,
    metalness: 0.96,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#1e293b',
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1.0,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#1c1d22',
    roughness: 0.92,
    metalness: 0.02,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: '#fefce8',
    emissive: '#fef08a',
    emissiveIntensity: 0.45,
    roughness: 0.1,
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: '#dc2626',
    emissive: '#ef4444',
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });

  const { length: L, width: W, height: H, kind } = spec;
  const wheelRadius = kind === 'suv' ? 0.41 : 0.35;
  const wheelWidth = kind === 'sports' || kind === 'roadster' ? 0.28 : 0.25;
  const chassisY = wheelRadius + 0.06;
  const lowerH = kind === 'suv' ? 0.64 : 0.48;

  // Ground contact shadow plane
  const cShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.45, L * 1.28),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  cShadow.rotation.x = -Math.PI / 2;
  cShadow.position.y = 0.02;
  root.add(cShadow);

  // Primary lower chassis
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(W, lowerH, L), paintMat);
  lowerBody.position.y = chassisY + lowerH * 0.42;
  lowerBody.castShadow = true;
  lowerBody.receiveShadow = true;
  bodyGroup.add(lowerBody);

  // Side skirts / splitter
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, 0.11, L + 0.08), darkMat);
  skirt.position.y = chassisY - 0.02;
  bodyGroup.add(skirt);

  // Front sculpted hood slope
  const hood = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.12, L * 0.34), paintMat);
  hood.position.set(0, chassisY + lowerH * 0.92, L * 0.26);
  hood.rotation.x = kind === 'sports' || kind === 'roadster' ? 0.11 : 0.05;
  hood.castShadow = true;
  bodyGroup.add(hood);

  // Cabin greenhouse
  const cabinL = kind === 'suv' ? L * 0.58 : kind === 'luxury' ? L * 0.48 : L * 0.4;
  const cabinH = Math.max(0.46, H - lowerH - wheelRadius * 0.72);
  const cabinZ = kind === 'suv' ? -L * 0.12 : -L * 0.05;

  if (kind === 'roadster') {
    // Open-top cockpit + raked windshield
    const cockpit = new THREE.Mesh(
      new THREE.BoxGeometry(W * 0.78, 0.22, L * 0.34),
      new THREE.MeshStandardMaterial({ color: spec.interiorColor, roughness: 0.78 }),
    );
    cockpit.position.set(0, chassisY + lowerH * 0.88, -0.15);
    bodyGroup.add(cockpit);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, 0.42, 0.06), glassMat);
    windshield.position.set(0, chassisY + lowerH * 1.15, 0.52);
    windshield.rotation.x = -0.62;
    bodyGroup.add(windshield);

    [-0.42, 0.42].forEach((rx) => {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 12, Math.PI), chromeMat);
      hoop.position.set(rx, chassisY + lowerH * 1.05, -0.82);
      bodyGroup.add(hoop);
    });
  } else {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, cabinH, cabinL), glassMat);
    cabin.position.set(0, chassisY + lowerH * 0.92 + cabinH * 0.42, cabinZ);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(W * 0.82, 0.09, cabinL * 0.84), paintMat);
    roof.position.set(0, chassisY + lowerH * 0.92 + cabinH * 0.88, cabinZ - 0.06);
    roof.castShadow = true;
    bodyGroup.add(roof);

    if (kind === 'suv') {
      [-W * 0.34, W * 0.34].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, cabinL * 0.72), chromeMat);
        rail.position.set(rx, chassisY + lowerH * 0.92 + cabinH * 0.97, cabinZ - 0.08);
        bodyGroup.add(rail);
      });
    }
  }

  // Rear sporty spoiler on sports & roadster
  if (kind === 'sports' || kind === 'roadster') {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(W * 0.88, 0.05, 0.24), trimMat);
    wing.position.set(0, chassisY + lowerH + 0.16, -L * 0.44);
    wing.castShadow = true;
    bodyGroup.add(wing);
    [-0.52, 0.52].forEach((px) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.12), darkMat);
      pylon.position.set(px, chassisY + lowerH + 0.06, -L * 0.44);
      bodyGroup.add(pylon);
    });
  }

  // Front grille + chrome surround
  const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.52, lowerH * 0.46, 0.06), darkMat);
  grille.position.set(0, chassisY + lowerH * 0.34, L * 0.505);
  bodyGroup.add(grille);

  const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.54, 0.04, 0.075), chromeMat);
  grilleBar.position.set(0, chassisY + lowerH * 0.4, L * 0.505);
  bodyGroup.add(grilleBar);

  // Side mirrors
  [-W * 0.52, W * 0.52].forEach((mx) => {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.12), paintMat);
    mirror.position.set(mx, chassisY + lowerH * 0.92, L * 0.18);
    bodyGroup.add(mirror);
  });

  // Headlights & Taillights
  const headlightMeshes: THREE.Mesh[] = [];
  const brakeLightMeshes: THREE.Mesh[] = [];
  [-W * 0.36, W * 0.36].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.07), headlightMat.clone());
    hl.position.set(lx, chassisY + lowerH * 0.56, L * 0.5);
    bodyGroup.add(hl);
    headlightMeshes.push(hl);

    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.06), brakeMat.clone());
    bl.position.set(lx, chassisY + lowerH * 0.62, -L * 0.5);
    bodyGroup.add(bl);
    brakeLightMeshes.push(bl);
  });

  // Dual exhaust pipes
  [-0.45, 0.45].forEach((ex) => {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.16, 10), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(ex, chassisY + 0.05, -L * 0.52);
    bodyGroup.add(pipe);
  });

  // License plates
  const plateMat = new THREE.MeshStandardMaterial({ map: makePlateTexture(spec.plate), roughness: 0.4 });
  const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), plateMat);
  frontPlate.position.set(0, chassisY + 0.12, L * 0.516);
  bodyGroup.add(frontPlate);
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.13), plateMat);
  rearPlate.rotation.y = Math.PI;
  rearPlate.position.set(0, chassisY + 0.24, -L * 0.512);
  bodyGroup.add(rearPlate);

  // Wheels on steering knuckles
  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const wheelPositions = [
    { x: -W * 0.48, z: L * 0.31, front: true },
    { x: W * 0.48, z: L * 0.31, front: true },
    { x: -W * 0.48, z: -L * 0.31, front: false },
    { x: W * 0.48, z: -L * 0.31, front: false },
  ];

  wheelPositions.forEach((wp) => {
    const pivot = new THREE.Group();
    pivot.position.set(wp.x, wheelRadius, wp.z);
    root.add(pivot);
    if (wp.front) frontSteerPivots.push(pivot);

    const wheelSpin = new THREE.Group();
    pivot.add(wheelSpin);
    wheels.push(wheelSpin);

    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius, wheelRadius, wheelWidth, 20),
      rubberMat,
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wheelSpin.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(wheelRadius * 0.64, wheelRadius * 0.64, wheelWidth + 0.02, 16),
      chromeMat,
    );
    rim.rotation.z = Math.PI / 2;
    wheelSpin.add(rim);

    // 5 alloy spokes
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(wheelWidth + 0.03, wheelRadius * 0.58, 0.045), trimMat);
      spoke.rotation.x = (s * Math.PI * 2) / 5;
      wheelSpin.add(spoke);
    }
  });

  // Real front spotlight for night driving
  const headlightSpot = new THREE.SpotLight('#fff7d6', 0, 32, Math.PI / 5, 0.55, 1.4);
  headlightSpot.position.set(0, chassisY + 0.5, L * 0.5);
  headlightSpot.target.position.set(0, 0, L * 0.5 + 14);
  root.add(headlightSpot);
  root.add(headlightSpot.target);

  root.position.set(spec.spawnX, 0, spec.spawnZ);
  root.rotation.y = spec.spawnYaw;

  const setLightsNightMode = (isNight: boolean) => {
    headlightMeshes.forEach((m) => {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = isNight ? 2.4 : 0.4;
    });
    headlightSpot.intensity = isNight ? 18 : 0;
  };

  return {
    spec,
    root,
    bodyGroup,
    wheels,
    frontSteerPivots,
    headlightMeshes,
    brakeLightMeshes,
    headlightSpot,
    x: spec.spawnX,
    z: spec.spawnZ,
    yaw: spec.spawnYaw,
    speed: 0,
    steerAngle: 0,
    roll: 0,
    pitch: 0,
    isBraking: false,
    setLightsNightMode,
  };
}
