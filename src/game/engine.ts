import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import { DEFAULT_CHARACTER, FOOTWEAR_CATALOG, VEHICLE_SPECS } from './catalog';
import { createDivyanshu, type ArticulatedCharacter } from './character';
import { createEnvironment, TIME_PRESET_HOURS, type EnvironmentController } from './environment';
import { createGameTextures, type GameTextures } from './textures';
import type {
  CharacterConfig,
  GamePhase,
  HudSnapshot,
  NearbyPrompt,
  TimePreset,
  WeatherMode,
} from './types';
import { createVehicle, type VehicleInstance } from './vehicles';
import { buildCityWorld, type WorldRefs } from './world';

export interface InputState {
  moveX: number; // -1..1 (joystick or keys)
  moveY: number; // -1..1 (up = +1)
  run: boolean;
  gas: boolean;
  brake: boolean;
  steerLeft: boolean;
  steerRight: boolean;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

export class GameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onInspectShoe: (shoeId: string) => void;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: GameTextures;
  private world: WorldRefs;
  private env: EnvironmentController;
  private audio: GameAudio;
  private player: ArticulatedCharacter;
  private playerShadow: THREE.Mesh;
  private vehicles: VehicleInstance[] = [];
  private waypointBeacon: THREE.Group;
  private particlePool: BurstParticle[] = [];

  private phase: GamePhase = 'title';
  private characterConfig: CharacterConfig = { ...DEFAULT_CHARACTER };
  private ownedShoeIds: Set<string> = new Set(['dd-aero-pulse']);
  private coins = 25000;
  private visitedLandmarks: Set<string> = new Set();

  // Player state
  private px = 0;
  private py = 0;
  private pz = -9.5;
  private pyaw = Math.PI; // facing DD Footwear HQ on spawn
  private pvy = 0;
  private isGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private isSitting = false;
  private seatLabel = '';
  private waveTimer = 0;
  private activeCar: VehicleInstance | null = null;
  private currentSpeed = 0;

  // Camera state
  private camYaw = 0; // behind player looking North (-Z)
  private camPitch = 0.28;
  private camMode: 'chase' | 'far' = 'chase';
  private camPos = new THREE.Vector3(0, 6, 8);
  private camTarget = new THREE.Vector3(0, 1.5, -10);
  private shakeTimer = 0;
  private shakeIntensity = 0;

  // Time & Weather
  private gameTimeHours = 10.5;
  private timePreset: TimePreset = 'morning';
  private weather: WeatherMode = 'clear';
  private autoTimeCycle = false;

  // Waypoint & UI messages
  private waypoint: { x: number; z: number; label: string } | null = null;
  private toast: string | null = null;
  private toastTimer = 0;
  private npcDialog: { name: string; role: string; line: string } | null = null;
  private npcDialogTimer = 0;

  // Input state
  private keys = new Set<string>();
  public touchInput: InputState = {
    moveX: 0,
    moveY: 0,
    run: false,
    gas: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
  };

  // Loop & preallocated helpers
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private hudEmitTimer = 0;
  private lastIsNight = false;
  private readonly _vec3 = new THREE.Vector3();
  private readonly _lookVec = new THREE.Vector3();

