import * as THREE from 'three';
import { FOOTWEAR_CATALOG } from './catalog';
import { createStaffNPC } from './character';
import { buildShoeDisplayModel } from './footwearModels';
import type { GameTextures } from './textures';
import type { InteractionKind } from './types';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  allowCar?: boolean;
}

export interface InteractableZone {
  id: string;
  kind: InteractionKind;
  x: number;
  z: number;
  radius: number;
  label: string;
  actionLabel: string;
  shoeId?: string;
  npcName?: string;
  npcRole?: string;
  npcGreeting?: string;
  seatPos?: THREE.Vector3;
  seatYaw?: number;
  seatLabel?: string;
}

export interface WorldRefs {
  group: THREE.Group;
  colliders: ColliderBox[];
  interactables: InteractableZone[];
  lampBulbs: THREE.MeshStandardMaterial[];
  lampLights: THREE.PointLight[];
  signMaterials: THREE.MeshStandardMaterial[];
  showroomLights: THREE.PointLight[];
  rotatingShoes: THREE.Object3D[];
  fountainDrops: THREE.Mesh[];
  npcGroups: THREE.Group[];
  setNightFactor: (factor: number) => void;
  setWetRoad: (wet: boolean) => void;
  roadMaterial: THREE.MeshStandardMaterial;
  getLocationName: (x: number, z: number) => string;
  bounds: number;
}

