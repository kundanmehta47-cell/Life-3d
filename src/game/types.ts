export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type HeroMode = 'classic' | 'spiderman' | 'hulk' | 'superman';

export type PoliceMode = 'normal' | 'none';

export interface HeroModeSpec {
  id: HeroMode;
  name: string;
  tagline: string;
  accent: string;
  powerLabel: string;
}

export const HERO_MODES: HeroModeSpec[] = [
  { id: 'classic', name: 'Classic', tagline: 'Suncoast Free Roam', accent: '#3ed6b5', powerLabel: 'Street' },
  { id: 'spiderman', name: 'Spider-Man', tagline: 'Web Swing & Super Leap', accent: '#ef4444', powerLabel: 'Web Swing' },
  { id: 'hulk', name: 'Hulk', tagline: 'Giant Smash & Mega Jump', accent: '#22c55e', powerLabel: 'Smash' },
  { id: 'superman', name: 'Superman', tagline: 'Fly Everywhere & Eye Laser', accent: '#3b82f6', powerLabel: 'Eye Laser' },
];

export type WeaponId = 'fists' | 'pistol' | 'smg' | 'shotgun' | 'rifle';

export type VehicleKind =
  | 'sports'
  | 'hypercar'
  | 'f1'
  | 'muscle'
  | 'rally'
  | 'buggy'
  | 'limo'
  | 'sedan'
  | 'suv'
  | 'truck'
  | 'van'
  | 'police'
  | 'scooter'
  | 'jetski'
  | 'speedboat'
  | 'yacht'
  | 'amphibious'
  | 'helicopter'
  | 'gunship';

export type TimePreset = 'morning' | 'golden' | 'sunset' | 'night';

export type RadioStationId = 'off' | 'sunset' | 'lofi' | 'bass';

export type MissionKind =
  | 'courier'
  | 'race'
  | 'heist'
  | 'island'
  | 'airfield'
  | 'harbor'
  | 'canyon'
  | 'boatrace'
  | 'rescue'
  | 'grandtour'
  | 'shootout'
  | 'pier_sweep'
  | 'heli_tour'
  | 'coast_gp'
  | 'atoll_dash'
  | 'neon_shootout'
  | 'grand_circuit'
  | 'super_sky_run';

export type HotspotKind =
  | 'cafe'
  | 'gym'
  | 'atm'
  | 'garage'
  | 'gunshop'
  | 'courier'
  | 'race'
  | 'marina'
  | 'airfield'
  | 'harbor'
  | 'island';

export type EnemyArchetype = 'officer' | 'interceptor' | 'swat';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  role: string;
  key: '1' | '2' | '3' | '4' | '5';
  damage: number;
  range: number;
  cooldown: number;
  ammoMax: number;
  crimeHeat: number;
  recoil: number;
  cost: number;
  pellets?: number;
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  fists: {
    id: 'fists',
    name: 'Fists',
    role: 'Close Knockback',
    key: '1',
    damage: 34,
    range: 2.6,
    cooldown: 0.36,
    ammoMax: 0,
    crimeHeat: 0.45,
    recoil: 0.08,
    cost: 0,
  },
  pistol: {
    id: 'pistol',
    name: '9mm Pistol',
    role: 'Crisp Precision',
    key: '2',
    damage: 42,
    range: 48,
    cooldown: 0.28,
    ammoMax: 12,
    crimeHeat: 0.85,
    recoil: 0.14,
    cost: 0,
  },
  smg: {
    id: 'smg',
    name: 'Micro SMG',
    role: 'Rapid Burst',
    key: '3',
    damage: 24,
    range: 38,
    cooldown: 0.11,
    ammoMax: 30,
    crimeHeat: 1.0,
    recoil: 0.09,
    cost: 0,
  },
  shotgun: {
    id: 'shotgun',
    name: 'Pump Shotgun',
    role: 'Heavy Spread Blast',
    key: '4',
    damage: 26,
    range: 22,
    cooldown: 0.58,
    ammoMax: 8,
    crimeHeat: 1.3,
    recoil: 0.34,
    cost: 450,
    pellets: 5,
  },
  rifle: {
    id: 'rifle',
    name: 'Carbine Rifle',
    role: 'Long-Range Auto',
    key: '5',
    damage: 38,
    range: 72,
    cooldown: 0.14,
    ammoMax: 24,
    crimeHeat: 1.15,
    recoil: 0.13,
    cost: 950,
  },
};

