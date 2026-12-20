export type GamePhase = 'title' | 'playing' | 'paused';

export type WeatherMode = 'clear' | 'rain' | 'breeze';

export type TimePreset = 'morning' | 'afternoon' | 'sunset' | 'night';

export type HairStyle = 'ponytail' | 'long' | 'bun';

export type OutfitStyle = 'kurti' | 'fusion' | 'street';

export type FootwearCategory = 'sneakers' | 'shoes' | 'sandals' | 'slippers';

export interface CharacterConfig {
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  outfitStyle: OutfitStyle;
  topColor: string;
  bottomColor: string;
  dupattaColor: string;
  equippedShoeId: string;
}

export interface FootwearItem {
  id: string;
  name: string;
  category: FootwearCategory;
  price: number;
  primaryColor: string;
  accentColor: string;
  soleColor: string;
  comfort: number;
  style: number;
  description: string;
}

export interface VehicleSpec {
  id: string;
  name: string;
  brand: string;
  kind: 'sports' | 'luxury' | 'roadster' | 'suv';
  bodyColor: string;
  accentColor: string;
  interiorColor: string;
  plate: string;
  maxSpeed: number; // m/s
  accel: number;
  brake: number;
  handling: number;
  length: number;
  width: number;
  height: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
}

export type InteractionKind = 'shoe' | 'seat' | 'npc' | 'car' | 'landmark';

export interface NearbyPrompt {
  id: string;
  kind: InteractionKind;
  label: string;
  actionLabel: string;
  shoeId?: string;
  npcName?: string;
  npcRole?: string;
  npcGreeting?: string;
  carId?: string;
  carName?: string;
  seatLabel?: string;
}

export interface MapMarker {
  id: string;
  label: string;
  kind: 'hq' | 'mall' | 'park' | 'home' | 'car';
  x: number;
  z: number;
  color: string;
}

export interface PhoneContact {
  id: string;
  name: string;
  role: string;
  phone: string;
  avatarColor: string;
  initials: string;
  callLines: string[];
}

export interface PhoneMessage {
  id: string;
  sender: 'them' | 'me';
  text: string;
  time: string;
}

export interface PhoneThread {
  contactId: string;
  unread: number;
  messages: PhoneMessage[];
  quickReplies: string[];
}

export interface SavedPhoto {
  id: string;
  dataUrl: string;
  location: string;
  timestamp: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  locationName: string;
  isDriving: boolean;
  isSitting: boolean;
  activeCarId: string | null;
  activeCarName: string | null;
  speedKmh: number;
  gear: string;
  gameTimeHours: number;
  timePreset: TimePreset;
  weather: WeatherMode;
  autoTimeCycle: boolean;
  coins: number;
  ownedShoeIds: string[];
  nearbyPrompt: NearbyPrompt | null;
  nearbyCar: { id: string; name: string } | null;
  waypoint: { x: number; z: number; label: string } | null;
  waypointDistance: number;
  cars: Array<{ id: string; x: number; z: number; yaw: number; color: string; name: string }>;
  toast: string | null;
  npcDialog: { name: string; role: string; line: string } | null;
  fpsMode: 'chase' | 'far';
}