export function buildCityWorld(textures: GameTextures): WorldRefs {
  const group = new THREE.Group();
  const colliders: ColliderBox[] = [];
  const interactables: InteractableZone[] = [];
  const lampBulbs: THREE.MeshStandardMaterial[] = [];
  const lampLights: THREE.PointLight[] = [];
  const signMaterials: THREE.MeshStandardMaterial[] = [];
  const showroomLights: THREE.PointLight[] = [];
  const rotatingShoes: THREE.Object3D[] = [];
  const fountainDrops: THREE.Mesh[] = [];
  const npcGroups: THREE.Group[] = [];

  const addBoxCollider = (cx: number, cz: number, w: number, d: number) => {
    colliders.push({
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
    });
  };

  // --- 1. EXTENSIVE GROUND & HORIZON HILLS ---
  const grassMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    roughness: 0.94,
    metalness: 0.0,
  });
  const baseGround = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), grassMat);
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -0.02;
  baseGround.receiveShadow = true;
  group.add(baseGround);

  // Subtle rolling perimeter hills so world blends naturally into horizon fog
  const hillMat = new THREE.MeshStandardMaterial({ color: '#486e42', roughness: 0.95 });
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const dist = 128 + (i % 3) * 18;
    const radius = 26 + (i % 4) * 9;
    const hill = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
      hillMat,
    );
    hill.scale.set(1.5, 0.42 + (i % 3) * 0.14, 1.2);
    hill.position.set(Math.cos(angle) * dist, -2.5, Math.sin(angle) * dist);
    group.add(hill);
  }

  // --- 2. INDIAN CITY ROADS, BOULEVARDS & SIDEWALKS ---
  const roadMaterial = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughness: 0.86,
    metalness: 0.05,
  });
  const dashMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', polygonOffset: true, polygonOffsetFactor: -2 });
  const yellowLineMat = new THREE.MeshBasicMaterial({ color: '#facc15', polygonOffset: true, polygonOffsetFactor: -2 });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: textures.sidewalk, roughness: 0.88 });

  // Main East-West boulevard (z = 0, width = 16)
  const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(190, 16), roadMaterial);
  ewRoad.rotation.x = -Math.PI / 2;
  ewRoad.position.set(0, 0.01, 0);
  ewRoad.receiveShadow = true;
  group.add(ewRoad);

  // Main North-South avenue (x = 0, z from -6 to 88)
  const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(16, 102), roadMaterial);
  nsRoad.rotation.x = -Math.PI / 2;
  nsRoad.position.set(0, 0.011, 44);
  nsRoad.receiveShadow = true;
  group.add(nsRoad);

  // Outer loop roads (East x=34, West x=-34, South z=56)
  const eastRoad = new THREE.Mesh(new THREE.PlaneGeometry(11, 92), roadMaterial);
  eastRoad.rotation.x = -Math.PI / 2;
  eastRoad.position.set(28, 0.011, 20);
  eastRoad.receiveShadow = true;
  group.add(eastRoad);

  const westRoad = new THREE.Mesh(new THREE.PlaneGeometry(11, 92), roadMaterial);
  westRoad.rotation.x = -Math.PI / 2;
  westRoad.position.set(-28, 0.011, 20);
  westRoad.receiveShadow = true;
  group.add(westRoad);

  const southRoad = new THREE.Mesh(new THREE.PlaneGeometry(160, 12), roadMaterial);
  southRoad.rotation.x = -Math.PI / 2;
  southRoad.position.set(0, 0.011, 58);
  southRoad.receiveShadow = true;
  group.add(southRoad);

  // Center double yellow / white dashed markings
  for (let x = -88; x <= 88; x += 8) {
    if (Math.abs(x) < 10) continue;
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.24), dashMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(x, 0.02, 0);
    group.add(d);
  }
  for (let z = 12; z <= 88; z += 8) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 3.6), dashMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(0, 0.02, z);
    group.add(d);
  }
  for (let x = -72; x <= 72; x += 8) {
    const d = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.2), yellowLineMat);
    d.rotation.x = -Math.PI / 2;
    d.position.set(x, 0.02, 58);
    group.add(d);
  }

  // Zebra crossings near DD Footwear HQ entrance
  for (let i = -3; i <= 3; i++) {
    const zStripe = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.2), dashMat);
    zStripe.rotation.x = -Math.PI / 2;
    zStripe.position.set(i * 2.1, 0.022, -6.2);
    group.add(zStripe);
  }

  // Grand entrance plaza directly south of DD Footwear Company HQ
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(44, 0.14, 14), sidewalkMat);
  plaza.position.set(0, 0.06, -14.5);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Decorative Rangoli medallion on the grand plaza
  const rangoli = new THREE.Mesh(
    new THREE.CircleGeometry(3.6, 36),
    new THREE.MeshStandardMaterial({
      map: textures.rangoli,
      transparent: true,
      roughness: 0.7,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
  );
  rangoli.rotation.x = -Math.PI / 2;
  rangoli.position.set(0, 0.138, -11.5);
  group.add(rangoli);

  // Sidewalks along main boulevard
  const swSouth = new THREE.Mesh(new THREE.BoxGeometry(190, 0.14, 3.2), sidewalkMat);
  swSouth.position.set(0, 0.06, 9.6);
  swSouth.receiveShadow = true;
  group.add(swSouth);

  // --- 3. DD FOOTWEAR COMPANY HEADQUARTERS (WALKABLE MULTI-ZONE SHOWROOM!) ---
  const hqGroup = new THREE.Group();
  const hqZ = -26;
  const hqW = 36;
  const hqD = 22;
  const hqH = 8.2;
  const wallT = 0.6;
  const floorY = 0.18;

  const sandstoneMat = new THREE.MeshStandardMaterial({ color: '#e6d5bc', roughness: 0.78 });
  const maroonMat = new THREE.MeshStandardMaterial({ color: '#4c1628', roughness: 0.48, metalness: 0.12 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.25, metalness: 0.85 });
  const marbleMat = new THREE.MeshStandardMaterial({ map: textures.marbleFloor, roughness: 0.22, metalness: 0.08 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.woodFloor, roughness: 0.48 });
  const concreteMat = new THREE.MeshStandardMaterial({ map: textures.concrete, roughness: 0.88 });
  const showroomGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#d8ecf5',
    transparent: true,
    opacity: 0.26,
    roughness: 0.08,
    metalness: 0.1,
    depthWrite: false,
  });

  // Main Showroom Floor (Marble)
  const mainFloor = new THREE.Mesh(new THREE.BoxGeometry(hqW, floorY, hqD), marbleMat);
  mainFloor.position.set(0, floorY / 2, hqZ);
  mainFloor.receiveShadow = true;
  hqGroup.add(mainFloor);

  // Office Floor Overlay (Warm Wood, East interior wing x: 8..17.5, z: -26..-16)
  const officeFloor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.03, 9.6), woodMat);
  officeFloor.position.set(12.6, floorY + 0.015, -20.6);
  officeFloor.receiveShadow = true;
  hqGroup.add(officeFloor);

  // Warehouse Floor Overlay (Industrial Concrete, Back wing z: -36.5..-29)
  const whFloor = new THREE.Mesh(new THREE.BoxGeometry(34.6, 0.03, 7.2), concreteMat);
  whFloor.position.set(0, floorY + 0.015, -33);
  whFloor.receiveShadow = true;
  hqGroup.add(whFloor);

  // Front Wall (Left & Right of wide 8m open glass entrance!)
  const frontZ = hqZ + hqD / 2; // -15
  [-11, 11].forEach((fx) => {
    // Low marble knee wall
    const knee = new THREE.Mesh(new THREE.BoxGeometry(14, 0.9, wallT), sandstoneMat);
    knee.position.set(fx, floorY + 0.45, frontZ);
    knee.castShadow = true;
    knee.receiveShadow = true;
    hqGroup.add(knee);
    // Huge panoramic glass window
    const glass = new THREE.Mesh(new THREE.BoxGeometry(14, 5.4, 0.18), showroomGlassMat);
    glass.position.set(fx, floorY + 3.6, frontZ);
    glass.renderOrder = 2;
    hqGroup.add(glass);
    // Collider for closed window flanks
    addBoxCollider(fx, frontZ, 14, wallT);
  });

  // Grand entrance portal arch (gold + maroon)
  const doorFrameL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.8, 1.4), maroonMat);
  doorFrameL.position.set(-4.4, floorY + 3.4, frontZ + 0.1);
  doorFrameL.castShadow = true;
  hqGroup.add(doorFrameL);

  const doorFrameR = doorFrameL.clone();
  doorFrameR.position.x = 4.4;
  hqGroup.add(doorFrameR);

  const entranceCanopy = new THREE.Mesh(new THREE.BoxGeometry(13, 0.7, 4.4), maroonMat);
  entranceCanopy.position.set(0, floorY + 5.9, frontZ + 2.0);
  entranceCanopy.castShadow = true;
  hqGroup.add(entranceCanopy);

  const canopyGold = new THREE.Mesh(new THREE.BoxGeometry(13.2, 0.16, 4.6), goldMat);
  canopyGold.position.set(0, floorY + 6.26, frontZ + 2.0);
  hqGroup.add(canopyGold);

  // Exterior Sandstone Columns across the facade
  [-17.4, -10.5, -4.4, 4.4, 10.5, 17.4].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, hqH, 14), sandstoneMat);
    col.position.set(cx, floorY + hqH / 2, frontZ + 0.45);
    col.castShadow = true;
    hqGroup.add(col);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 14), goldMat);
    band.position.set(cx, floorY + 0.65, frontZ + 0.45);
    hqGroup.add(band);
  });

  // Side Walls & Back Wall
  [-hqW / 2, hqW / 2].forEach((sx) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(wallT, hqH, hqD), sandstoneMat);
    wall.position.set(sx, floorY + hqH / 2, hqZ);
    wall.castShadow = true;
    wall.receiveShadow = true;
    hqGroup.add(wall);
    addBoxCollider(sx, hqZ, wallT, hqD);
  });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(hqW, hqH, wallT), sandstoneMat);
  backWall.position.set(0, floorY + hqH / 2, hqZ - hqD / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  hqGroup.add(backWall);
  addBoxCollider(0, hqZ - hqD / 2, hqW, wallT);

  // Roof + Decorative Parapet + Skylight Trim
  const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(hqW + 1.2, 0.8, hqD + 1.2), maroonMat);
  roofSlab.position.set(0, floorY + hqH + 0.3, hqZ);
  roofSlab.castShadow = true;
  hqGroup.add(roofSlab);

  const roofGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(hqW + 1.5, 0.25, hqD + 1.5), goldMat);
  roofGoldTrim.position.set(0, floorY + hqH + 0.72, hqZ);
  hqGroup.add(roofGoldTrim);

  // Massive Illuminated Signboards: DD FOOTWEAR COMPANY
  const signMatFront = new THREE.MeshStandardMaterial({
    map: textures.ddSign,
    emissive: '#ffffff',
    emissiveMap: textures.ddSign,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  signMaterials.push(signMatFront);

  const mainSignBoard = new THREE.Mesh(new THREE.BoxGeometry(16, 3.2, 0.35), signMatFront);
  mainSignBoard.position.set(0, floorY + hqH + 2.35, frontZ + 0.55);
  hqGroup.add(mainSignBoard);

  const signBackFrame = new THREE.Mesh(new THREE.BoxGeometry(16.4, 3.5, 0.28), goldMat);
  signBackFrame.position.set(0, floorY + hqH + 2.35, frontZ + 0.38);
  hqGroup.add(signBackFrame);

  const roofSignMat = new THREE.MeshStandardMaterial({
    map: textures.ddRoofSign,
    emissive: '#fff3c4',
    emissiveMap: textures.ddRoofSign,
    emissiveIntensity: 0.4,
    roughness: 0.25,
  });
  signMaterials.push(roofSignMat);

  const canopySign = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.45, 0.16), roofSignMat);
  canopySign.position.set(0, floorY + 6.95, frontZ + 4.18);
  hqGroup.add(canopySign);

  // Interior Warm Showroom Ceiling Lighting
  [
    [-8, -21],
    [0, -21],
    [8, -21],
    [0, -31],
  ].forEach(([lx, lz]) => {
    const fixture = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 0.9, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fef3c7', emissiveIntensity: 1.0 }),
    );
    fixture.position.set(lx, floorY + hqH - 0.18, lz);
    hqGroup.add(fixture);

    const pLight = new THREE.PointLight('#fff4d8', 22, 26, 1.3);
    pLight.position.set(lx, floorY + hqH - 0.8, lz);
    hqGroup.add(pLight);
    showroomLights.push(pLight);
  });

  // Interior dividing wall between Showroom & Warehouse (with wide 7m central archway)
  [-11.2, 11.2].forEach((wx) => {
    const divWall = new THREE.Mesh(new THREE.BoxGeometry(13.2, 5.2, 0.4), sandstoneMat);
    divWall.position.set(wx, floorY + 2.6, -29.2);
    hqGroup.add(divWall);
    addBoxCollider(wx, -29.2, 13.2, 0.4);
  });

  // Executive Office glass partition (East interior corner, doorway on west edge)
  const officeGlass1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.2, 5.6), showroomGlassMat);
  officeGlass1.position.set(7.6, floorY + 2.1, -18.2);
  hqGroup.add(officeGlass1);
  addBoxCollider(7.6, -18.2, 0.25, 5.6);

  const officeDesk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.82, 1.4), maroonMat);
  officeDesk.position.set(13.2, floorY + 0.41, -21.2);
  officeDesk.castShadow = true;
  hqGroup.add(officeDesk);
  addBoxCollider(13.2, -21.2, 3.2, 1.4);

  // Laptop on executive desk
  const laptopBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.42), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.25 }));
  laptopBase.position.set(13.2, floorY + 0.84, -21.2);
  hqGroup.add(laptopBase);
  const laptopScreen = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.03), new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.35 }));
  laptopScreen.position.set(13.2, floorY + 1.04, -21.4);
  laptopScreen.rotation.x = -0.18;
  hqGroup.add(laptopScreen);

  // Office Executive Chair (Interactive Sit!)
  const officeChair = new THREE.Group();
  officeChair.position.set(13.2, floorY, -22.5);
  const chSeat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.72), new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.5 }));
  chSeat.position.y = 0.52;
  officeChair.add(chSeat);
  const chBack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.88, 0.14), new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.5 }));
  chBack.position.set(0, 0.96, -0.32);
  officeChair.add(chBack);
  const chPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.5, 10), goldMat);
  chPost.position.y = 0.25;
  officeChair.add(chPost);
  hqGroup.add(officeChair);
  interactables.push({
    id: 'seat-office',
    kind: 'seat',
    x: 13.2,
    z: -22.5,
    radius: 2.2,
    label: 'Executive Chair',
    actionLabel: 'Sit',
    seatPos: new THREE.Vector3(13.2, floorY + 0.02, -22.45),
    seatYaw: 0,
    seatLabel: 'Executive Office',
  });

  // Reception Desk & Backdrop (Near entrance right side)
  const recDesk = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.05, 1.3), maroonMat);
  recDesk.position.set(-10.5, floorY + 0.525, -24.5);
  recDesk.castShadow = true;
  hqGroup.add(recDesk);
  const recTop = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 1.5), marbleMat);
  recTop.position.set(-10.5, floorY + 1.1, -24.5);
  hqGroup.add(recTop);
  addBoxCollider(-10.5, -24.5, 4.6, 1.3);

  const recBackdrop = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.8, 0.2),
    new THREE.MeshStandardMaterial({ map: textures.ddBackdrop, roughness: 0.35 }),
  );
  recBackdrop.position.set(-10.5, floorY + 2.5, -28.8);
  hqGroup.add(recBackdrop);

  // Receptionist NPC (Priya Verma)
  const priya = createStaffNPC('#be185d', '#1e293b', '#d99e76', true);
  priya.position.set(-10.5, floorY, -25.8);
  hqGroup.add(priya);
  npcGroups.push(priya);
  interactables.push({
    id: 'npc-priya',
    kind: 'npc',
    x: -10.5,
    z: -24.2,
    radius: 3.1,
    label: 'Priya Verma',
    actionLabel: 'Talk',
    npcName: 'Priya Verma',
    npcRole: 'Reception · DD Footwear Company',
    npcGreeting: 'Namaste Divyanshu! Explore the sneaker, sandal, formal shoe, and slipper displays!',
  });

  // Store Manager NPC (Rajesh Sharma)
  const rajesh = createStaffNPC('#0f766e', '#1e293b', '#b87e58', false);
  rajesh.position.set(-3.2, floorY, -21.0);
  rajesh.rotation.y = 0.6;
  hqGroup.add(rajesh);
  npcGroups.push(rajesh);
  interactables.push({
    id: 'npc-rajesh',
    kind: 'npc',
    x: -3.2,
    z: -21.0,
    radius: 2.8,
    label: 'Rajesh Sharma',
    actionLabel: 'Talk',
    npcName: 'Rajesh Sharma',
    npcRole: 'Store Manager · DD HQ',
    npcGreeting: 'Welcome to DD Footwear Company! All 8 signature designs are on display right now.',
  });

  // Central Circular Hero Plinth in Showroom
  const plinthBase = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 0.55, 28), maroonMat);
  plinthBase.position.set(0, floorY + 0.275, -21.8);
  plinthBase.receiveShadow = true;
  hqGroup.add(plinthBase);
  const plinthTrim = new THREE.Mesh(new THREE.TorusGeometry(2.9, 0.08, 8, 32), goldMat);
  plinthTrim.rotation.x = Math.PI / 2;
  plinthTrim.position.set(0, floorY + 0.56, -21.8);
  hqGroup.add(plinthTrim);
  addBoxCollider(0, -21.8, 4.4, 4.4);

  // Featured rotating centerpiece sneaker
  const heroShoe = buildShoeDisplayModel(FOOTWEAR_CATALOG[0], 2.6);
  heroShoe.position.set(0, floorY + 0.72, -21.8);
  hqGroup.add(heroShoe);
  rotatingShoes.push(heroShoe);

  // 8 Footwear Display Pedestals (4 categories: Sneakers, Shoes, Sandals, Slippers!)
  const displayPositions = [
    { x: -13.5, z: -18.5, yaw: Math.PI / 2 },
    { x: -13.5, z: -21.8, yaw: Math.PI / 2 },
    { x: -6.2, z: -18.5, yaw: 0 },
    { x: -6.2, z: -25.6, yaw: 0 },
    { x: 4.5, z: -18.5, yaw: 0 },
    { x: 4.5, z: -25.6, yaw: 0 },
    { x: 10.6, z: -26.5, yaw: -Math.PI / 4 },
    { x: 14.8, z: -26.5, yaw: -Math.PI / 4 },
  ];

  const pedMat = new THREE.MeshStandardMaterial({ color: '#f5f0e6', roughness: 0.35 });
  FOOTWEAR_CATALOG.forEach((item, idx) => {
    const pos = displayPositions[idx % displayPositions.length];
    const ped = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.96, 1.1), pedMat);
    ped.position.set(pos.x, floorY + 0.48, pos.z);
    ped.castShadow = true;
    ped.receiveShadow = true;
    hqGroup.add(ped);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.16), goldMat);
    topPlate.position.set(pos.x, floorY + 0.98, pos.z);
    hqGroup.add(topPlate);

    const shoeModel = buildShoeDisplayModel(item, 1.65);
    shoeModel.position.set(pos.x, floorY + 1.05, pos.z);
    shoeModel.rotation.y = pos.yaw;
    hqGroup.add(shoeModel);
    rotatingShoes.push(shoeModel);

    // Subtle floor ring marking interactive shoe rack
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.1, 24),
      new THREE.MeshBasicMaterial({ color: '#eab308', side: THREE.DoubleSide, transparent: true, opacity: 0.55 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, floorY + 0.025, pos.z);
    hqGroup.add(ring);

    interactables.push({
      id: `shoe-${item.id}`,
      kind: 'shoe',
      x: pos.x,
      z: pos.z,
      radius: 2.35,
      label: item.name,
      actionLabel: 'Inspect',
      shoeId: item.id,
    });
  });

  // Showroom Velvet Try-On Sofa (Interactive Sit!)
  const sofaGroup = new THREE.Group();
  sofaGroup.position.set(0, floorY, -17.5);
  const velvetMat = new THREE.MeshStandardMaterial({ color: '#881337', roughness: 0.78 });
  const sBase = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 0.95), velvetMat);
  sBase.position.y = 0.28;
  sBase.castShadow = true;
  sofaGroup.add(sBase);
  const sBack = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.52, 0.2), velvetMat);
  sBack.position.set(0, 0.65, -0.38);
  sofaGroup.add(sBack);
  hqGroup.add(sofaGroup);
  interactables.push({
    id: 'seat-showroom-sofa',
    kind: 'seat',
    x: 0,
    z: -17.5,
    radius: 2.2,
    label: 'Try-On Sofa',
    actionLabel: 'Sit',
    seatPos: new THREE.Vector3(0, floorY + 0.02, -17.35),
    seatYaw: 0,
    seatLabel: 'Showroom Lounge',
  });

  // Warehouse Steel Racks & Footwear Cartons
  const rackMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.75, roughness: 0.35 });
  const boxColors = ['#e11d48', '#2563eb', '#d97706', '#0f766e', '#7c3aed', '#f59e0b'];
  [-12.5, -6.5, 6.5, 12.5].forEach((rx) => {
    // Rack uprights
    [-1.8, 1.8].forEach((ox) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4.6, 1.4), rackMat);
      post.position.set(rx + ox, floorY + 2.3, -34.2);
      hqGroup.add(post);
    });
    // Shelves + shoe cartons
    [1.1, 2.3, 3.5].forEach((sy, sIdx) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 1.45), rackMat);
      shelf.position.set(rx, floorY + sy, -34.2);
      hqGroup.add(shelf);
      for (let b = -1.2; b <= 1.2; b += 0.8) {
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.56, 0.86),
          new THREE.MeshStandardMaterial({ color: boxColors[(sIdx + Math.round(b + 2)) % boxColors.length], roughness: 0.75 }),
        );
        box.position.set(rx + b, floorY + sy + 0.33, -34.2);
        hqGroup.add(box);
      }
    });
    addBoxCollider(rx, -34.2, 3.9, 1.5);
  });

  // Warehouse Staff NPC (Vikram Singh)
  const vikram = createStaffNPC('#1d4ed8', '#334155', '#a86b43', false);
  vikram.position.set(2.2, floorY, -32.2);
  vikram.rotation.y = -0.35;
  hqGroup.add(vikram);
  npcGroups.push(vikram);
  interactables.push({
    id: 'npc-vikram',
    kind: 'npc',
    x: 2.2,
    z: -32.2,
    radius: 2.8,
    label: 'Vikram Singh',
    actionLabel: 'Talk',
    npcName: 'Vikram Singh',
    npcRole: 'Warehouse Supervisor',
    npcGreeting: 'Everything is stocked! Monsoon slippers and Aero Pulse runners are moving fastest today.',
  });

  group.add(hqGroup);

  // --- 4. SUNRISE SHOPPING MALL (EAST DISTRICT) ---
  const mallGroup = new THREE.Group();
  const mallX = 52;
  const mallZ = -22;
  const mallMat = new THREE.MeshStandardMaterial({ color: '#f1e7db', roughness: 0.65 });
  const mallAccent = new THREE.MeshStandardMaterial({ color: '#9f1239', roughness: 0.45 });
  const mallBody = new THREE.Mesh(new THREE.BoxGeometry(28, 12.5, 20), mallMat);
  mallBody.position.set(mallX, 6.25, mallZ);
  mallBody.castShadow = true;
  mallBody.receiveShadow = true;
  mallGroup.add(mallBody);
  addBoxCollider(mallX, mallZ, 28, 20);

  const mallAtrium = new THREE.Mesh(
    new THREE.BoxGeometry(12, 9.5, 2.2),
    new THREE.MeshPhysicalMaterial({ color: '#38bdf8', transparent: true, opacity: 0.48, roughness: 0.12 }),
  );
  mallAtrium.position.set(mallX, 4.75, mallZ + 10.1);
  mallGroup.add(mallAtrium);

  const mallStripe = new THREE.Mesh(new THREE.BoxGeometry(28.6, 1.1, 20.6), mallAccent);
  mallStripe.position.set(mallX, 12.2, mallZ);
  mallGroup.add(mallStripe);

  const mallSignMat = new THREE.MeshStandardMaterial({
    map: textures.mallSign,
    emissive: '#ffffff',
    emissiveMap: textures.mallSign,
    emissiveIntensity: 0.4,
    roughness: 0.25,
  });
  signMaterials.push(mallSignMat);
  const mallSignMesh = new THREE.Mesh(new THREE.BoxGeometry(14, 3.2, 0.3), mallSignMat);
  mallSignMesh.position.set(mallX, 10.8, mallZ + 10.6);
  mallGroup.add(mallSignMesh);

  group.add(mallGroup);

  // --- 5. LOTUS CITY PARK (WEST DISTRICT) ---
  const parkGroup = new THREE.Group();
  const parkX = -50;
  const parkZ = -20;

  // Paved circular plaza + walkways
  const parkWalk = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.4, 0.12, 32), sidewalkMat);
  parkWalk.position.set(parkX, 0.05, parkZ);
  parkWalk.receiveShadow = true;
  parkGroup.add(parkWalk);

  // Tiered Water Fountain
  const fountainBasin = new THREE.Mesh(
    new THREE.CylinderGeometry(3.8, 4.1, 0.9, 24),
    sandstoneMat,
  );
  fountainBasin.position.set(parkX, 0.45, parkZ);
  fountainBasin.castShadow = true;
  parkGroup.add(fountainBasin);
  addBoxCollider(parkX, parkZ, 7.2, 7.2);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#0ea5e9',
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.85,
  });
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 0.2, 24), waterMat);
  waterDisc.position.set(parkX, 0.82, parkZ);
  parkGroup.add(waterDisc);

  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 2.2, 16), sandstoneMat);
  spout.position.set(parkX, 1.4, parkZ);
  parkGroup.add(spout);

  const topBowl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.4, 0.45, 16), sandstoneMat);
  topBowl.position.set(parkX, 2.4, parkZ);
  parkGroup.add(topBowl);

  // Animated water fountain drops
  const dropMat = new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.82 });
  for (let i = 0; i < 12; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), dropMat);
    drop.userData = { angle: (i / 12) * Math.PI * 2, phase: (i / 12) * 1.4 };
    drop.position.set(parkX, 2.8, parkZ);
    parkGroup.add(drop);
    fountainDrops.push(drop);
  }

  // Park Benches (Interactive Sit!)
  [
    { x: parkX + 6.4, z: parkZ, yaw: -Math.PI / 2 },
    { x: parkX - 6.4, z: parkZ, yaw: Math.PI / 2 },
  ].forEach((b, idx) => {
    const bench = new THREE.Group();
    bench.position.set(b.x, 0.08, b.z);
    bench.rotation.y = b.yaw;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.56), woodMat);
    plank.position.y = 0.46;
    plank.castShadow = true;
    bench.add(plank);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.44, 0.08), woodMat);
    back.position.set(0, 0.76, -0.25);
    bench.add(back);
    [-0.85, 0.85].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.48), rackMat);
      leg.position.set(lx, 0.23, 0);
      bench.add(leg);
    });
    parkGroup.add(bench);
    interactables.push({
      id: `seat-park-${idx}`,
      kind: 'seat',
      x: b.x,
      z: b.z,
      radius: 2.2,
      label: 'Park Bench',
      actionLabel: 'Sit',
      seatPos: new THREE.Vector3(b.x, 0.06, b.z),
      seatYaw: b.yaw,
      seatLabel: 'Lotus City Park',
    });
  });

  group.add(parkGroup);

  // --- 6. INDIAN RESIDENTIAL HOUSES & APARTMENTS (SURYA ENCLAVE & CITY SQUARE) ---
  const facadeMats = [
    new THREE.MeshStandardMaterial({ map: textures.facadeWarm, roughness: 0.76 }),
    new THREE.MeshStandardMaterial({ map: textures.facadeCoral, roughness: 0.76 }),
    new THREE.MeshStandardMaterial({ map: textures.facadeTeal, roughness: 0.76 }),
  ];
  const tankMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });

  const buildings = [
    // South West - Surya Enclave Homes
    { x: -18, z: 24, w: 12, d: 10, h: 10, f: 0 },
    { x: -42, z: 26, w: 14, d: 12, h: 12.5, f: 1 },
    { x: -46, z: 42, w: 15, d: 11, h: 8.5, f: 2 },
    { x: -16, z: 42, w: 12, d: 12, h: 15, f: 1 },
    // South East - City Square Apartments & Shops
    { x: 16, z: 24, w: 11, d: 11, h: 12, f: 2 },
    { x: 46, z: 24, w: 14, d: 12, h: 16, f: 0 },
    { x: 48, z: 42, w: 15, d: 12, h: 11, f: 1 },
    { x: 16, z: 44, w: 12, d: 11, h: 9.5, f: 0 },
    // Far backdrop buildings along north/outer edge
    { x: -50, z: -50, w: 18, d: 14, h: 18, f: 2 },
    { x: 52, z: -52, w: 16, d: 14, h: 22, f: 0 },
    { x: -24, z: -54, w: 14, d: 12, h: 14, f: 1 },
    { x: 24, z: -54, w: 16, d: 12, h: 16, f: 2 },
    { x: -22, z: 76, w: 16, d: 14, h: 13, f: 0 },
    { x: 22, z: 76, w: 18, d: 14, h: 17, f: 1 },
    { x: 58, z: 76, w: 16, d: 12, h: 12, f: 2 },
    { x: -56, z: 76, w: 16, d: 12, h: 15, f: 1 },
  ];

  buildings.forEach((b) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), facadeMats[b.f]);
    mesh.position.set(b.x, b.h / 2, b.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Roof parapet rim
    const rim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.5, 0.7, b.d + 0.5), sandstoneMat);
    rim.position.set(b.x, b.h + 0.35, b.z);
    group.add(rim);

    // Rooftop water tank (authentic Indian skyline detail!)
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 12), tankMat);
    tank.position.set(b.x + b.w * 0.22, b.h + 1.15, b.z - b.d * 0.18);
    group.add(tank);

    addBoxCollider(b.x, b.z, b.w + 0.4, b.d + 0.4);
  });

  // --- 7. DECORATIVE STREETLAMPS (AUTO ON AT DUSK/NIGHT) ---
  const poleMat = new THREE.MeshStandardMaterial({ color: '#27272a', metalness: 0.7, roughness: 0.4 });
  const lampPositions: Array<[number, number]> = [
    [-14, -9.2],
    [14, -9.2],
    [-34, -9.2],
    [34, -9.2],
    [-10, 9.2],
    [10, 9.2],
    [-34, 9.2],
    [34, 9.2],
    [-10, 32],
    [10, 32],
    [-50, -10],
    [52, -9.2],
  ];

  lampPositions.forEach(([lx, lz], idx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.4, 8), poleMat);
    pole.position.set(lx, 2.7, lz);
    group.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.1), poleMat);
    arm.position.set(lx, 5.3, lz + (lz < 0 ? 0.45 : -0.45));
    group.add(arm);

    const bulbMat = new THREE.MeshStandardMaterial({
      color: '#fefce8',
      emissive: '#fbbf24',
      emissiveIntensity: 0.1,
      roughness: 0.2,
    });
    lampBulbs.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), bulbMat);
    bulb.position.set(lx, 5.15, lz + (lz < 0 ? 0.85 : -0.85));
    group.add(bulb);

    // Keep real PointLights limited to 4 key lamps for smooth mobile performance
    if (idx < 4) {
      const pLight = new THREE.PointLight('#ffd27d', 0, 26, 1.4);
      pLight.position.set(lx, 4.9, lz);
      group.add(pLight);
      lampLights.push(pLight);
    }
  });

  // --- 8. INSTANCED NEEM / CITY TREES WITH PER-INSTANCE TINT & SCALE ---
  const treeCoords: Array<[number, number]> = [
    [-22, -13], [22, -13], [-32, -13], [32, -13],
    [-42, -14], [-58, -14], [-62, -26], [-42, -32], [-54, -34], [-38, -22],
    [68, -12], [68, -28], [-22, 13], [22, 13], [-36, 13], [36, 13],
    [56, 13], [-56, 13], [0, 74], [-40, 68], [40, 68],
  ];
  // Add natural outer grove ring
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = 82 + (i % 3) * 14;
    treeCoords.push([Math.cos(a) * r, Math.sin(a) * r]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.26, 0.42, 3.2, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  trunks.castShadow = true;

  const crownGeo = new THREE.IcosahedronGeometry(2.35, 1);
  const crownMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.85 });
  const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
  crowns.castShadow = true;
  crowns.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();
  const greens = ['#3f7d3a', '#4d8a3f', '#2f6b36', '#5c9442', '#3a7547'];

  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.85 + ((i * 19) % 30) * 0.012;
    dummy.position.set(tx, 1.6 * s, tz);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.1 * s, tz);
    dummy.scale.set(s * 1.15, s * 0.92, s * 1.15);
    dummy.updateMatrix();
    crowns.setMatrixAt(i, dummy.matrix);
    crowns.setColorAt(i, cTmp.set(greens[i % greens.length]));

    if (Math.hypot(tx, tz) < 76) {
      addBoxCollider(tx, tz, 1.1, 1.1);
    }
  });
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  group.add(trunks);
  group.add(crowns);

  // Night lighting switcher
  const setNightFactor = (factor: number) => {
    const f = THREE.MathUtils.clamp(factor, 0, 1);
    lampBulbs.forEach((m) => {
      m.emissiveIntensity = 0.1 + f * 2.2;
    });
    lampLights.forEach((l) => {
      l.intensity = f * 26;
    });
    signMaterials.forEach((m) => {
      m.emissiveIntensity = 0.35 + f * 0.85;
    });
    showroomLights.forEach((l) => {
      l.intensity = 16 + f * 20;
    });
  };

  const setWetRoad = (wet: boolean) => {
    roadMaterial.roughness = wet ? 0.28 : 0.86;
    roadMaterial.metalness = wet ? 0.22 : 0.05;
  };

  const getLocationName = (x: number, z: number): string => {
    if (x >= -18 && x <= 18 && z >= -37 && z <= -15) {
      if (z < -29) return 'DD Footwear · Warehouse';
      if (x > 7.6 && z > -24) return 'DD Footwear · Executive Office';
      if (x < -7 && z > -28) return 'DD Footwear · Reception';
      return 'DD Footwear · Showroom';
    }
    if (Math.hypot(x - 0, z - -11.5) < 16) return 'DD Footwear Plaza';
    if (x > 34 && z < 0) return 'Sunrise Mall';
    if (x < -34 && z < 0) return 'Lotus City Park';
    if (z > 14 && x < -10) return 'Surya Enclave';
    if (z > 14 && x > 10) return 'City Square';
    return 'Central Boulevard';
  };

  return {
    group,
    colliders,
    interactables,
    lampBulbs,
    lampLights,
    signMaterials,
    showroomLights,
    rotatingShoes,
    fountainDrops,
    npcGroups,
    setNightFactor,
    setWetRoad,
    roadMaterial,
    getLocationName,
    bounds: 92,
  };
}