export interface VehicleSpec {
  kind: VehicleKind;
  name: string;
  width: number;
  length: number;
  height: number;
  maxSpeed: number;
  reverseSpeed: number;
  accel: number;
  brake: number;
  turnRate: number;
  grip: number;
  mass: number;
  maxHealth: number;
  isWatercraft?: boolean;
  isAmphibious?: boolean;
  isAircraft?: boolean;
  downforce?: number;
}

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  sports: {
    kind: 'sports',
    name: 'Apex GT',
    width: 2.1,
    length: 4.5,
    height: 1.26,
    maxSpeed: 39,
    reverseSpeed: 12,
    accel: 25,
    brake: 33,
    turnRate: 2.45,
    grip: 6.4,
    mass: 1.25,
    maxHealth: 135,
  },
  hypercar: {
    kind: 'hypercar',
    name: 'Mistral W16',
    width: 2.18,
    length: 4.72,
    height: 1.12,
    maxSpeed: 52,
    reverseSpeed: 14,
    accel: 36,
    brake: 44,
    turnRate: 2.7,
    grip: 7.4,
    mass: 1.18,
    maxHealth: 125,
    downforce: 0.85,
  },
  f1: {
    kind: 'f1',
    name: 'Apex RB-21 F1',
    width: 2.08,
    length: 5.38,
    height: 0.98,
    maxSpeed: 58,
    reverseSpeed: 12,
    accel: 42,
    brake: 52,
    turnRate: 3.15,
    grip: 9.2,
    mass: 0.82,
    maxHealth: 105,
    downforce: 1.25,
  },
  muscle: {
    kind: 'muscle',
    name: 'Vice Charger',
    width: 2.14,
    length: 4.82,
    height: 1.38,
    maxSpeed: 37,
    reverseSpeed: 11,
    accel: 23,
    brake: 28,
    turnRate: 2.18,
    grip: 4.9,
    mass: 1.65,
    maxHealth: 165,
  },
  rally: {
    kind: 'rally',
    name: 'Apex Rally WRC',
    width: 2.08,
    length: 4.42,
    height: 1.44,
    maxSpeed: 42,
    reverseSpeed: 13,
    accel: 30,
    brake: 38,
    turnRate: 2.75,
    grip: 7.8,
    mass: 1.32,
    maxHealth: 155,
    downforce: 0.72,
  },
  buggy: {
    kind: 'buggy',
    name: 'Dune Raider',
    width: 2.14,
    length: 3.9,
    height: 1.56,
    maxSpeed: 34,
    reverseSpeed: 11,
    accel: 24,
    brake: 29,
    turnRate: 2.65,
    grip: 6.2,
    mass: 1.05,
    maxHealth: 145,
  },
  limo: {
    kind: 'limo',
    name: 'Vice Stretch Limo',
    width: 2.18,
    length: 7.2,
    height: 1.52,
    maxSpeed: 30,
    reverseSpeed: 9,
    accel: 15,
    brake: 24,
    turnRate: 1.45,
    grip: 6.0,
    mass: 2.85,
    maxHealth: 260,
  },
  sedan: {
    kind: 'sedan',
    name: 'Solana Cruiser',
    width: 2.0,
    length: 4.4,
    height: 1.48,
    maxSpeed: 29,
    reverseSpeed: 10,
    accel: 16,
    brake: 25,
    turnRate: 2.15,
    grip: 6.8,
    mass: 1.4,
    maxHealth: 145,
  },
  suv: {
    kind: 'suv',
    name: 'Bayside SUV',
    width: 2.25,
    length: 4.85,
    height: 1.9,
    maxSpeed: 27,
    reverseSpeed: 9,
    accel: 15,
    brake: 23,
    turnRate: 1.88,
    grip: 5.9,
    mass: 2.15,
    maxHealth: 210,
  },
  truck: {
    kind: 'truck',
    name: 'Coastal Hauler',
    width: 2.32,
    length: 5.35,
    height: 2.02,
    maxSpeed: 26,
    reverseSpeed: 9,
    accel: 14.5,
    brake: 22,
    turnRate: 1.75,
    grip: 5.6,
    mass: 2.75,
    maxHealth: 245,
  },
  van: {
    kind: 'van',
    name: 'Harbor Van',
    width: 2.22,
    length: 5.15,
    height: 2.2,
    maxSpeed: 24,
    reverseSpeed: 8.5,
    accel: 12.5,
    brake: 20,
    turnRate: 1.68,
    grip: 5.4,
    mass: 2.4,
    maxHealth: 225,
  },
  police: {
    kind: 'police',
    name: 'VCPD Interceptor',
    width: 2.08,
    length: 4.6,
    height: 1.54,
    maxSpeed: 35,
    reverseSpeed: 12,
    accel: 22,
    brake: 31,
    turnRate: 2.3,
    grip: 6.5,
    mass: 1.8,
    maxHealth: 185,
  },
  scooter: {
    kind: 'scooter',
    name: 'Sun Hopper',
    width: 0.9,
    length: 2.0,
    height: 1.2,
    maxSpeed: 27,
    reverseSpeed: 5,
    accel: 22,
    brake: 28,
    turnRate: 3.1,
    grip: 7.4,
    mass: 0.45,
    maxHealth: 75,
  },
  jetski: {
    kind: 'jetski',
    name: 'WaveRunner',
    width: 1.28,
    length: 3.05,
    height: 1.05,
    maxSpeed: 34,
    reverseSpeed: 8,
    accel: 24,
    brake: 20,
    turnRate: 2.85,
    grip: 3.9,
    mass: 0.65,
    maxHealth: 110,
    isWatercraft: true,
  },
  speedboat: {
    kind: 'speedboat',
    name: 'Bay Scarab',
    width: 2.35,
    length: 6.2,
    height: 1.55,
    maxSpeed: 40,
    reverseSpeed: 9,
    accel: 22,
    brake: 18,
    turnRate: 2.05,
    grip: 3.1,
    mass: 2.1,
    maxHealth: 210,
    isWatercraft: true,
  },
  yacht: {
    kind: 'yacht',
    name: 'Coral Cruiser',
    width: 3.4,
    length: 8.8,
    height: 2.95,
    maxSpeed: 24,
    reverseSpeed: 6,
    accel: 12,
    brake: 12,
    turnRate: 1.18,
    grip: 2.4,
    mass: 5.5,
    maxHealth: 360,
    isWatercraft: true,
  },
  amphibious: {
    kind: 'amphibious',
    name: 'Hydro Buggy',
    width: 2.18,
    length: 4.35,
    height: 1.62,
    maxSpeed: 31,
    reverseSpeed: 10,
    accel: 20,
    brake: 25,
    turnRate: 2.35,
    grip: 5.2,
    mass: 1.55,
    maxHealth: 195,
    isAmphibious: true,
  },
  helicopter: {
    kind: 'helicopter',
    name: 'Vice Maverick',
    width: 2.9,
    length: 7.6,
    height: 2.9,
    maxSpeed: 48,
    reverseSpeed: 18,
    accel: 22,
    brake: 20,
    turnRate: 1.85,
    grip: 2.4,
    mass: 2.9,
    maxHealth: 280,
    isAircraft: true,
  },
  gunship: {
    kind: 'gunship',
    name: 'Coastal Osprey',
    width: 3.1,
    length: 8.2,
    height: 3.1,
    maxSpeed: 56,
    reverseSpeed: 20,
    accel: 26,
    brake: 22,
    turnRate: 2.05,
    grip: 2.8,
    mass: 3.4,
    maxHealth: 340,
    isAircraft: true,
  },
};