  constructor(
    container: HTMLElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onInspectShoe: (shoeId: string) => void,
    initialCharConfig: CharacterConfig,
    initialOwned: string[],
    initialCoins: number,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onInspectShoe = onInspectShoe;
    this.characterConfig = { ...initialCharConfig };
    this.ownedShoeIds = new Set(initialOwned.length ? initialOwned : ['dd-aero-pulse']);
    this.coins = initialCoins;

    this.audio = new GameAudio();

    // Software WebGL probe per Three.js guidelines
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Studio environment reflection via RoomEnvironment on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(58, aspect, 0.1, 340);

    this.textures = createGameTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.env = createEnvironment(this.scene, this.isSoftwareGl);
    this.world = buildCityWorld(this.textures);
    this.scene.add(this.world.group);

    // Build main character DIVYANSHU
    this.player = createDivyanshu(this.characterConfig);
    this.player.root.position.set(this.px, this.py, this.pz);
    this.player.root.rotation.y = this.pyaw;
    this.scene.add(this.player.root);

    this.playerShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({
        map: this.textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.48,
      }),
    );
    this.playerShadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.playerShadow);

    // Build luxury & sports vehicles
    VEHICLE_SPECS.forEach((spec) => {
      const v = createVehicle(spec, this.textures.contactShadow);
      this.vehicles.push(v);
      this.scene.add(v.root);
    });

    // GPS Waypoint Beam
    this.waypointBeacon = new THREE.Group();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.9, 26, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.position.y = 13;
    this.waypointBeacon.add(beam);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.4, 2.0, 24),
      new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.22;
    this.waypointBeacon.add(ring);
    this.waypointBeacon.visible = false;
    this.scene.add(this.waypointBeacon);

    // Pooled particle bursts (sparkles / dust)
    const pGeo = new THREE.SphereGeometry(0.11, 6, 6);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.85 });
      const mesh = new THREE.Mesh(pGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.particlePool.push({ mesh, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.5 });
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.lastTime = performance.now();
    this.emitHud();
    this.tick();
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (this.phase === 'title' && (code === 'Enter' || code === 'Space')) {
      this.startGame();
      return;
    }
    if (this.phase !== 'playing') return;

    this.keys.add(code);
    if (code === 'Space') {
      if (this.activeCar) {
        this.horn();
      } else {
        this.triggerJump();
      }
    } else if (code === 'KeyE') {
      this.triggerInteract();
    } else if (code === 'KeyF') {
      this.toggleVehicle();
    } else if (code === 'KeyH') {
      this.horn();
    } else if (code === 'KeyC') {
      this.toggleCameraMode();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleBlur = () => {
    this.keys.clear();
    this.touchInput.moveX = 0;
    this.touchInput.moveY = 0;
    this.touchInput.gas = false;
    this.touchInput.brake = false;
    this.touchInput.steerLeft = false;
    this.touchInput.steerRight = false;
  };

  // --- PUBLIC ACTIONS ---
  public startGame(): void {
    this.audio.unlock();
    this.audio.playChime();
    this.phase = 'playing';
    this.showToast('Welcome! Explore DD Footwear Company HQ or drive a luxury car.');
    this.emitHud();
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (phase !== 'playing') {
      this.keys.clear();
      this.audio.updateEngine(false, 0);
      this.audio.updateFootstep(false, false, 0.016);
    }
    this.emitHud();
  }

  public setMuted(muted: boolean): void {
    this.audio.unlock();
    this.audio.setMuted(muted);
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public unlockAudio(): void {
    this.audio.unlock();
  }

  public rotateCamera(deltaYaw: number, deltaPitch: number): void {
    this.camYaw -= deltaYaw;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + deltaPitch, 0.08, 0.92);
  }

  public toggleCameraMode(): void {
    this.camMode = this.camMode === 'chase' ? 'far' : 'chase';
    this.audio.playClick();
    this.emitHud();
  }

  public triggerJump(): void {
    this.audio.unlock();
    if (this.activeCar) return;
    if (this.isSitting) {
      this.isSitting = false;
      this.py = this.groundHeightAt(this.px, this.pz);
      this.emitHud();
      return;
    }
    this.jumpBufferTimer = 0.14;
  }

  public triggerWave(): void {
    this.audio.unlock();
    this.waveTimer = 1.6;
    this.audio.playClick();
  }

  public horn(): void {
    this.audio.unlock();
    if (this.activeCar) {
      this.audio.playHorn();
      this.spawnBurst(this.activeCar.x, 1.5, this.activeCar.z, '#facc15', 5);
    }
  }

  public playPhoneRing(): void {
    this.audio.unlock();
    this.audio.playPhoneRing();
  }

  public setWeather(mode: WeatherMode): void {
    this.weather = mode;
    this.world.setWetRoad(mode === 'rain');
    this.audio.unlock();
    this.audio.updateRain(mode === 'rain');
    this.audio.playClick();
    this.showToast(
      mode === 'rain' ? 'Monsoon shower active' : mode === 'breeze' ? 'Golden breeze active' : 'Clear sunny sky',
    );
    this.emitHud();
  }

  public cycleWeather(): void {
    const order: WeatherMode[] = ['clear', 'breeze', 'rain'];
    this.setWeather(order[(order.indexOf(this.weather) + 1) % order.length]);
  }

  public setTimePreset(preset: TimePreset): void {
    this.timePreset = preset;
    this.gameTimeHours = TIME_PRESET_HOURS[preset];
    this.audio.unlock();
    this.audio.playClick();
    this.emitHud();
  }

  public cycleTimePreset(): void {
    const order: TimePreset[] = ['morning', 'afternoon', 'sunset', 'night'];
    this.setTimePreset(order[(order.indexOf(this.timePreset) + 1) % order.length]);
  }

  public setAutoTimeCycle(enabled: boolean): void {
    this.autoTimeCycle = enabled;
    this.emitHud();
  }

  public setWaypoint(x: number, z: number, label: string): void {
    this.waypoint = { x, z, label };
    this.waypointBeacon.position.set(x, 0, z);
    this.waypointBeacon.visible = true;
    this.audio.playClick();
    this.showToast(`GPS set: ${label}`);
    this.emitHud();
  }

  public clearWaypoint(): void {
    this.waypoint = null;
    this.waypointBeacon.visible = false;
    this.emitHud();
  }

  public respawnAtShowroom(): void {
    if (this.activeCar) {
      this.activeCar = null;
      this.player.root.visible = true;
    }
    this.isSitting = false;
    this.px = 0;
    this.pz = -9.5;
    this.py = this.groundHeightAt(this.px, this.pz);
    this.pvy = 0;
    this.pyaw = Math.PI;
    this.camYaw = 0;
    this.audio.playClick();
    this.showToast('Returned to DD Footwear Plaza');
    this.emitHud();
  }

  public applyCharacterConfig(cfg: CharacterConfig): void {
    this.characterConfig = { ...cfg };
    this.player.applyConfig(this.characterConfig);
    this.spawnBurst(this.px, this.py + 1.2, this.pz, '#facc15', 8);
    this.emitHud();
  }

  public grantOwnership(shoeId: string, newCoins: number): void {
    this.ownedShoeIds.add(shoeId);
    this.coins = newCoins;
    this.audio.playChime();
    this.spawnBurst(this.px, this.py + 1.0, this.pz, '#fde047', 12);
    this.emitHud();
  }

  public applyCloudProgress(cfg: CharacterConfig, ownedIds: string[], coins: number): void {
    this.characterConfig = { ...cfg };
    this.player.applyConfig(this.characterConfig);
    this.ownedShoeIds = new Set(ownedIds.length ? ownedIds : ['dd-aero-pulse']);
    this.coins = coins;
    this.emitHud();
  }

  public toggleVehicle(): void {
    this.audio.unlock();
    if (this.activeCar) {
      // Exit car cleanly to the left side
      const car = this.activeCar;
      const sideX = car.x + Math.cos(car.yaw) * -2.35;
      const sideZ = car.z - Math.sin(car.yaw) * -2.35;
      const safe = this.resolveCharacterCollision(sideX, sideZ, 0.42);
      this.px = safe.x;
      this.pz = safe.z;
      this.py = this.groundHeightAt(this.px, this.pz);
      this.pyaw = car.yaw;
      car.speed *= 0.2;
      this.activeCar = null;
      this.player.root.visible = true;
      this.audio.playCarDoor();
      this.audio.updateEngine(false, 0);
      this.showToast(`Exited ${car.spec.name}`);
      this.emitHud();
      return;
    }

    const nearest = this.findNearestCar(5.2);
    if (!nearest) return;
    this.isSitting = false;
    this.activeCar = nearest;
    this.player.root.visible = false;
    this.audio.playCarDoor();
    this.showToast(`Driving ${nearest.spec.name}`);
    this.emitHud();
  }

  public triggerInteract(): void {
    this.audio.unlock();
    if (this.activeCar) {
      this.toggleVehicle();
      return;
    }
    if (this.isSitting) {
      this.isSitting = false;
      this.py = this.groundHeightAt(this.px, this.pz);
      this.audio.playClick();
      this.emitHud();
      return;
    }

    const prompt = this.getNearbyPrompt();
    if (!prompt) return;

    if (prompt.kind === 'shoe' && prompt.shoeId) {
      this.audio.playClick();
      this.onInspectShoe(prompt.shoeId);
    } else if (prompt.kind === 'seat') {
      const zone = this.world.interactables.find((z) => z.id === prompt.id);
      if (zone && zone.seatPos) {
        this.px = zone.seatPos.x;
        this.pz = zone.seatPos.z;
        this.py = zone.seatPos.y;
        this.pyaw = zone.seatYaw ?? 0;
        this.isSitting = true;
        this.seatLabel = zone.seatLabel ?? 'Seat';
        this.audio.playClick();
        this.showToast(`Sitting at ${this.seatLabel}`);
        this.emitHud();
      }
    } else if (prompt.kind === 'npc' && prompt.npcName && prompt.npcGreeting) {
      this.waveTimer = 1.4;
      this.npcDialog = {
        name: prompt.npcName,
        role: prompt.npcRole ?? 'DD Footwear Staff',
        line: prompt.npcGreeting,
      };
      this.npcDialogTimer = 5.5;
      this.audio.playChime();
      if (!this.visitedLandmarks.has(prompt.id)) {
        this.visitedLandmarks.add(prompt.id);
        this.coins += 250;
        this.showToast(`Met ${prompt.npcName} · +₹250`);
      }
      this.emitHud();
    } else if (prompt.kind === 'car') {
      this.toggleVehicle();
    }
  }

  public capturePhoto(): string {
    this.audio.unlock();
    this.audio.playShutter();
    // Synchronous render right before reading drawing buffer
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/jpeg', 0.82);
  }

  public getCurrentLocation(): string {
    return this.world.getLocationName(this.px, this.pz);
  }

  public showToast(msg: string): void {
    this.toast = msg;
    this.toastTimer = 3.2;
  }

  // --- PHYSICS HELPERS ---
  private groundHeightAt(x: number, z: number): number {
    if (x >= -18 && x <= 18 && z >= -37 && z <= -15) return 0.18;
    if (x >= -22 && x <= 22 && z >= -21.5 && z <= -7.5) return 0.13;
    return 0;
  }

  private resolveCharacterCollision(nx: number, nz: number, r: number): { x: number; z: number } {
    let x = THREE.MathUtils.clamp(nx, -this.world.bounds, this.world.bounds);
    let z = THREE.MathUtils.clamp(nz, -this.world.bounds, this.world.bounds);

    for (const c of this.world.colliders) {
      const closestX = THREE.MathUtils.clamp(x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < r * r) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = r - dist;
          x += (dx / dist) * push;
          z += (dz / dist) * push;
        } else {
          // Inside box edge pushout
          const left = Math.abs(x - c.minX);
          const right = Math.abs(c.maxX - x);
          const top = Math.abs(z - c.minZ);
          const bottom = Math.abs(c.maxZ - z);
          const m = Math.min(left, right, top, bottom);
          if (m === left) x = c.minX - r;
          else if (m === right) x = c.maxX + r;
          else if (m === top) z = c.minZ - r;
          else z = c.maxZ + r;
        }
      }
    }
    return { x, z };
  }

  private resolveCarCollision(car: VehicleInstance, nx: number, nz: number): boolean {
    const r = Math.max(car.spec.width * 0.56, 1.15);
    let hit = false;
    let x = nx;
    let z = nz;

    if (Math.abs(x) > this.world.bounds - 2) {
      x = Math.sign(x) * (this.world.bounds - 2);
      hit = true;
    }
    if (Math.abs(z) > this.world.bounds - 2) {
      z = Math.sign(z) * (this.world.bounds - 2);
      hit = true;
    }

    // Also prevent cars from entering showroom interior
    const showroomBox = { minX: -18.5, maxX: 18.5, minZ: -38, maxZ: -14.2 };
    const allBoxes = [...this.world.colliders, showroomBox];
    for (const c of allBoxes) {
      const closestX = THREE.MathUtils.clamp(x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(z, c.minZ, c.maxZ);
      const dx = x - closestX;
      const dz = z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < r * r) {
        hit = true;
        const dist = Math.sqrt(distSq) || 0.001;
        x += (dx / dist) * (r - dist);
        z += (dz / dist) * (r - dist);
      }
    }

    car.x = x;
    car.z = z;
    return hit;
  }

  private findNearestCar(maxDist: number): VehicleInstance | null {
    let best: VehicleInstance | null = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - this.px, v.z - this.pz);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private getNearbyPrompt(): NearbyPrompt | null {
    if (this.activeCar) return null;
    let best: NearbyPrompt | null = null;
    let bestDist = Infinity;

    for (const zone of this.world.interactables) {
      const d = Math.hypot(zone.x - this.px, zone.z - this.pz);
      if (d <= zone.radius && d < bestDist) {
        bestDist = d;
        best = {
          id: zone.id,
          kind: zone.kind,
          label: zone.label,
          actionLabel: this.isSitting && zone.kind === 'seat' ? 'Stand Up' : zone.actionLabel,
          shoeId: zone.shoeId,
          npcName: zone.npcName,
          npcRole: zone.npcRole,
          npcGreeting: zone.npcGreeting,
          seatLabel: zone.seatLabel,
        };
      }
    }
    return best;
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: string, count: number): void {
    let spawned = 0;
    for (const p of this.particlePool) {
      if (p.life <= 0) {
        p.mesh.position.set(x, y, z);
        (p.mesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
        p.mesh.visible = true;
        const angle = Math.random() * Math.PI * 2;
        const spd = 1.4 + Math.random() * 2.4;
        p.vx = Math.cos(angle) * spd;
        p.vy = 1.6 + Math.random() * 2.6;
        p.vz = Math.sin(angle) * spd;
        p.maxLife = 0.45 + Math.random() * 0.25;
        p.life = p.maxLife;
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  // --- MAIN SIMULATION LOOP ---
  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.elapsed += dt;

    // Auto time cycle when enabled
    if (this.autoTimeCycle && this.phase === 'playing') {
      this.gameTimeHours = (this.gameTimeHours + dt * 0.25) % 24;
      const h = this.gameTimeHours;
      this.timePreset = h < 11 ? 'morning' : h < 16.5 ? 'afternoon' : h < 19.5 ? 'sunset' : 'night';
    }

    // Update animated props (rotating showroom shoes + fountain mist)
    this.world.rotatingShoes.forEach((shoe, idx) => {
      shoe.rotation.y += dt * (idx === 0 ? 0.55 : 0.32);
      shoe.position.y = (idx === 0 ? 0.9 : 1.23) + Math.sin(this.elapsed * 2 + idx) * 0.04;
    });
    this.world.fountainDrops.forEach((drop) => {
      const a = drop.userData.angle as number;
      const p = (this.elapsed * 1.4 + (drop.userData.phase as number)) % 1.2;
      const r = 0.2 + p * 2.2;
      const h = 2.6 + p * 2.4 - p * p * 3.1;
      drop.position.set(-50 + Math.cos(a) * r, Math.max(0.85, h), -20 + Math.sin(a) * r);
    });

    if (this.waypointBeacon.visible) {
      this.waypointBeacon.rotation.y += dt * 1.2;
      if (this.waypoint && Math.hypot(this.px - this.waypoint.x, this.pz - this.waypoint.z) < 4.5) {
        this.showToast(`Arrived at ${this.waypoint.label}!`);
        this.clearWaypoint();
      }
    }

    // Update timers
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }
    if (this.npcDialogTimer > 0) {
      this.npcDialogTimer -= dt;
      if (this.npcDialogTimer <= 0) this.npcDialog = null;
    }
    if (this.waveTimer > 0) this.waveTimer -= dt;
    if (this.shakeTimer > 0) this.shakeTimer -= dt;

    // Gameplay simulation
    if (this.phase === 'title') {
      // Atmospheric live-world pan showcasing Divyanshu & DD Footwear Company HQ
      const panAngle = this.elapsed * 0.14;
      const targetX = Math.sin(panAngle) * 14;
      const targetZ = 5 + Math.cos(panAngle * 0.7) * 4;
      this.camera.position.set(targetX, 6.2 + Math.sin(panAngle * 0.8) * 0.6, targetZ);
      this.camera.lookAt(0, 3.8, -22);
      this.player.updateAnimation(dt, this.elapsed, 0, false, true, false, false, Math.sin(this.elapsed * 0.6) > 0.8 ? 1 : 0);
      this.playerShadow.position.set(this.px, this.py + 0.02, this.pz);
    } else if (this.phase === 'playing') {
      if (this.activeCar) {
        this.updateDriving(dt);
      } else {
        this.updateOnFoot(dt);
      }
      this.updateCamera(dt);
    }

    // Update pooled particles
    for (const p of this.particlePool) {
      if (p.life > 0) {
        p.life -= dt;
        p.vy -= dt * 7.5;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const s = Math.max(0.01, p.life / p.maxLife);
        p.mesh.scale.setScalar(s);
        if (p.life <= 0) p.mesh.visible = false;
      }
    }

    // Update day/night lighting & weather
    const nightFactor = this.env.update(dt, this.gameTimeHours, this.weather, this.px, this.pz, this.elapsed);
    this.world.setNightFactor(nightFactor);
    const isNight = nightFactor > 0.4;
    if (isNight !== this.lastIsNight) {
      this.lastIsNight = isNight;
      this.vehicles.forEach((v) => v.setLightsNightMode(isNight));
    }

    this.renderer.render(this.scene, this.camera);

    // Throttled HUD snapshots (avoid React re-renders every frame)
    this.hudEmitTimer -= dt;
    if (this.hudEmitTimer <= 0) {
      this.hudEmitTimer = 0.09;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateOnFoot(dt: number): void {
    let moveX = this.touchInput.moveX;
    let moveY = this.touchInput.moveY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY -= 1;

    const inputMag = Math.hypot(moveX, moveY);
    if (inputMag > 1) {
      moveX /= inputMag;
      moveY /= inputMag;
    }

    if (this.isSitting && inputMag > 0.25) {
      this.isSitting = false;
    }

    const isRunning = this.touchInput.run || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxSpeed = isRunning ? 8.2 : 4.4;

    if (!this.isSitting && inputMag > 0.06) {
      // Camera-relative movement vectors
      const fwdX = -Math.sin(this.camYaw);
      const fwdZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      const dirX = fwdX * moveY + rightX * moveX;
      const dirZ = fwdZ * moveY + rightZ * moveX;
      const targetYaw = Math.atan2(dirX, dirZ);

      // Smooth shortest-angle turn
      let diff = targetYaw - this.pyaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.pyaw += diff * Math.min(1, dt * 12);

      const stepSpeed = maxSpeed * Math.min(1, inputMag);
      this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, stepSpeed, 12, dt);

      const resolved = this.resolveCharacterCollision(
        this.px + dirX * this.currentSpeed * dt,
        this.pz + dirZ * this.currentSpeed * dt,
        0.4,
      );
      this.px = resolved.x;
      this.pz = resolved.z;
    } else {
      this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, 0, 14, dt);
    }

    // Coyote time & jump buffering
    if (this.isGrounded) this.coyoteTimer = 0.1;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.coyoteTimer > 0) {
        this.pvy = 7.4;
        this.isGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.audio.playJump();
        this.spawnBurst(this.px, this.py + 0.1, this.pz, '#e2e8f0', 5);
      }
    }

    // Vertical gravity & ground height
    const groundY = this.groundHeightAt(this.px, this.pz);
    this.pvy -= 21 * dt;
    this.py += this.pvy * dt;
    if (this.py <= groundY) {
      if (!this.isGrounded && this.pvy < -4) {
        this.spawnBurst(this.px, groundY + 0.08, this.pz, '#d6d3d1', 4);
      }
      this.py = groundY;
      this.pvy = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    // Award small discovery bonus when first entering DD Footwear Showroom
    if (this.pz < -16 && this.pz > -35 && Math.abs(this.px) < 17 && !this.visitedLandmarks.has('hq-enter')) {
      this.visitedLandmarks.add('hq-enter');
      this.coins += 500;
      this.audio.playChime();
      this.showToast('Inside DD Footwear Company HQ · +₹500!');
    }

    this.player.root.position.set(this.px, this.py, this.pz);
    this.player.root.rotation.y = this.pyaw;
    this.playerShadow.visible = true;
    this.playerShadow.position.set(this.px, groundY + 0.025, this.pz);
    const shadowScale = Math.max(0.55, 1 - (this.py - groundY) * 0.18);
    this.playerShadow.scale.setScalar(shadowScale);

    this.player.updateAnimation(
      dt,
      this.elapsed,
      this.currentSpeed,
      isRunning,
      this.isGrounded,
      this.isSitting,
      false,
      this.waveTimer,
    );

    this.audio.updateFootstep(this.currentSpeed > 0.4 && this.isGrounded && !this.isSitting, isRunning, dt);
    this.audio.updateEngine(false, 0);
  }

  private updateDriving(dt: number): void {
    const car = this.activeCar!;
    const spec = car.spec;

    const gas = this.touchInput.gas || this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const brake = this.touchInput.brake || this.keys.has('KeyS') || this.keys.has('ArrowDown');
    const left = this.touchInput.steerLeft || this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.touchInput.steerRight || this.keys.has('KeyD') || this.keys.has('ArrowRight');

    // Also allow joystick steering smoothly
    let steerInput = (left ? 1 : 0) - (right ? 1 : 0);
    if (Math.abs(this.touchInput.moveX) > 0.15) steerInput = -this.touchInput.moveX;
    let throttleInput = (gas ? 1 : 0) - (brake ? 1 : 0);
    if (Math.abs(this.touchInput.moveY) > 0.2 && !gas && !brake) throttleInput = this.touchInput.moveY;

    car.isBraking = brake && car.speed > 0.5;
    const grip = this.weather === 'rain' ? 0.86 : 1.0;

    if (throttleInput > 0) {
      car.speed += spec.accel * throttleInput * grip * dt;
    } else if (throttleInput < 0) {
      if (car.speed > 1.2) {
        car.speed -= spec.brake * Math.abs(throttleInput) * dt;
      } else {
        car.speed += spec.accel * 0.55 * throttleInput * dt;
      }
    } else {
      // Natural aerodynamic & rolling drag
      car.speed = THREE.MathUtils.damp(car.speed, 0, 1.35, dt);
    }

    car.speed = THREE.MathUtils.clamp(car.speed, -11, spec.maxSpeed);

    // Steering response scales realistically with velocity
    const targetSteer = steerInput * 0.52;
    car.steerAngle = THREE.MathUtils.damp(car.steerAngle, targetSteer, 10, dt);

    const speedRatio = THREE.MathUtils.clamp(Math.abs(car.speed) / 9, 0, 1);
    const reverseFlip = car.speed >= 0 ? 1 : -1;
    car.yaw += car.steerAngle * spec.handling * speedRatio * reverseFlip * dt;

    const nx = car.x + Math.sin(car.yaw) * car.speed * dt;
    const nz = car.z + Math.cos(car.yaw) * car.speed * dt;
    const hit = this.resolveCarCollision(car, nx, nz);
    if (hit && Math.abs(car.speed) > 3) {
      car.speed *= -0.35;
      this.shakeTimer = 0.24;
      this.shakeIntensity = 0.3;
      this.audio.playCarDoor();
      this.spawnBurst(car.x, 0.8, car.z, '#f97316', 6);
    }

    // Visual suspension roll & pitch
    const targetRoll = -steerInput * THREE.MathUtils.clamp(Math.abs(car.speed) / spec.maxSpeed, 0, 1) * 0.085;
    const targetPitch = throttleInput > 0 ? -0.025 : car.isBraking ? 0.045 : 0;
    car.roll = THREE.MathUtils.damp(car.roll, targetRoll, 9, dt);
    car.pitch = THREE.MathUtils.damp(car.pitch, targetPitch, 9, dt);

    car.bodyGroup.rotation.z = car.roll;
    car.bodyGroup.rotation.x = car.pitch;

    car.root.position.set(car.x, 0, car.z);
    car.root.rotation.y = car.yaw;

    // Spin & steer wheels
    car.wheels.forEach((w) => {
      w.rotation.x += (car.speed * dt) / 0.36;
    });
    car.frontSteerPivots.forEach((p) => {
      p.rotation.y = car.steerAngle;
    });

    // Brake light emissive feedback
    car.brakeLightMeshes.forEach((m) => {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = car.isBraking ? 2.6 : 0.35;
    });

    // Sync player position inside car
    this.px = car.x;
    this.py = 0.5;
    this.pz = car.z;
    this.pyaw = car.yaw;
    this.currentSpeed = Math.abs(car.speed);

    // Smooth camera follow behind car heading
    let yawDiff = (car.yaw + Math.PI) - this.camYaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    this.camYaw += yawDiff * Math.min(1, dt * 3.8);

    this.audio.updateEngine(true, Math.abs(car.speed) / spec.maxSpeed);
    this.audio.updateFootstep(false, false, dt);
  }

  private updateCamera(dt: number): void {
    const isDriving = this.activeCar !== null;
    const insideShowroom = this.pz < -14.8 && this.pz > -37 && Math.abs(this.px) < 17.8;

    const baseDist = isDriving ? (this.camMode === 'far' ? 11.5 : 8.4) : insideShowroom ? 5.2 : this.camMode === 'far' ? 9.2 : 6.4;
    const baseHeight = isDriving ? (this.camMode === 'far' ? 4.8 : 3.2) : insideShowroom ? 2.5 : 2.3;

    const offsetX = Math.sin(this.camYaw) * Math.cos(this.camPitch) * baseDist;
    const offsetZ = Math.cos(this.camYaw) * Math.cos(this.camPitch) * baseDist;
    const offsetY = Math.sin(this.camPitch) * baseDist * 0.65 + baseHeight;

    this._vec3.set(this.px + offsetX, this.py + offsetY, this.pz + offsetZ);
    // Keep camera inside showroom ceiling when indoors
    if (insideShowroom) {
      this._vec3.y = Math.min(this._vec3.y, 7.1);
      this._vec3.z = THREE.MathUtils.clamp(this._vec3.z, -35.8, -15.4);
      this._vec3.x = THREE.MathUtils.clamp(this._vec3.x, -16.8, 16.8);
    }

    this.camPos.lerp(this._vec3, 1 - Math.exp(-9 * dt));

    let sx = 0;
    let sy = 0;
    if (this.shakeTimer > 0) {
      const m = this.shakeIntensity * (this.shakeTimer / 0.24);
      sx = (Math.random() - 0.5) * m;
      sy = (Math.random() - 0.5) * m;
    }

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);

    this._lookVec.set(this.px, this.py + (isDriving ? 1.2 : 1.38), this.pz);
    this.camTarget.lerp(this._lookVec, 1 - Math.exp(-12 * dt));
    this.camera.lookAt(this.camTarget);

    // Subtle FOV kick at high car speed
    const targetFov = isDriving ? 58 + Math.min(14, (this.currentSpeed / 36) * 14) : 56;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private emitHud(): void {
    const nearbyCarObj = !this.activeCar ? this.findNearestCar(5.2) : null;
    const speedKmh = Math.round(this.currentSpeed * 3.6);
    const gear = this.activeCar
      ? this.activeCar.speed < -0.5
        ? 'R'
        : speedKmh === 0
          ? 'P'
          : speedKmh < 24
            ? '1'
            : speedKmh < 48
              ? '2'
              : speedKmh < 78
                ? '3'
                : speedKmh < 105
                  ? '4'
                  : '5'
      : '—';

    this.onHudUpdate({
      phase: this.phase,
      playerX: this.px,
      playerZ: this.pz,
      playerYaw: this.pyaw,
      locationName: this.world.getLocationName(this.px, this.pz),
      isDriving: this.activeCar !== null,
      isSitting: this.isSitting,
      activeCarId: this.activeCar?.spec.id ?? null,
      activeCarName: this.activeCar?.spec.name ?? null,
      speedKmh,
      gear,
      gameTimeHours: this.gameTimeHours,
      timePreset: this.timePreset,
      weather: this.weather,
      autoTimeCycle: this.autoTimeCycle,
      coins: this.coins,
      ownedShoeIds: Array.from(this.ownedShoeIds),
      nearbyPrompt: this.getNearbyPrompt(),
      nearbyCar: nearbyCarObj ? { id: nearbyCarObj.spec.id, name: nearbyCarObj.spec.name } : null,
      waypoint: this.waypoint,
      waypointDistance: this.waypoint ? Math.round(Math.hypot(this.px - this.waypoint.x, this.pz - this.waypoint.z)) : 0,
      cars: this.vehicles.map((v) => ({
        id: v.spec.id,
        x: v.x,
        z: v.z,
        yaw: v.yaw,
        color: v.spec.bodyColor,
        name: v.spec.name,
      })),
      toast: this.toast,
      npcDialog: this.npcDialog,
      fpsMode: this.camMode,
    });
  }

  public getFootwearCatalog() {
    return FOOTWEAR_CATALOG;
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.audio.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