export interface MissionDef {
  kind: MissionKind;
  title: string;
  description: string;
  reward: number;
  category: 'land' | 'sea' | 'air' | 'combat' | 'crime';
  accent: string;
}

export const MISSION_CATALOG: MissionDef[] = [
  { kind: 'courier', title: 'Coastal Courier', description: 'Deliver 4 express drops across the city.', reward: 650, category: 'land', accent: '#3ed6b5' },
  { kind: 'race', title: 'Boulevard Sprint', description: 'High-speed 8-gate street circuit downtown.', reward: 1200, category: 'land', accent: '#f5b82e' },
  { kind: 'coast_gp', title: 'Suncoast Grand Prix', description: 'Fast 10-gate coastal highway race.', reward: 2200, category: 'land', accent: '#fbbf24' },
  { kind: 'airfield', title: 'Airfield Top Speed', description: 'Blast down North Bay runway through 5 gates.', reward: 1600, category: 'land', accent: '#a78bfa' },
  { kind: 'canyon', title: 'Palm Heights Climb', description: 'Hillclimb checkpoints up Sunset Hills.', reward: 1350, category: 'land', accent: '#4ade80' },
  { kind: 'grandtour', title: 'Vice Grand Tour', description: 'Epic 10-gate tour of the entire mega map.', reward: 3000, category: 'land', accent: '#facc15' },
  { kind: 'shootout', title: 'Alley Takedown', description: 'Clear 5 armed syndicate guards downtown.', reward: 1650, category: 'combat', accent: '#ef4444' },
  { kind: 'pier_sweep', title: 'Pier Ambush', description: 'Eliminate 6 armed raiders along Marina Pier.', reward: 2100, category: 'combat', accent: '#f87171' },
  { kind: 'heli_tour', title: 'Skyline Chopper Run', description: 'Fly a helicopter through 6 sky rings over the coast.', reward: 2500, category: 'air', accent: '#818cf8' },
  { kind: 'atoll_dash', title: 'Archipelago Sprint', description: 'Island-hop across Coral Island, Emerald Key & Atoll.', reward: 2600, category: 'sea', accent: '#06b6d4' },
  { kind: 'island', title: 'Coral Island Run', description: 'Boat, jet ski, or swim to Coral Island & back.', reward: 1500, category: 'sea', accent: '#22d3ee' },
  { kind: 'boatrace', title: 'Bayfront Boat Race', description: 'Ocean slalom through 6 floating sea buoys.', reward: 1800, category: 'sea', accent: '#38bdf8' },
  { kind: 'rescue', title: 'Marina Buoy Patrol', description: 'Speed past 4 offshore markers to Pier Dock.', reward: 1550, category: 'sea', accent: '#2dd4bf' },
  { kind: 'harbor', title: 'Harbor Cargo Sweep', description: 'Grab 4 cargo drops in Industrial Port.', reward: 1400, category: 'crime', accent: '#fb923c' },
  { kind: 'heist', title: 'Bank ATM Job', description: 'Crack Downtown Bank ATM & escape police.', reward: 1200, category: 'crime', accent: '#ff6b57' },
  { kind: 'neon_shootout', title: 'Boardwalk Siege', description: 'Eliminate 7 armed raiders along Suncoast Beach.', reward: 2400, category: 'combat', accent: '#f43f5e' },
  { kind: 'grand_circuit', title: 'Mega Island GP', description: 'High-speed 12-gate race across city & harbor.', reward: 3400, category: 'land', accent: '#eab308' },
  { kind: 'super_sky_run', title: 'Skyline Ring Trial', description: 'Soar through 8 sky rings via Chopper or Superman.', reward: 3200, category: 'air', accent: '#60a5fa' },
];

export interface ColorSwatch {
  id: string;
  name: string;
  hex: number;
  css: string;
  cost: number;
}

export const CAR_PAINTS: ColorSwatch[] = [
  { id: 'coral', name: 'Sunset Coral', hex: 0xff6b57, css: '#ff6b57', cost: 0 },
  { id: 'mint', name: 'Miami Mint', hex: 0x3ed6b5, css: '#3ed6b5', cost: 150 },
  { id: 'pearl', name: 'Pearl White', hex: 0xf4f1eb, css: '#f4f1eb', cost: 200 },
  { id: 'cobalt', name: 'Bay Cobalt', hex: 0x2f7cf6, css: '#2f7cf6', cost: 250 },
  { id: 'gold', name: 'Palm Gold', hex: 0xf5b82e, css: '#f5b82e', cost: 400 },
  { id: 'obsidian', name: 'Obsidian', hex: 0x232833, css: '#232833', cost: 350 },
];

export const OUTFIT_SWATCHES: ColorSwatch[] = [
  { id: 'cream', name: 'Coastal Linen', hex: 0xf2e6d0, css: '#f2e6d0', cost: 0 },
  { id: 'teal', name: 'Vice Teal', hex: 0x24b4a5, css: '#24b4a5', cost: 0 },
  { id: 'coral', name: 'Flamingo', hex: 0xf2647d, css: '#f2647d', cost: 120 },
  { id: 'navy', name: 'Harbor Navy', hex: 0x244675, css: '#244675', cost: 150 },
  { id: 'amber', name: 'Sunburst', hex: 0xe89b32, css: '#e89b32', cost: 180 },
];

export const RADIO_STATIONS: { id: RadioStationId; name: string; vibe: string }[] = [
  { id: 'off', name: 'Radio Off', vibe: 'City ambience' },
  { id: 'sunset', name: 'Sunset FM', vibe: 'Warm 80s synth' },
  { id: 'lofi', name: 'Palm Lo-Fi', vibe: 'Chill boardwalk' },
  { id: 'bass', name: 'Coastal Bass', vibe: 'Night drive beat' },
];

export interface CafeItem {
  id: string;
  name: string;
  effect: string;
  cost: number;
  healHp: number;
  healArmor: number;
  healStamina: number;
}

export const CAFE_ITEMS: CafeItem[] = [
  { id: 'espresso', name: 'Cuban Espresso', effect: '+45 Stamina, +15 HP', cost: 35, healHp: 15, healArmor: 0, healStamina: 45 },
  { id: 'smoothie', name: 'Mango Smoothie', effect: '+45 HP, +60 Stamina', cost: 75, healHp: 45, healArmor: 0, healStamina: 60 },
  { id: 'platter', name: 'Oceanview Meal', effect: 'Full HP & Stamina', cost: 130, healHp: 100, healArmor: 0, healStamina: 100 },
  { id: 'vest', name: 'Kevlar Vest', effect: '+100 Armor', cost: 250, healHp: 0, healArmor: 100, healStamina: 0 },
];

export interface Rect2D {
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface BuildingDef {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: number;
  accent: number;
  style: 'artdeco' | 'tower' | 'shop' | 'villa' | 'bank';
  label?: string;
}

export interface HotspotDef {
  id: string;
  kind: HotspotKind;
  name: string;
  actionLabel: string;
  x: number;
  z: number;
  radius: number;
  color: string;
  hex: number;
}

export interface RampDef {
  id: string;
  x: number;
  z: number;
  w: number;
  length: number;
  height: number;
  rotY: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  kind: 'vehicle' | 'boat' | 'heli' | 'police' | 'hotspot' | 'mission' | 'collectible' | 'npc' | 'online';
  color: string;
}

export interface ActiveMissionState {
  kind: MissionKind;
  title: string;
  objective: string;
  step: number;
  totalSteps: number;
  targetX: number;
  targetZ: number;
  timeRemaining: number | null;
  reward: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'cash' | 'warn' | 'mission';
}

export interface HudSnapshot {
  phase: GamePhase;
  cash: number;
  bestCash: number;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  stamina: number;
  maxStamina: number;
  wantedStars: number;
  wantedHeat: number;
  policeMode: PoliceMode;
  evading: boolean;
  evasionProgress: number;
  weapon: WeaponId;
  ammo: number;
  ammoMax: number;
  reloading: boolean;
  inVehicle: boolean;
  vehicleName: string;
  vehicleKind: VehicleKind | null;
  vehicleHealth: number;
  vehicleMaxHealth: number;
  speedMph: number;
  isBoosting: boolean;
  isSwimming: boolean;
  isFlying: boolean;
  isSuperFlying: boolean;
  heroMode: HeroMode;
  webSwinging: boolean;
  eyeLaserActive: boolean;
  altitudeMeters: number;
  waterDroplets: number;
  impactFlash: number;
  timeOfDayLabel: string;
  timePreset: TimePreset;
  radioStation: RadioStationId;
  muted: boolean;
  phoneOpen: boolean;
  mapOpen: boolean;
  gunShopOpen: boolean;
  waypointX: number | null;
  waypointZ: number | null;
  interactPrompt: string | null;
  activeMission: ActiveMissionState | null;
  collectiblesFound: number;
  collectiblesTotal: number;
  selectedPaint: string;
  selectedOutfit: string;
  ownedPaints: string[];
  ownedOutfits: string[];
  ownedWeapons: WeaponId[];
  stats: {
    takedowns: number;
    missionsCompleted: number;
    stuntBonusTotal: number;
    timeSurvivedSec: number;
    maxWantedReached: number;
  };
  toast: ToastMessage | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  blips: MinimapBlip[];
  isTouchDevice: boolean;
  damageFlash: number;
  onlineCount?: number;
}

export interface SaveData {
  bestCash: number;
  cash: number;
  ownedPaints: string[];
  ownedOutfits: string[];
  ownedWeapons: WeaponId[];
  selectedPaint: string;
  selectedOutfit: string;
  collectiblesFound: number[];
  heroMode?: HeroMode;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onSaveChange?: (save: SaveData) => void;
}
