import * as THREE from 'three';
import {
  AIRFIELD_CHECKPOINTS,
  AIRFIELD_RUNWAY,
  ATOLL_DASH_CHECKPOINTS,
  BOAT_RACE_CHECKPOINTS,
  BUILDING_COLLIDERS_3D,
  BUILDING_RECTS,
  BUILDINGS,
  CANYON_CHECKPOINTS,
  COAST_GP_CHECKPOINTS,
  COLLECTIBLES,
  COURIER_CHECKPOINTS,
  EW_ROADS_Z,
  GRAND_CIRCUIT_CHECKPOINTS,
  GRAND_TOUR_CHECKPOINTS,
  HARBOR_CARGO_CHECKPOINTS,
  HELI_TOUR_CHECKPOINTS,
  HELIPADS,
  HOTSPOTS,
  INITIAL_VEHICLES,
  ISLAND_RUN_CHECKPOINTS,
  LIGHTHOUSES,
  NEON_SHOOTOUT_TARGETS,
  NPC_SPAWN_ZONES,
  NS_ROADS_X,
  PALM_POSITIONS,
  PIER_SWEEP_TARGETS,
  PLAYER_SPAWN,
  RACE_CHECKPOINTS,
  RAMPS,
  RESCUE_CHECKPOINTS,
  ROAD_WIDTH,
  SHIPPING_CONTAINERS,
  SHOOTOUT_TARGETS,
  STREETLAMP_POSITIONS,
  SUPER_SKY_RUN_CHECKPOINTS,
} from './cityLayout';
import {
  applyDamageWithArmor,
  calculateStuntBonus,
  canAcquireAttackToken,
  clampToWorld,
  computeAerodynamicGripBonus,
  computeExplosionFalloff,
  computeHairSwayAngles,
  computeImpactSpinAndTilt,
  CORAL_ISLAND,
  EMERALD_KEY,
  evasionBonusForStars,
  evasionDurationForStars,
  formatGameClock,
  getLightingPaletteForHour,
  groundHeightAt,
  isInWater,
  isOnSand,
  msToMph,
  PALMS_COVE,
  resolveCircleCircle,
  resolveCircleOBB,
  resolveCircleRect,
  resolveCircleRect3D,
  resolveEntityAgainstRamp,
  shouldBlastOnCrash,
  shouldIgniteOnCrash,
  shouldVehicleIgnite,
  SOUTH_ATOLL,
  SUNSET_REEF,
  stepAutoLandAltitude,
  stepSuspensionSpring,
  stepWantedHeat,
  timeHourForPreset,
  timePresetFromHour,
  wantedStarsFromHeat,
  WATER_SURFACE_Y,
  wrapAngleDelta,
  effectiveWantedHeat,
} from './rules';
import type { OnlinePlayerState } from './firebase';
import type { LocalPresenceState } from './firebaseSanitize';
import {
  applyHeroSkin,
  applyVehicleBonnetDamage,
  applyVehicleBurnVisuals,
  applyVehicleDent,
  applyVehicleWreckedVisuals,
  type CharacterRig,
  clearModelTextureCaches,
  createBeachUmbrella,
  createBuildingMesh,
  createCharacterModel,
  createCoastalBoat,
  createCollectibleBriefcase,
  createLifeguardTower,
  createLighthouse,
  createOceanShader,
  createPalmTree,
  createParkBench,
  createSeagull,
  createShippingContainer,
  createSkyDome,
  createStreetLamp,
  createTrafficSignal,
  createVehicleModel,
  type NeonSignTrack,
  repairVehicleVisuals,
  shatterVehicleGlass,
  type VehicleRig,
} from './models';
import { buildProceduralTextures, type ProceduralTextureSet } from './textures';
import { SoundEngine } from './audio';
import {
  type ActiveMissionState,
  type CafeItem,
  CAR_PAINTS,
  type EnemyArchetype,
  type EngineCallbacks,
  type GamePhase,
  HERO_MODES,
  type HeroMode,
  type HotspotDef,
  type HudSnapshot,
  type MinimapBlip,
  type MissionKind,
  MISSION_CATALOG,
  OUTFIT_SWATCHES,
  type PoliceMode,
  type RadioStationId,
  type SaveData,
  type TimePreset,
  type ToastMessage,
  VEHICLE_SPECS,
  type VehicleKind,
  type WeaponId,
  WEAPONS,
} from './types';

const SAVE_KEY = 'suncoast_vice_save_v1';

// Module-scope scratch math helpers (Zero-GC in render loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3();
const _color = new THREE.Color();

interface VehicleEntity {
  id: number;
  kind: VehicleKind;
  rig: VehicleRig;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  speed: number;
  steerAngle: number;
  wheelSpin: number;
  health: number;
  maxHealth: number;
  isPlayer: boolean;
  isTraffic: boolean;
  isPolice: boolean;
  parked: boolean;
  colorHex: number;
  trafficDir: 1 | -1;
  trafficAxis: 'x' | 'z';
  trafficLane: number;
  airTime: number;
  airStartX: number;
  airStartZ: number;
  stuckTimer: number;
  suspOffset: number;
  suspVel: number;
  pitchOffset: number;
  pitchVel: number;
  rollOffset: number;
  rollVel: number;
  lastSpeed: number;
  yawVel: number;
  wasOnRoad?: boolean;
  rotorRpm?: number;
  onFire?: boolean;
  burnTimer?: number;
  exploded?: boolean;
  autoLandTimer?: number;
  doorAngle?: number;
  doorTarget?: number;
  crashCount?: number;
  maxCrashesBeforeBlast?: number;
  crashCooldown?: number;
  bonnetDamage?: number;
}

interface NpcEntity {
  id: number;
  rig: CharacterRig;
  role: 'civilian' | 'officer' | 'swat';
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
  health: number;
  alive: boolean;
  koTimer: number;
  hitFlash: number;
  gaitPhase: number;
  wanderTimer: number;
  targetYaw: number;
  fleeing: boolean;
  attackWindup: number;
  attackCooldown: number;
  hasToken: boolean;
}

interface CashDrop {
  x: number;
  y: number;
  z: number;
  value: number;
  mesh: THREE.Mesh;
  bobPhase: number;
}

interface TracerLine {
  mesh: THREE.Mesh;
  life: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
  colorHex: number;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function loadSaveData(): SaveData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) throw new Error('empty');
    const p = JSON.parse(raw) as Partial<SaveData>;
    return {
      bestCash: typeof p.bestCash === 'number' ? p.bestCash : 500,
      cash: typeof p.cash === 'number' ? p.cash : 500,
      ownedPaints: Array.isArray(p.ownedPaints) ? p.ownedPaints : ['coral'],
      ownedOutfits: Array.isArray(p.ownedOutfits) ? p.ownedOutfits : ['cream', 'teal'],
      ownedWeapons: Array.isArray(p.ownedWeapons) ? (p.ownedWeapons as WeaponId[]) : ['fists', 'pistol', 'smg'],
      selectedPaint: typeof p.selectedPaint === 'string' ? p.selectedPaint : 'coral',
      selectedOutfit: typeof p.selectedOutfit === 'string' ? p.selectedOutfit : 'cream',
      collectiblesFound: Array.isArray(p.collectiblesFound) ? p.collectiblesFound : [],
      heroMode:
        p.heroMode === 'spiderman' || p.heroMode === 'hulk' || p.heroMode === 'superman'
          ? p.heroMode
          : 'classic',
    };
  } catch {
    return {
      bestCash: 500,
      cash: 500,
      ownedPaints: ['coral'],
      ownedOutfits: ['cream', 'teal'],
      ownedWeapons: ['fists', 'pistol', 'smg'],
      selectedPaint: 'coral',
      selectedOutfit: 'cream',
      collectiblesFound: [],
      heroMode: 'classic',
    };
  }
}

export class SuncoastEngine {
  private mountEl: HTMLDivElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: ProceduralTextureSet;
  private sound = new SoundEngine();

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private skyUniforms: Record<string, { value: THREE.Color | number | THREE.Vector3 }> | null = null;
  private oceanUniforms: Record<string, { value: THREE.Color | number | THREE.Vector3 }> | null = null;
  private boats: THREE.Group[] = [];
  private gulls: { group: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh; centerX: number; centerZ: number; radius: number; speed: number; phase: number; height: number }[] = [];
  private foamMesh: THREE.Mesh | null = null;
  private waterMesh!: THREE.Mesh;
  private buildingEmissives: THREE.MeshStandardMaterial[] = [];
  private lampBulbMats: THREE.MeshStandardMaterial[] = [];
  private neonTracks: NeonSignTrack[] = [];
  private volumetricShafts: THREE.Mesh[] = [];
  private wetGlowUniforms: Record<string, { value: number }> | null = null;
  private shaftOpacityUniform: { value: number } | null = null;
  private palmGroups: THREE.Group[] = [];
  private hotspotRings: Map<string, THREE.Mesh> = new Map();
  private missionBeacon!: THREE.Group;
  private waypointBeacon!: THREE.Group;
  private collectibleMeshes: Map<number, { mesh: THREE.Group; value: number; collected: boolean }> = new Map();
  private skidMeshes: THREE.Mesh[] = [];
  private skidCursor = 0;

  // Particles pool (Zero-GC InstancedMesh)
  private particleCount = 140;
  private particleMesh!: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private particleCursor = 0;

  // Game entities
  private playerRig!: CharacterRig;
  private playerX = PLAYER_SPAWN.x;
  private playerY = 0;
  private playerZ = PLAYER_SPAWN.z;
  private playerVx = 0;
  private playerVy = 0;
  private playerVz = 0;
  private playerYaw = PLAYER_SPAWN.yaw;
  private playerGrounded = true;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private playerGaitPhase = 0;
  private playerFootstepAccum = 0;
  private playerSquashY = 1;
  private playerSquashXZ = 1;
  private muzzleTimer = 0;
  private punchAnimTimer = 0;
  private punchAnimDuration = 0.28;
  private punchComboIndex = 0;
  private punchArmSide: 'left' | 'right' = 'right';
  private playerHitFlash = 0;
  private isSwimming = false;
  private wasSwimming = false;
  private lastDriftRatio = 0;
  private lastIsBoosting = false;
  private sunDirX = 48;
  private sunDirY = 52;
  private sunDirZ = 42;
  private shadowFrameCounter = 0;
  private lodFrameCounter = 0;
  private vehicleShadowState = new WeakMap<VehicleEntity, boolean>();
  private breakableStorefronts: {
    mesh: THREE.Mesh;
    x: number;
    z: number;
    w: number;
    d: number;
    broken: boolean;
    origMat: THREE.Material;
  }[] = [];
  private brokenStoreMat = new THREE.MeshStandardMaterial({
    color: 0x0c1118,
    roughness: 0.9,
    metalness: 0.15,
    transparent: true,
    opacity: 0.34,
  });
  private standingOnHeli: VehicleEntity | null = null;
  private carEnterAnim: {
    vehicle: VehicleEntity;
    timer: number;
    duration: number;
    thrownNpc: boolean;
    startX: number;
    startY: number;
    startZ: number;
  } | null = null;
  private workoutActive = false;
  private workoutTimer = 0;
  private lastPlayerYaw = PLAYER_SPAWN.yaw;

  // Superhero modes & active power visuals
  private heroMode: HeroMode = 'classic';
  private isSuperFlying = false;
  private webSwingActive = false;
  private webSwingTimer = 0;
  private webCooldown = 0;
  private webAnchor = new THREE.Vector3();
  private webLineMesh!: THREE.Mesh;
  private smashCooldown = 0;
  private eyeLaserTimer = 0;
  private eyeLaserDamageAccum = 0;
  private eyeLaserBeamL!: THREE.Mesh;
  private eyeLaserBeamR!: THREE.Mesh;

  // Dynamic fire illumination, road craters, flying rubble & explosion shockwaves
  private fireLight!: THREE.PointLight;
  private fireLightTimer = 0;
  private craterMeshes: THREE.Mesh[] = [];
  private craterCursor = 0;
  private craterGeo!: THREE.BufferGeometry;
  private craterMat!: THREE.MeshBasicMaterial;
  private rubbleChunks: {
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    rx: number;
    ry: number;
    life: number;
  }[] = [];
  private rubbleGeo!: THREE.BufferGeometry;
  private rubbleMat!: THREE.MeshStandardMaterial;
  private shockwaves: {
    mesh: THREE.Mesh;
    life: number;
    maxLife: number;
    maxScale: number;
  }[] = [];
  private shockwaveGeo!: THREE.BufferGeometry;

  private solidCircles: { x: number; z: number; r: number; kind: 'wood' | 'metal' }[] = [];
  private solidRects: { x: number; z: number; w: number; d: number; kind: 'wood' | 'metal' }[] = [];
  private vehicles: VehicleEntity[] = [];
  private npcs: NpcEntity[] = [];
  private cashDrops: CashDrop[] = [];
  private tracers: TracerLine[] = [];
  private remotePlayers = new Map<
    string,
    {
      rig: CharacterRig;
      labelSprite: THREE.Sprite;
      labelTex: THREE.CanvasTexture;
      laserL: THREE.Mesh;
      laserR: THREE.Mesh;
      state: OnlinePlayerState;
      x: number;
      y: number;
      z: number;
      yaw: number;
    }
  >();
  private nextEntityId = 1;

  // Gameplay state
  private phase: GamePhase = 'title';
  private save: SaveData = loadSaveData();
  private cash = 500;
  private bestCash = 500;
  private health = 100;
  private maxHealth = 100;
  private armor = 25;
  private maxArmor = 100;
  private stamina = 100;
  private maxStamina = 100;
  private wantedHeat = 0;
  private wantedStars = 0;
  private policeMode: PoliceMode = 'normal';
  private evasionTimer = 0;
  private evading = false;
  private policeSpawnTimer = 0;
  private weapon: WeaponId = 'fists';
  private ammoByWeapon: Record<WeaponId, number> = { fists: 0, pistol: 12, smg: 30, shotgun: 8, rifle: 24 };
  private fireCooldown = 0;
  private reloadTimer = 0;
  private activeVehicle: VehicleEntity | null = null;
  private interactPrompt: string | null = null;
  private nearestHotspot: HotspotDef | null = null;
  private nearestVehicle: VehicleEntity | null = null;
  private atmCooldown = 0;

  private activeMission: ActiveMissionState | null = null;
  private courierStops: { x: number; z: number; label: string }[] = [];
  private missionTargetNpcIds = new Set<number>();
  private raceIndex = 0;
  private gameHour = 16.5;
  private timeScaleDay = 0.012; // Gentle living day-night progression
  private phoneOpen = false;
  private mapOpen = false;
  private gunShopOpen = false;
  private waypointX: number | null = null;
  private waypointZ: number | null = null;
  private hitstopTimer = 0;
  private shakeTrauma = 0;
  private damageFlash = 0;
  private impactFlash = 0;
  private waterDroplets = 0;
  private cameraBumpX = 0;
  private cameraBumpY = 0;
  private cameraBumpZ = 0;
  private touchAscend = false;
  private touchDescend = false;
  private simTime = 0;
  private defeatBeatTimer = 0;
  private toast: ToastMessage | null = null;
  private toastTimer = 0;
  private toastCounter = 1;
  private stats = {
    takedowns: 0,
    missionsCompleted: 0,
    stuntBonusTotal: 0,
    timeSurvivedSec: 0,
    maxWantedReached: 0,
  };

  // Camera state
  private cameraYaw = PLAYER_SPAWN.yaw;
  private cameraPitch = 0.28;
  private cameraPos = new THREE.Vector3(38, 18, 42);
  private cameraTarget = new THREE.Vector3(8, 3, -6);
  private isPointerDragging = false;
  private activeCamPointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Input state
  private keys = new Set<string>();
  private justPressed = new Set<string>();
  private mouseFireHeld = false;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSteer = 0;
  private touchGas = false;
  private touchBrake = false;
  private touchHandbrake = false;
  private touchBoost = false;
  private isTouchDevice = false;

  // Loop & lifecycle
  private frameId = 0;
  private lastFrameMs = 0;
  private hudEmitAccum = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;

  constructor(mountEl: HTMLDivElement, callbacks: EngineCallbacks, autoStart = false) {
    this.mountEl = mountEl;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window ||
        navigator.maxTouchPoints > 0 ||
        (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
        window.innerWidth <= 1024);

    this.cash = this.save.cash;
    this.bestCash = Math.max(this.save.bestCash, this.cash);

    // Renderer setup with software-WebGL guard
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setSize(mountEl.clientWidth || window.innerWidth, mountEl.clientHeight || window.innerHeight);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    mountEl.innerHTML = '';
    mountEl.appendChild(this.renderer.domElement);

    // WebGL context safety
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7cbde4);
    this.scene.fog = new THREE.FogExp2(0xf0d2bc, 0.0048);

    // Warm Miami golden-hour PMREM reflection dome (wet asphalt puddles, skyscraper glass & cars reflect sunset + neon!)
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x528bc4);
    const envSky = new THREE.Mesh(
      new THREE.SphereGeometry(20, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: {},
        vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec3 vP; void main(){
          float h = clamp(vP.y * 0.5 + 0.5, 0.0, 1.0);
          vec3 zenith = vec3(0.24, 0.48, 0.78);
          vec3 peach = vec3(0.98, 0.62, 0.42);
          vec3 ground = vec3(0.20, 0.16, 0.15);
          vec3 col = h > 0.5 ? mix(peach, zenith, pow((h - 0.5) * 2.0, 0.72)) : mix(ground, peach, smoothstep(0.28, 0.52, h));
          float sun = pow(max(0.0, dot(vP, normalize(vec3(0.55, 0.22, 0.8)))), 24.0);
          col += vec3(1.85, 1.18, 0.56) * sun;
          gl_FragColor = vec4(col, 1.0);
        }`,
      }),
    );
    envScene.add(envSky);
    // Subtle coral-rose & coastal-teal neon bounce accents so wet puddles stay dark charcoal with gentle neon glints
    const envPink = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 0.7),
      new THREE.MeshBasicMaterial({ color: 0x7c3e58, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
    );
    envPink.position.set(-10, 1.4, 0);
    envPink.rotation.y = Math.PI / 2;
    const envCyan = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 0.7),
      new THREE.MeshBasicMaterial({ color: 0x2a6d82, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
    );
    envCyan.position.set(10, 1.4, 0);
    envCyan.rotation.y = -Math.PI / 2;
    envScene.add(envPink, envCyan);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(envScene, 0.035).texture;
    pmrem.dispose();

    const aspect = (mountEl.clientWidth || window.innerWidth) / Math.max(1, mountEl.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(66, aspect, 0.3, 980);
    this.camera.position.copy(this.cameraPos);
    this.camera.lookAt(this.cameraTarget);

    this.textures = buildProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    this.setupLighting();
    this.buildWorld();
    this.buildParticlePool();
    this.buildVfxPools();
    this.buildPlayer();
    this.spawnInitialTrafficAndNpcs();
    this.applyTimeLighting();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Input listeners
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.mountEl);

    if (autoStart) {
      this.startGame();
    } else {
      document.body.dataset.state = 'title';
      this.callbacks.onPhaseChange('title');
      this.emitHud();
    }

    this.lastFrameMs = performance.now();
    this.tick();
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(0x7fc6ee, 0xb99270, 0.98);
    this.hemiLight.position.set(0, 60, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffd199, 2.75);
    this.sunLight.position.set(48, 52, 42);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      const d = 62;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 195;
      this.sunLight.shadow.bias = -0.00035;
      this.sunLight.shadow.normalBias = 0.032;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x9be2ff, 0.52);
    this.rimLight.position.set(-55, 28, -45);
    this.scene.add(this.rimLight);
  }

  private buildWorld() {
    // Procedural atmospheric gradient sky dome with glowing sun corona & drifting cumulus clouds
    const sky = createSkyDome();
    this.skyUniforms = sky.uniforms;
    this.scene.add(sky.mesh);

    // Massive coastal lawn/ground base covering expanded ~688m x 688m world + Sunset Ridge
    const lawnGeo = new THREE.PlaneGeometry(760, 820, 24, 24);
    lawnGeo.rotateX(-Math.PI / 2);
    const lawnPos = lawnGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < lawnPos.count; i++) {
      const wx = lawnPos.getX(i) - 240;
      const wz = lawnPos.getZ(i);
      const gh = groundHeightAt(wx, wz);
      lawnPos.setY(i, wx > 36 ? -1.8 : gh - 0.08);
    }
    lawnGeo.computeVertexNormals();
    const lawn = new THREE.Mesh(
      lawnGeo,
      new THREE.MeshStandardMaterial({ map: this.textures.grass, color: 0xffffff, roughness: 0.92 }),
    );
    lawn.position.set(-240, 0, 0);
    lawn.receiveShadow = true;
    this.scene.add(lawn);

    // Expanded city sidewalk apron with subtle tile relief bump
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(314, 548),
      new THREE.MeshStandardMaterial({
        map: this.textures.sidewalk,
        bumpMap: this.textures.sidewalkBump,
        bumpScale: 0.04,
        color: 0xffffff,
        roughness: 0.85,
      }),
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(-117, -0.02, 0);
    apron.receiveShadow = true;
    this.scene.add(apron);

    // Oceanfront boardwalk promenade sidewalk (extended full coast length!)
    const boardwalk = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 0.14, 548),
      new THREE.MeshStandardMaterial({
        map: this.textures.sidewalk,
        bumpMap: this.textures.sidewalkBump,
        bumpScale: 0.035,
        color: 0xf7eee0,
        roughness: 0.82,
      }),
    );
    boardwalk.position.set(32.5, 0.04, 0);
    boardwalk.receiveShadow = true;
    this.scene.add(boardwalk);

    // Sandy beach slope (x from 34 to 102, stretched 760m north-south!)
    const beachGeo = new THREE.PlaneGeometry(68, 760, 12, 4);
    beachGeo.rotateX(-Math.PI / 2);
    const posAttr = beachGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < posAttr.count; i++) {
      const wx = posAttr.getX(i) + 68;
      const wz = posAttr.getZ(i);
      posAttr.setY(i, groundHeightAt(wx, wz) - 0.03);
    }
    beachGeo.computeVertexNormals();
    const sandMat = new THREE.MeshStandardMaterial({
      map: this.textures.sand,
      bumpMap: this.textures.sandBump,
      bumpScale: 0.08,
      color: 0xffffff,
      roughness: 0.9,
    });
    const beach = new THREE.Mesh(beachGeo, sandMat);
    beach.position.set(68, 0, 0);
    beach.receiveShadow = true;
    this.scene.add(beach);

    // Offshore Coral Island & South Atoll (smooth multi-ring terrain matching groundHeightAt)
    const addIsland = (cx: number, cz: number, radius: number) => {
      const segs = 28;
      const islGeo = new THREE.PlaneGeometry(radius * 2.15, radius * 2.15, segs, segs);
      islGeo.rotateX(-Math.PI / 2);
      const p = islGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const lx = p.getX(i);
        const lz = p.getZ(i);
        const dist = Math.hypot(lx, lz);
        if (dist > radius * 1.02) {
          const clamp = (radius * 1.02) / dist;
          p.setX(i, lx * clamp);
          p.setZ(i, lz * clamp);
        }
        const wx = p.getX(i) + cx;
        const wz = p.getZ(i) + cz;
        p.setY(i, groundHeightAt(wx, wz));
      }
      islGeo.computeVertexNormals();
      const islMesh = new THREE.Mesh(islGeo, sandMat);
      islMesh.position.set(cx, 0, cz);
      islMesh.receiveShadow = true;
      this.scene.add(islMesh);

      const turfRadius = radius * 0.62;
      const turfGeo = new THREE.PlaneGeometry(turfRadius * 2, turfRadius * 2, 18, 18);
      turfGeo.rotateX(-Math.PI / 2);
      const tp = turfGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < tp.count; i++) {
        const lx = tp.getX(i);
        const lz = tp.getZ(i);
        const dist = Math.hypot(lx, lz);
        if (dist > turfRadius) {
          const clamp = turfRadius / dist;
          tp.setX(i, lx * clamp);
          tp.setZ(i, lz * clamp);
        }
        const wx = tp.getX(i) + cx;
        const wz = tp.getZ(i) + cz;
        tp.setY(i, groundHeightAt(wx, wz) + 0.045);
      }
      turfGeo.computeVertexNormals();
      const turf = new THREE.Mesh(
        turfGeo,
        new THREE.MeshStandardMaterial({ map: this.textures.grass, color: 0x6ba85a, roughness: 0.92 }),
      );
      turf.position.set(cx, 0, cz);
      turf.receiveShadow = true;
      this.scene.add(turf);
    };
    addIsland(CORAL_ISLAND.x, CORAL_ISLAND.z, CORAL_ISLAND.radius);
    addIsland(SOUTH_ATOLL.x, SOUTH_ATOLL.z, SOUTH_ATOLL.radius);
    addIsland(EMERALD_KEY.x, EMERALD_KEY.z, EMERALD_KEY.radius);
    addIsland(PALMS_COVE.x, PALMS_COVE.z, PALMS_COVE.radius);
    addIsland(SUNSET_REEF.x, SUNSET_REEF.z, SUNSET_REEF.radius);

    // Concrete Helipads with crisp yellow 'H' landing markers
    const padMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
    const hMarkMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48 });
    for (const hp of HELIPADS) {
      const py = groundHeightAt(hp.x, hp.z) + 0.06;
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(hp.radius, hp.radius + 0.25, 0.14, 24), padMat);
      disk.position.set(hp.x, py, hp.z);
      disk.receiveShadow = true;
      const ring = new THREE.Mesh(new THREE.RingGeometry(hp.radius - 0.55, hp.radius - 0.22, 24), hMarkMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(hp.x, py + 0.08, hp.z);
      const barL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 3.2), hMarkMat);
      barL.position.set(hp.x - 1.1, py + 0.08, hp.z);
      const barR = barL.clone();
      barR.position.x = hp.x + 1.1;
      const barMid = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.45), hMarkMat);
      barMid.position.set(hp.x, py + 0.08, hp.z);
      this.scene.add(disk, ring, barL, barR, barMid);
    }

    // Realistic animated GLSL Atlantic ocean shader (Fresnel sky reflection, sun sparkle, surf foam)
    const ocean = createOceanShader();
    this.waterMesh = ocean.mesh;
    this.oceanUniforms = ocean.uniforms;
    this.scene.add(this.waterMesh);

    // Ambient distant yachts bobbing offshore
    const b1 = createCoastalBoat(136, -64, Math.PI * 0.52, 0x2ec4b6);
    const b2 = createCoastalBoat(186, 38, Math.PI * 0.36, 0xff6b57);
    this.scene.add(b1, b2);
    this.boats.push(b1, b2);

    // Circling coastal seagulls overhead (spread across beach, marina & Coral Island)
    for (let i = 0; i < 9; i++) {
      const g = createSeagull();
      const entry = {
        ...g,
        centerX: i >= 6 ? CORAL_ISLAND.x : 58 + (i % 3) * 18,
        centerZ: i >= 6 ? CORAL_ISLAND.z : -90 + i * 30,
        radius: 12 + (i % 3) * 6,
        speed: 0.4 + (i % 3) * 0.14,
        phase: i * 1.15,
        height: 16 + (i % 4) * 3.8,
      };
      this.scene.add(entry.group);
      this.gulls.push(entry);
    }

    // 3D cyan Waypoint Beacon beam
    this.waypointBeacon = new THREE.Group();
    const wpBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.85, 56, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }),
    );
    wpBeam.position.y = 28;
    const wpRing = new THREE.Mesh(
      new THREE.RingGeometry(1.6, 2.3, 24),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85, side: THREE.DoubleSide }),
    );
    wpRing.rotation.x = -Math.PI / 2;
    wpRing.position.y = 0.08;
    this.waypointBeacon.add(wpBeam, wpRing);
    this.waypointBeacon.visible = false;
    this.scene.add(this.waypointBeacon);

    // Pooled asphalt tire skid mark decals for drifting & hard braking
    const skidGeo = new THREE.PlaneGeometry(0.32, 1.35);
    skidGeo.rotateX(-Math.PI / 2);
    const skidMat = new THREE.MeshBasicMaterial({ color: 0x0b0e14, transparent: true, opacity: 0.46, depthWrite: false });
    for (let i = 0; i < 84; i++) {
      const m = new THREE.Mesh(skidGeo, skidMat);
      m.visible = false;
      this.scene.add(m);
      this.skidMeshes.push(m);
    }

    // Helper for wooden piers & boat docks
    const pierMat = new THREE.MeshStandardMaterial({ map: this.textures.pierWood, color: 0xffffff, roughness: 0.86 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x5d442d, roughness: 0.92 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xd9ccb8, roughness: 0.78 });
    const addPier = (x1: number, x2: number, cz: number, width: number, withRails = true) => {
      const len = x2 - x1;
      const cx = (x1 + x2) * 0.5;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 0.28, width), pierMat);
      deck.position.set(cx, 0.58, cz);
      deck.receiveShadow = true;
      this.scene.add(deck);
      for (let px = x1 + 2; px <= x2 - 2; px += 9) {
        for (const pz of [cz - width * 0.46, cz + width * 0.46]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 3.8, 8), postMat);
          post.position.set(px, -0.4, pz);
          this.scene.add(post);
        }
      }
      if (withRails) {
        for (const pz of [cz - width * 0.48, cz + width * 0.48]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(len - 0.5, 0.16, 0.16), railMat);
          rail.position.set(cx, 1.48, pz);
          this.scene.add(rail);
        }
      }
    };
    addPier(52, 108, 12, 7.6, true); // Main Oceanfront Pier
    addPier(54, 116, 100, 8.0, true); // South Marina Pier
    addPier(52, 102, -108, 7.6, true); // North Lighthouse Pier
    addPier(116, 134, -24, 7.2, false); // Coral Island Boat Dock
    // South Marina T-dock cross finger
    const tDock = new THREE.Mesh(new THREE.BoxGeometry(18, 0.28, 44), pierMat);
    tDock.position.set(105, 0.58, 100);
    tDock.receiveShadow = true;
    this.scene.add(tDock);

    // Coastal Lighthouses (Coral Island & North Bay Point)
    for (const lh of LIGHTHOUSES) {
      const ly = Math.max(0, groundHeightAt(lh.x, lh.z));
      this.scene.add(createLighthouse(lh.x, ly, lh.z, lh.h));
      this.solidCircles.push({ x: lh.x, z: lh.z, r: 2.8, kind: 'metal' });
    }

    // Harbor Industrial Port Shipping Containers (solid collidable cargo!)
    for (const sc of SHIPPING_CONTAINERS) {
      this.scene.add(createShippingContainer(sc.x, 0, sc.z, sc.w, sc.h, sc.d, sc.color));
      this.solidRects.push({ x: sc.x, z: sc.z, w: sc.w, d: sc.d, kind: 'metal' });
    }

    // N-S Roads (wet rain-slicked Miami asphalt reflecting warm sunset light & neon signs!)
    const nsMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.asphaltNS,
      roughnessMap: this.textures.asphaltRoughNS,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.085,
      color: 0xffffff,
      roughness: 1.0,
      metalness: 0.14,
      clearcoat: 0.65,
      clearcoatRoughness: 0.11,
      envMapIntensity: 1.45,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    for (const x of NS_ROADS_X) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 526), nsMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(x, 0.02, 0);
      road.receiveShadow = true;
      this.scene.add(road);
    }

    // E-W Cross Streets (wet reflective asphalt!)
    const ewMat = new THREE.MeshPhysicalMaterial({
      map: this.textures.asphaltEW,
      roughnessMap: this.textures.asphaltRoughEW,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.085,
      color: 0xffffff,
      roughness: 1.0,
      metalness: 0.14,
      clearcoat: 0.65,
      clearcoatRoughness: 0.11,
      envMapIntensity: 1.45,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    for (const z of EW_ROADS_Z) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(298, ROAD_WIDTH), ewMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(-117, 0.035, z);
      road.receiveShadow = true;
      this.scene.add(road);
    }

    // Subtle animated wet-asphalt sunset & buzzing neon puddle reflection shimmer on Oceanfront Blvd
    const wetUniforms = { uTime: { value: 0 }, uStrength: { value: 0.15 } };
    this.wetGlowUniforms = wetUniforms;
    const wetOverlayMat = new THREE.ShaderMaterial({
      uniforms: wetUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uStrength;
        varying vec2 vUv;
        void main() {
          float edge = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float ripple = 0.5 + 0.5 * sin(vUv.y * 210.0 + uTime * 1.3 + sin(vUv.x * 18.0) * 1.6);
          float puddle = smoothstep(0.58, 0.92, 0.5 + 0.5 * sin(vUv.y * 34.0 + vUv.x * 8.5) * cos(vUv.y * 13.0 - vUv.x * 4.2));
          float sunsetBand = smoothstep(0.20, 0.50, vUv.x) * smoothstep(0.82, 0.50, vUv.x);
          float neonL = smoothstep(0.28, 0.05, vUv.x) * (0.45 + 0.55 * sin(vUv.y * 46.0 + 0.8));
          float neonR = smoothstep(0.72, 0.95, vUv.x) * (0.45 + 0.55 * sin(vUv.y * 38.0 + 2.1));
          vec3 col = vec3(1.0, 0.68, 0.34) * sunsetBand * 0.78
                   + vec3(0.95, 0.24, 0.56) * neonL * 0.22
                   + vec3(0.05, 0.84, 0.96) * neonR * 0.18;
          float alpha = edge * puddle * (0.28 + 0.52 * ripple) * uStrength;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    for (const bx of [22, -18]) {
      const sheen = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH * 0.92, 480), wetOverlayMat);
      sheen.rotation.x = -Math.PI / 2;
      sheen.position.set(bx, 0.048, 0);
      this.scene.add(sheen);
    }

    // Volumetric golden-hour sunbeam light shafts slanting through humid coastal air between skyscrapers!
    const shaftOpacity = { value: 0.16 };
    this.shaftOpacityUniform = shaftOpacity;
    const shaftMat = new THREE.ShaderMaterial({
      uniforms: { uOpacity: shaftOpacity },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float horiz = sin(vUv.x * 3.14159265);
          float vert = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
          float alpha = pow(horiz, 1.5) * vert * uOpacity;
          vec3 col = mix(vec3(1.0, 0.62, 0.30), vec3(1.0, 0.88, 0.62), vUv.y);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const shaftCoords = [
      { x: 14, z: -26, w: 18, h: 52 },
      { x: 12, z: -68, w: 22, h: 60 },
      { x: 18, z: -112, w: 20, h: 56 },
      { x: -16, z: -48, w: 22, h: 58 },
      { x: 16, z: 26, w: 18, h: 48 },
    ];
    for (const sc of shaftCoords) {
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(sc.w, sc.h), shaftMat);
      shaft.position.set(sc.x, sc.h * 0.42, sc.z);
      shaft.rotation.z = 0.46;
      shaft.rotation.y = -0.35;
      this.scene.add(shaft);
      this.volumetricShafts.push(shaft);
    }

    // North Bay Airfield Runway Strip with crisp center dashes!
    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(AIRFIELD_RUNWAY.w, AIRFIELD_RUNWAY.d),
      new THREE.MeshStandardMaterial({ color: 0x2a303a, roughness: 0.86, polygonOffset: true, polygonOffsetFactor: -1 }),
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(AIRFIELD_RUNWAY.x, 0.03, AIRFIELD_RUNWAY.z);
    runway.receiveShadow = true;
    this.scene.add(runway);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, depthWrite: false });
    for (let dx = -156; dx <= 12; dx += 14) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 0.65), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, 0.05, AIRFIELD_RUNWAY.z);
      this.scene.add(dash);
    }

    // Zebra crosswalk stripes at main boulevard intersections
    const cwMat = new THREE.MeshBasicMaterial({
      map: this.textures.crosswalk,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    for (const rx of [22, -18, -62]) {
      for (const rz of [-60, -20, 20, 60]) {
        const cwN = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH * 0.9, 3.0), cwMat);
        cwN.rotation.x = -Math.PI / 2;
        cwN.position.set(rx, 0.055, rz - ROAD_WIDTH * 0.5 - 1.8);
        const cwS = cwN.clone();
        cwS.position.z = rz + ROAD_WIDTH * 0.5 + 1.8;
        this.scene.add(cwN, cwS);
      }
    }

    // Buildings (composite Art Deco hotels, downtown skyscrapers, buzzing neon signs & storefronts)
    for (const b of BUILDINGS) {
      const mesh = createBuildingMesh(b, this.textures, !this.isSoftwareGl, this.buildingEmissives, this.neonTracks);
      const baseH = groundHeightAt(b.x, b.z);
      if (baseH > 0.05) {
        mesh.position.y = baseH - 0.12;
      }
      const sg = mesh.userData.storeGlass as THREE.Mesh | undefined;
      if (sg) {
        this.breakableStorefronts.push({
          mesh: sg,
          x: b.x,
          z: b.z,
          w: b.w,
          d: b.d,
          broken: false,
          origMat: sg.material as THREE.Material,
        });
      }
      this.scene.add(mesh);
    }

    // Stunt Ramps — solid grounded ExtrudeGeometry triangular wedges
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xeba124, roughness: 0.58, metalness: 0.18 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.72 });
    for (const r of RAMPS) {
      const g = new THREE.Group();
      g.position.set(r.x, 0, r.z);
      g.rotation.y = r.rotY;
      const shape = new THREE.Shape();
      shape.moveTo(-r.length * 0.5, 0);
      shape.lineTo(r.length * 0.5, 0);
      shape.lineTo(r.length * 0.5, r.height);
      shape.closePath();
      const wedgeGeo = new THREE.ExtrudeGeometry(shape, { depth: r.w, bevelEnabled: false });
      wedgeGeo.translate(0, 0, -r.w * 0.5);
      wedgeGeo.rotateY(-Math.PI / 2); // Align low end at -Z, high lip at +Z
      const wedge = new THREE.Mesh(wedgeGeo, rampMat);
      wedge.receiveShadow = true;
      g.add(wedge);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(r.w + 0.08, 0.12, 0.35), stripeMat);
      lip.position.set(0, r.height - 0.04, r.length * 0.48);
      g.add(lip);
      this.scene.add(g);
    }

    // Swaying Royal Palm Trees (solid trunks, shadow-free trunks for silky FPS)
    for (const p of PALM_POSITIONS) {
      const palm = createPalmTree(p.scale, false);
      palm.position.set(p.x, groundHeightAt(p.x, p.z), p.z);
      palm.rotation.y = (p.x * 0.37 + p.z * 0.19) % (Math.PI * 2);
      this.scene.add(palm);
      this.palmGroups.push(palm);
      this.solidCircles.push({ x: p.x, z: p.z, r: 0.48 * p.scale, kind: 'wood' });
    }

    // Street lamps along boulevard (solid poles)
    for (const s of STREETLAMP_POSITIONS) {
      this.scene.add(createStreetLamp(s.x, s.z, this.lampBulbMats));
      this.solidCircles.push({ x: s.x, z: s.z, r: 0.36, kind: 'metal' });
    }

    // Intersection traffic signals & coastal boardwalk benches (solid props)
    const signalSpots: [number, number, number][] = [
      [14.5, -13, 0],
      [29.5, 27, Math.PI],
      [-25.5, 13, 0],
    ];
    for (const [sx, sz, srot] of signalSpots) {
      this.scene.add(createTrafficSignal(sx, sz, srot));
      this.solidCircles.push({ x: sx, z: sz, r: 0.4, kind: 'metal' });
    }
    for (const bz of [-30, -4, 28, 48]) {
      this.scene.add(createParkBench(34.5, bz, -Math.PI * 0.5));
      this.solidRects.push({ x: 34.5, z: bz, w: 1.35, d: 2.55, kind: 'wood' });
    }

    // Beachfront Lifeguard towers & colorful umbrellas (solid props)
    this.scene.add(createLifeguardTower(43.5, -16, 0x2ec4b6));
    this.scene.add(createLifeguardTower(43.5, 42, 0xff6b57));
    this.solidRects.push({ x: 43.5, z: -16, w: 3.3, d: 3.3, kind: 'wood' });
    this.solidRects.push({ x: 43.5, z: 42, w: 3.3, d: 3.3, kind: 'wood' });
    const umbColors = [0xff6b57, 0x24b4a5, 0xf5b82e, 0x3b82f6, 0xf2647d];
    for (let i = 0; i < 6; i++) {
      const uz = -46 + i * 18;
      if (Math.abs(uz - 12) < 8) continue;
      this.scene.add(createBeachUmbrella(46, uz, umbColors[i % umbColors.length]));
      this.solidCircles.push({ x: 46, z: uz, r: 1.35, kind: 'wood' });
    }

    // Hotspot interactive glowing ground rings
    for (const hs of HOTSPOTS) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(hs.radius - 0.36, hs.radius, 28),
        new THREE.MeshBasicMaterial({
          color: hs.hex,
          transparent: true,
          opacity: 0.78,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(hs.x, 0.08, hs.z);
      this.scene.add(ring);
      this.hotspotRings.set(hs.id, ring);
    }

    // Mission beacon pillar
    this.missionBeacon = new THREE.Group();
    const bCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.35, 18, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    bCol.position.y = 9;
    const bRing = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 2.85, 28),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }),
    );
    bRing.rotation.x = -Math.PI / 2;
    bRing.position.y = 0.14;
    this.missionBeacon.add(bCol, bRing);
    this.missionBeacon.visible = false;
    this.scene.add(this.missionBeacon);

    // Collectible Golden Briefcases
    const foundSet = new Set(this.save.collectiblesFound);
    for (const c of COLLECTIBLES) {
      const y = groundHeightAt(c.x, c.z) + 0.35;
      const mesh = createCollectibleBriefcase(c.x, y, c.z);
      const collected = foundSet.has(c.id);
      mesh.visible = !collected;
      this.scene.add(mesh);
      this.collectibleMeshes.set(c.id, { mesh, value: c.value, collected });
    }
  }

  private buildParticlePool() {
    const geo = new THREE.SphereGeometry(0.46, 7, 6);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.76 });
    this.particleMesh = new THREE.InstancedMesh(geo, mat, this.particleCount);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    _mat4.makeScale(0, 0, 0);
    for (let i = 0; i < this.particleCount; i++) {
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(0xffffff));
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 0.2,
        life: 0,
        maxLife: 1,
        gravity: 0,
        colorHex: 0xffffff,
      });
    }
    this.scene.add(this.particleMesh);
  }

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    size: number,
    maxLife: number,
    gravity = 0,
  ) {
    const p = this.particles[this.particleCursor];
    this.particleCursor = (this.particleCursor + 1) % this.particleCount;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.size = size;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.gravity = gravity;
    p.colorHex = colorHex;
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, speed = 4, gravity = 9) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      this.spawnParticle(
        x,
        y,
        z,
        Math.cos(ang) * spd,
        (0.35 + Math.random() * 0.85) * speed * 0.75,
        Math.sin(ang) * spd,
        colorHex,
        0.16 + Math.random() * 0.16,
        0.35 + Math.random() * 0.4,
        gravity,
      );
    }
  }

  private buildVfxPools() {
    this.fireLight = new THREE.PointLight(0xff6b1a, 0, 28, 1.5);
    this.fireLight.position.set(0, -100, 0);
    this.scene.add(this.fireLight);

    this.craterGeo = new THREE.PlaneGeometry(7.2, 7.2);
    this.craterGeo.rotateX(-Math.PI / 2);
    this.craterMat = new THREE.MeshBasicMaterial({
      map: this.textures.roadCrater,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(this.craterGeo, this.craterMat);
      m.visible = false;
      this.scene.add(m);
      this.craterMeshes.push(m);
    }

    this.rubbleGeo = new THREE.DodecahedronGeometry(0.32, 0);
    this.rubbleMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.92, metalness: 0.08 });
    this.shockwaveGeo = new THREE.RingGeometry(0.75, 1.0, 28);
    this.shockwaveGeo.rotateX(-Math.PI / 2);
  }

  private spawnRoadCrater(x: number, y: number, z: number, scale = 1.0, debrisCount = 12) {
    if (this.craterMeshes.length === 0 || isInWater(x, z)) return;
    const m = this.craterMeshes[this.craterCursor % this.craterMeshes.length];
    this.craterCursor++;
    m.position.set(x, y + 0.06, z);
    m.rotation.y = Math.random() * Math.PI * 2;
    m.scale.setScalar(scale);
    m.visible = true;

    // Cap active tumbling asphalt rubble chunks for silky FPS
    const maxRubble = 42;
    for (let i = 0; i < debrisCount; i++) {
      if (this.rubbleChunks.length >= maxRubble) break;
      const chunk = new THREE.Mesh(this.rubbleGeo, this.rubbleMat);
      const sz = (0.55 + Math.random() * 0.95) * Math.min(1.35, scale);
      chunk.scale.set(sz, sz * 0.62, sz * (0.7 + Math.random() * 0.5));
      const ang = Math.random() * Math.PI * 2;
      const dist = 0.4 + Math.random() * 1.8 * scale;
      chunk.position.set(x + Math.cos(ang) * dist, y + 0.35, z + Math.sin(ang) * dist);
      chunk.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      this.scene.add(chunk);
      const spd = 4.2 + Math.random() * 8.5;
      this.rubbleChunks.push({
        mesh: chunk,
        vx: Math.cos(ang) * spd,
        vy: 5.5 + Math.random() * 8.5,
        vz: Math.sin(ang) * spd,
        rx: (Math.random() - 0.5) * 12,
        ry: (Math.random() - 0.5) * 12,
        life: 3.4 + Math.random() * 2.2,
      });
    }
  }

  private spawnShockwave(x: number, y: number, z: number, colorHex: number, maxScale = 11, maxLife = 0.48) {
    if (this.shockwaves.length >= 6) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.shockwaveGeo, mat);
    ring.position.set(x, y + 0.14, z);
    ring.scale.setScalar(0.5);
    this.scene.add(ring);
    this.shockwaves.push({ mesh: ring, life: maxLife, maxLife, maxScale });
  }

  private spawnExplosionVfx(x: number, y: number, z: number, radius = 12) {
    this.sound.playExplosion();
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 1.0);
    this.impactFlash = Math.min(1, this.impactFlash + 0.9);
    this.fireLight.color.setHex(0xffa63d);
    this.fireLight.intensity = 18;
    this.fireLight.position.set(x, y + 2.8, z);
    this.fireLightTimer = 0.65;

    // Multi-layer incandescent fireball + orange flames + thick rising smoke + sparks!
    this.spawnBurst(x, y + 1.2, z, 0xfff7cc, 14, 7.5, -1.2);
    this.spawnBurst(x, y + 1.4, z, 0xff9f1c, 22, 10.5, -0.8);
    this.spawnBurst(x, y + 1.2, z, 0xef233c, 16, 11.5, 2.2);
    this.spawnBurst(x, y + 2.0, z, 0x1e222a, 18, 6.2, -2.4);
    this.spawnBurst(x, y + 1.1, z, 0xffd166, 16, 15.5, 13.0);
    this.spawnShockwave(x, groundHeightAt(x, z), z, 0xffb703, radius * 1.15, 0.52);
    this.spawnRoadCrater(x, groundHeightAt(x, z), z, 1.08, 12);
  }

  private recordVehicleCrash(v: VehicleEntity, impactSpeed: number) {
    if (v.exploded || impactSpeed <= 3.2 || (v.crashCooldown ?? 0) > 0) return;
    const maxCrashes = v.maxCrashesBeforeBlast ?? 6;
    v.crashCount = (v.crashCount ?? 0) + 1;
    v.crashCooldown = 0.38;
    const ratio = Math.min(1, v.crashCount / maxCrashes);
    v.bonnetDamage = ratio;
    applyVehicleBonnetDamage(v.rig, ratio);
    v.health = Math.max(0, Math.round(v.maxHealth * (1 - ratio)));
    if (shouldBlastOnCrash(v.crashCount, maxCrashes)) {
      this.explodeVehicle(v);
    } else if (shouldIgniteOnCrash(v.crashCount, maxCrashes)) {
      if (!v.onFire) {
        v.onFire = true;
        v.burnTimer = 2.8;
        if (v.isPlayer) this.pushToast('Bonnet damaged & on fire! 1 more crash will blast it!', 'warn');
      }
    }
  }

  private explodeVehicle(v: VehicleEntity) {
    if (v.exploded) return;
    v.exploded = true;
    v.onFire = false;
    v.burnTimer = 0;
    v.health = 0;
    v.speed = 0;
    v.vx = 0;
    v.vz = 0;
    v.isTraffic = false;
    v.parked = true;
    if (v.isPolice) {
      // Cop cars stop INSTANTLY FOREVER on blast — zero sliding, zero spin, sirens off forever!
      v.vy = 0;
      v.yawVel = 0;
      v.pitchVel = 0;
      v.rollVel = 0;
      v.suspVel = 0;
      if (v.rig.sirenRed) v.rig.sirenRed.emissiveIntensity = 0;
      if (v.rig.sirenBlue) v.rig.sirenBlue.emissiveIntensity = 0;
    } else {
      v.vy = Math.max(v.vy, 5.2);
      v.yawVel += (Math.random() - 0.5) * 3.0;
      v.suspVel -= 5.2;
      v.pitchVel += (Math.random() - 0.5) * 1.8;
    }
    applyVehicleWreckedVisuals(v.rig, this.textures);
    this.spawnGlassShards(v.x, v.y + 1.25, v.z, 20);
    this.shatterStorefrontAt(v.x, v.z, 14);
    this.spawnExplosionVfx(v.x, v.y, v.z, 13);

    // If player is riding inside, eject cleanly & deal heavy blast damage
    if (this.activeVehicle === v) {
      this.activeVehicle = null;
      v.isPlayer = false;
      this.playerRig.group.visible = true;
      this.playerRig.group.scale.setScalar(this.heroMode === 'hulk' ? 1.52 : this.heroMode === 'superman' ? 1.04 : 1.0);
      this.playerX = v.x + Math.cos(v.yaw) * 2.8;
      this.playerZ = v.z - Math.sin(v.yaw) * 2.8;
      this.playerY = groundHeightAt(this.playerX, this.playerZ) + 0.5;
      this.playerVy = 6.5;
      this.damagePlayer(42);
      this.pushToast('BOOM! Vehicle exploded!', 'warn');
    } else {
      const pDist = Math.hypot(this.playerX - v.x, this.playerZ - v.z);
      const pf = computeExplosionFalloff(pDist, 13);
      if (pf > 0.02) {
        this.damagePlayer(Math.round(38 * pf));
      }
      this.pushToast('Vehicle blasted!', 'warn');
    }

    // Blast nearby NPCs
    for (const n of this.npcs) {
      if (!n.alive) continue;
      const dx = n.x - v.x;
      const dz = n.z - v.z;
      const d = Math.hypot(dx, dz);
      const f = computeExplosionFalloff(d, 13.5);
      if (f > 0.02) {
        const nx = dx / Math.max(0.1, d);
        const nz = dz / Math.max(0.1, d);
        this.damageNpc(n, 140 * f, nx * 24 * f, nz * 24 * f);
      }
    }

    // Chain-reaction damage & ignition on nearby vehicles
    for (const o of this.vehicles) {
      if (o === v || o.exploded) continue;
      const dx = o.x - v.x;
      const dz = o.z - v.z;
      const d = Math.hypot(dx, dz);
      const f = computeExplosionFalloff(d, 12.5);
      if (f > 0.05) {
        const nx = dx / Math.max(0.1, d);
        const nz = dz / Math.max(0.1, d);
        o.vx += nx * 16 * f;
        o.vz += nz * 16 * f;
        o.vy = Math.max(o.vy, 5.5 * f);
        o.suspVel -= 4.5 * f;
        o.health = Math.max(0, o.health - 68 * f);
        applyVehicleDent(o.rig, -nx * 0.4, 0.85, -nz * 0.4, nx, -0.25, nz, 18 * f, o.health / o.maxHealth, this.textures);
        if (shouldVehicleIgnite(o.health / Math.max(1, o.maxHealth))) {
          o.onFire = true;
          if (o.burnTimer === undefined || o.burnTimer <= 0) o.burnTimer = 2.4;
        }
      }
    }
    this.addHeat(1.4);
  }

  private stepVehicleFireAndExplosions(dt: number) {
    let closestFireDist = Infinity;
    let closestFireX = 0;
    let closestFireY = 0;
    let closestFireZ = 0;

    for (const v of this.vehicles) {
      const hpRatio = v.health / Math.max(1, v.maxHealth);
      const spec = VEHICLE_SPECS[v.kind];
      const hx = v.x + Math.sin(v.yaw) * (spec.length * 0.32);
      const hz = v.z + Math.cos(v.yaw) * (spec.length * 0.32);
      const pDist = Math.hypot(v.x - this.playerX, v.z - this.playerZ);

      if ((v.crashCooldown ?? 0) > 0) {
        v.crashCooldown = Math.max(0, (v.crashCooldown ?? 0) - dt);
      }

      // Exploded charred wreck stays stopped (cop cars locked strictly at 0 forever) and emits lingering smoke
      if (v.exploded) {
        if (v.isPolice) {
          v.vx = 0;
          v.vy = 0;
          v.vz = 0;
          v.speed = 0;
          v.yawVel = 0;
          v.isTraffic = false;
          v.parked = true;
        }
        if (pDist < 120 && Math.random() < dt * 9) {
          this.spawnParticle(
            hx + (Math.random() - 0.5) * 0.8,
            v.y + 0.9,
            hz + (Math.random() - 0.5) * 0.8,
            (Math.random() - 0.5) * 0.8,
            2.1 + Math.random() * 1.1,
            (Math.random() - 0.5) * 0.8,
            Math.random() < 0.82 ? 0x1e2229 : 0xff7b29,
            0.38 + Math.random() * 0.25,
            1.15,
            -0.65,
          );
        }
        continue;
      }

      // Trigger fire stage right before blast (5th/6th crash or critical weapon/explosion damage)
      const maxC = v.maxCrashesBeforeBlast ?? 6;
      const crashReadyToIgnite = (v.crashCount ?? 0) > 0 ? shouldIgniteOnCrash(v.crashCount ?? 0, maxC) : shouldVehicleIgnite(hpRatio);
      if (!v.onFire && crashReadyToIgnite && v.health < v.maxHealth) {
        v.onFire = true;
        v.burnTimer = 3.1;
        if (v.isPlayer) this.pushToast('Engine on fire! Get out before it blasts!', 'warn');
      }

      if (v.onFire) {
        v.burnTimer = (v.burnTimer ?? 3.0) - dt;
        const burnProgress = 1 - Math.max(0, v.burnTimer) / 3.1;
        applyVehicleBurnVisuals(v.rig, burnProgress, this.textures);
        if (v.health <= 0 || v.burnTimer <= 0) {
          this.explodeVehicle(v);
          continue;
        }
        if (pDist < 130) {
          // Layered realistic flickering flame tongues + glowing embers + rising thick dark smoke!
          const count = burnProgress > 0.55 ? 2 : 1;
          for (let i = 0; i < count; i++) {
            const ox = (Math.random() - 0.5) * 0.95;
            const oz = (Math.random() - 0.5) * 0.95;
            // Inner bright yellow-white / orange flame tongue
            const flameCol = Math.random() < 0.35 ? 0xffe066 : Math.random() < 0.72 ? 0xff7b00 : 0xd62828;
            this.spawnParticle(
              hx + ox,
              v.y + 1.0 + Math.random() * 0.3,
              hz + oz,
              (Math.random() - 0.5) * 0.9,
              2.6 + Math.random() * 2.2,
              (Math.random() - 0.5) * 0.9,
              flameCol,
              0.32 + burnProgress * 0.28 + Math.random() * 0.16,
              0.34 + Math.random() * 0.18,
              -2.2,
            );
          }
          // Thick billowing dark engine smoke above flames
          if (Math.random() < 0.65) {
            this.spawnParticle(
              hx + (Math.random() - 0.5) * 0.7,
              v.y + 1.55,
              hz + (Math.random() - 0.5) * 0.7,
              (Math.random() - 0.5) * 1.1,
              3.1 + Math.random() * 1.4,
              (Math.random() - 0.5) * 1.1,
              burnProgress > 0.5 ? 0x171a20 : 0x3b4048,
              0.46 + burnProgress * 0.22,
              0.95,
              -0.9,
            );
          }
          // Floating bright orange ember sparks
          if (Math.random() < 0.42) {
            this.spawnParticle(
              hx + (Math.random() - 0.5) * 0.8,
              v.y + 1.3,
              hz + (Math.random() - 0.5) * 0.8,
              (Math.random() - 0.5) * 3.4,
              3.6 + Math.random() * 3.0,
              (Math.random() - 0.5) * 3.4,
              0xffd166,
              0.1,
              0.55,
              4.2,
            );
          }
          if (pDist < closestFireDist) {
            closestFireDist = pDist;
            closestFireX = hx;
            closestFireY = v.y + 1.8;
            closestFireZ = hz;
          }
        }
      } else if (hpRatio < 0.58 && pDist < 110 && Math.random() < 0.2) {
        // Light grey-slate pre-fire engine smoke
        this.spawnParticle(
          hx + (Math.random() - 0.5) * 0.5,
          v.y + 0.98,
          hz + (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 0.7,
          1.9 + Math.random() * 0.6,
          (Math.random() - 0.5) * 0.7,
          hpRatio < 0.42 ? 0x4b5563 : 0xcbd5e1,
          0.32,
          0.72,
          -0.6,
        );
      }
    }

    // Dynamic flickering orange point light on the closest burning car or fading blast flash
    if (this.fireLightTimer > 0) {
      this.fireLightTimer -= dt;
      this.fireLight.intensity = Math.max(0, (this.fireLightTimer / 0.65) * 18);
    } else if (closestFireDist < 65) {
      this.fireLight.color.setHex(0xff6b1a);
      this.fireLight.position.set(closestFireX, closestFireY, closestFireZ);
      this.fireLight.intensity = 5.5 + Math.sin(this.simTime * 29) * 2.2 + Math.random() * 1.4;
    } else {
      this.fireLight.intensity = 0;
    }
  }

  private stepVfxPools(dt: number) {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        (sw.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
        continue;
      }
      const t = 1 - sw.life / sw.maxLife;
      const ease = 1 - (1 - t) * (1 - t);
      sw.mesh.scale.setScalar(0.6 + ease * sw.maxScale);
      (sw.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.82;
    }

    for (let i = this.rubbleChunks.length - 1; i >= 0; i--) {
      const c = this.rubbleChunks[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.rubbleChunks.splice(i, 1);
        continue;
      }
      c.vy -= 22 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      const gy = groundHeightAt(c.mesh.position.x, c.mesh.position.z) + 0.14;
      if (c.mesh.position.y <= gy) {
        c.mesh.position.y = gy;
        if (Math.abs(c.vy) > 1.8) c.vy = -c.vy * 0.28;
        else c.vy = 0;
        c.vx *= Math.exp(-5.5 * dt);
        c.vz *= Math.exp(-5.5 * dt);
        c.rx *= 0.8;
        c.ry *= 0.8;
      }
      c.mesh.rotation.x += c.rx * dt;
      c.mesh.rotation.y += c.ry * dt;
      if (c.life < 0.7) {
        c.mesh.scale.multiplyScalar(Math.max(0.05, 1 - dt * 1.4));
      }
    }
  }

  private resolveSolidRamps(
    x: number,
    y: number,
    z: number,
    radius: number,
  ): { hit: boolean; onRamp: boolean; rampY: number; x: number; z: number; nx: number; nz: number; progress: number } {
    let ox = x;
    let oz = z;
    let hit = false;
    let onRamp = false;
    let bestRampY = -999;
    let bestProgress = 0;
    let nx = 0;
    let nz = 0;
    for (const ramp of RAMPS) {
      const res = resolveEntityAgainstRamp(ox, y, oz, radius, ramp);
      if (res.onRamp && res.rampY > bestRampY) {
        onRamp = true;
        bestRampY = res.rampY;
        bestProgress = res.progress;
      }
      if (res.hit) {
        ox = res.x;
        oz = res.z;
        hit = true;
        nx = res.nx;
        nz = res.nz;
      }
    }
    return {
      hit,
      onRamp,
      rampY: onRamp ? bestRampY : 0,
      x: ox,
      z: oz,
      nx,
      nz,
      progress: bestProgress,
    };
  }

  private buildPlayer() {
    this.heroMode = this.save.heroMode ?? 'classic';
    const outfit = OUTFIT_SWATCHES.find((o) => o.id === this.save.selectedOutfit)?.hex ?? 0xf2e6d0;
    this.playerRig = createCharacterModel(outfit, 0xd8a17a, 0x25324a, 0x231d19, this.textures, 'player');
    applyHeroSkin(this.playerRig, this.heroMode, outfit, this.textures);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerYaw;
    this.scene.add(this.playerRig.group);

    // Spider-Man glowing silk web tether (scaled & rotated live toward anchor)
    const webGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 6);
    webGeo.rotateX(Math.PI / 2);
    this.webLineMesh = new THREE.Mesh(
      webGeo,
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.94 }),
    );
    this.webLineMesh.visible = false;
    this.scene.add(this.webLineMesh);

    // Superman twin searing crimson Heat Vision eye laser beams
    const beamGeo = new THREE.CylinderGeometry(0.055, 0.09, 1, 8);
    beamGeo.rotateX(Math.PI / 2);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xff2a2a,
      transparent: true,
      opacity: 0.92,
    });
    this.eyeLaserBeamL = new THREE.Mesh(beamGeo, beamMat);
    this.eyeLaserBeamR = new THREE.Mesh(beamGeo, beamMat);
    this.eyeLaserBeamL.visible = false;
    this.eyeLaserBeamR.visible = false;
    this.scene.add(this.eyeLaserBeamL, this.eyeLaserBeamR);

    this.syncWeaponVisual();
  }

  private spawnInitialTrafficAndNpcs() {
    const playerPaint = CAR_PAINTS.find((c) => c.id === this.save.selectedPaint)?.hex ?? 0xff6b57;

    INITIAL_VEHICLES.forEach((def, idx) => {
      const paint = idx === 0 && def.kind !== 'hypercar' ? playerPaint : def.colorHex;
      const isPolice = def.kind === 'police';
      const rig = createVehicleModel(def.kind, paint, this.textures, !this.isSoftwareGl);
      const y = groundHeightAt(def.x, def.z);
      rig.group.position.set(def.x, y, def.z);
      rig.group.rotation.y = def.yaw;
      this.scene.add(rig.group);

      const isEW = Math.abs(Math.sin(def.yaw)) > 0.7;
      const dir: 1 | -1 = isEW ? (Math.sin(def.yaw) > 0 ? 1 : -1) : (Math.cos(def.yaw) >= 0 ? 1 : -1);
      const lane = isEW ? def.z : def.x;
      const spec = VEHICLE_SPECS[def.kind];

      this.vehicles.push({
        id: this.nextEntityId++,
        kind: def.kind,
        rig,
        x: def.x,
        y,
        z: def.z,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: def.yaw,
        speed: def.parked ? 0 : 9,
        steerAngle: 0,
        wheelSpin: 0,
        health: spec.maxHealth,
        maxHealth: spec.maxHealth,
        isPlayer: false,
        isTraffic: !def.parked && !isPolice,
        isPolice,
        parked: def.parked,
        colorHex: paint,
        trafficDir: dir,
        trafficAxis: isEW ? 'x' : 'z',
        trafficLane: lane,
        airTime: 0,
        airStartX: def.x,
        airStartZ: def.z,
        stuckTimer: 0,
        suspOffset: 0,
        suspVel: 0,
        pitchOffset: 0,
        pitchVel: 0,
        rollOffset: 0,
        rollVel: 0,
        lastSpeed: def.parked ? 0 : 9,
        yawVel: 0,
        crashCount: 0,
        crashCooldown: 0,
        bonnetDamage: 0,
        maxCrashesBeforeBlast:
          spec.mass >= 2.1 || isPolice || def.kind === 'suv' || def.kind === 'truck' || def.kind === 'van' || def.kind === 'limo'
            ? 7
            : 6,
      });
    });

    const shirtPalette = [0xf87171, 0x38bdf8, 0xfbbf24, 0x34d399, 0xa78bfa, 0xf472b6, 0xe2e8f0];
    const skinPalette = [0xf1c29b, 0xd8a17a, 0xa66e48, 0xe5b288];
    const pantsPalette = [0x243447, 0x475569, 0x8d6e63, 0x1e293b];

    NPC_SPAWN_ZONES.forEach((pt, idx) => {
      const bodyVariant: 'male' | 'female' = idx % 2 === 1 ? 'female' : 'male';
      const rig = createCharacterModel(
        shirtPalette[idx % shirtPalette.length],
        skinPalette[idx % skinPalette.length],
        pantsPalette[idx % pantsPalette.length],
        bodyVariant === 'female' ? 0x6b4b38 : idx % 3 === 0 ? 0x261d18 : 0x5c3e26,
        this.textures,
        'civilian',
        bodyVariant,
      );
      const y = groundHeightAt(pt.x, pt.z);
      rig.group.position.set(pt.x, y, pt.z);
      this.scene.add(rig.group);
      this.npcs.push({
        id: this.nextEntityId++,
        rig,
        role: 'civilian',
        x: pt.x,
        y,
        z: pt.z,
        vx: 0,
        vz: 0,
        yaw: (idx * 1.1) % (Math.PI * 2),
        health: 55,
        alive: true,
        koTimer: 0,
        hitFlash: 0,
        gaitPhase: idx * 0.7,
        wanderTimer: 2 + (idx % 4),
        targetYaw: (idx * 1.1) % (Math.PI * 2),
        fleeing: false,
        attackWindup: 0,
        attackCooldown: 0,
        hasToken: false,
      });
    });
  }

  private spawnPoliceUnit(archetype: EnemyArchetype) {
    // Pick a road/open spot ~42-58m away across the full expanded city (never inside buildings!)
    const angle = Math.random() * Math.PI * 2;
    const dist = 42 + Math.random() * 14;
    let sx = Math.max(-262, Math.min(34, this.playerX + Math.cos(angle) * dist));
    let sz = Math.max(-254, Math.min(254, this.playerZ + Math.sin(angle) * dist));
    const safeSpawn = this.resolveSolidStatic(sx, sz, archetype === 'interceptor' ? 2.2 : 1.0);
    sx = safeSpawn.x;
    sz = safeSpawn.z;

    if (archetype === 'interceptor') {
      const rig = createVehicleModel('police', 0x1e2430, this.textures, !this.isSoftwareGl);
      const y = groundHeightAt(sx, sz);
      rig.group.position.set(sx, y, sz);
      this.scene.add(rig.group);
      const spec = VEHICLE_SPECS.police;
      this.vehicles.push({
        id: this.nextEntityId++,
        kind: 'police',
        rig,
        x: sx,
        y,
        z: sz,
        vx: 0,
        vy: 0,
        vz: 0,
        yaw: Math.atan2(this.playerX - sx, this.playerZ - sz),
        speed: 14,
        steerAngle: 0,
        wheelSpin: 0,
        health: spec.maxHealth,
        maxHealth: spec.maxHealth,
        isPlayer: false,
        isTraffic: false,
        isPolice: true,
        parked: false,
        colorHex: 0x1e2430,
        trafficDir: 1,
        trafficAxis: 'z',
        trafficLane: sx,
        airTime: 0,
        airStartX: sx,
        airStartZ: sz,
        stuckTimer: 0,
        suspOffset: 0,
        suspVel: 0,
        pitchOffset: 0,
        pitchVel: 0,
        rollOffset: 0,
        rollVel: 0,
        yawVel: 0,
        lastSpeed: 14,
      });
      return;
    }

    const role = archetype === 'swat' ? 'swat' : 'officer';
    const rig = createCharacterModel(0x1e3557, 0xd8a17a, 0x171d29, 0x201915, this.textures, role);
    if (role === 'swat') {
      rig.smgMesh.visible = true;
    } else {
      rig.pistolMesh.visible = true;
    }
    const y = groundHeightAt(sx, sz);
    rig.group.position.set(sx, y, sz);
    this.scene.add(rig.group);
    this.npcs.push({
      id: this.nextEntityId++,
      rig,
      role,
      x: sx,
      y,
      z: sz,
      vx: 0,
      vz: 0,
      yaw: Math.atan2(this.playerX - sx, this.playerZ - sz),
      health: role === 'swat' ? 120 : 80,
      alive: true,
      koTimer: 0,
      hitFlash: 0,
      gaitPhase: 0,
      wanderTimer: 0,
      targetYaw: 0,
      fleeing: false,
      attackWindup: 0,
      attackCooldown: 0.6,
      hasToken: false,
    });
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('contextmenu', this.onContextMenu);
  }

  private onContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private onBlur = () => {
    this.keys.clear();
    this.justPressed.clear();
    this.mouseFireHeld = false;
    this.isPointerDragging = false;
    this.activeCamPointerId = null;
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSteer = 0;
    this.touchGas = false;
    this.touchBrake = false;
    this.touchHandbrake = false;
    this.touchBoost = false;
    this.touchAscend = false;
    this.touchDescend = false;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    this.sound.unlock();

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') {
        this.startGame();
      }
      return;
    }

    if (code === 'Escape') {
      if (this.gunShopOpen) {
        this.toggleGunShop(false);
        return;
      }
      if (this.mapOpen) {
        this.toggleMap(false);
        return;
      }
      if (this.phoneOpen) {
        this.togglePhone(false);
        return;
      }
      if (this.phase === 'playing') this.pauseGame();
      else if (this.phase === 'paused') this.resumeGame();
      return;
    }

    if (this.phase === 'paused' && code === 'KeyP') {
      this.resumeGame();
      return;
    }
    if (this.phase === 'gameover' && (code === 'Enter' || code === 'Space')) {
      this.restartGame();
      return;
    }

    if (this.phase !== 'playing') return;

    if (!this.keys.has(code)) {
      this.justPressed.add(code);
    }
    this.keys.add(code);

    if (code === 'Tab' || code === 'KeyP') this.togglePhone();
    else if (code === 'KeyM') this.toggleMap();
    else if (code === 'KeyN') this.toggleMute();
    else if (code === 'KeyV') this.cycleRadio();
    else if (code === 'KeyQ') {
      if (this.heroMode !== 'classic' && !this.activeVehicle) this.triggerHeroPower();
      else this.cycleRadio();
    } else if (code === 'KeyT') this.cycleTimePreset();
    else if (code === 'Digit1') this.selectWeapon('fists');
    else if (code === 'Digit2') this.selectWeapon('pistol');
    else if (code === 'Digit3') this.selectWeapon('smg');
    else if (code === 'Digit4') this.selectWeapon('shotgun');
    else if (code === 'Digit5') this.selectWeapon('rifle');
    else if (code === 'KeyR' && !this.activeVehicle) this.startReload();
    else if (code === 'KeyB' && !this.activeVehicle) this.toggleWorkout();
    else if (code === 'KeyH' && this.activeVehicle) this.sound.playHorn();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onPointerDown = (e: PointerEvent) => {
    this.sound.unlock();
    if (this.phase !== 'playing' || this.phoneOpen || this.mapOpen || this.gunShopOpen) return;
    if (e.button === 0 && !this.activeVehicle && !this.isTouchDevice) {
      this.mouseFireHeld = true;
      this.tryAttack();
    }
    this.isPointerDragging = true;
    this.activeCamPointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.isPointerDragging || this.activeCamPointerId !== e.pointerId || this.phase !== 'playing' || this.phoneOpen || this.gunShopOpen) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    // Increased snappy camera sensitivity for desktop & touch drag
    this.cameraYaw -= dx * 0.0125;
    this.cameraPitch = Math.max(0.04, Math.min(1.18, this.cameraPitch + dy * 0.0092));
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.activeCamPointerId === e.pointerId) {
      this.isPointerDragging = false;
      this.activeCamPointerId = null;
      this.mouseFireHeld = false;
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing' || this.activeVehicle) return;
    const list = this.save.ownedWeapons;
    const idx = Math.max(0, list.indexOf(this.weapon));
    const next = (idx + (e.deltaY > 0 ? 1 : -1) + list.length) % list.length;
    this.selectWeapon(list[next]);
  };

  private handleResize() {
    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = Math.max(1, this.mountEl.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  // --- Public UI Controls ---

  startGame() {
    this.sound.unlock();
    this.keys.clear();
    this.justPressed.clear();
    this.mouseFireHeld = false;
    this.phoneOpen = false;
    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.cameraYaw = this.playerYaw;
    this.cameraPitch = 0.24;
    // Immediately frame behind player so there's no swooping camera clip through buildings
    this.cameraPos.set(
      this.playerX - Math.sin(this.cameraYaw) * 6.6,
      this.playerY + 2.3 + this.cameraPitch * 4.2,
      this.playerZ - Math.cos(this.cameraYaw) * 6.6,
    );
    this.cameraTarget.set(
      this.playerX + Math.sin(this.cameraYaw) * 2.0,
      this.playerY + 1.55,
      this.playerZ + Math.cos(this.cameraYaw) * 2.0,
    );
    this.camera.position.copy(this.cameraPos);
    this.camera.lookAt(this.cameraTarget);
    this.callbacks.onPhaseChange('playing');
    this.pushToast('Welcome to Suncoast Vice — explore, drive & live free', 'neutral');
    this.emitHud();
  }

  pauseGame() {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.keys.clear();
    this.mouseFireHeld = false;
    this.sound.silenceLoops();
    document.body.dataset.state = 'paused';
    this.callbacks.onPhaseChange('paused');
    this.emitHud();
  }

  resumeGame() {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.keys.clear();
    document.body.dataset.state = 'playing';
    this.lastFrameMs = performance.now();
    this.callbacks.onPhaseChange('playing');
    this.emitHud();
  }

  returnToTitle() {
    this.phase = 'title';
    this.phoneOpen = false;
    this.keys.clear();
    this.sound.silenceLoops();
    document.body.dataset.state = 'title';
    this.callbacks.onPhaseChange('title');
    this.emitHud();
  }

  restartGame() {
    this.sound.unlock();
    this.activeVehicle = null;
    this.playerX = PLAYER_SPAWN.x;
    this.playerZ = PLAYER_SPAWN.z;
    this.playerY = groundHeightAt(this.playerX, this.playerZ);
    this.playerVx = 0;
    this.playerVy = 0;
    this.playerVz = 0;
    this.playerYaw = PLAYER_SPAWN.yaw;
    this.cameraYaw = this.playerYaw;
    this.playerRig.group.visible = true;
    this.health = this.maxHealth;
    this.armor = 25;
    this.stamina = this.maxStamina;
    this.wantedHeat = 0;
    this.wantedStars = 0;
    this.evasionTimer = 0;
    this.evading = false;
    this.ammoByWeapon = { fists: 0, pistol: 12, smg: 30, shotgun: 8, rifle: 24 };
    this.activeMission = null;
    this.missionTargetNpcIds.clear();
    this.missionBeacon.visible = false;
    this.phoneOpen = false;
    this.gunShopOpen = false;
    this.waterDroplets = 0;
    this.impactFlash = 0;
    this.defeatBeatTimer = 0;
    this.stats = {
      takedowns: 0,
      missionsCompleted: 0,
      stuntBonusTotal: 0,
      timeSurvivedSec: 0,
      maxWantedReached: 0,
    };

    // Clear spawned police officers/swat
    for (let i = this.npcs.length - 1; i >= 0; i--) {
      if (this.npcs[i].role !== 'civilian') {
        this.scene.remove(this.npcs[i].rig.group);
        this.npcs.splice(i, 1);
      } else {
        this.npcs[i].alive = true;
        this.npcs[i].health = 55;
        this.npcs[i].fleeing = false;
        this.npcs[i].rig.group.rotation.z = 0;
      }
    }

    // Clear cash drops
    for (const d of this.cashDrops) this.scene.remove(d.mesh);
    this.cashDrops = [];

    // Restore player vehicle parked nearby & clear fire/wreck states
    this.activeVehicle = null;
    this.standingOnHeli = null;
    this.carEnterAnim = null;
    this.workoutActive = false;
    this.workoutTimer = 0;
    this.eyeLaserTimer = 0;
    this.webSwingActive = false;
    this.isSuperFlying = false;
    for (const sf of this.breakableStorefronts) {
      if (sf.broken) {
        sf.broken = false;
        sf.mesh.material = sf.origMat;
      }
    }
    const first = this.vehicles[0];
    if (first) {
      first.x = 25.0;
      first.z = 6;
      first.y = 0;
      first.speed = 0;
      first.vx = 0;
      first.vy = 0;
      first.vz = 0;
      first.yaw = 0;
      first.health = first.maxHealth;
      first.onFire = false;
      first.burnTimer = 0;
      first.exploded = false;
      first.crashCount = 0;
      first.crashCooldown = 0;
      first.bonnetDamage = 0;
      first.parked = true;
      first.isPlayer = false;
      repairVehicleVisuals(first.rig);
      first.rig.group.position.set(first.x, first.y, first.z);
      first.rig.group.rotation.y = first.yaw;
    }

    this.phase = 'playing';
    this.keys.clear();
    document.body.dataset.state = 'playing';
    this.callbacks.onPhaseChange('playing');
    this.emitHud();
  }

  toggleMute() {
    this.sound.unlock();
    this.sound.setMuted(!this.sound.isMuted());
    this.emitHud();
  }

  togglePhone(force?: boolean) {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    this.phoneOpen = typeof force === 'boolean' ? force : !this.phoneOpen;
    this.sound.playClick();
    if (this.phoneOpen) {
      this.keys.clear();
      this.mouseFireHeld = false;
    }
    this.emitHud();
  }

  setRadioStation(id: RadioStationId) {
    this.sound.unlock();
    this.sound.setRadioStation(id);
    this.emitHud();
  }

  cycleRadio() {
    const order: RadioStationId[] = ['off', 'sunset', 'lofi', 'bass'];
    const next = order[(order.indexOf(this.sound.getRadioStation()) + 1) % order.length];
    this.setRadioStation(next);
    this.pushToast(`Radio: ${next === 'off' ? 'Off' : next === 'sunset' ? 'Sunset FM' : next === 'lofi' ? 'Palm Lo-Fi' : 'Coastal Bass'}`, 'neutral');
  }

  setPoliceMode(mode: PoliceMode) {
    this.policeMode = mode;
    if (mode === 'none') {
      this.wantedHeat = 0;
      this.wantedStars = 0;
      this.evading = false;
      this.evasionTimer = 0;
      for (let i = this.npcs.length - 1; i >= 0; i--) {
        if (this.npcs[i].role !== 'civilian') {
          this.scene.remove(this.npcs[i].rig.group);
          this.npcs.splice(i, 1);
        }
      }
      for (const v of this.vehicles) {
        if (v.isPolice && !v.isPlayer) {
          v.speed = 0;
          v.vx = 0;
          v.vz = 0;
          if (v.rig.sirenRed) v.rig.sirenRed.emissiveIntensity = 0;
          if (v.rig.sirenBlue) v.rig.sirenBlue.emissiveIntensity = 0;
          if (!v.exploded) v.rig.group.visible = false;
        }
      }
    }
    this.emitHud();
  }

  setTimePreset(preset: TimePreset) {
    this.gameHour = timeHourForPreset(preset);
    this.applyTimeLighting();
    this.emitHud();
  }

  cycleTimePreset() {
    const order: TimePreset[] = ['morning', 'golden', 'sunset', 'night'];
    const cur = timePresetFromHour(this.gameHour);
    const next = order[(order.indexOf(cur) + 1) % order.length];
    this.setTimePreset(next);
    this.pushToast(`Time set to ${next.charAt(0).toUpperCase() + next.slice(1)}`, 'neutral');
  }

  setHeroMode(mode: HeroMode) {
    this.sound.unlock();
    this.heroMode = mode;
    this.save.heroMode = mode;
    this.persistSave();
    this.isSuperFlying = false;
    this.webSwingActive = false;
    this.eyeLaserTimer = 0;
    if (this.webLineMesh) this.webLineMesh.visible = false;
    if (this.eyeLaserBeamL) this.eyeLaserBeamL.visible = false;
    if (this.eyeLaserBeamR) this.eyeLaserBeamR.visible = false;
    const outfit = OUTFIT_SWATCHES.find((o) => o.id === this.save.selectedOutfit)?.hex ?? 0xf2e6d0;
    if (this.playerRig) {
      applyHeroSkin(this.playerRig, mode, outfit, this.textures);
    }
    const spec = HERO_MODES.find((h) => h.id === mode);
    if (this.phase === 'playing' && spec) {
      this.sound.playClick();
      this.pushToast(`${spec.name} mode — ${spec.tagline}!`, 'mission');
    }
    this.emitHud();
  }

  cycleHeroMode() {
    const order: HeroMode[] = ['classic', 'spiderman', 'hulk', 'superman'];
    const next = order[(order.indexOf(this.heroMode) + 1) % order.length];
    this.setHeroMode(next);
  }

  triggerHeroPower() {
    this.sound.unlock();
    if (this.phase !== 'playing' || this.activeVehicle || this.heroMode === 'classic') return;

    const fwdX = Math.sin(this.cameraYaw);
    const fwdZ = Math.cos(this.cameraYaw);

    if (this.heroMode === 'spiderman') {
      if (this.webCooldown > 0) return;
      this.webCooldown = 0.42;
      // Find best tall building face/corner in front of camera yaw (10m..88m)
      let bestScore = Infinity;
      let ax = this.playerX + fwdX * 48;
      let ay = Math.max(this.playerY + 18, 26);
      let az = this.playerZ + fwdZ * 48;
      for (const b of BUILDINGS) {
        const dx = b.x - this.playerX;
        const dz = b.z - this.playerZ;
        const dist = Math.hypot(dx, dz);
        if (dist < 10 || dist > 92) continue;
        const dot = (dx * fwdX + dz * fwdZ) / dist;
        if (dot < 0.45) continue;
        const score = dist * (1.25 - dot);
        if (score < bestScore) {
          bestScore = score;
          // Aim right onto the facing rooftop ledge edge so Spider-Man lands cleanly!
          const toPlayerX = -dx / dist;
          const toPlayerZ = -dz / dist;
          ax = b.x + toPlayerX * (b.w * 0.52);
          az = b.z + toPlayerZ * (b.d * 0.52);
          ay = Math.min(b.h + 1.2, 48);
        }
      }
      this.webAnchor.set(ax, ay, az);
      this.webSwingActive = true;
      this.webSwingTimer = 0.72;
      this.playerGrounded = false;
      this.playerYaw = Math.atan2(ax - this.playerX, az - this.playerZ);
      this.sound.playJump();
      this.spawnBurst(this.playerX, this.playerY + 1.4, this.playerZ, 0xf8fafc, 10, 5.2, 2);
      this.pushToast('THWIP! Web swinging to target!', 'mission');
      this.emitHud();
    } else if (this.heroMode === 'hulk') {
      if (this.smashCooldown > 0) return;
      this.smashCooldown = 0.9;
      this.sound.playExplosion();
      this.shakeTrauma = 1.0;
      this.impactFlash = 0.85;
      this.hitstopTimer = 0.05;
      this.playerSquashY = 0.68;
      this.playerSquashXZ = 1.38;
      // Break the road beneath Hulk with shattered asphalt crater, flying rubble & shockwave!
      const gy = groundHeightAt(this.playerX, this.playerZ);
      this.spawnRoadCrater(this.playerX, gy, this.playerZ, 1.35, 18);
      this.spawnShockwave(this.playerX, gy, this.playerZ, 0x4ade80, 14.5, 0.5);
      this.shatterStorefrontAt(this.playerX, this.playerZ, 16);
      this.spawnBurst(this.playerX, this.playerY + 0.5, this.playerZ, 0x22c55e, 24, 12.5, 11);
      this.spawnBurst(this.playerX, this.playerY + 0.6, this.playerZ, 0x9ca3af, 16, 11.0, 16);
      this.spawnBurst(this.playerX, this.playerY + 0.6, this.playerZ, 0xd9f99d, 12, 9.5, 8);
      for (const n of this.npcs) {
        if (!n.alive) continue;
        const dx = n.x - this.playerX;
        const dz = n.z - this.playerZ;
        const d = Math.hypot(dx, dz);
        if (d < 15) {
          const nx = dx / Math.max(0.1, d);
          const nz = dz / Math.max(0.1, d);
          this.damageNpc(n, 110, nx * 24, nz * 24);
        }
      }
      for (const v of this.vehicles) {
        if (v.exploded) continue;
        const dx = v.x - this.playerX;
        const dz = v.z - this.playerZ;
        const d = Math.hypot(dx, dz);
        if (d < 15) {
          const nx = dx / Math.max(0.1, d);
          const nz = dz / Math.max(0.1, d);
          const falloff = Math.max(0.45, 1 - d / 16);
          v.vx += nx * 24 * falloff;
          v.vz += nz * 24 * falloff;
          v.vy = Math.max(v.vy, 9.5 * falloff);
          v.suspVel -= 7.8;
          v.yawVel += (Math.random() - 0.5) * 6.5;
          // Massive Hulk Smash breaks & crushes cars! Can ignite & blast them!
          v.health = Math.max(0, v.health - 62 * falloff);
          applyVehicleDent(
            v.rig,
            -nx * 0.55,
            0.95,
            -nz * 0.65,
            nx,
            -0.45,
            nz,
            24,
            v.health / Math.max(1, v.maxHealth),
            this.textures,
          );
          applyVehicleBonnetDamage(v.rig, Math.min(1, 1 - v.health / Math.max(1, v.maxHealth)));
          this.spawnBurst(v.x, v.y + 1.1, v.z, 0x4ade80, 10, 8, 10);
          this.spawnBurst(v.x, v.y + 1.0, v.z, 0xffb703, 12, 9.5, 12);
          if (shatterVehicleGlass(v.rig)) {
            this.spawnGlassShards(v.x, v.y + 1.15, v.z, 18);
          }
          if (v.health <= 0) {
            this.explodeVehicle(v);
          } else if (shouldVehicleIgnite(v.health / Math.max(1, v.maxHealth))) {
            v.onFire = true;
            if (!v.burnTimer || v.burnTimer <= 0) v.burnTimer = 2.6;
          }
        }
      }
      this.addHeat(1.0);
      this.pushToast('HULK SMASH! Road shattered!', 'cash');
    } else if (this.heroMode === 'superman') {
      this.eyeLaserTimer = 0.85;
      this.sound.playShot(true);
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.25);
      if (this.playerRig.eyeGlowL) this.playerRig.eyeGlowL.visible = true;
      if (this.playerRig.eyeGlowR) this.playerRig.eyeGlowR.visible = true;
      this.emitHud();
    }
  }

  selectWeapon(w: WeaponId) {
    this.sound.unlock();
    if (!this.save.ownedWeapons.includes(w)) {
      this.pushToast(`Buy ${WEAPONS[w].name} at Vice Armory!`, 'warn');
      return;
    }
    this.weapon = w;
    this.reloadTimer = 0;
    this.sound.playClick();
    this.syncWeaponVisual();
    this.emitHud();
  }

  toggleGunShop(force?: boolean) {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    this.gunShopOpen = typeof force === 'boolean' ? force : !this.gunShopOpen;
    this.sound.playClick();
    if (this.gunShopOpen) {
      this.phoneOpen = false;
      this.mapOpen = false;
      this.keys.clear();
      this.mouseFireHeld = false;
    }
    this.emitHud();
  }

  buyWeapon(id: WeaponId) {
    const spec = WEAPONS[id];
    if (this.save.ownedWeapons.includes(id)) {
      this.selectWeapon(id);
      return;
    }
    if (this.cash < spec.cost) {
      this.pushToast(`Need $${spec.cost} for ${spec.name}`, 'warn');
      return;
    }
    this.cash -= spec.cost;
    this.save.ownedWeapons.push(id);
    this.ammoByWeapon[id] = spec.ammoMax;
    this.weapon = id;
    this.syncWeaponVisual();
    this.persistSave();
    this.sound.playCash();
    this.pushToast(`Purchased ${spec.name}!`, 'cash');
    this.emitHud();
  }

  buyFullAmmo() {
    if (this.cash < 120) {
      this.pushToast('Need $120 for Full Ammo', 'warn');
      return;
    }
    this.cash -= 120;
    this.ammoByWeapon = { fists: 0, pistol: 12, smg: 30, shotgun: 8, rifle: 24 };
    this.persistSave();
    this.sound.playCash();
    this.pushToast('All weapons refilled!', 'cash');
    this.emitHud();
  }

  buyShopArmor() {
    if (this.cash < 220) {
      this.pushToast('Need $220 for Kevlar Vest', 'warn');
      return;
    }
    this.cash -= 220;
    this.armor = this.maxArmor;
    this.persistSave();
    this.sound.playCash();
    this.pushToast('Full Armor equipped!', 'cash');
    this.emitHud();
  }

  buyShopMedkit() {
    if (this.cash < 100) {
      this.pushToast('Need $100 for Medkit', 'warn');
      return;
    }
    this.cash -= 100;
    this.health = this.maxHealth;
    this.persistSave();
    this.sound.playCash();
    this.pushToast('Health restored to 100%!', 'cash');
    this.emitHud();
  }

  setTouchFlightInput(state: { ascend?: boolean; descend?: boolean }) {
    if (typeof state.ascend === 'boolean') this.touchAscend = state.ascend;
    if (typeof state.descend === 'boolean') this.touchDescend = state.descend;
  }

  private syncWeaponVisual() {
    if (!this.playerRig) return;
    this.playerRig.pistolMesh.visible = this.weapon === 'pistol';
    this.playerRig.smgMesh.visible = this.weapon === 'smg' || this.weapon === 'shotgun' || this.weapon === 'rifle';
  }

  startMission(kind: MissionKind) {
    this.sound.unlock();
    this.phoneOpen = false;
    this.raceIndex = 0;
    const def = MISSION_CATALOG.find((m) => m.kind === kind);
    const reward = def?.reward ?? 1000;
    const title = def?.title ?? kind;

    if (kind === 'courier') {
      this.courierStops = [...COURIER_CHECKPOINTS].sort(() => Math.random() - 0.5).slice(0, 4);
      const first = this.courierStops[0];
      this.activeMission = { kind, title, objective: `Deliver to ${first.label}`, step: 1, totalSteps: this.courierStops.length, targetX: first.x, targetZ: first.z, timeRemaining: 110, reward };
      this.pushToast('Courier started: follow the cyan beacon', 'mission');
    } else if (kind === 'race') {
      const first = RACE_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `Gate 1/${RACE_CHECKPOINTS.length}`, step: 1, totalSteps: RACE_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 75, reward };
      this.pushToast('Boulevard Sprint live — hit every gate!', 'mission');
    } else if (kind === 'heist') {
      const atm = HOTSPOTS.find((h) => h.kind === 'atm')!;
      this.activeMission = { kind, title, objective: 'Crack Downtown Bank ATM [E]', step: 1, totalSteps: 1, targetX: atm.x, targetZ: atm.z, timeRemaining: null, reward };
      this.pushToast('Waypoint set: Downtown Bank ATM', 'mission');
    } else if (kind === 'island') {
      this.courierStops = ISLAND_RUN_CHECKPOINTS;
      const first = ISLAND_RUN_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: first.label, step: 1, totalSteps: ISLAND_RUN_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 140, reward };
      this.pushToast('Grab a jet ski, boat, or Hydro Buggy at the beach!', 'mission');
    } else if (kind === 'airfield') {
      const first = AIRFIELD_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `Runway Gate 1/${AIRFIELD_CHECKPOINTS.length}`, step: 1, totalSteps: AIRFIELD_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 65, reward };
      this.pushToast('Airfield Top Speed live — head north to the runway!', 'mission');
    } else if (kind === 'harbor') {
      this.courierStops = HARBOR_CARGO_CHECKPOINTS;
      const first = HARBOR_CARGO_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `Grab ${first.label}`, step: 1, totalSteps: HARBOR_CARGO_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 120, reward };
      this.pushToast('Harbor Cargo Sweep live — south Industrial Port!', 'mission');
    } else if (kind === 'canyon') {
      const first = CANYON_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `Climb Gate 1/${CANYON_CHECKPOINTS.length}`, step: 1, totalSteps: CANYON_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 95, reward };
      this.pushToast('Palm Heights Climb — west into Sunset Hills!', 'mission');
    } else if (kind === 'boatrace') {
      const first = BOAT_RACE_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `Sea Buoy 1/${BOAT_RACE_CHECKPOINTS.length}`, step: 1, totalSteps: BOAT_RACE_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 110, reward };
      this.pushToast('Bayfront Boat Race live — hit the ocean buoys!', 'mission');
    } else if (kind === 'rescue') {
      this.courierStops = RESCUE_CHECKPOINTS;
      const first = RESCUE_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: first.label, step: 1, totalSteps: RESCUE_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 120, reward };
      this.pushToast('Marina Buoy Patrol live — launch from the pier!', 'mission');
    } else if (kind === 'grandtour') {
      const first = GRAND_TOUR_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `Tour Gate 1/${GRAND_TOUR_CHECKPOINTS.length}`, step: 1, totalSteps: GRAND_TOUR_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 185, reward };
      this.pushToast('Vice Grand Tour live — cross the entire mega map!', 'mission');
    } else if (kind === 'coast_gp') {
      const first = COAST_GP_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `GP Gate 1/${COAST_GP_CHECKPOINTS.length}`, step: 1, totalSteps: COAST_GP_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 130, reward };
      this.pushToast('Suncoast Grand Prix live — hit the coastal gates!', 'mission');
    } else if (kind === 'atoll_dash') {
      const first = ATOLL_DASH_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `Island Gate 1/${ATOLL_DASH_CHECKPOINTS.length}`, step: 1, totalSteps: ATOLL_DASH_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 165, reward };
      this.pushToast('Archipelago Sprint live — cross all 3 islands!', 'mission');
    } else if (kind === 'heli_tour') {
      const first = HELI_TOUR_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `Sky Ring 1/${HELI_TOUR_CHECKPOINTS.length}`, step: 1, totalSteps: HELI_TOUR_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 160, reward };
      this.pushToast('Grab a helicopter at Marina, Airfield, Hills, or Emerald Key!', 'mission');
    } else if (kind === 'shootout' || kind === 'pier_sweep' || kind === 'neon_shootout') {
      this.missionTargetNpcIds.clear();
      const spots =
        kind === 'shootout'
          ? SHOOTOUT_TARGETS
          : kind === 'neon_shootout'
            ? NEON_SHOOTOUT_TARGETS
            : PIER_SWEEP_TARGETS;
      spots.forEach((pt) => {
        const rig = createCharacterModel(0x1f2937, 0xd8a17a, 0x111827, 0x1a1a1a, this.textures, 'swat');
        const ny = groundHeightAt(pt.x, pt.z);
        rig.group.position.set(pt.x, ny, pt.z);
        this.scene.add(rig.group);
        const id = this.nextEntityId++;
        this.missionTargetNpcIds.add(id);
        this.npcs.push({
          id,
          rig,
          role: 'swat',
          x: pt.x,
          y: ny,
          z: pt.z,
          vx: 0,
          vz: 0,
          yaw: Math.atan2(this.playerX - pt.x, this.playerZ - pt.z),
          health: 75,
          alive: true,
          koTimer: 0,
          hitFlash: 0,
          gaitPhase: 0,
          wanderTimer: 1.5,
          targetYaw: Math.random() * Math.PI * 2,
          fleeing: false,
          attackWindup: 0,
          attackCooldown: 0.8 + Math.random() * 0.7,
          hasToken: false,
        });
      });
      this.activeMission = {
        kind,
        title,
        objective: `Eliminate Targets: 0/${spots.length}`,
        step: 0,
        totalSteps: spots.length,
        targetX: spots[0].x,
        targetZ: spots[0].z,
        timeRemaining: 155,
        reward,
      };
      this.pushToast(`${title} live — take down all armed targets!`, 'mission');
    } else if (kind === 'grand_circuit') {
      const first = GRAND_CIRCUIT_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `GP Gate 1/${GRAND_CIRCUIT_CHECKPOINTS.length}`, step: 1, totalSteps: GRAND_CIRCUIT_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 195, reward };
      this.pushToast('Mega Island GP live — 12 high-speed gates!', 'mission');
    } else if (kind === 'super_sky_run') {
      const first = SUPER_SKY_RUN_CHECKPOINTS[0];
      this.activeMission = { kind, title, objective: `Sky Ring 1/${SUPER_SKY_RUN_CHECKPOINTS.length}`, step: 1, totalSteps: SUPER_SKY_RUN_CHECKPOINTS.length, targetX: first.x, targetZ: first.z, timeRemaining: 180, reward };
      this.pushToast('Soar through all 8 rings with Chopper or Superman!', 'mission');
    }
    this.updateBeaconVisual();
    this.emitHud();
  }

  cancelMission() {
    this.activeMission = null;
    this.missionTargetNpcIds.clear();
    this.missionBeacon.visible = false;
    this.emitHud();
  }

  purchasePaint(paintId: string) {
    const swatch = CAR_PAINTS.find((p) => p.id === paintId);
    if (!swatch) return;
    if (!this.save.ownedPaints.includes(paintId)) {
      if (this.cash < swatch.cost) {
        this.pushToast(`Need $${swatch.cost} for ${swatch.name}`, 'warn');
        return;
      }
      this.cash -= swatch.cost;
      this.save.ownedPaints.push(paintId);
      this.sound.playCash();
    }
    this.save.selectedPaint = paintId;
    this.persistSave();
    // Apply to active vehicle or signature car
    const target = this.activeVehicle ?? this.vehicles[0];
    if (target && !target.isPolice) {
      target.colorHex = swatch.hex;
      target.health = target.maxHealth;
      target.onFire = false;
      target.burnTimer = 0;
      target.exploded = false;
      repairVehicleVisuals(target.rig, swatch.hex);
    }
    this.pushToast(`Resprayed ${swatch.name}`, 'cash');
    this.emitHud();
  }

  purchaseOutfit(outfitId: string) {
    const swatch = OUTFIT_SWATCHES.find((o) => o.id === outfitId);
    if (!swatch) return;
    if (!this.save.ownedOutfits.includes(outfitId)) {
      if (this.cash < swatch.cost) {
        this.pushToast(`Need $${swatch.cost} for ${swatch.name}`, 'warn');
        return;
      }
      this.cash -= swatch.cost;
      this.save.ownedOutfits.push(outfitId);
      this.sound.playCash();
    }
    this.save.selectedOutfit = outfitId;
    this.persistSave();
    this.playerRig.baseOutfitHex = swatch.hex;
    if (this.heroMode === 'classic') {
      this.playerRig.torsoMat.color.setHex(swatch.hex);
    }
    this.pushToast(`Equipped ${swatch.name}`, 'neutral');
    this.emitHud();
  }

  buyCafeItem(item: CafeItem) {
    if (this.cash < item.cost) {
      this.pushToast(`Need $${item.cost} for ${item.name}`, 'warn');
      return;
    }
    this.cash -= item.cost;
    this.health = Math.min(this.maxHealth, this.health + item.healHp);
    this.armor = Math.min(this.maxArmor, this.armor + item.healArmor);
    this.stamina = Math.min(this.maxStamina, this.stamina + item.healStamina);
    this.sound.playCash();
    this.persistSave();
    this.pushToast(`${item.name} — ${item.effect}`, 'cash');
    this.emitHud();
  }

  summonPersonalCar() {
    const car = this.vehicles[0];
    if (!car) return;
    const fx = Math.sin(this.playerYaw) * 4.5;
    const fz = Math.cos(this.playerYaw) * 4.5;
    const clamped = clampToWorld(this.playerX + fx, this.playerZ + fz, 4);
    const safe = this.resolveSolidStatic(clamped.x, clamped.z, 2.2);
    car.x = safe.x;
    car.z = safe.z;
    car.y = groundHeightAt(car.x, car.z);
    car.speed = 0;
    car.vx = 0;
    car.vy = 0;
    car.vz = 0;
    car.yaw = this.playerYaw + Math.PI * 0.5;
    car.health = car.maxHealth;
    car.onFire = false;
    car.burnTimer = 0;
    car.exploded = false;
    car.parked = true;
    repairVehicleVisuals(car.rig);
    car.rig.group.position.set(car.x, car.y, car.z);
    car.rig.group.rotation.y = car.yaw;
    this.pushToast('Personal Apex GT delivered nearby', 'neutral');
    this.phoneOpen = false;
    this.emitHud();
  }

  // Tablet & Mobile multi-touch virtual control helpers
  setTouchMove(x: number, y: number) {
    this.touchMoveX = x;
    this.touchMoveY = y;
  }

  setTouchSteer(steer: number) {
    this.touchSteer = Math.max(-1, Math.min(1, steer));
  }

  setTouchDriveInput(state: { gas?: boolean; brake?: boolean; handbrake?: boolean; boost?: boolean }) {
    if (typeof state.gas === 'boolean') this.touchGas = state.gas;
    if (typeof state.brake === 'boolean') this.touchBrake = state.brake;
    if (typeof state.handbrake === 'boolean') this.touchHandbrake = state.handbrake;
    if (typeof state.boost === 'boolean') this.touchBoost = state.boost;
  }

  toggleTouchControls() {
    this.isTouchDevice = !this.isTouchDevice;
    if (!this.isTouchDevice) {
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSteer = 0;
      this.touchGas = false;
      this.touchBrake = false;
      this.touchHandbrake = false;
      this.touchBoost = false;
    }
    this.emitHud();
  }

  toggleMap(force?: boolean) {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    this.mapOpen = typeof force === 'boolean' ? force : !this.mapOpen;
    this.sound.playClick();
    if (this.mapOpen) this.phoneOpen = false;
    this.emitHud();
  }

  setWaypoint(x: number, z: number) {
    this.sound.unlock();
    const clamped = clampToWorld(x, z, 2);
    this.waypointX = clamped.x;
    this.waypointZ = clamped.z;
    this.waypointBeacon.position.set(clamped.x, groundHeightAt(clamped.x, clamped.z), clamped.z);
    this.waypointBeacon.visible = true;
    this.sound.playClick();
    this.pushToast('GPS Waypoint pinned on map', 'mission');
    this.emitHud();
  }

  clearWaypoint() {
    this.waypointX = null;
    this.waypointZ = null;
    this.waypointBeacon.visible = false;
    this.emitHud();
  }

  fastTravelTo(x: number, z: number, label: string) {
    const clamped = clampToWorld(x, z, 3);
    const y = groundHeightAt(clamped.x, clamped.z);
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      v.x = clamped.x;
      v.z = clamped.z;
      v.y = y;
      v.speed = 0;
      v.vx = 0;
      v.vz = 0;
      v.rig.group.position.set(v.x, v.y, v.z);
    }
    this.playerX = clamped.x;
    this.playerZ = clamped.z;
    this.playerY = y;
    this.playerVx = 0;
    this.playerVz = 0;
    this.mapOpen = false;
    this.pushToast(`Arrived at ${label}`, 'neutral');
    this.emitHud();
  }

  /**
   * Simple one-tap Drive Car button: exits if driving, enters nearest car within 14m,
   * or summons & hops right into your personal Apex GT so players can drive anytime.
   */
  quickDriveCar() {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (this.activeVehicle) {
      this.handleEnterExitVehicle();
      return;
    }

    // Prefer closest 4-wheel car within generous 16m range; fall back to scooter if right next to it
    let bestCar: VehicleEntity | null = null;
    let bestCarDist = 16;
    let bestScooter: VehicleEntity | null = null;
    let bestScooterDist = 4.5;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (v.kind === 'scooter') {
        if (d < bestScooterDist) {
          bestScooterDist = d;
          bestScooter = v;
        }
      } else if (d < bestCarDist) {
        bestCarDist = d;
        bestCar = v;
      }
    }
    const best = bestCar ?? bestScooter;

    if (best) {
      this.nearestVehicle = best;
      this.handleEnterExitVehicle();
      return;
    }

    // Otherwise deliver & hop straight into personal Apex GT
    const car = this.vehicles[0];
    if (car) {
      const tx = this.playerX + Math.sin(this.playerYaw) * 2.5;
      const tz = this.playerZ + Math.cos(this.playerYaw) * 2.5;
      const clamped = clampToWorld(tx, tz, 4);
      const safe = this.resolveSolidStatic(clamped.x, clamped.z, 2.2);
      car.x = safe.x;
      car.z = safe.z;
      car.y = groundHeightAt(car.x, car.z);
      car.yaw = this.playerYaw;
      car.speed = 0;
      car.vx = 0;
      car.vz = 0;
      car.health = car.maxHealth;
      car.onFire = false;
      car.burnTimer = 0;
      car.exploded = false;
      repairVehicleVisuals(car.rig);
      car.rig.group.position.set(car.x, car.y, car.z);
      car.rig.group.rotation.y = car.yaw;
      this.nearestVehicle = car;
      this.handleEnterExitVehicle();
    }
  }

  triggerAction(action: 'interact' | 'vehicle' | 'fire' | 'jump' | 'horn' | 'workout') {
    this.sound.unlock();
    if (this.phase !== 'playing') return;
    if (action === 'vehicle') this.quickDriveCar();
    else if (action === 'interact') this.justPressed.add('KeyE');
    else if (action === 'jump') this.jumpBufferTimer = 0.14;
    else if (action === 'horn' && this.activeVehicle) this.sound.playHorn();
    else if (action === 'workout' && !this.activeVehicle) this.toggleWorkout();
    else if (action === 'fire') this.tryAttack();
  }

  private toggleWorkout() {
    this.workoutActive = !this.workoutActive;
    this.workoutTimer = 0;
    if (this.workoutActive) {
      this.pushToast('Flex & Bodybuilding Workout [B] — Move to cancel', 'neutral');
    }
  }

  private spawnGlassShards(x: number, y: number, z: number, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 5.8;
      this.spawnParticle(
        x + (Math.random() - 0.5) * 0.8,
        y + (Math.random() - 0.5) * 0.4,
        z + (Math.random() - 0.5) * 0.8,
        Math.cos(a) * spd,
        2.2 + Math.random() * 3.8,
        Math.sin(a) * spd,
        i % 2 === 0 ? 0xe0f7ff : 0x99e0f5,
        0.11 + Math.random() * 0.08,
        0.65 + Math.random() * 0.35,
        13.5,
      );
    }
  }

  private shatterStorefrontAt(x: number, z: number, radius = 6.0) {
    for (const sf of this.breakableStorefronts) {
      if (sf.broken) continue;
      const nx = Math.max(sf.x - sf.w * 0.5, Math.min(x, sf.x + sf.w * 0.5));
      const nz = Math.max(sf.z - sf.d * 0.5, Math.min(z, sf.z + sf.d * 0.5));
      const d = Math.hypot(x - nx, z - nz);
      if (d <= radius) {
        sf.broken = true;
        sf.mesh.material = this.brokenStoreMat;
        this.spawnGlassShards(nx, 1.8, nz, 18);
        this.sound.playMetalHit();
      }
    }
  }

  private spawnThrownDriver(v: VehicleEntity) {
    const sideX = -Math.cos(v.yaw);
    const sideZ = Math.sin(v.yaw);
    const dx = v.x + sideX * 2.1;
    const dz = v.z + sideZ * 2.1;
    const dy = groundHeightAt(dx, dz);
    const isFemale = (v.id & 1) === 1;
    const rig = createCharacterModel(
      isFemale ? 0xf6f6f3 : 0x2b4d78,
      0xe4b594,
      0x27303f,
      isFemale ? 0x5c3a21 : 0x211915,
      this.textures,
      'civilian',
      isFemale ? 'female' : 'male',
    );
    rig.group.position.set(dx, dy, dz);
    rig.group.rotation.y = v.yaw + Math.PI * 0.5;
    this.scene.add(rig.group);
    const npc: NpcEntity = {
      id: this.nextEntityId++,
      rig,
      role: 'civilian',
      x: dx,
      y: dy + 0.42,
      z: dz,
      vx: sideX * 11.8,
      vz: sideZ * 11.8,
      yaw: v.yaw + Math.PI * 0.5,
      health: 55,
      alive: false,
      koTimer: 0,
      hitFlash: 0.35,
      gaitPhase: 0,
      wanderTimer: 2,
      targetYaw: v.yaw + Math.PI,
      fleeing: true,
      attackWindup: 0,
      attackCooldown: 0,
      hasToken: false,
    };
    this.npcs.push(npc);
    this.spawnBurst(dx, dy + 0.9, dz, 0xe2e8f0, 12, 5.2, 6.5);
  }

  private syncPlayerSeatedInVehicle(v: VehicleEntity, dt: number) {
    const off = v.rig.seatOffset;
    if (!off || !off.openTop) {
      this.playerRig.group.visible = false;
      return;
    }
    this.playerRig.group.visible = true;
    if (v.rig.staticHelmetGroup) v.rig.staticHelmetGroup.visible = false;
    const cosY = Math.cos(v.yaw);
    const sinY = Math.sin(v.yaw);
    const wx = v.x + off.x * cosY + off.z * sinY;
    const wz = v.z - off.x * sinY + off.z * cosY;
    const wy = v.y + v.suspOffset + off.y;
    const sc = (off.scale ?? 0.88) * (this.heroMode === 'hulk' ? 1.15 : 1.0);
    this.playerRig.group.scale.setScalar(sc);
    this.playerRig.group.position.set(wx, wy, wz);
    this.playerRig.group.rotation.y = v.yaw;
    this.playerRig.visualRoot.scale.set(1, 1, 1);
    this.playerRig.visualRoot.rotation.set(0, 0, 0);
    // Seated driving pose: bent legs + arms reaching steering wheel/handlebars
    this.playerRig.leftLeg.rotation.x = -1.25;
    this.playerRig.rightLeg.rotation.x = -1.25;
    this.playerRig.leftArm.rotation.x = -0.92;
    this.playerRig.rightArm.rotation.x = -0.92;
    this.playerRig.leftArm.rotation.z = v.steerAngle * 0.4;
    this.playerRig.rightArm.rotation.z = v.steerAngle * 0.4;
    // Live dynamic wind hair sway while driving open cars/F1/bikes!
    if (this.playerRig.hairMesh) {
      const sway = computeHairSwayAngles(Math.abs(v.speed), v.yawVel, v.vy, this.simTime, 0);
      this.playerRig.hairMesh.rotation.x = THREE.MathUtils.damp(this.playerRig.hairMesh.rotation.x, sway.pitch, 12, dt);
      this.playerRig.hairMesh.rotation.z = THREE.MathUtils.damp(this.playerRig.hairMesh.rotation.z, sway.roll, 12, dt);
    }
  }

  private addCash(amount: number, reason?: string) {
    this.cash += amount;
    if (this.cash > this.bestCash) this.bestCash = this.cash;
    this.save.cash = this.cash;
    this.save.bestCash = this.bestCash;
    this.persistSave();
    this.sound.playCash();
    if (reason) this.pushToast(`+$${amount} · ${reason}`, 'cash');
  }

  private addHeat(amount: number) {
    if (this.policeMode === 'none') return;
    this.wantedHeat = Math.min(10, this.wantedHeat + amount);
    const stars = wantedStarsFromHeat(this.wantedHeat);
    if (stars > this.wantedStars) {
      this.wantedStars = stars;
      this.stats.maxWantedReached = Math.max(this.stats.maxWantedReached, stars);
      this.pushToast(`Wanted Level ${stars} ★`, 'warn');
    }
    this.evasionTimer = 0;
    this.evading = false;
  }

  private pushToast(text: string, tone: ToastMessage['tone']) {
    this.toast = { id: this.toastCounter++, text, tone };
    this.toastTimer = 3.2;
  }

  private persistSave() {
    try {
      this.save.cash = this.cash;
      this.save.bestCash = this.bestCash;
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore quota errors
    }
    this.callbacks.onSaveChange?.(this.getSaveSnapshot());
  }

  getSaveSnapshot(): SaveData {
    return {
      cash: Math.round(this.cash),
      bestCash: Math.round(Math.max(this.bestCash, this.cash)),
      ownedPaints: [...this.save.ownedPaints],
      ownedOutfits: [...this.save.ownedOutfits],
      ownedWeapons: [...this.save.ownedWeapons],
      selectedPaint: this.save.selectedPaint,
      selectedOutfit: this.save.selectedOutfit,
      collectiblesFound: [...this.save.collectiblesFound],
      heroMode: this.heroMode,
    };
  }

  applyCloudSaveData(cloud: Partial<SaveData>) {
    if (typeof cloud.cash === 'number' && Number.isFinite(cloud.cash)) {
      this.cash = Math.max(this.cash, Math.round(cloud.cash));
      this.save.cash = this.cash;
    }
    if (typeof cloud.bestCash === 'number' && Number.isFinite(cloud.bestCash)) {
      this.bestCash = Math.max(this.bestCash, Math.round(cloud.bestCash), this.cash);
      this.save.bestCash = this.bestCash;
    }
    if (Array.isArray(cloud.ownedPaints)) {
      this.save.ownedPaints = Array.from(new Set([...this.save.ownedPaints, ...cloud.ownedPaints])).slice(0, 20);
    }
    if (Array.isArray(cloud.ownedOutfits)) {
      this.save.ownedOutfits = Array.from(new Set([...this.save.ownedOutfits, ...cloud.ownedOutfits])).slice(0, 20);
    }
    if (Array.isArray(cloud.ownedWeapons)) {
      this.save.ownedWeapons = Array.from(new Set([...this.save.ownedWeapons, ...cloud.ownedWeapons])).slice(0, 10) as WeaponId[];
    }
    if (Array.isArray(cloud.collectiblesFound)) {
      this.save.collectiblesFound = Array.from(
        new Set([...this.save.collectiblesFound, ...cloud.collectiblesFound]),
      ).slice(0, 50);
      for (const id of this.save.collectiblesFound) {
        const entry = this.collectibleMeshes.get(id);
        if (entry && !entry.collected) {
          entry.collected = true;
          entry.mesh.visible = false;
        }
      }
    }
    if (typeof cloud.selectedPaint === 'string') {
      this.save.selectedPaint = cloud.selectedPaint;
    }
    if (typeof cloud.selectedOutfit === 'string') {
      this.save.selectedOutfit = cloud.selectedOutfit;
    }
    if (cloud.heroMode && cloud.heroMode !== this.heroMode) {
      this.heroMode = cloud.heroMode;
      this.save.heroMode = cloud.heroMode;
      const outfitHex = OUTFIT_SWATCHES.find((o) => o.id === this.save.selectedOutfit)?.hex ?? 0xf2e6d0;
      applyHeroSkin(this.playerRig, this.heroMode, outfitHex, this.textures);
    }
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.save));
    } catch {
      // Ignore storage errors
    }
    this.pushToast('Cloud save synced!', 'cash');
    this.emitHud();
  }

  getPresenceSnapshot(displayName: string): LocalPresenceState {
    return {
      displayName,
      x: this.playerX,
      y: this.playerY,
      z: this.playerZ,
      yaw: this.playerYaw,
      heroMode: this.heroMode,
      outfit: this.save.selectedOutfit,
      inVehicle: Boolean(this.activeVehicle),
      isSuperFlying: this.isSuperFlying,
      isWebSwinging: this.webSwingActive,
      isEyeLaser: this.eyeLaserTimer > 0,
    };
  }

  private createRemoteNameSprite(name: string): { sprite: THREE.Sprite; tex: THREE.CanvasTexture } {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = 'rgba(10, 18, 32, 0.82)';
      ctx.fillRect(10, 6, 236, 36);
      ctx.strokeStyle = '#3ed6b5';
      ctx.lineWidth = 3;
      ctx.strokeRect(10, 6, 236, 36);
      ctx.font = 'bold 21px sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name.slice(0, 18), 128, 25);
    }
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(2.9, 0.56, 1);
    return { sprite, tex };
  }

  setRemotePlayers(players: OnlinePlayerState[]) {
    const keepIds = new Set(players.map((p) => p.uid));
    for (const [uid, entry] of this.remotePlayers.entries()) {
      if (!keepIds.has(uid)) {
        this.scene.remove(entry.rig.group, entry.labelSprite, entry.laserL, entry.laserR);
        entry.labelTex.dispose();
        (entry.labelSprite.material as THREE.SpriteMaterial).dispose();
        this.remotePlayers.delete(uid);
      }
    }

    for (const p of players) {
      const existing = this.remotePlayers.get(p.uid);
      if (existing) {
        if (existing.state.heroMode !== p.heroMode || existing.state.outfit !== p.outfit) {
          const outfitHex = OUTFIT_SWATCHES.find((o) => o.id === p.outfit)?.hex ?? 0x38bdf8;
          applyHeroSkin(existing.rig, p.heroMode, outfitHex, this.textures);
        }
        existing.state = p;
      } else {
        const outfitHex = OUTFIT_SWATCHES.find((o) => o.id === p.outfit)?.hex ?? 0x38bdf8;
        const rig = createCharacterModel(outfitHex, 0xd8a17a, 0x25324a, 0x231d19, this.textures, 'player');
        applyHeroSkin(rig, p.heroMode, outfitHex, this.textures);
        rig.group.position.set(p.x, p.y, p.z);
        rig.group.rotation.y = p.yaw;
        this.scene.add(rig.group);

        const { sprite: labelSprite, tex: labelTex } = this.createRemoteNameSprite(p.displayName);
        labelSprite.position.set(p.x, p.y + (p.heroMode === 'hulk' ? 3.4 : 2.55), p.z);
        this.scene.add(labelSprite);

        const beamGeo = new THREE.CylinderGeometry(0.05, 0.08, 1, 6);
        beamGeo.rotateX(Math.PI / 2);
        const beamMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.88 });
        const laserL = new THREE.Mesh(beamGeo, beamMat);
        const laserR = new THREE.Mesh(beamGeo, beamMat);
        laserL.visible = false;
        laserR.visible = false;
        this.scene.add(laserL, laserR);

        this.remotePlayers.set(p.uid, {
          rig,
          labelSprite,
          labelTex,
          laserL,
          laserR,
          state: p,
          x: p.x,
          y: p.y,
          z: p.z,
          yaw: p.yaw,
        });
      }
    }
  }

  private stepRemotePlayers(dt: number) {
    if (this.remotePlayers.size === 0) return;
    const blend = Math.min(1, dt * 6);
    for (const entry of this.remotePlayers.values()) {
      const target = entry.state;
      entry.x += (target.x - entry.x) * blend;
      entry.y += (target.y - entry.y) * blend;
      entry.z += (target.z - entry.z) * blend;
      entry.yaw += wrapAngleDelta(target.yaw - entry.yaw) * blend;

      entry.rig.group.position.set(entry.x, entry.y, entry.z);
      entry.rig.group.rotation.y = entry.yaw;
      entry.rig.group.visible = !target.inVehicle;
      if (entry.rig.capeMesh) {
        entry.rig.capeMesh.rotation.x = target.isSuperFlying
          ? 0.95 + Math.sin(this.simTime * 12) * 0.14
          : 0.18 + Math.sin(this.simTime * 3.5) * 0.06;
      }

      const tagOffsetY = target.heroMode === 'hulk' ? 3.5 : 2.65;
      entry.labelSprite.position.set(entry.x, entry.y + tagOffsetY, entry.z);

      const showLasers = target.isEyeLaser && target.heroMode === 'superman' && !target.inVehicle;
      entry.laserL.visible = showLasers;
      entry.laserR.visible = showLasers;
      if (showLasers) {
        const fx = Math.sin(entry.yaw);
        const fz = Math.cos(entry.yaw);
        const rx = Math.cos(entry.yaw);
        const rz = -Math.sin(entry.yaw);
        const len = 34;
        for (const side of [-1, 1] as const) {
          const beam = side < 0 ? entry.laserL : entry.laserR;
          const sx = entry.x + rx * side * 0.1 + fx * 0.25;
          const sy = entry.y + 1.56;
          const sz = entry.z + rz * side * 0.1 + fz * 0.25;
          beam.position.set(sx + fx * len * 0.5, sy - 0.8, sz + fz * len * 0.5);
          beam.scale.set(1, 1, len);
          beam.lookAt(sx + fx * len, sy - 1.6, sz + fz * len);
        }
      }
    }
  }

  private updateBeaconVisual() {
    if (!this.activeMission) {
      this.missionBeacon.visible = false;
      return;
    }
    this.missionBeacon.visible = true;
    const by = groundHeightAt(this.activeMission.targetX, this.activeMission.targetZ);
    this.missionBeacon.position.set(this.activeMission.targetX, by, this.activeMission.targetZ);
  }

  private applyTimeLighting() {
    const pal = getLightingPaletteForHour(this.gameHour);
    this.scene.background = _color.setHex(pal.skyHex).clone();
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(pal.fogHex);
    fog.density = Math.max(0.00095, pal.fogDensity * 0.36);

    this.sunLight.color.setHex(pal.sunHex);
    this.sunLight.intensity = pal.sunIntensity;
    const sunR = 85;
    const sx = Math.cos(pal.sunAzimuth) * Math.cos(pal.sunElevation) * sunR;
    const sy = Math.sin(pal.sunElevation) * sunR + 14;
    const sz = Math.sin(pal.sunAzimuth) * Math.cos(pal.sunElevation) * sunR;
    this.sunDirX = sx;
    this.sunDirY = sy;
    this.sunDirZ = sz;
    this.sunLight.position.set(this.playerX + sx, sy, this.playerZ + sz);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);

    // Sync sky dome gradient & ocean Fresnel shader with current time-of-day palette
    if (this.skyUniforms) {
      (this.skyUniforms.topColor.value as THREE.Color).setHex(pal.skyHex);
      (this.skyUniforms.horizonColor.value as THREE.Color).setHex(pal.fogHex);
      (this.skyUniforms.sunColor.value as THREE.Color).setHex(pal.sunHex);
      (this.skyUniforms.sunDir.value as THREE.Vector3).set(sx, sy, sz).normalize();
      this.skyUniforms.cloudOpacity.value = Math.max(0.08, 0.36 - pal.nightFactor * 0.25);
    }
    if (this.oceanUniforms) {
      (this.oceanUniforms.uSunDir.value as THREE.Vector3).set(sx, sy, sz).normalize();
      (this.oceanUniforms.uSunColor.value as THREE.Color).setHex(pal.sunHex);
      (this.oceanUniforms.uSkyColor.value as THREE.Color).setHex(pal.skyHex);
      (this.oceanUniforms.uShallowColor.value as THREE.Color).setHex(pal.nightFactor > 0.5 ? 0x0b3948 : 0x1cb2b8);
      (this.oceanUniforms.uDeepColor.value as THREE.Color).setHex(pal.nightFactor > 0.5 ? 0x051a2e : 0x0a496f);
    }

    this.hemiLight.color.setHex(pal.hemiSkyHex);
    this.hemiLight.groundColor.setHex(pal.hemiGroundHex);
    this.hemiLight.intensity = pal.hemiIntensity;
    this.renderer.toneMappingExposure = pal.exposure;

    // Night-time building windows, streetlamp glow, and car headlights
    const winEmis = Math.max(0, (pal.nightFactor - 0.16) * 1.05);
    for (const m of this.buildingEmissives) {
      m.emissiveIntensity = winEmis;
    }
    for (const bm of this.lampBulbMats) {
      bm.emissiveIntensity = 0.05 + pal.nightFactor * 2.2;
    }
    for (const v of this.vehicles) {
      for (const hl of v.rig.headlightMats) {
        hl.emissiveIntensity = 0.35 + pal.nightFactor * 2.1;
      }
    }
    if (this.shaftOpacityUniform) {
      // Strongest golden volumetric sunbeams during golden hour & early sunset!
      const goldenPeak = Math.max(0, 1 - Math.abs(pal.nightFactor - 0.24) * 3.0);
      this.shaftOpacityUniform.value = 0.04 + goldenPeak * 0.17;
    }
    if (this.wetGlowUniforms) {
      this.wetGlowUniforms.uStrength.value = 0.08 + pal.nightFactor * 0.28;
    }
  }

  // --- Main Simulation Loop (Software-WebGL Safe) ---

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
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

  private tick = () => {
    if (this.disposed) return;

    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastFrameMs) * 0.001;
    this.lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.stepSimulation(dt);
    if (!this.isSoftwareGl) {
      this.shadowFrameCounter = (this.shadowFrameCounter + 1) % 3;
      if (this.shadowFrameCounter === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private stepSimulation(dt: number) {
    this.simTime += dt;
    this.animateWorldAmbient(dt);

    if (this.phase === 'title') {
      // Live world camera flyover overlooking beach, oceanfront palms & skyline with calm sky above
      const t = this.simTime * 0.14;
      this.camera.position.set(
        64 + Math.sin(t) * 10,
        24 + Math.sin(t * 0.7) * 2.5,
        24 + Math.cos(t * 0.8) * 24,
      );
      this.camera.lookAt(6, 13, -4 + Math.sin(t * 0.5) * 6);
      this.stepTraffic(dt);
      this.stepCivilians(dt);
      return;
    }

    if (this.phase === 'paused') return;

    if (this.defeatBeatTimer > 0) {
      this.defeatBeatTimer -= dt;
      this.stepParticles(dt);
      this.stepVfxPools(dt);
      if (this.defeatBeatTimer <= 0) {
        this.phase = 'gameover';
        document.body.dataset.state = 'gameover';
        this.sound.silenceLoops();
        this.callbacks.onPhaseChange('gameover');
        this.emitHud();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    // Gentle living day/night progression
    this.gameHour = (this.gameHour + dt * this.timeScaleDay) % 24;
    if (Math.floor(this.simTime * 2) !== Math.floor((this.simTime - dt) * 2)) {
      this.applyTimeLighting();
    }

    // Hitstop pauses gameplay physics briefly for visceral takedown impact
    this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.1);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.4);
    this.impactFlash = Math.max(0, this.impactFlash - dt * 3.2);
    this.waterDroplets = Math.max(0, this.waterDroplets - dt * 0.24);
    this.cameraBumpX *= Math.exp(-11 * dt);
    this.cameraBumpY *= Math.exp(-11 * dt);
    this.cameraBumpZ *= Math.exp(-11 * dt);
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toast = null;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      this.stepParticles(dt);
      this.stepVfxPools(dt);
      this.updateCamera(dt);
      return;
    }

    this.stats.timeSurvivedSec += dt;
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.atmCooldown = Math.max(0, this.atmCooldown - dt);

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.ammoByWeapon[this.weapon] = WEAPONS[this.weapon].ammoMax;
        this.pushToast(`${WEAPONS[this.weapon].name} reloaded`, 'neutral');
      }
    }

    // Skip player actions while map or phone overlay is open
    if (!this.mapOpen && !this.phoneOpen) {
      if (this.justPressed.has('KeyF')) this.handleEnterExitVehicle();
      if (this.justPressed.has('KeyE')) this.handleInteract();
      if (this.justPressed.has('Space') && !this.activeVehicle) this.jumpBufferTimer = 0.14;
      if (this.justPressed.has('KeyG') && !this.activeVehicle) this.tryAttack();

      if (this.mouseFireHeld && !this.activeVehicle && (this.weapon === 'smg' || this.weapon === 'rifle')) {
        this.tryAttack();
      }
    }

    this.webCooldown = Math.max(0, this.webCooldown - dt);
    this.smashCooldown = Math.max(0, this.smashCooldown - dt);

    if (this.activeVehicle) {
      this.stepPlayerVehicle(dt);
    } else {
      this.stepPlayerOnFoot(dt);
    }

    // Keep shadow frustum & sun directional light locked tightly around player across the entire mega map
    if (!this.isSoftwareGl && this.sunLight.castShadow) {
      this.sunLight.target.position.set(this.playerX, this.playerY * 0.25, this.playerZ);
      this.sunLight.position.set(this.playerX + this.sunDirX, this.sunDirY, this.playerZ + this.sunDirZ);
    }

    this.lodFrameCounter++;
    if (this.lodFrameCounter >= 8) {
      this.lodFrameCounter = 0;
      this.updateLodCulling();
    }

    this.stepTraffic(dt);
    this.stepPoliceAndWanted(dt);
    this.stepCivilians(dt);
    this.stepRemotePlayers(dt);
    this.stepCollectiblesAndCash(dt);
    this.stepMission(dt);
    this.updateProximityPrompts();
    this.stepVehicleFireAndExplosions(dt);
    this.stepParticles(dt);
    this.stepVfxPools(dt);
    this.stepTracers(dt);
    this.updateCamera(dt);

    const speedRatio = this.activeVehicle
      ? Math.min(1, Math.abs(this.activeVehicle.speed) / VEHICLE_SPECS[this.activeVehicle.kind].maxSpeed)
      : 0;
    const sirenLevel = this.wantedStars > 0 ? 0.5 + this.wantedStars * 0.1 : 0;
    const oceanProximity = Math.max(0, Math.min(1, (this.playerX + 10) / 70));
    this.sound.updateLoops(
      Boolean(this.activeVehicle),
      speedRatio,
      sirenLevel,
      this.simTime,
      this.activeVehicle ? this.lastDriftRatio : 0,
      this.activeVehicle ? this.lastIsBoosting : false,
      oceanProximity,
    );

    this.justPressed.clear();

    // Throttle React HUD snapshots to ~12Hz for smooth 60fps Canvas
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.085) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private animateWorldAmbient(dt: number) {
    // Gentle swaying palms (skip culled distant trees)
    const sway = this.simTime * 1.15;
    for (let i = 0; i < this.palmGroups.length; i++) {
      const palm = this.palmGroups[i];
      if (!palm.visible) continue;
      palm.rotation.z = Math.sin(sway + i * 0.6) * 0.025;
    }

    // Animated GLSL ocean shader + clouds + seagulls + bobbing boats
    if (this.oceanUniforms) {
      this.oceanUniforms.uTime.value = this.simTime;
    }
    if (this.skyUniforms) {
      this.skyUniforms.uTime.value = this.simTime;
    }
    for (let i = 0; i < this.gulls.length; i++) {
      const g = this.gulls[i];
      const ang = this.simTime * g.speed + g.phase;
      const gx = g.centerX + Math.cos(ang) * g.radius;
      const gz = g.centerZ + Math.sin(ang) * g.radius;
      g.group.position.set(gx, g.height + Math.sin(this.simTime * 1.4 + i) * 0.8, gz);
      g.group.rotation.y = -ang;
      const flap = Math.sin(this.simTime * 7.5 + g.phase * 2) * 0.42;
      g.wingL.rotation.z = flap;
      g.wingR.rotation.z = -flap;
    }
    if (this.waypointBeacon && this.waypointBeacon.visible) {
      this.waypointBeacon.rotation.y += dt * 1.6;
    }

    // Spin floating golden briefcases
    for (const entry of this.collectibleMeshes.values()) {
      if (entry.collected) continue;
      entry.mesh.rotation.y += dt * 1.8;
    }

    // Pulse mission beacon subtly
    if (this.missionBeacon.visible) {
      this.missionBeacon.rotation.y += dt * 1.4;
    }

    for (let i = 0; i < this.boats.length; i++) {
      this.boats[i].position.y = -0.15 + Math.sin(this.simTime * 1.25 + i * 2.1) * 0.14;
      this.boats[i].rotation.z = Math.sin(this.simTime * 0.9 + i) * 0.03;
    }

    const flash = Math.sin(this.simTime * 14) > 0;
    for (const v of this.vehicles) {
      if (v.isPolice && v.rig.sirenRed && v.rig.sirenBlue) {
        if (v.exploded || this.policeMode === 'none') {
          v.rig.sirenRed.emissiveIntensity = 0;
          v.rig.sirenBlue.emissiveIntensity = 0;
        } else {
          const active = this.wantedStars > 0;
          v.rig.sirenRed.emissiveIntensity = active ? (flash ? 2.6 : 0.2) : 0.35;
          v.rig.sirenBlue.emissiveIntensity = active ? (flash ? 0.2 : 2.6) : 0.35;
        }
      }
    }

    // Subtle buzzing neon sign hum & authentic occasional micro-flicker + wet puddle shimmer time
    if (this.wetGlowUniforms) {
      this.wetGlowUniforms.uTime.value = this.simTime;
    }
    for (let i = 0; i < this.neonTracks.length; i++) {
      const nt = this.neonTracks[i];
      const hum = 0.92 + Math.sin(this.simTime * nt.speed + nt.phase) * 0.08;
      const flicker = Math.sin(this.simTime * 27.0 + nt.phase * 3.1) > 0.975 ? 0.42 : 1.0;
      nt.mat.emissiveIntensity = nt.base * hum * flicker;
    }
  }

  /**
   * Resolve a circle entity against all solid buildings and static props (palms, poles, benches, umbrellas, towers).
   */
  private resolveSolidStatic(
    x: number,
    z: number,
    radius: number,
  ): { x: number; z: number; hit: boolean; nx: number; nz: number; kind: 'wall' | 'wood' | 'metal' } {
    let ox = x;
    let oz = z;
    let hit = false;
    let nx = 0;
    let nz = 0;
    let kind: 'wall' | 'wood' | 'metal' = 'wall';

    for (const r of BUILDING_RECTS) {
      const res = resolveCircleRect(ox, oz, radius, r);
      if (res.hit) {
        ox = res.x;
        oz = res.z;
        hit = true;
        nx = res.nx;
        nz = res.nz;
        kind = 'wall';
      }
    }
    for (const r of this.solidRects) {
      const res = resolveCircleRect(ox, oz, radius, r);
      if (res.hit) {
        ox = res.x;
        oz = res.z;
        hit = true;
        nx = res.nx;
        nz = res.nz;
        kind = r.kind;
      }
    }
    for (const c of this.solidCircles) {
      const res = resolveCircleCircle(ox, oz, radius, c.x, c.z, c.r);
      if (res.hit) {
        ox = res.x;
        oz = res.z;
        hit = true;
        nx = res.nx;
        nz = res.nz;
        kind = c.kind;
      }
    }
    return { x: ox, z: oz, hit, nx, nz, kind };
  }

  /**
   * 3D solid collision for flying helicopters and Superman so they never clip through buildings
   * below roof height, while allowing smooth flight and landing on skyscraper rooftops.
   */
  private resolveSolidStatic3D(
    x: number,
    y: number,
    z: number,
    radius: number,
  ): { x: number; z: number; hit: boolean; nx: number; nz: number; kind: 'wall' | 'wood' | 'metal' } {
    let ox = x;
    let oz = z;
    let hit = false;
    let nx = 0;
    let nz = 0;
    let kind: 'wall' | 'wood' | 'metal' = 'wall';

    for (const r of BUILDING_COLLIDERS_3D) {
      const res = resolveCircleRect3D(ox, y, oz, radius, r);
      if (res.hit) {
        ox = res.x;
        oz = res.z;
        hit = true;
        nx = res.nx;
        nz = res.nz;
        kind = 'wall';
      }
    }
    if (y < 3.6) {
      for (const r of this.solidRects) {
        const res = resolveCircleRect(ox, oz, radius, r);
        if (res.hit) {
          ox = res.x;
          oz = res.z;
          hit = true;
          nx = res.nx;
          nz = res.nz;
          kind = r.kind;
        }
      }
    }
    if (y < 10.5) {
      for (const c of this.solidCircles) {
        const res = resolveCircleCircle(ox, oz, radius, c.x, c.z, c.r);
        if (res.hit) {
          ox = res.x;
          oz = res.z;
          hit = true;
          nx = res.nx;
          nz = res.nz;
          kind = c.kind;
        }
      }
    }
    return { x: ox, z: oz, hit, nx, nz, kind };
  }

  private rooftopHeightUnder(x: number, y: number, z: number): number {
    let floor = groundHeightAt(x, z);
    for (const b of BUILDING_COLLIDERS_3D) {
      if (
        Math.abs(x - b.x) <= b.w * 0.5 &&
        Math.abs(z - b.z) <= b.d * 0.5 &&
        y >= b.h - 1.1 &&
        b.h > floor
      ) {
        floor = b.h;
      }
    }
    return floor;
  }

  /**
   * Resolve a circle entity against all vehicle oriented bounding boxes (no walking/spawning through cars).
   */
  private resolveCircleAgainstVehicles(
    x: number,
    z: number,
    radius: number,
    ignoreVehicle: VehicleEntity | null = null,
  ): { x: number; z: number; hit: boolean; nx: number; nz: number; vehicle: VehicleEntity | null } {
    let ox = x;
    let oz = z;
    let hit = false;
    let nx = 0;
    let nz = 0;
    let hitVehicle: VehicleEntity | null = null;

    for (const v of this.vehicles) {
      if (v === ignoreVehicle) continue;
      const spec = VEHICLE_SPECS[v.kind];
      const maxReach = spec.length * 0.65 + radius;
      if (Math.abs(ox - v.x) > maxReach || Math.abs(oz - v.z) > maxReach) continue;
      const res = resolveCircleOBB(ox, oz, radius, v.x, v.z, spec.width * 0.52, spec.length * 0.51, v.yaw);
      if (res.hit) {
        ox = res.x;
        oz = res.z;
        hit = true;
        nx = res.nx;
        nz = res.nz;
        hitVehicle = v;
      }
    }
    return { x: ox, z: oz, hit, nx, nz, vehicle: hitVehicle };
  }

  private stepPlayerOnFoot(dt: number) {
    const moveFwd =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) -
      this.touchMoveY;
    const moveRight =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMoveX;

    const inputMag = Math.hypot(moveFwd, moveRight);
    const touchAutoSprint = Math.hypot(this.touchMoveX, this.touchMoveY) > 0.78;
    const sprinting =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || touchAutoSprint) &&
      inputMag > 0.1 &&
      this.stamina > 3;

    if (sprinting && !this.isSwimming) {
      this.stamina = Math.max(0, this.stamina - dt * 18);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * 16);
    }

    this.wasSwimming = this.isSwimming;
    this.isSwimming = isInWater(this.playerX, this.playerZ);
    if (this.isSwimming && !this.wasSwimming) {
      this.sound.playSplash();
      this.waterDroplets = Math.min(1, this.waterDroplets + 0.85);
      this.spawnBurst(this.playerX, -0.15, this.playerZ, 0xd8f8ff, 18, 5.2, 8.5);
      this.spawnBurst(this.playerX, -0.25, this.playerZ, 0xffffff, 10, 3.6, 5.5);
    }
    const heroSpeedBonus = this.heroMode === 'spiderman' ? 1.42 : this.heroMode === 'hulk' ? 1.28 : this.heroMode === 'superman' ? 1.48 : 1.0;
    const maxSpeed = this.isSwimming
      ? sprinting
        ? 7.8
        : 5.6
      : (sprinting ? 10.6 : 6.8) * heroSpeedBonus;

    // Camera-relative movement direction
    const sinY = Math.sin(this.cameraYaw);
    const cosY = Math.cos(this.cameraYaw);
    let desiredVx = 0;
    let desiredVz = 0;
    if (inputMag > 0.05) {
      const nf = moveFwd / Math.max(1, inputMag);
      const nr = moveRight / Math.max(1, inputMag);
      desiredVx = (sinY * nf - cosY * nr) * maxSpeed;
      desiredVz = (cosY * nf + sinY * nr) * maxSpeed;
      const targetYaw = Math.atan2(desiredVx, desiredVz);
      this.playerYaw += wrapAngleDelta(targetYaw - this.playerYaw) * Math.min(1, dt * 14);
    }

    // Active Superman Flight (Space up, C/Ctrl down, Shift sonic speed boost!)
    const flyAscend = this.keys.has('Space') || this.touchAscend;
    const flyDescend =
      this.keys.has('KeyC') || this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.touchDescend;
    if (this.heroMode === 'superman' && flyAscend && !this.isSuperFlying && !this.playerGrounded) {
      this.isSuperFlying = true;
    }

    if (this.heroMode === 'superman' && this.isSuperFlying) {
      const flySpeed = sprinting || this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 52 : 30;
      const fvx = inputMag > 0.05 ? (desiredVx / Math.max(0.1, maxSpeed)) * flySpeed : 0;
      const fvz = inputMag > 0.05 ? (desiredVz / Math.max(0.1, maxSpeed)) * flySpeed : 0;
      this.playerVx += (fvx - this.playerVx) * Math.min(1, dt * 6);
      this.playerVz += (fvz - this.playerVz) * Math.min(1, dt * 6);
      const targetVy = flyAscend ? 18 : flyDescend ? -18 : 0;
      this.playerVy += (targetVy - this.playerVy) * Math.min(1, dt * 6.5);
      this.playerX += this.playerVx * dt;
      this.playerZ += this.playerVz * dt;
      this.playerY = Math.min(95, this.playerY + this.playerVy * dt);

      const flyHit = this.resolveSolidStatic3D(this.playerX, this.playerY, this.playerZ, 0.72);
      if (flyHit.hit) {
        this.playerX = flyHit.x;
        this.playerZ = flyHit.z;
      }
      const c = clampToWorld(this.playerX, this.playerZ, 3);
      this.playerX = c.x;
      this.playerZ = c.z;
      const landFloor = this.rooftopHeightUnder(this.playerX, this.playerY, this.playerZ);
      if (this.playerY <= landFloor + 0.05 && flyDescend) {
        this.playerY = landFloor;
        this.playerVy = 0;
        this.isSuperFlying = false;
        this.playerGrounded = true;
      }
      if (Math.hypot(this.playerVx, this.playerVz) > 12 && Math.random() < 0.45) {
        this.spawnParticle(this.playerX, this.playerY + 1.0, this.playerZ, -this.playerVx * 0.15, 0.2, -this.playerVz * 0.15, 0xdbeafe, 0.18, 0.3, 0);
      }
      this.playerRig.visualRoot.rotation.x = THREE.MathUtils.damp(
        this.playerRig.visualRoot.rotation.x,
        Math.hypot(this.playerVx, this.playerVz) > 2 ? Math.PI * 0.42 : 0.12,
        7,
        dt,
      );
      if (this.playerRig.capeMesh) {
        this.playerRig.capeMesh.rotation.x = 0.5 + Math.sin(this.simTime * 18) * 0.16;
      }
    } else if (this.heroMode === 'spiderman' && this.webSwingActive) {
      // Smooth Spider-Man Web Zip & Swing directly to the anchor point!
      this.webSwingTimer -= dt;
      const dx = this.webAnchor.x - this.playerX;
      const dy = this.webAnchor.y - this.playerY;
      const dz = this.webAnchor.z - this.playerZ;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 2.6 || this.webSwingTimer <= 0) {
        this.webSwingActive = false;
        this.webLineMesh.visible = false;
        this.playerVy = Math.max(this.playerVy, 7.5);
      } else {
        const pullSpeed = 48;
        this.playerX += (dx / dist) * pullSpeed * dt;
        this.playerY += (dy / dist) * pullSpeed * dt + Math.sin((1 - this.webSwingTimer / 0.72) * Math.PI) * 5.2 * dt;
        this.playerZ += (dz / dist) * pullSpeed * dt;
        this.playerYaw = Math.atan2(dx, dz);
        // Stretch glowing white silk tether from wrist to anchor
        const wx = this.playerX + Math.sin(this.playerYaw) * 0.3;
        const wy = this.playerY + 1.35;
        const wz = this.playerZ + Math.cos(this.playerYaw) * 0.3;
        _v1.set(wx, wy, wz);
        _v2.copy(this.webAnchor);
        const wLen = _v1.distanceTo(_v2);
        this.webLineMesh.visible = true;
        this.webLineMesh.position.copy(_v1).lerp(_v2, 0.5);
        this.webLineMesh.scale.set(1, 1, Math.max(0.1, wLen));
        this.webLineMesh.lookAt(_v2);
      }
      const c = clampToWorld(this.playerX, this.playerZ, 2.5);
      this.playerX = c.x;
      this.playerZ = c.z;
      this.playerRig.rightArm.rotation.x = -Math.PI * 0.65;
    } else {
      if (this.webLineMesh) this.webLineMesh.visible = false;
      this.playerRig.visualRoot.rotation.x = THREE.MathUtils.damp(this.playerRig.visualRoot.rotation.x, 0, 10, dt);
      if (this.playerRig.capeMesh) {
        const spd = Math.hypot(this.playerVx, this.playerVz);
        this.playerRig.capeMesh.rotation.x = 0.14 + Math.min(0.45, spd * 0.04) + Math.sin(this.simTime * 10) * 0.05;
      }

      const accelRate = this.playerGrounded ? 13 : 6;
      this.playerVx += (desiredVx - this.playerVx) * Math.min(1, dt * accelRate);
      this.playerVz += (desiredVz - this.playerVz) * Math.min(1, dt * accelRate);

      this.playerX += this.playerVx * dt;
      this.playerZ += this.playerVz * dt;

      // Pass 1: Solid 3D static collisions (buildings padded to match awnings/fins + props)
      const playerRadius = this.heroMode === 'hulk' ? 0.78 : 0.56;
      const staticHit = this.resolveSolidStatic3D(this.playerX, this.playerY, this.playerZ, playerRadius);
      if (staticHit.hit) {
        this.playerX = staticHit.x;
        this.playerZ = staticHit.z;
        const vn = this.playerVx * staticHit.nx + this.playerVz * staticHit.nz;
        if (vn < 0) {
          this.playerVx -= vn * staticHit.nx;
          this.playerVz -= vn * staticHit.nz;
        }
      }

      const vehHit = this.resolveCircleAgainstVehicles(this.playerX, this.playerZ, playerRadius);
      if (vehHit.hit && this.playerY < 2.2) {
        this.playerX = vehHit.x;
        this.playerZ = vehHit.z;
        const vn = this.playerVx * vehHit.nx + this.playerVz * vehHit.nz;
        if (vn < 0) {
          this.playerVx -= vn * vehHit.nx;
          this.playerVz -= vn * vehHit.nz;
        }
      }

      // Soft solid separation from living pedestrians & officers
      for (const npc of this.npcs) {
        if (!npc.alive || Math.abs(npc.y - this.playerY) > 2.2) continue;
        const nRes = resolveCircleCircle(this.playerX, this.playerZ, 0.5, npc.x, npc.z, 0.44);
        if (nRes.hit) {
          this.playerX += nRes.nx * nRes.depth * 0.65;
          this.playerZ += nRes.nz * nRes.depth * 0.65;
          npc.x -= nRes.nx * nRes.depth * 0.35;
          npc.z -= nRes.nz * nRes.depth * 0.35;
        }
      }

      // Pass 2: Final building wall clamp + solid ramp sides/back so push can NEVER squeeze player into a building or ramp!
      const finalStaticHit = this.resolveSolidStatic3D(this.playerX, this.playerY, this.playerZ, playerRadius);
      if (finalStaticHit.hit) {
        this.playerX = finalStaticHit.x;
        this.playerZ = finalStaticHit.z;
      }
      const rampHit = this.resolveSolidRamps(this.playerX, this.playerY, this.playerZ, playerRadius);
      if (rampHit.hit) {
        this.playerX = rampHit.x;
        this.playerZ = rampHit.z;
        const vn = this.playerVx * rampHit.nx + this.playerVz * rampHit.nz;
        if (vn < 0) {
          this.playerVx -= vn * rampHit.nx;
          this.playerVz -= vn * rampHit.nz;
        }
      }

      const clamped = clampToWorld(this.playerX, this.playerZ, 2.5);
      this.playerX = clamped.x;
      this.playerZ = clamped.z;

      // Vertical physics + rooftop & ramp landings + superhero jump height
      const roofY = this.rooftopHeightUnder(this.playerX, this.playerY, this.playerZ);
      const floorY = this.isSwimming ? -0.45 : rampHit.onRamp ? Math.max(roofY, rampHit.rampY) : roofY;
      if (this.playerGrounded) this.coyoteTimer = 0.1;
      else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer -= dt;
        if (this.coyoteTimer > 0 && !this.isSwimming) {
          this.playerVy =
            this.heroMode === 'hulk'
              ? 19.5
              : this.heroMode === 'spiderman'
                ? 14.8
                : this.heroMode === 'superman'
                  ? 16.5
                  : 8.4;
          if (this.heroMode === 'superman') this.isSuperFlying = true;
          this.playerGrounded = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          this.playerSquashY = 1.18;
          this.playerSquashXZ = 0.86;
          this.sound.playJump();
        }
      }

      if (this.isSwimming) {
        this.playerY += (floorY + Math.sin(this.simTime * 2.6) * 0.08 - this.playerY) * Math.min(1, dt * 6.5);
        this.playerVy = 0;
        this.playerGrounded = true;
        if (inputMag > 0.1) {
          this.waterDroplets = Math.max(this.waterDroplets, sprinting ? 0.58 : 0.36);
          if (Math.random() < (sprinting ? 0.62 : 0.38)) {
            const sx = this.playerX + (Math.random() - 0.5) * 1.1;
            const sz = this.playerZ + (Math.random() - 0.5) * 1.1;
            this.spawnParticle(sx, -0.2, sz, (Math.random() - 0.5) * 2.6, 1.3 + Math.random() * 1.4, (Math.random() - 0.5) * 2.6, Math.random() < 0.5 ? 0xe0f8ff : 0xffffff, 0.14 + Math.random() * 0.12, 0.52, 6.2);
          }
        }
      } else {
        this.playerVy -= (this.heroMode === 'spiderman' ? 19.5 : 22) * dt;
        this.playerY += this.playerVy * dt;
        if (this.playerY <= floorY) {
          if (!this.playerGrounded && this.playerVy < -5) {
            this.playerSquashY = 0.78;
            this.playerSquashXZ = 1.2;
            this.sound.playLand();
            if (this.heroMode === 'hulk' && this.playerVy < -12) {
              this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.52);
              this.spawnBurst(this.playerX, this.playerY + 0.25, this.playerZ, 0x4ade80, 14, 7.5, 9);
            }
          }
          this.playerY = floorY;
          this.playerVy = 0;
          this.playerGrounded = true;
        } else {
          this.playerGrounded = false;
        }
      }
    }

    // Superman Twin Crimson Eye Laser Beams (Heat Vision!)
    if (this.eyeLaserTimer > 0 && this.heroMode === 'superman') {
      this.eyeLaserTimer -= dt;
      this.eyeLaserDamageAccum += dt;
      const aimX = Math.sin(this.cameraYaw);
      const aimY = -Math.sin(this.cameraPitch * 0.35) + 0.04;
      const aimZ = Math.cos(this.cameraYaw);
      const rightX = Math.cos(this.cameraYaw);
      const rightZ = -Math.sin(this.cameraYaw);
      const beamLen = 58;
      const headY = this.playerY + 1.66;
      const endPos = _v2.set(
        this.playerX + aimX * beamLen,
        headY + aimY * beamLen,
        this.playerZ + aimZ * beamLen,
      );
      for (const [beam, s] of [
        [this.eyeLaserBeamL, -0.068],
        [this.eyeLaserBeamR, 0.068],
      ] as const) {
        const ox = this.playerX + aimX * 0.16 + rightX * s;
        const oz = this.playerZ + aimZ * 0.16 + rightZ * s;
        _v1.set(ox, headY, oz);
        beam.visible = true;
        beam.position.copy(_v1).lerp(endPos, 0.5);
        beam.scale.set(1, 1, beamLen);
        beam.lookAt(endPos);
      }
      if (this.playerRig.eyeGlowL) this.playerRig.eyeGlowL.visible = true;
      if (this.playerRig.eyeGlowR) this.playerRig.eyeGlowR.visible = true;
      if (this.eyeLaserDamageAccum >= 0.14) {
        this.eyeLaserDamageAccum = 0;
        for (const n of this.npcs) {
          if (!n.alive) continue;
          const dx = n.x - this.playerX;
          const dz = n.z - this.playerZ;
          const dist = Math.hypot(dx, dz);
          if (dist < beamLen) {
            const dot = (dx * aimX + dz * aimZ) / Math.max(0.1, dist);
            if (dot > 0.94) {
              this.damageNpc(n, 48, aimX * 9, aimZ * 9);
              this.spawnBurst(n.x, n.y + 1.2, n.z, 0xff4422, 8, 5, 9);
            }
          }
        }
        for (const v of this.vehicles) {
          const dx = v.x - this.playerX;
          const dz = v.z - this.playerZ;
          const dist = Math.hypot(dx, dz);
          if (dist < beamLen) {
            const dot = (dx * aimX + dz * aimZ) / Math.max(0.1, dist);
            if (dot > 0.94) {
              v.health = Math.max(0, v.health - 22);
              v.suspVel -= 2.4;
              this.spawnBurst(v.x, v.y + 1.0, v.z, 0xff5522, 8, 6, 10);
              if (v.health <= 0 && !v.exploded) {
                this.explodeVehicle(v);
              } else if (!v.onFire && shouldVehicleIgnite(v.health / Math.max(1, v.maxHealth))) {
                v.onFire = true;
                v.burnTimer = 2.6;
              }
            }
          }
        }
      }
    } else {
      if (this.eyeLaserBeamL) this.eyeLaserBeamL.visible = false;
      if (this.eyeLaserBeamR) this.eyeLaserBeamR.visible = false;
      if (this.playerRig.eyeGlowL) this.playerRig.eyeGlowL.visible = false;
      if (this.playerRig.eyeGlowR) this.playerRig.eyeGlowR.visible = false;
    }

    // Damped squash-and-stretch recovery
    this.playerSquashY = THREE.MathUtils.damp(this.playerSquashY, 1, 14, dt);
    this.playerSquashXZ = THREE.MathUtils.damp(this.playerSquashXZ, 1, 14, dt);

    // Distance-synced walk/sprint cycle
    const horizSpeed = Math.hypot(this.playerVx, this.playerVz);
    if (horizSpeed > 0.4 && this.playerGrounded && !this.isSuperFlying) {
      this.playerGaitPhase += horizSpeed * dt * 1.65;
      this.playerFootstepAccum += horizSpeed * dt;
      if (this.playerFootstepAccum > (sprinting ? 2.6 : 2.1) && !this.isSwimming) {
        this.playerFootstepAccum = 0;
        this.sound.playFootstep();
      }
    } else {
      this.playerGaitPhase *= 0.9;
    }

    const swing = this.isSuperFlying
      ? 0.08
      : this.isSwimming
        ? Math.sin(this.simTime * 6) * 0.85
        : Math.sin(this.playerGaitPhase) * Math.min(0.85, horizSpeed * 0.11);
    this.playerRig.leftLeg.rotation.x = swing;
    this.playerRig.rightLeg.rotation.x = -swing;

    // Dedicated Punch Combo Animation
    if (this.punchAnimTimer > 0 && this.weapon === 'fists') {
      this.punchAnimTimer = Math.max(0, this.punchAnimTimer - dt);
      const t = 1 - this.punchAnimTimer / this.punchAnimDuration;
      const strike = t < 0.35 ? t / 0.35 : Math.max(0, 1 - (t - 0.35) / 0.65);
      const uppercut = this.punchComboIndex === 2;
      const punchAngle = uppercut ? -Math.PI * 0.88 * strike : -Math.PI * 0.62 * strike;
      if (this.punchArmSide === 'right') {
        this.playerRig.rightArm.rotation.x = punchAngle;
        this.playerRig.leftArm.rotation.x = -0.35 * strike;
        this.playerRig.visualRoot.rotation.y = -0.32 * strike;
      } else {
        this.playerRig.leftArm.rotation.x = punchAngle;
        this.playerRig.rightArm.rotation.x = -0.35 * strike;
        this.playerRig.visualRoot.rotation.y = 0.32 * strike;
      }
    } else if (this.isSuperFlying) {
      this.playerRig.leftArm.rotation.x = -Math.PI * 0.95;
      this.playerRig.rightArm.rotation.x = -Math.PI * 0.95;
      this.playerRig.visualRoot.rotation.y = 0;
    } else if (!this.webSwingActive) {
      this.playerRig.leftArm.rotation.x = -swing * 0.8;
      this.playerRig.rightArm.rotation.x = this.weapon !== 'fists' ? -Math.PI * 0.46 : swing * 0.8;
      this.playerRig.visualRoot.rotation.y = THREE.MathUtils.damp(this.playerRig.visualRoot.rotation.y, 0, 14, dt);
    }

    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      this.playerRig.muzzleFlash.visible = this.muzzleTimer > 0;
    }

    if (this.playerHitFlash > 0) {
      this.playerHitFlash -= dt;
      this.playerRig.torsoMat.emissive.setHex(0xffffff);
      this.playerRig.torsoMat.emissiveIntensity = Math.max(0, this.playerHitFlash * 6);
    } else {
      this.playerRig.torsoMat.emissiveIntensity = 0;
    }

    // Active 4-stage carjack sequence: approach & open door -> grab & throw NPC -> crouch & slide in -> slam door
    if (this.carEnterAnim) {
      const anim = this.carEnterAnim;
      const v = anim.vehicle;
      anim.timer += dt;
      const t = Math.min(1, anim.timer / anim.duration);
      const sideX = -Math.cos(v.yaw);
      const sideZ = Math.sin(v.yaw);
      const doorX = v.x + sideX * 1.68;
      const doorZ = v.z + sideZ * 1.68;
      const seatX = v.x + sideX * 0.42;
      const seatZ = v.z + sideZ * 0.42;

      // 1) Swing door wide open cleanly before grabbing NPC, hold open while sliding in, then slam shut
      v.doorTarget = t < 0.86 ? -1.26 : 0;

      // 2) Grab & throw occupied NPC driver cleanly sideways onto the pavement with dust & camera bump!
      if (!anim.thrownNpc && t >= 0.3 && (v.isTraffic || v.rig.seatedDriver?.visible)) {
        anim.thrownNpc = true;
        if (v.rig.seatedDriver) v.rig.seatedDriver.visible = false;
        this.spawnThrownDriver(v);
        this.addHeat(v.isPolice ? 1.8 : 0.75);
        this.sound.playPunch(true);
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.22);
      }

      if (t < 0.22) {
        // Stage 1: walk briskly up to the driver door and pull handle
        const p = t / 0.22;
        const ease = p * p * (3 - 2 * p);
        this.playerX = THREE.MathUtils.lerp(anim.startX, doorX, ease);
        this.playerZ = THREE.MathUtils.lerp(anim.startZ, doorZ, ease);
        this.playerY = THREE.MathUtils.lerp(anim.startY, v.y, ease);
        this.playerYaw = v.yaw + Math.PI * 0.45 * ease;
        this.playerRig.leftArm.rotation.x = -0.85 * ease;
        this.playerRig.rightArm.rotation.x = -0.35 * ease;
        this.playerRig.leftLeg.rotation.x = Math.sin(p * Math.PI * 2) * 0.38;
        this.playerRig.rightLeg.rotation.x = -Math.sin(p * Math.PI * 2) * 0.38;
      } else if (t < 0.54) {
        // Stage 2: reach in, yank NPC driver out & hurl them clear of the car
        const p = (t - 0.22) / 0.32;
        const swing = Math.sin(p * Math.PI);
        this.playerX = doorX;
        this.playerZ = doorZ;
        this.playerY = v.y;
        this.playerYaw = v.yaw + Math.PI * 0.48 + swing * 0.55;
        this.playerRig.leftArm.rotation.x = -1.35 * swing - 0.4;
        this.playerRig.rightArm.rotation.x = -1.55 * swing - 0.4;
        this.playerRig.leftLeg.rotation.x = -0.2 * swing;
        this.playerRig.rightLeg.rotation.x = 0.25 * swing;
      } else {
        // Stage 3 & 4: crouch & slide smoothly into the driver seat while pulling door shut
        const p = Math.min(1, (t - 0.54) / 0.32);
        const ease = p * p * (3 - 2 * p);
        this.playerX = THREE.MathUtils.lerp(doorX, seatX, ease);
        this.playerZ = THREE.MathUtils.lerp(doorZ, seatZ, ease);
        this.playerY = THREE.MathUtils.lerp(v.y, v.y + 0.22, ease);
        this.playerYaw = THREE.MathUtils.lerp(v.yaw + Math.PI * 0.48, v.yaw, ease);
        this.playerRig.leftLeg.rotation.x = -1.05 * ease;
        this.playerRig.rightLeg.rotation.x = -0.82 * ease;
        this.playerRig.leftArm.rotation.x = -0.95;
        this.playerRig.rightArm.rotation.x = -0.95;
      }
      this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.playerRig.group.rotation.y = this.playerYaw;
      if (t >= 1) {
        this.carEnterAnim = null;
        this.activeVehicle = v;
        v.isPlayer = true;
        v.isTraffic = false;
        v.parked = false;
        v.doorTarget = 0;
        if (v.rig.seatedDriver) v.rig.seatedDriver.visible = false;
        this.sound.playDoorSlam();
        const spec = VEHICLE_SPECS[v.kind];
        if (spec.isAircraft) {
          this.pushToast(`Flying ${spec.name} — [Space] Up · [C] Down`, 'mission');
        } else if (spec.isWatercraft) {
          this.pushToast(`Piloting ${spec.name}`, 'neutral');
        } else if (v.isPolice) {
          this.pushToast('Stole VCPD Interceptor — cops alerted!', 'warn');
        } else {
          this.pushToast(`Driving ${spec.name}`, 'neutral');
        }
        this.syncPlayerSeatedInVehicle(v, dt);
        this.emitHud();
      }
      return;
    }

    // Keep player standing cleanly on hovering/auto-landing helicopter deck after exiting mid-air!
    if (this.standingOnHeli) {
      const h = this.standingOnHeli;
      const hd = Math.hypot(this.playerX - h.x, this.playerZ - h.z);
      const deckY = h.y + 1.52;
      if (hd < 2.9 && !this.jumpBufferTimer && !h.exploded) {
        this.playerY = deckY;
        this.playerVy = 0;
        this.playerGrounded = true;
      } else {
        this.standingOnHeli = null;
      }
    }

    // Bodybuilding / Flex Workout Animation (toggle with KeyB, auto-cancels on move/attack)
    if (this.workoutActive) {
      if (inputMag > 0.2 || this.jumpBufferTimer > 0) {
        this.workoutActive = false;
      } else {
        this.workoutTimer += dt;
        const pump = Math.sin(this.workoutTimer * 5.6);
        const flex = 0.5 + 0.5 * Math.sin(this.workoutTimer * 2.8);
        this.playerRig.leftArm.rotation.x = -Math.PI * 0.78 - Math.max(0, pump) * 0.72;
        this.playerRig.rightArm.rotation.x = -Math.PI * 0.78 - Math.max(0, -pump) * 0.72;
        this.playerRig.leftArm.rotation.z = -0.18 - flex * 0.14;
        this.playerRig.rightArm.rotation.z = 0.18 + flex * 0.14;
        this.playerRig.leftLeg.rotation.x = -0.08 * flex;
        this.playerRig.rightLeg.rotation.x = -0.08 * flex;
        this.playerSquashY = 0.94 + Math.abs(pump) * 0.08;
        this.playerSquashXZ = 1.07 + flex * 0.06;
        if (Math.random() < 0.08) {
          this.spawnParticle(
            this.playerX + (Math.random() - 0.5) * 0.6,
            this.playerY + 1.5,
            this.playerZ + (Math.random() - 0.5) * 0.6,
            (Math.random() - 0.5) * 1.1,
            1.4,
            (Math.random() - 0.5) * 1.1,
            0xbae6fd,
            0.09,
            0.45,
            3.5,
          );
        }
      }
    } else {
      this.playerRig.leftArm.rotation.z = THREE.MathUtils.damp(this.playerRig.leftArm.rotation.z, 0, 12, dt);
      this.playerRig.rightArm.rotation.z = THREE.MathUtils.damp(this.playerRig.rightArm.rotation.z, 0, 12, dt);
    }

    // Dynamic realistic hair sway reacting to speed, turns, vertical velocity & coastal breeze
    if (this.playerRig.hairMesh) {
      const yawRate = wrapAngleDelta(this.playerYaw - this.lastPlayerYaw) / Math.max(0.008, dt);
      this.lastPlayerYaw = this.playerYaw;
      const sway = computeHairSwayAngles(horizSpeed, yawRate, this.playerVy, this.simTime, 0);
      this.playerRig.hairMesh.rotation.x = THREE.MathUtils.damp(this.playerRig.hairMesh.rotation.x, sway.pitch, 10, dt);
      this.playerRig.hairMesh.rotation.z = THREE.MathUtils.damp(this.playerRig.hairMesh.rotation.z, sway.roll, 10, dt);
    }

    this.playerRig.visualRoot.scale.set(this.playerSquashXZ, this.playerSquashY, this.playerSquashXZ);
    this.playerRig.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerRig.group.rotation.y = this.playerYaw;
  }

  private stepPlayerVehicle(dt: number) {
    const v = this.activeVehicle!;
    const spec = VEHICLE_SPECS[v.kind];

    const throttle = Math.max(
      -1,
      Math.min(
        1,
        (this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.touchGas ? 1 : 0) -
          (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.touchBrake ? 1 : 0),
      ),
    );
    const steerInput = Math.max(
      -1,
      Math.min(
        1,
        (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) -
          (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
          this.touchSteer,
      ),
    );
    const handbrake = this.keys.has('Space') || this.touchHandbrake;
    const boost =
      (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBoost) &&
      throttle > 0.1 &&
      this.stamina > 4;

    if (boost) {
      this.stamina = Math.max(0, this.stamina - dt * 24);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * 12);
    }

    const topSpeed = spec.maxSpeed * (boost ? 1.28 : 1);
    const accel = spec.accel * (boost ? 1.45 : 1);

    if (throttle > 0.05) {
      v.speed = Math.min(topSpeed, v.speed + accel * throttle * dt);
    } else if (throttle < -0.05) {
      if (v.speed > 1.2) {
        v.speed = Math.max(0, v.speed + spec.brake * throttle * dt);
      } else {
        v.speed = Math.max(-spec.reverseSpeed, v.speed + spec.accel * 0.55 * throttle * dt);
      }
    } else {
      // Natural rolling friction
      v.speed *= Math.exp(-2.1 * dt);
      if (Math.abs(v.speed) < 0.08) v.speed = 0;
    }

    if (handbrake) {
      v.speed *= Math.exp(-3.8 * dt);
    }

    const isWatercraft = Boolean(spec.isWatercraft);
    const isAmphibious = Boolean(spec.isAmphibious);
    const isAircraft = Boolean(spec.isAircraft);
    const inWater = isInWater(v.x, v.z);
    const onSand = isOnSand(v.x, v.z);

    // Full Flyable Helicopter Physics (collective lift, rotor spin-up, banking cyclic tilt, ocean downwash spray!)
    if (isAircraft) {
      const ascend = this.keys.has('Space') || this.touchAscend;
      const descend = this.keys.has('KeyC') || this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.touchDescend;
      v.rotorRpm = Math.min(1, (v.rotorRpm ?? 0) + dt * 0.85);
      if (v.rig.mainRotor) v.rig.mainRotor.rotation.y += dt * (4 + v.rotorRpm * 24);
      if (v.rig.tailRotor) v.rig.tailRotor.rotation.x += dt * (6 + v.rotorRpm * 32);

      const floorH = Math.max(WATER_SURFACE_Y + 0.55, this.rooftopHeightUnder(v.x, v.y, v.z));
      const alt = Math.max(0, v.y - floorH);
      const airFactor = alt > 0.35 ? 1 : 0.15;

      // Collective vertical velocity with gentle ground-effect cushion near landing surface
      const targetVy = ascend ? 14.5 : descend ? -12.5 : alt > 0.35 ? -0.25 : 0;
      v.vy += (targetVy - v.vy) * Math.min(1, dt * 4.2);
      v.y = Math.max(floorH, Math.min(95, v.y + v.vy * dt));

      // Cyclic yaw & forward/reverse thrust
      v.yaw += steerInput * spec.turnRate * (alt > 0.35 ? 1 : 0.35) * dt;
      const targetFwd = throttle * spec.maxSpeed * airFactor;
      v.speed += (targetFwd - v.speed) * Math.min(1, dt * 1.65);
      v.vx += (Math.sin(v.yaw) * v.speed - v.vx) * Math.min(1, spec.grip * dt);
      v.vz += (Math.cos(v.yaw) * v.speed - v.vz) * Math.min(1, spec.grip * dt);
      v.x += v.vx * dt;
      v.z += v.vz * dt;

      // Solid 3D building collision so helicopters never fly through skyscrapers!
      const hHit = this.resolveSolidStatic3D(v.x, v.y, v.z, spec.width * 0.58);
      if (hHit.hit) {
        v.x = hHit.x;
        v.z = hHit.z;
        const vn = v.vx * hHit.nx + v.vz * hHit.nz;
        if (vn < 0) {
          v.vx -= 1.35 * vn * hHit.nx;
          v.vz -= 1.35 * vn * hHit.nz;
          v.speed *= 0.45;
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.42);
          this.sound.playCrash(Math.min(1, Math.abs(vn) / 16));
          this.spawnBurst(v.x, v.y + 1.2, v.z, 0xfcd34d, 10, 6, 10);
        }
      }

      const clamped = clampToWorld(v.x, v.z, 8);
      v.x = clamped.x;
      v.z = clamped.z;

      // Cyclic banking pitch & roll tilt
      const wantPitch = throttle * 0.24 * airFactor;
      const wantRoll = -steerInput * 0.28 * airFactor;
      v.pitchOffset = THREE.MathUtils.damp(v.pitchOffset, wantPitch, 5.5, dt);
      v.rollOffset = THREE.MathUtils.damp(v.rollOffset, wantRoll, 5.5, dt);
      v.rig.bodyTiltGroup.rotation.x = v.pitchOffset;
      v.rig.bodyTiltGroup.rotation.z = v.rollOffset;
      v.rig.bodyTiltGroup.position.y = 0;

      // Project shadow disk onto the ground/ocean far below and scale softly with altitude
      v.rig.shadowDisc.position.y = floorH - v.y + 0.08;
      const shScale = Math.max(0.35, 1 - alt * 0.014);
      v.rig.shadowDisc.scale.set(shScale, shScale, 1);

      // Rotor downwash water droplet ring when hovering low over the Atlantic!
      if (inWater && alt < 18 && Math.random() < 0.72) {
        const a = Math.random() * Math.PI * 2;
        const rr = 1.8 + Math.random() * 4.5;
        this.spawnParticle(
          v.x + Math.cos(a) * rr,
          WATER_SURFACE_Y + 0.22,
          v.z + Math.sin(a) * rr,
          Math.cos(a) * 6.5,
          1.4 + Math.random() * 1.8,
          Math.sin(a) * 6.5,
          0xe6faff,
          0.32,
          0.62,
          4.2,
        );
        if (alt < 10) this.waterDroplets = Math.max(this.waterDroplets, 0.35);
      }

      v.rig.group.position.set(v.x, v.y, v.z);
      v.rig.group.rotation.y = v.yaw;
      this.playerX = v.x;
      this.playerY = v.y;
      this.playerZ = v.z;
      this.playerYaw = v.yaw;
      this.isSwimming = false;
      this.lastDriftRatio = 0;
      this.lastIsBoosting = false;
      if (!this.isPointerDragging && Math.abs(v.speed) > 1.8) {
        this.cameraYaw += wrapAngleDelta(v.yaw - this.cameraYaw) * Math.min(1, dt * 3.0);
      }
      return;
    }

    // Steering + decayed angular yaw recoil from off-center bumps
    const speedFactor = Math.min(1, Math.abs(v.speed) / (isWatercraft ? 4.2 : 6.5));
    const dirSign = v.speed >= -0.1 ? 1 : -1;
    const driftBonus = handbrake ? 1.52 : 1;
    v.steerAngle = THREE.MathUtils.damp(v.steerAngle, steerInput * 0.48, 11, dt);
    v.yawVel *= Math.exp(-6.2 * dt);
    v.yaw += (steerInput * spec.turnRate * driftBonus * speedFactor * dirSign + v.yawVel) * dt;

    // Aerodynamic downforce + surface grip curve blending (juicy drifting & crisp carving!)
    const targetVx = Math.sin(v.yaw) * v.speed;
    const targetVz = Math.cos(v.yaw) * v.speed;
    const surfaceGripMult = onSand && !isAmphibious && !isWatercraft ? 0.72 : 1;
    const aeroBonus = computeAerodynamicGripBonus(v.speed, spec.maxSpeed, spec.downforce ?? 0);
    const grip = ((handbrake ? 2.05 : spec.grip) + aeroBonus) * surfaceGripMult;
    v.vx += (targetVx - v.vx) * Math.min(1, grip * dt);
    v.vz += (targetVz - v.vz) * Math.min(1, grip * dt);

    // Dynamic sub-stepping so fast vehicles never tunnel through buildings, poles, or other cars
    const substeps = Math.max(1, Math.min(4, Math.ceil((Math.abs(v.speed) * dt) / 0.85)));
    const subDt = dt / substeps;
    const halfW = spec.width * 0.5;
    const halfL = spec.length * 0.5;
    const bumperOffset = Math.max(0, halfL - halfW * 0.72);
    const bumperRadius = halfW * 0.96;
    const carRadius = spec.width * 0.62;
    let hardStaticHit = false;

    for (let step = 0; step < substeps; step++) {
      v.x += v.vx * subDt;
      v.z += v.vz * subDt;

      // Multi-circle bumper collision against buildings, containers, lighthouses & all solid static props
      const fwdX = Math.sin(v.yaw);
      const fwdZ = Math.cos(v.yaw);
      const rightX = Math.cos(v.yaw);
      const rightZ = -Math.sin(v.yaw);
      const sampleOffsets =
        spec.length > 5.8
          ? [-bumperOffset, -bumperOffset * 0.5, 0, bumperOffset * 0.5, bumperOffset]
          : bumperOffset > 0.25
            ? [-bumperOffset, 0, bumperOffset]
            : [0];

      for (const off of sampleOffsets) {
        const sx = v.x + fwdX * off;
        const sz = v.z + fwdZ * off;
        const staticHit = this.resolveSolidStatic(sx, sz, bumperRadius);
        if (staticHit.hit) {
          const pushX = staticHit.x - sx;
          const pushZ = staticHit.z - sz;
          v.x += pushX;
          v.z += pushZ;
          const vDotN = v.vx * staticHit.nx + v.vz * staticHit.nz;
          if (vDotN < 0) {
            const impact = Math.abs(vDotN);
            // Tangential wall slide with physical elastic bump bounce
            const bounce = impact > 8 ? 1.42 : 1.24;
            v.vx -= bounce * vDotN * staticHit.nx;
            v.vz -= bounce * vDotN * staticHit.nz;
            v.vx *= 0.82;
            v.vz *= 0.82;
            v.speed = v.vx * fwdX + v.vz * fwdZ;

            // Realistic off-center angular spin, bumper pitch dive, roll jolt & suspension bump!
            const lx = (staticHit.x - v.x) * rightX + (staticHit.z - v.z) * rightZ;
            const lz = (staticHit.x - v.x) * fwdX + (staticHit.z - v.z) * fwdZ;
            const lnx = staticHit.nx * rightX + staticHit.nz * rightZ;
            const lnz = staticHit.nx * fwdX + staticHit.nz * fwdZ;
            const recoil = computeImpactSpinAndTilt(lx, lz, lnx, lnz, impact, spec.mass);
            v.yawVel += recoil.yawImpulse;
            v.pitchVel += recoil.pitchImpulse;
            v.rollVel += recoil.rollImpulse;
            v.suspVel += recoil.suspImpulse;

            if (!hardStaticHit && impact > 2.6) {
              hardStaticHit = true;
              const intensity = Math.min(1.4, impact / 14);
              if (staticHit.kind === 'metal') this.sound.playMetalHit();
              this.sound.playCrash(intensity);
              this.shakeTrauma = Math.min(1, this.shakeTrauma + Math.min(0.88, impact * 0.044));
              this.impactFlash = Math.min(1, this.impactFlash + Math.min(0.95, impact * 0.055));
              // Directional physical camera bump away from impact normal!
              const bumpMag = Math.min(1.35, impact * 0.068);
              this.cameraBumpX += staticHit.nx * bumpMag;
              this.cameraBumpZ += staticHit.nz * bumpMag;
              this.cameraBumpY += Math.min(0.75, impact * 0.032);
              if (impact > 9.5) this.hitstopTimer = Math.min(0.048, impact * 0.0022);
              this.recordVehicleCrash(v, impact);
              applyVehicleDent(
                v.rig,
                lx,
                0.82,
                lz,
                lnx,
                -0.06,
                lnz,
                impact,
                v.health / Math.max(1, v.maxHealth),
                this.textures,
              );
              this.spawnBurst(staticHit.x, v.y + 0.85, staticHit.z, staticHit.kind === 'wood' ? 0xd9a066 : 0xffd166, 16, 8.2, 13);
              this.spawnBurst(staticHit.x, v.y + 0.95, staticHit.z, 0xffffff, 6, 9.5, 14);
              if (impact > 7.2) {
                if (shatterVehicleGlass(v.rig)) {
                  this.spawnGlassShards(staticHit.x, v.y + 1.15, staticHit.z, 14);
                }
                this.shatterStorefrontAt(staticHit.x, staticHit.z, 3.8);
              }
            }
          }
        }
      }

      // World bounds
      const clamped = clampToWorld(v.x, v.z, 3.2);
      v.x = clamped.x;
      v.z = clamped.z;

      // Exact multi-circle vs OBB vehicle-to-vehicle solid collision with mass-weighted impulse + spin recoil
      for (const other of this.vehicles) {
        if (other === v) continue;
        const otherSpec = VEHICLE_SPECS[other.kind];
        const broad = (spec.length + otherSpec.length) * 0.65;
        if (Math.abs(v.x - other.x) > broad || Math.abs(v.z - other.z) > broad) continue;

        const oFwdX = Math.sin(other.yaw);
        const oFwdZ = Math.cos(other.yaw);
        const oHalfW = otherSpec.width * 0.51;
        const oHalfL = otherSpec.length * 0.51;
        const oBumperOffset = Math.max(0, oHalfL - oHalfW * 0.72);
        const oBumperRadius = oHalfW * 0.94;
        const oSampleOffsets = oBumperOffset > 0.25 ? [-oBumperOffset, 0, oBumperOffset] : [0];

        let maxDepth = 0;
        let nx = 0;
        let nz = 0;
        let contactX = (v.x + other.x) * 0.5;
        let contactZ = (v.z + other.z) * 0.5;

        for (const off of sampleOffsets) {
          const sx = v.x + fwdX * off;
          const sz = v.z + fwdZ * off;
          const res = resolveCircleOBB(sx, sz, bumperRadius, other.x, other.z, oHalfW, oHalfL, other.yaw);
          if (res.hit && res.depth > maxDepth) {
            maxDepth = res.depth;
            nx = res.nx;
            nz = res.nz;
            contactX = sx - nx * bumperRadius;
            contactZ = sz - nz * bumperRadius;
          }
        }
        for (const off of oSampleOffsets) {
          const ox = other.x + oFwdX * off;
          const oz = other.z + oFwdZ * off;
          const res = resolveCircleOBB(ox, oz, oBumperRadius, v.x, v.z, halfW * 1.02, halfL * 1.02, v.yaw);
          if (res.hit && res.depth > maxDepth) {
            maxDepth = res.depth;
            nx = -res.nx;
            nz = -res.nz;
            contactX = ox + nx * oBumperRadius;
            contactZ = oz + nz * oBumperRadius;
          }
        }

        if (maxDepth > 0) {
          const invA = 1 / Math.max(0.2, spec.mass);
          const invB = 1 / Math.max(0.2, otherSpec.mass);
          const invSum = invA + invB;
          const shareA = other.parked ? 0.55 : invA / invSum;
          const shareB = 1 - shareA;

          v.x += nx * maxDepth * shareA;
          v.z += nz * maxDepth * shareA;
          other.x -= nx * maxDepth * shareB;
          other.z -= nz * maxDepth * shareB;

          const oVx = other.parked ? other.vx : Math.sin(other.yaw) * other.speed;
          const oVz = other.parked ? other.vz : Math.cos(other.yaw) * other.speed;
          const rvx = v.vx - oVx;
          const rvz = v.vz - oVz;
          const velAlongNormal = rvx * nx + rvz * nz;

          let impactSpeed = 0;
          let lx = 0;
          let lz = 0;
          let lnx = 0;
          let lnz = 0;
          let olx = 0;
          let olz = 0;
          let olnx = 0;
          let olnz = 0;
          if (velAlongNormal < 0) {
            const restitution = 0.44;
            const j = (-(1 + restitution) * velAlongNormal) / invSum;
            const tx = -nz;
            const tz = nx;
            const vt = rvx * tx + rvz * tz;
            const jt = (-vt * 0.16) / invSum;

            v.vx += (j * nx + jt * tx) * invA;
            v.vz += (j * nz + jt * tz) * invA;
            other.vx = oVx - (j * nx + jt * tx) * invB;
            other.vz = oVz - (j * nz + jt * tz) * invB;

            v.speed = v.vx * fwdX + v.vz * fwdZ;
            if (!other.parked) {
              other.speed = other.vx * oFwdX + other.vz * oFwdZ;
            }
            impactSpeed = Math.abs(velAlongNormal);

            // Real spin/pitch/roll recoil on BOTH vehicles!
            lx = (contactX - v.x) * rightX + (contactZ - v.z) * rightZ;
            lz = (contactX - v.x) * fwdX + (contactZ - v.z) * fwdZ;
            lnx = nx * rightX + nz * rightZ;
            lnz = nx * fwdX + nz * fwdZ;
            const rA = computeImpactSpinAndTilt(lx, lz, lnx, lnz, impactSpeed, spec.mass);
            v.yawVel += rA.yawImpulse;
            v.pitchVel += rA.pitchImpulse;
            v.rollVel += rA.rollImpulse;
            v.suspVel += rA.suspImpulse;

            const oRightX = Math.cos(other.yaw);
            const oRightZ = -Math.sin(other.yaw);
            olx = (contactX - other.x) * oRightX + (contactZ - other.z) * oRightZ;
            olz = (contactX - other.x) * oFwdX + (contactZ - other.z) * oFwdZ;
            olnx = -nx * oRightX - nz * oRightZ;
            olnz = -nx * oFwdX - nz * oFwdZ;
            const rB = computeImpactSpinAndTilt(olx, olz, olnx, olnz, impactSpeed, otherSpec.mass);
            other.yawVel += rB.yawImpulse * 0.8;
            other.pitchVel += rB.pitchImpulse;
            other.rollVel += rB.rollImpulse;
            other.suspVel += rB.suspImpulse;
          }

          const otherWall = this.resolveSolidStatic(other.x, other.z, oHalfW * 0.96);
          if (otherWall.hit) {
            other.x = otherWall.x;
            other.z = otherWall.z;
            other.vx *= 0.25;
            other.vz *= 0.25;
          }

          if (impactSpeed > 2.4) {
            const intensity = Math.min(1.4, impactSpeed / 13);
            this.sound.playCrash(intensity);
            this.shakeTrauma = Math.min(1, this.shakeTrauma + Math.min(0.84, impactSpeed * 0.042));
            this.impactFlash = Math.min(1, this.impactFlash + Math.min(0.85, impactSpeed * 0.05));
            const bMag = Math.min(1.2, impactSpeed * 0.06);
            this.cameraBumpX += nx * bMag;
            this.cameraBumpZ += nz * bMag;
            this.cameraBumpY += Math.min(0.6, impactSpeed * 0.025);
            if (impactSpeed > 9) this.hitstopTimer = 0.038;
            this.recordVehicleCrash(v, impactSpeed);
            this.recordVehicleCrash(other, impactSpeed);
            applyVehicleDent(
              v.rig,
              lx,
              0.82,
              lz,
              lnx,
              -0.06,
              lnz,
              impactSpeed,
              v.health / Math.max(1, v.maxHealth),
              this.textures,
            );
            applyVehicleDent(
              other.rig,
              olx,
              0.82,
              olz,
              olnx,
              -0.06,
              olnz,
              impactSpeed,
              other.health / Math.max(1, other.maxHealth),
              this.textures,
            );
            this.spawnBurst(contactX, v.y + 0.85, contactZ, 0xfcd34d, 15, 7.5, 12);
            this.spawnBurst(contactX, v.y + 0.95, contactZ, 0xffffff, 5, 9.0, 14);
            if (impactSpeed > 7.5) {
              if (shatterVehicleGlass(v.rig)) {
                this.spawnGlassShards(v.x, v.y + 1.15, v.z, 12);
              }
              if (shatterVehicleGlass(other.rig)) {
                this.spawnGlassShards(other.x, other.y + 1.15, other.z, 12);
              }
            }
            if (other.isPolice) this.addHeat(0.95);
          }
        }
      }

      // Pass 2: final static wall resolve AFTER vehicle-to-vehicle impulse so cars cannot push each other into buildings!
      for (const off of sampleOffsets) {
        const sx = v.x + fwdX * off;
        const sz = v.z + fwdZ * off;
        const postHit = this.resolveSolidStatic(sx, sz, bumperRadius);
        if (postHit.hit) {
          v.x += postHit.x - sx;
          v.z += postHit.z - sz;
        }
      }
    }

    // Water / Swimming vehicle physics (Boats, Jet Skis, Yachts & Amphibious Hydro Buggy!)
    const waveBob =
      Math.sin(v.x * 0.14 + this.simTime * 1.45 + v.z * 0.05) * 0.16 +
      Math.cos(v.z * 0.11 - this.simTime * 1.1 + v.x * 0.08) * 0.11;

    if (isWatercraft && !inWater) {
      // Softly beach watercraft if pushed onto sand/shore
      v.speed *= Math.exp(-3.6 * dt);
      v.vx *= Math.exp(-3.6 * dt);
      v.vz *= Math.exp(-3.6 * dt);
    } else if (!isWatercraft && !isAmphibious && inWater) {
      // Regular cars bog down heavily & splash in ocean water
      v.speed *= Math.exp(-4.8 * dt);
      v.vx *= Math.exp(-4.4 * dt);
      v.vz *= Math.exp(-4.4 * dt);
      if (Math.abs(v.speed) > 2 && Math.random() < 0.35) {
        this.spawnParticle(v.x, -0.1, v.z, (Math.random() - 0.5) * 4, 2.8, (Math.random() - 0.5) * 4, 0xc7f9ff, 0.28, 0.52, 8);
      }
    }

    // Ultra-realistic bow spray, roostertail droplets & sparkling mist trail on water!
    if ((isWatercraft || isAmphibious) && inWater && Math.abs(v.speed) > 1.8) {
      const spd = Math.abs(v.speed);
      const fwdX = Math.sin(v.yaw);
      const fwdZ = Math.cos(v.yaw);
      const rightX = Math.cos(v.yaw);
      const rightZ = -Math.sin(v.yaw);
      const surfY = WATER_SURFACE_Y + waveBob + 0.16;

      // Stern roostertail droplet jet
      const rx = -fwdX * (spec.length * 0.48);
      const rz = -fwdZ * (spec.length * 0.48);
      this.spawnParticle(
        v.x + rx + (Math.random() - 0.5) * spec.width * 0.6,
        surfY,
        v.z + rz + (Math.random() - 0.5) * spec.width * 0.6,
        -fwdX * (2.5 + spd * 0.18) + (Math.random() - 0.5) * 3.0,
        1.6 + Math.min(3.8, spd * 0.16),
        -fwdZ * (2.5 + spd * 0.18) + (Math.random() - 0.5) * 3.0,
        Math.random() < 0.55 ? 0xffffff : 0xcff8ff,
        0.22 + Math.min(0.28, spd * 0.008),
        0.58,
        7.4,
      );

      // Dual angled bow spray arcs bursting off both sides of the hull
      if (spd > 6) {
        const bx = fwdX * (spec.length * 0.36);
        const bz = fwdZ * (spec.length * 0.36);
        for (const side of [-1, 1]) {
          this.spawnParticle(
            v.x + bx + rightX * side * (spec.width * 0.48),
            surfY + 0.08,
            v.z + bz + rightZ * side * (spec.width * 0.48),
            rightX * side * (3.2 + spd * 0.12) + (Math.random() - 0.5) * 1.4,
            1.4 + Math.random() * 1.8,
            rightZ * side * (3.2 + spd * 0.12) + (Math.random() - 0.5) * 1.4,
            Math.random() < 0.45 ? 0xe0f8ff : 0xffffff,
            0.16 + Math.random() * 0.16,
            0.48,
            8.2,
          );
        }
        // Subtle lens water droplets when planing fast across the ocean
        this.waterDroplets = Math.max(this.waterDroplets, Math.min(0.82, spd / 34));
      }
    }

    // Stunt Ramp vertical lift check (or ocean buoyancy surface for watercraft/amphibious!)
    let rampFloor = (isWatercraft || isAmphibious) && inWater ? WATER_SURFACE_Y + waveBob : groundHeightAt(v.x, v.z);
    if (!isWatercraft) {
      const rampRes = this.resolveSolidRamps(v.x, v.y, v.z, spec.width * 0.52);
      if (rampRes.hit) {
        const vn = v.vx * rampRes.nx + v.vz * rampRes.nz;
        v.x = rampRes.x;
        v.z = rampRes.z;
        if (vn < 0) {
          const impact = Math.abs(vn);
          v.vx -= vn * rampRes.nx * 1.32;
          v.vz -= vn * rampRes.nz * 1.32;
          v.speed *= 0.45;
          if (impact > 4.2) {
            this.sound.playCrash(Math.min(1.2, impact / 14));
            this.shakeTrauma = Math.min(1, this.shakeTrauma + Math.min(0.65, impact * 0.04));
            v.health = Math.max(0, v.health - impact * 0.85);
            v.suspVel -= Math.min(3.5, impact * 0.2);
          }
        }
      }
      if (rampRes.onRamp && rampRes.rampY > rampFloor) {
        rampFloor = rampRes.rampY;
        if (rampRes.progress > 0.82 && v.speed > 14 && v.vy < 4) {
          v.vy = Math.min(13.5, Math.abs(v.speed) * 0.38);
          v.airStartX = v.x;
          v.airStartZ = v.z;
        }
      }
    }

    if (v.y > rampFloor + 0.08 || v.vy > 0.1) {
      v.airTime += dt;
      v.vy -= 21 * dt;
      v.y += v.vy * dt;
      if (v.y <= rampFloor) {
        v.y = rampFloor;
        if (v.airTime > 0.75) {
          const dist = Math.hypot(v.x - v.airStartX, v.z - v.airStartZ);
          const bonus = calculateStuntBonus(v.airTime, dist);
          if (bonus > 0) {
            this.stats.stuntBonusTotal += bonus;
            this.addCash(bonus, `Stunt Jump (${Math.round(dist)}m)`);
            this.sound.playMissionComplete();
            this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.3);
          }
        }
        v.suspVel -= Math.min(4.6, Math.abs(v.vy) * 0.32);
        if (Math.abs(v.vy) > 5.5) this.sound.playLand();
        v.airTime = 0;
        v.vy = 0;
      }
    } else {
      v.y = rampFloor;
      v.vy = 0;
      v.airTime = 0;
    }

    // Curb hop jolt when driving between asphalt roads and sidewalks!
    const onRoadNow = NS_ROADS_X.some((rx) => Math.abs(v.x - rx) < ROAD_WIDTH * 0.5) || EW_ROADS_Z.some((rz) => Math.abs(v.z - rz) < ROAD_WIDTH * 0.5);
    if (!inWater && !isWatercraft && v.wasOnRoad !== undefined && v.wasOnRoad !== onRoadNow && Math.abs(v.speed) > 4) {
      v.suspVel += Math.min(1.6, Math.abs(v.speed) * 0.08);
      v.pitchVel += v.wasOnRoad ? -0.45 : 0.35;
    }
    v.wasOnRoad = onRoadNow;

    // Tire drift smoke, skid marks, boost flame particles & live drift/boost audio metrics
    const slipSpeed = Math.hypot(v.vx - Math.sin(v.yaw) * v.speed, v.vz - Math.cos(v.yaw) * v.speed);
    const drifting = !inWater && !isWatercraft && ((handbrake && Math.abs(v.speed) > 4.5) || slipSpeed > 4.8);
    this.lastDriftRatio = v.y <= rampFloor + 0.12 && drifting ? Math.min(1, Math.max(0.25, slipSpeed / 12)) : 0;
    this.lastIsBoosting = boost && Math.abs(v.speed) > 5;

    if (drifting && v.y <= rampFloor + 0.12 && this.skidMeshes.length > 0) {
      const rx = -Math.sin(v.yaw) * (spec.length * 0.32);
      const rz = -Math.cos(v.yaw) * (spec.length * 0.32);
      for (const side of [-1, 1]) {
        const sx = v.x + rx + Math.cos(v.yaw) * side * (spec.width * 0.36);
        const sz = v.z + rz - Math.sin(v.yaw) * side * (spec.width * 0.36);
        const skid = this.skidMeshes[this.skidCursor % this.skidMeshes.length];
        this.skidCursor++;
        skid.position.set(sx, rampFloor + 0.045, sz);
        skid.rotation.y = v.yaw;
        skid.visible = true;
      }
    }

    if ((drifting && Math.abs(v.speed) > 5) || (boost && Math.abs(v.speed) > 8 && !inWater)) {
      const rx = -Math.sin(v.yaw) * (spec.length * 0.42);
      const rz = -Math.cos(v.yaw) * (spec.length * 0.42);
      this.spawnParticle(
        v.x + rx + (Math.random() - 0.5) * 1.1,
        v.y + 0.22,
        v.z + rz + (Math.random() - 0.5) * 1.1,
        (Math.random() - 0.5) * 1.6,
        1.1,
        (Math.random() - 0.5) * 1.6,
        boost ? 0xffa94d : 0xe2e8f0,
        boost ? 0.22 : 0.36,
        0.52,
        -0.4,
      );
    }

    // Damped spring-mass suspension physics (acceleration pitch, cornering roll, rough sand washboard & boat wave pitch!)
    const accelReal = (v.speed - v.lastSpeed) / Math.max(0.008, dt);
    v.lastSpeed = v.speed;
    const sandBump = onSand && !inWater && !isWatercraft ? Math.sin(v.x * 1.2 + v.z * 0.9) * Math.min(0.06, Math.abs(v.speed) * 0.003) : 0;
    const roadRipple = v.y <= rampFloor + 0.08 ? Math.sin(v.x * 0.65 + v.z * 0.45) * Math.min(0.025, Math.abs(v.speed) * 0.0012) + sandBump : 0;
    const targetPitch = (isWatercraft || isAmphibious) && inWater
      ? Math.max(-0.14, Math.min(0.14, -Math.abs(v.speed) * 0.0032 + Math.cos(this.simTime * 1.6 + v.x * 0.1) * 0.04))
      : Math.max(-0.1, Math.min(0.1, -accelReal * 0.0024));
    const targetRoll = (isWatercraft ? 0.2 : 0.12) * steerInput * Math.min(1, Math.abs(v.speed) / 14);

    const susp = stepSuspensionSpring(v.suspOffset, v.suspVel, roadRipple, 95, 10.5, dt);
    v.suspOffset = Math.max(-0.24, Math.min(0.24, susp.pos));
    v.suspVel = susp.vel;

    const pitch = stepSuspensionSpring(v.pitchOffset, v.pitchVel, targetPitch, 74, 8.8, dt);
    v.pitchOffset = Math.max(-0.24, Math.min(0.24, pitch.pos));
    v.pitchVel = pitch.vel;

    const roll = stepSuspensionSpring(v.rollOffset, v.rollVel, targetRoll, 78, 9.2, dt);
    v.rollOffset = Math.max(-0.28, Math.min(0.28, roll.pos));
    v.rollVel = roll.vel;

    v.wheelSpin += (v.speed / 0.38) * dt;
    v.rig.wheels.forEach((w) => {
      w.rotation.x = v.wheelSpin;
    });
    v.rig.frontSteerPivots.forEach((p) => {
      p.rotation.y = v.steerAngle;
    });
    v.rig.bodyTiltGroup.position.y = v.suspOffset;
    v.rig.bodyTiltGroup.rotation.z = v.rollOffset;
    v.rig.bodyTiltGroup.rotation.x = v.pitchOffset;
    v.rig.taillightMat.emissiveIntensity = throttle < -0.1 || handbrake ? 2.6 : 0.35;

    v.rig.group.position.set(v.x, v.y, v.z);
    v.rig.group.rotation.y = v.yaw;

    // Sync player coordinates & visibly seat body inside open-top vehicles (F1, Mistral, scooter, boats, helis)
    this.playerX = v.x;
    this.playerY = v.y;
    this.playerZ = v.z;
    this.playerYaw = v.yaw;
    this.isSwimming = false;
    this.syncPlayerSeatedInVehicle(v, dt);

    // Auto-align camera behind moving car unless player drags mouse
    if (!this.isPointerDragging && Math.abs(v.speed) > 1.8) {
      this.cameraYaw += wrapAngleDelta(v.yaw - this.cameraYaw) * Math.min(1, dt * 3.6);
    }

    // Vehicle bumping NPCs / Police
    for (const npc of this.npcs) {
      if (!npc.alive) continue;
      const dist = Math.hypot(npc.x - v.x, npc.z - v.z);
      if (dist < carRadius + 0.7 && Math.abs(v.speed) > 6.5) {
        this.damageNpc(npc, Math.abs(v.speed) * 4.5, Math.sin(v.yaw) * 8, Math.cos(v.yaw) * 8);
        this.addHeat(npc.role === 'civilian' ? 0.65 : 1.1);
        this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.25);
        this.sound.playCrash(Math.min(0.9, Math.abs(v.speed) / 22));
      }
    }
  }

  private updateLodCulling() {
    const px = this.playerX;
    const pz = this.playerZ;
    const vehCullSq = 135 * 135;
    const vehShadowSq = 38 * 38;
    const npcCullSq = 115 * 115;
    const palmCullSq = 175 * 175;

    for (const v of this.vehicles) {
      const dx = v.x - px;
      const dz = v.z - pz;
      const dSq = dx * dx + dz * dz;
      const keepVisible =
        v.isPolice && this.policeMode === 'none' && !v.exploded && !v.isPlayer
          ? false
          : v.isPlayer || (v.isPolice && this.wantedStars > 0) || dSq <= vehCullSq;
      v.rig.group.visible = keepVisible;
      if (keepVisible && !this.isSoftwareGl) {
        const wantShadow = v.isPlayer || dSq <= vehShadowSq;
        if (this.vehicleShadowState.get(v) !== wantShadow) {
          this.vehicleShadowState.set(v, wantShadow);
          v.rig.bodyTiltGroup.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = wantShadow;
            }
          });
        }
      }
    }

    for (const npc of this.npcs) {
      const dx = npc.x - px;
      const dz = npc.z - pz;
      const keepVisible = (npc.role !== 'civilian' && this.wantedStars > 0) || dx * dx + dz * dz <= npcCullSq;
      npc.rig.group.visible = keepVisible;
    }

    for (const palm of this.palmGroups) {
      const dx = palm.position.x - px;
      const dz = palm.position.z - pz;
      palm.visible = dx * dx + dz * dz <= palmCullSq;
    }
  }

  private stepTraffic(dt: number) {
    const farParkedSq = 180 * 180;
    const farTrafficSq = 190 * 190;
    for (const v of this.vehicles) {
      if (v.isPlayer) continue;
      if (v.exploded) {
        // Blasted vehicles — especially cop cars — remain permanently halted forever!
        v.vx = 0;
        v.vy = 0;
        v.vz = 0;
        v.speed = 0;
        v.yawVel = 0;
        v.isTraffic = false;
        v.parked = true;
        if (v.rig.seatedDriver) v.rig.seatedDriver.visible = false;
        if (v.rig.sirenRed) v.rig.sirenRed.emissiveIntensity = 0;
        if (v.rig.sirenBlue) v.rig.sirenBlue.emissiveIntensity = 0;
        continue;
      }
      if (v.isPolice && this.policeMode === 'none') {
        v.speed = 0;
        v.vx = 0;
        v.vz = 0;
        continue;
      }
      const pdx = this.playerX - v.x;
      const pdz = this.playerZ - v.z;
      const pDistSq = pdx * pdx + pdz * pdz;

      if (v.parked) {
        const moving = Math.abs(v.vx) > 0.05 || Math.abs(v.vz) > 0.05;
        const bouncing = Math.abs(v.suspOffset) > 0.002 || Math.abs(v.suspVel) > 0.002;
        if (!moving && !bouncing && pDistSq > farParkedSq && !VEHICLE_SPECS[v.kind].isAircraft) {
          continue;
        }
        // Coasting decay & suspension settle when a parked car is rammed or punched
        if (moving) {
          v.x += v.vx * dt;
          v.z += v.vz * dt;
          v.vx *= Math.exp(-5.4 * dt);
          v.vz *= Math.exp(-5.4 * dt);
          const sp = VEHICLE_SPECS[v.kind];
          const wHit = this.resolveSolidStatic(v.x, v.z, sp.width * 0.52);
          if (wHit.hit) {
            v.x = wHit.x;
            v.z = wHit.z;
            v.vx *= 0.2;
            v.vz *= 0.2;
          }
          const rHit = this.resolveSolidRamps(v.x, v.y, v.z, sp.width * 0.52);
          if (rHit.hit) {
            v.x = rHit.x;
            v.z = rHit.z;
            v.vx *= 0.2;
            v.vz *= 0.2;
          }
          const c = clampToWorld(v.x, v.z, 3.2);
          v.x = c.x;
          v.z = c.z;
        } else {
          v.vx = 0;
          v.vz = 0;
        }
        if (bouncing) {
          const susp = stepSuspensionSpring(v.suspOffset, v.suspVel, 0, 90, 10, dt);
          v.suspOffset = Math.max(-0.18, Math.min(0.18, susp.pos));
          v.suspVel = susp.vel;
          v.rig.bodyTiltGroup.position.y = v.suspOffset;
        }
        const parkedRamp = this.resolveSolidRamps(v.x, v.y, v.z, VEHICLE_SPECS[v.kind].width * 0.5);
        v.y = parkedRamp.onRamp ? Math.max(groundHeightAt(v.x, v.z), parkedRamp.rampY) : groundHeightAt(v.x, v.z);
        if (VEHICLE_SPECS[v.kind].isAircraft) {
          const floorH = Math.max(WATER_SURFACE_Y + 0.55, this.rooftopHeightUnder(v.x, v.y, v.z));
          if (v.y > floorH + 0.08 || (v.autoLandTimer ?? 0) > 0) {
            const step = stepAutoLandAltitude(v.y, floorH, v.vy, v.autoLandTimer ?? 0, dt);
            const dyHeli = step.y - v.y;
            v.y = step.y;
            v.vy = step.vy;
            v.autoLandTimer = step.hoverDelayTimer;
            v.rotorRpm = 0.85;
            if (v.rig.mainRotor) v.rig.mainRotor.rotation.y += dt * 22;
            if (v.rig.tailRotor) v.rig.tailRotor.rotation.x += dt * 28;
            if (this.standingOnHeli === v) {
              this.playerY += dyHeli;
            }
            if (step.landed) {
              v.autoLandTimer = 0;
              if (this.standingOnHeli === v) {
                this.standingOnHeli = null;
              }
            }
          } else if (v.rig.group.visible) {
            if (v.rig.mainRotor) v.rig.mainRotor.rotation.y += dt * 1.4;
            if (v.rig.tailRotor) v.rig.tailRotor.rotation.x += dt * 2.2;
          }
          v.rig.shadowDisc.position.y = floorH - v.y + 0.05;
          const shScale = Math.max(0.35, 1 - Math.max(0, v.y - floorH) * 0.014);
          v.rig.shadowDisc.scale.set(shScale, shScale, 1);
        }
        if (v.rig.driverDoorPivot) {
          v.doorAngle = THREE.MathUtils.damp(v.doorAngle ?? 0, v.doorTarget ?? 0, 12, dt);
          v.rig.driverDoorPivot.rotation.y = v.doorAngle;
        }
        if (v.rig.seatedDriver) v.rig.seatedDriver.visible = false;
        v.rig.group.position.set(v.x, v.y, v.z);
        v.rig.group.rotation.y = v.yaw;
        continue;
      }

      const spec = VEHICLE_SPECS[v.kind];
      if (v.isPolice && this.wantedStars > 0) {
        // Police Interceptor: chase & ram player!
        const dx = this.playerX - v.x;
        const dz = this.playerZ - v.z;
        const dist = Math.hypot(dx, dz);
        const targetYaw = Math.atan2(dx, dz);
        const delta = wrapAngleDelta(targetYaw - v.yaw);
        v.yaw += Math.sign(delta) * Math.min(Math.abs(delta), 2.1 * dt);
        const desiredSpeed = dist > 9 ? 16 + this.wantedStars * 1.6 : 11;
        v.speed += (desiredSpeed - v.speed) * Math.min(1, 2.5 * dt);
        v.x += Math.sin(v.yaw) * v.speed * dt;
        v.z += Math.cos(v.yaw) * v.speed * dt;

        // Solid push-out against buildings, static props & ramps
        const sHit = this.resolveSolidStatic(v.x, v.z, spec.width * 0.62);
        if (sHit.hit) {
          v.x = sHit.x;
          v.z = sHit.z;
          v.yaw += 0.9 * dt;
        }
        const rHit = this.resolveSolidRamps(v.x, v.y, v.z, spec.width * 0.6);
        if (rHit.hit) {
          v.x = rHit.x;
          v.z = rHit.z;
          v.speed *= 0.65;
          v.yaw += 1.25 * dt;
        }
        // Solid push-out against other vehicles (non-player)
        const vHit = this.resolveCircleAgainstVehicles(v.x, v.z, spec.width * 0.6, v);
        if (vHit.hit && vHit.vehicle && !vHit.vehicle.isPlayer) {
          v.x = vHit.x;
          v.z = vHit.z;
          v.speed *= 0.65;
        }
        // Ram damage against player on foot
        if (!this.activeVehicle && dist < 2.2 && this.defeatBeatTimer <= 0) {
          this.damagePlayer(10);
          v.speed *= 0.3;
        }
      } else if (v.isTraffic) {
        // Fast path for distant traffic: advance smoothly along lane and skip O(N^2) checks
        if (pDistSq > farTrafficSq) {
          v.speed += (9.5 - v.speed) * Math.min(1, 2.0 * dt);
          if (v.trafficAxis === 'z') {
            v.z += v.trafficDir * v.speed * dt;
            if (v.z > 266) v.z = -266;
            if (v.z < -266) v.z = 266;
            v.yaw = v.trafficDir > 0 ? 0 : Math.PI;
          } else {
            v.x += v.trafficDir * v.speed * dt;
            if (v.x > 30) v.x = -262;
            if (v.x < -262) v.x = 30;
            v.yaw = v.trafficDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
          }
          v.rig.group.position.set(v.x, groundHeightAt(v.x, v.z), v.z);
          v.rig.group.rotation.y = v.yaw;
          continue;
        }

        // Cruise along road lanes and brake cleanly behind player OR other cars
        const fwdX = Math.sin(v.yaw);
        const fwdZ = Math.cos(v.yaw);
        const distToPlayer = Math.sqrt(pDistSq);
        let blocked = distToPlayer < 10.5 && Math.abs(wrapAngleDelta(Math.atan2(pdx, pdz) - v.yaw)) < 0.7;
        if (!blocked) {
          for (const o of this.vehicles) {
            if (o === v) continue;
            const dx = o.x - v.x;
            const dz = o.z - v.z;
            const dSq = dx * dx + dz * dz;
            if (dSq < 112) {
              const d = Math.sqrt(dSq);
              if ((dx * fwdX + dz * fwdZ) / Math.max(0.1, d) > 0.78) {
                blocked = true;
                break;
              }
            }
          }
        }
        const targetSpeed = blocked ? 0 : 9.5;
        v.speed += (targetSpeed - v.speed) * Math.min(1, 3.6 * dt);

        if (v.trafficAxis === 'z') {
          v.z += v.trafficDir * v.speed * dt;
          if (v.z > 266) v.z = -266;
          if (v.z < -266) v.z = 266;
          v.yaw = v.trafficDir > 0 ? 0 : Math.PI;
        } else {
          v.x += v.trafficDir * v.speed * dt;
          if (v.x > 30) v.x = -262;
          if (v.x < -262) v.x = 30;
          v.yaw = v.trafficDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        }

        // Solid safeguard against static props, ramps & parked cars
        const sHit = this.resolveSolidStatic(v.x, v.z, spec.width * 0.56);
        if (sHit.hit) {
          v.x = sHit.x;
          v.z = sHit.z;
          v.speed *= 0.25;
        }
        const rHit = this.resolveSolidRamps(v.x, v.y, v.z, spec.width * 0.55);
        if (rHit.hit) {
          v.x = rHit.x;
          v.z = rHit.z;
          v.speed *= 0.25;
        }
      }

      const inW = isInWater(v.x, v.z);
      const tRamp = this.resolveSolidRamps(v.x, v.y, v.z, spec.width * 0.5);
      const baseY = (spec.isWatercraft || spec.isAmphibious) && inW
        ? WATER_SURFACE_Y + Math.sin(v.x * 0.14 + this.simTime * 1.45 + v.z * 0.05) * 0.15
        : groundHeightAt(v.x, v.z);
      v.y = tRamp.onRamp ? Math.max(baseY, tRamp.rampY) : baseY;
      if (v.rig.group.visible) {
        v.wheelSpin += (v.speed / 0.38) * dt;
        v.rig.wheels.forEach((w) => {
          w.rotation.x = v.wheelSpin;
        });
      }
      if (v.rig.seatedDriver) {
        v.rig.seatedDriver.visible = !v.exploded && !v.isPlayer && (v.isTraffic || v.isPolice || (v.autoLandTimer ?? 0) > 0);
      }
      if (v.rig.driverDoorPivot) {
        v.doorAngle = THREE.MathUtils.damp(v.doorAngle ?? 0, v.doorTarget ?? 0, 12, dt);
        v.rig.driverDoorPivot.rotation.y = v.doorAngle;
      }
      v.rig.group.position.set(v.x, v.y, v.z);
      v.rig.group.rotation.y = v.yaw;
    }
  }

  private stepCivilians(dt: number) {
    for (const npc of this.npcs) {
      if (npc.role !== 'civilian') continue;
      if (!npc.alive) {
        npc.koTimer += dt;
        if (npc.rig.group.visible) {
          npc.rig.group.rotation.z = THREE.MathUtils.damp(npc.rig.group.rotation.z, Math.PI * 0.48, 8, dt);
        }
        continue;
      }

      if (!npc.rig.group.visible) continue;

      const distToPlayer = Math.hypot(npc.x - this.playerX, npc.z - this.playerZ);
      if (npc.fleeing) {
        const away = Math.atan2(npc.x - this.playerX, npc.z - this.playerZ);
        npc.targetYaw = away;
        if (distToPlayer > 36) npc.fleeing = false;
      } else {
        npc.wanderTimer -= dt;
        if (npc.wanderTimer <= 0) {
          npc.wanderTimer = 3.5 + Math.random() * 4;
          npc.targetYaw = Math.random() * Math.PI * 2;
        }
      }

      npc.yaw += wrapAngleDelta(npc.targetYaw - npc.yaw) * Math.min(1, dt * 6);
      const spd = npc.fleeing ? 6.2 : 1.8;
      // Apply knockback momentum velocity with smooth ground friction
      npc.vx *= Math.exp(-7.2 * dt);
      npc.vz *= Math.exp(-7.2 * dt);
      npc.x += (Math.sin(npc.yaw) * spd + npc.vx) * dt;
      npc.z += (Math.cos(npc.yaw) * spd + npc.vz) * dt;

      const sHit = this.resolveSolidStatic(npc.x, npc.z, 0.52);
      if (sHit.hit) {
        npc.x = sHit.x;
        npc.z = sHit.z;
        npc.targetYaw += Math.PI * 0.8;
      }
      const vHit = this.resolveCircleAgainstVehicles(npc.x, npc.z, 0.52);
      if (vHit.hit) {
        npc.x = vHit.x;
        npc.z = vHit.z;
        npc.targetYaw += Math.PI * 0.65;
      }

      const rHit = this.resolveSolidRamps(npc.x, npc.y, npc.z, 0.52);
      if (rHit.hit) {
        npc.x = rHit.x;
        npc.z = rHit.z;
        npc.targetYaw += Math.PI * 0.78;
      }
      const c = clampToWorld(npc.x, npc.z, 4);
      npc.x = c.x;
      npc.z = c.z;
      const gY = groundHeightAt(npc.x, npc.z);
      if (gY < -0.25) {
        // Keep civilians out of deep ocean water
        npc.x -= Math.sin(npc.yaw) * Math.max(0.4, spd * dt * 2);
        npc.z -= Math.cos(npc.yaw) * Math.max(0.4, spd * dt * 2);
        npc.targetYaw = Math.atan2(-10 - npc.x, -npc.z);
      }
      const landY = Math.max(-0.2, groundHeightAt(npc.x, npc.z));
      npc.y = rHit.onRamp ? Math.max(landY, rHit.rampY) : landY;
      npc.gaitPhase += spd * dt * 2.1;
      const s = Math.sin(npc.gaitPhase) * Math.min(0.8, spd * 0.14);
      npc.rig.leftLeg.rotation.x = s;
      npc.rig.rightLeg.rotation.x = -s;
      npc.rig.leftArm.rotation.x = -s * 0.7;
      npc.rig.rightArm.rotation.x = s * 0.7;
      if (npc.rig.hairMesh) {
        const sway = computeHairSwayAngles(spd, 0, 0, this.simTime, npc.id * 0.73);
        npc.rig.hairMesh.rotation.x = sway.pitch;
        npc.rig.hairMesh.rotation.z = sway.roll;
      }
      this.updateNpcFlash(npc, dt);

      npc.rig.group.position.set(npc.x, npc.y, npc.z);
      npc.rig.group.rotation.y = npc.yaw;
    }
  }

  private stepPoliceAndWanted(dt: number) {
    if (this.policeMode === 'none') {
      this.wantedHeat = effectiveWantedHeat(this.wantedHeat, false);
      this.wantedStars = 0;
      this.evading = false;
      this.evasionTimer = 0;
      for (const npc of this.npcs) {
        if (npc.role !== 'civilian') {
          npc.rig.laserLine.visible = false;
          npc.hasToken = false;
        }
      }
      return;
    }
    let policeHasSight = false;
    let activeAttackers = 0;

    for (const n of this.npcs) {
      if (n.alive && n.role !== 'civilian' && n.hasToken) activeAttackers++;
    }

    for (const v of this.vehicles) {
      if (v.isPolice && this.wantedStars > 0) {
        if (Math.hypot(v.x - this.playerX, v.z - this.playerZ) < 22) policeHasSight = true;
      }
    }

    // Spawn slightly calmer police response by Wanted level
    if (this.wantedStars > 0) {
      this.policeSpawnTimer -= dt;
      const footCount = this.npcs.filter((n) => n.alive && n.role !== 'civilian').length;
      const policeCars = this.vehicles.filter((v) => v.isPolice && !v.isPlayer && !v.exploded).length;

      if (this.policeSpawnTimer <= 0) {
        this.policeSpawnTimer = Math.max(7.5, 13 - this.wantedStars * 1.1);
        if (footCount < Math.min(3, this.wantedStars)) {
          this.spawnPoliceUnit(this.wantedStars >= 4 ? 'swat' : 'officer');
        } else if (policeCars < Math.min(2, Math.ceil(this.wantedStars * 0.4))) {
          this.spawnPoliceUnit('interceptor');
        }
      }
    }

    // Step police NPCs (Officer Chaser + SWAT Ranged Telegrapher)
    for (const npc of this.npcs) {
      if (npc.role === 'civilian') continue;
      if (!npc.alive) {
        npc.rig.laserLine.visible = false;
        npc.rig.group.rotation.z = THREE.MathUtils.damp(npc.rig.group.rotation.z, Math.PI * 0.48, 8, dt);
        continue;
      }

      const dx = this.playerX - npc.x;
      const dz = this.playerZ - npc.z;
      const dist = Math.hypot(dx, dz);
      if (this.wantedStars > 0 && dist < 25) policeHasSight = true;

      if (this.wantedStars === 0) {
        npc.rig.laserLine.visible = false;
        npc.hasToken = false;
        continue;
      }

      const toPlayerYaw = Math.atan2(dx, dz);
      npc.yaw += wrapAngleDelta(toPlayerYaw - npc.yaw) * Math.min(1, dt * 8);
      npc.attackCooldown = Math.max(0, npc.attackCooldown - dt);

      // Apply knockback momentum velocity with smooth friction
      npc.vx *= Math.exp(-7.2 * dt);
      npc.vz *= Math.exp(-7.2 * dt);
      npc.x += npc.vx * dt;
      npc.z += npc.vz * dt;

      const preferredRange = npc.role === 'swat' ? 16 : 9;
      if (dist > preferredRange) {
        const spd = npc.role === 'swat' ? 4.4 : 5.4;
        npc.x += Math.sin(npc.yaw) * spd * dt;
        npc.z += Math.cos(npc.yaw) * spd * dt;
        npc.gaitPhase += spd * dt * 2.0;
        const s = Math.sin(npc.gaitPhase) * 0.65;
        npc.rig.leftLeg.rotation.x = s;
        npc.rig.rightLeg.rotation.x = -s;
        npc.rig.laserLine.visible = false;
        npc.attackWindup = 0;
      } else {
        npc.rig.leftLeg.rotation.x = 0;
        npc.rig.rightLeg.rotation.x = 0;
        // Ranged windup telegraph with attack token pool
        if (npc.attackCooldown <= 0) {
          if (!npc.hasToken && canAcquireAttackToken(activeAttackers, this.wantedStars)) {
            npc.hasToken = true;
            activeAttackers++;
          }
          if (npc.hasToken) {
            npc.attackWindup += dt;
            npc.rig.rightArm.rotation.x = -Math.PI * 0.48;
            npc.rig.laserLine.visible = true;
            const windupTarget = npc.role === 'swat' ? 0.52 : 0.68;
            if (npc.attackWindup >= windupTarget) {
              // Fire enemy burst
              this.spawnTracer(npc.x, npc.y + 1.25, npc.z, this.playerX, this.playerY + 1.0, this.playerZ, 0xff5a5a);
              this.sound.playShot(npc.role === 'swat');
              if (Math.random() < (npc.role === 'swat' ? 0.72 : 0.52)) {
                this.damagePlayer(npc.role === 'swat' ? 11 : 6);
              }
              npc.attackWindup = 0;
              npc.attackCooldown = npc.role === 'swat' ? 1.45 : 1.75;
              npc.rig.laserLine.visible = false;
              npc.hasToken = false;
            }
          }
        }
      }

      const sHit = this.resolveSolidStatic(npc.x, npc.z, 0.52);
      if (sHit.hit) {
        npc.x = sHit.x;
        npc.z = sHit.z;
      }
      const vHit = this.resolveCircleAgainstVehicles(npc.x, npc.z, 0.52);
      if (vHit.hit) {
        npc.x = vHit.x;
        npc.z = vHit.z;
      }
      const rHit = this.resolveSolidRamps(npc.x, npc.y, npc.z, 0.52);
      if (rHit.hit) {
        npc.x = rHit.x;
        npc.z = rHit.z;
      }
      const baseGY = groundHeightAt(npc.x, npc.z);
      npc.y = rHit.onRamp ? Math.max(baseGY, rHit.rampY) : baseGY;
      this.updateNpcFlash(npc, dt);
      npc.rig.group.position.set(npc.x, npc.y, npc.z);
      npc.rig.group.rotation.y = npc.yaw;
    }

    const res = stepWantedHeat(this.wantedHeat, this.evasionTimer, policeHasSight, dt);
    this.wantedHeat = res.heat;
    this.evasionTimer = res.evasionTimer;
    this.evading = res.evading;
    if (res.clearedStars > 0) {
      this.wantedStars = 0;
      const bonus = evasionBonusForStars(res.clearedStars);
      this.addCash(bonus, 'Escaped Police');
      this.sound.playMissionComplete();
    } else {
      this.wantedStars = res.stars;
    }
  }

  private updateNpcFlash(npc: NpcEntity, dt: number) {
    if (npc.hitFlash > 0) {
      npc.hitFlash -= dt;
      npc.rig.torsoMat.emissive.setHex(0xffffff);
      npc.rig.torsoMat.emissiveIntensity = Math.max(0, npc.hitFlash * 8);
    } else {
      npc.rig.torsoMat.emissiveIntensity = 0;
    }
  }

  private damagePlayer(amount: number) {
    if (this.defeatBeatTimer > 0) return;
    const heroScale = this.heroMode === 'hulk' ? 0.4 : this.heroMode === 'superman' ? 0.28 : 1.0;
    const res = applyDamageWithArmor(this.health, this.armor, amount * heroScale);
    this.health = res.health;
    this.armor = res.armor;
    this.damageFlash = 0.65;
    this.playerHitFlash = 0.14;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.28);

    if (res.defeated) {
      this.sound.playDefeat();
      this.defeatBeatTimer = 0.55;
      this.hitstopTimer = 0.08;
      this.spawnBurst(this.playerX, this.playerY + 1, this.playerZ, 0xff4d4d, 18, 5, 10);
      this.emitHud();
    }
  }

  private tryAttack() {
    if (this.fireCooldown > 0 || this.reloadTimer > 0 || this.activeVehicle) return;
    const spec = WEAPONS[this.weapon];
    if (this.weapon !== 'fists') {
      if (this.ammoByWeapon[this.weapon] <= 0) {
        this.startReload();
        return;
      }
      this.ammoByWeapon[this.weapon]--;
      this.muzzleTimer = 0.06;
      this.sound.playShot(this.weapon === 'smg');
      // Scare nearby civilians
      for (const n of this.npcs) {
        if (n.role === 'civilian' && Math.hypot(n.x - this.playerX, n.z - this.playerZ) < 26) {
          n.fleeing = true;
        }
      }
    } else {
      // Crisp 3-hit alternating punch combo (Left Jab / Right Cross / Uppercut)
      this.punchComboIndex = (this.punchComboIndex + 1) % 3;
      const isUppercut = this.punchComboIndex === 2;
      this.sound.playPunch(isUppercut);
      this.punchArmSide = this.punchComboIndex === 1 ? 'left' : 'right';
      this.punchAnimDuration = isUppercut ? 0.34 : 0.25;
      this.punchAnimTimer = this.punchAnimDuration;

      // Subtle forward lunge for kinetic punch feel
      this.playerVx += Math.sin(this.playerYaw) * (isUppercut ? 5.2 : 3.6);
      this.playerVz += Math.cos(this.playerYaw) * (isUppercut ? 5.2 : 3.6);

      // Soft auto-aim toward closest NPC within 3.8m
      let snapNpc: NpcEntity | null = null;
      let snapDist = 3.8;
      for (const n of this.npcs) {
        if (!n.alive) continue;
        const d = Math.hypot(n.x - this.playerX, n.z - this.playerZ);
        if (d < snapDist) {
          snapDist = d;
          snapNpc = n;
        }
      }
      if (snapNpc) {
        this.playerYaw = Math.atan2(snapNpc.x - this.playerX, snapNpc.z - this.playerZ);
      }

      // Fist air-whoosh puff
      const fx = this.playerX + Math.sin(this.playerYaw) * 0.95;
      const fz = this.playerZ + Math.cos(this.playerYaw) * 0.95;
      this.spawnBurst(fx, this.playerY + 1.25, fz, 0xfff3d6, 5, 2.8, 4);
    }

    this.fireCooldown = spec.cooldown;
    this.shakeTrauma = Math.min(1, this.shakeTrauma + spec.recoil);

    // Cone / ray hit against closest living NPC in front of player
    const dirX = Math.sin(this.playerYaw);
    const dirZ = Math.cos(this.playerYaw);
    let bestNpc: NpcEntity | null = null;
    let bestDist = this.weapon === 'fists' ? 3.5 : spec.range;

    for (const n of this.npcs) {
      if (!n.alive) continue;
      const dx = n.x - this.playerX;
      const dz = n.z - this.playerZ;
      const dist = Math.hypot(dx, dz);
      if (dist > bestDist) continue;
      const dot = (dx * dirX + dz * dirZ) / Math.max(0.001, dist);
      if (dot > (this.weapon === 'fists' ? 0.15 : 0.9)) {
        bestDist = dist;
        bestNpc = n;
      }
    }

    if (this.weapon !== 'fists') {
      const pellets = spec.pellets ?? 1;
      for (let p = 0; p < pellets; p++) {
        const spread = pellets > 1 ? (Math.random() - 0.5) * 0.28 : 0;
        const pYaw = this.playerYaw + spread;
        const pxDir = Math.sin(pYaw);
        const pzDir = Math.cos(pYaw);
        let hitNpc: NpcEntity | null = null;
        let hitDist = spec.range;
        for (const n of this.npcs) {
          if (!n.alive) continue;
          const dx = n.x - this.playerX;
          const dz = n.z - this.playerZ;
          const dist = Math.hypot(dx, dz);
          if (dist > hitDist) continue;
          const dot = (dx * pxDir + dz * pzDir) / Math.max(0.001, dist);
          if (dot > (pellets > 1 ? 0.85 : 0.9)) {
            hitDist = dist;
            hitNpc = n;
          }
        }
        const endX = hitNpc ? hitNpc.x : this.playerX + pxDir * spec.range;
        const endZ = hitNpc ? hitNpc.z : this.playerZ + pzDir * spec.range;
        this.spawnTracer(this.playerX + pxDir * 0.4, this.playerY + 1.28, this.playerZ + pzDir * 0.4, endX, this.playerY + 1.2, endZ, this.weapon === 'shotgun' ? 0xffb703 : 0xffe484);
        if (hitNpc && p > 0) {
          this.damageNpc(hitNpc, spec.damage, pxDir * 4.2, pzDir * 4.2);
        }
      }
    }

    if (bestNpc) {
      const comboDmg = this.weapon === 'fists' && this.punchComboIndex === 2 ? spec.damage * 1.55 : spec.damage;
      const knockMult = this.weapon === 'fists' ? (this.punchComboIndex === 2 ? 12 : 8.5) : 5;
      this.damageNpc(bestNpc, comboDmg, dirX * knockMult, dirZ * knockMult);
      this.addHeat(bestNpc.role === 'civilian' ? spec.crimeHeat * 0.7 : spec.crimeHeat);
      this.hitstopTimer = this.punchComboIndex === 2 ? 0.05 : 0.025;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.16);
    } else if (this.weapon === 'fists') {
      // Allow punching nearby cars for metallic thud, suspension rock, window shatter & spark feedback!
      for (const v of this.vehicles) {
        const sp = VEHICLE_SPECS[v.kind];
        if (Math.hypot(v.x - this.playerX, v.z - this.playerZ) < sp.length * 0.55 + 1.35) {
          this.sound.playMetalHit();
          v.suspVel -= 2.0;
          if (shatterVehicleGlass(v.rig)) {
            this.spawnGlassShards(v.x, v.y + 1.15, v.z, 12);
          }
          this.spawnBurst(this.playerX + dirX * 0.9, this.playerY + 1.0, this.playerZ + dirZ * 0.9, 0xfbbf24, 6, 4.2, 9);
          this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.14);
          if (v.isPolice) this.addHeat(0.5);
          break;
        }
      }
      this.shatterStorefrontAt(this.playerX + dirX * 1.4, this.playerZ + dirZ * 1.4, 2.2);
    }
    if (this.weapon !== 'fists') {
      for (const v of this.vehicles) {
        const dx = v.x - this.playerX;
        const dz = v.z - this.playerZ;
        const dist = Math.hypot(dx, dz);
        if (dist < spec.range) {
          const dot = (dx * dirX + dz * dirZ) / Math.max(0.01, dist);
          if (dot > 0.91 && shatterVehicleGlass(v.rig)) {
            this.spawnGlassShards(v.x, v.y + 1.15, v.z, 14);
          }
        }
      }
      this.shatterStorefrontAt(this.playerX + dirX * 14, this.playerZ + dirZ * 14, 5.5);
    }
  }

  private startReload() {
    if (this.weapon === 'fists' || this.reloadTimer > 0) return;
    if (this.ammoByWeapon[this.weapon] >= WEAPONS[this.weapon].ammoMax) return;
    this.reloadTimer = 1.05;
    this.pushToast('Reloading...', 'neutral');
  }

  private damageNpc(npc: NpcEntity, dmg: number, knockX: number, knockZ: number) {
    npc.health -= dmg;
    npc.hitFlash = 0.16;
    npc.vx += knockX;
    npc.vz += knockZ;
    if (npc.role === 'civilian') npc.fleeing = true;
    this.spawnBurst(npc.x, npc.y + 1.1, npc.z, 0xffd166, 8, 4.2, 10);

    if (npc.health <= 0 && npc.alive) {
      npc.alive = false;
      npc.rig.laserLine.visible = false;
      this.stats.takedowns++;
      this.hitstopTimer = 0.045;
      this.shakeTrauma = Math.min(1, this.shakeTrauma + 0.28);
      this.spawnCashDrop(npc.x, npc.z, npc.role === 'swat' ? 180 : npc.role === 'officer' ? 110 : 65);
      this.spawnBurst(npc.x, npc.y + 0.9, npc.z, 0xff6b57, 14, 5, 11);

      // Update live shooting mission kill counter!
      if (this.activeMission && this.missionTargetNpcIds.has(npc.id)) {
        this.missionTargetNpcIds.delete(npc.id);
        const killed = this.activeMission.totalSteps - this.missionTargetNpcIds.size;
        this.activeMission.step = killed;
        this.activeMission.objective = `Eliminate Targets: ${killed}/${this.activeMission.totalSteps}`;
        if (this.missionTargetNpcIds.size === 0) {
          this.stats.missionsCompleted++;
          this.addCash(this.activeMission.reward, `${this.activeMission.title} Cleared!`);
          this.sound.playMissionComplete();
          this.activeMission = null;
          this.missionBeacon.visible = false;
        } else {
          const nextId = this.missionTargetNpcIds.values().next().value;
          const nextNpc = this.npcs.find((n) => n.id === nextId && n.alive);
          if (nextNpc) {
            this.activeMission.targetX = nextNpc.x;
            this.activeMission.targetZ = nextNpc.z;
            this.updateBeaconVisual();
          }
          this.sound.playCash();
        }
      }
    }
  }

  private spawnCashDrop(x: number, z: number, value: number) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.22, 0.34),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      }),
    );
    const y = groundHeightAt(x, z) + 0.3;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.cashDrops.push({ x, y, z, value, mesh, bobPhase: Math.random() * 6 });
  }

  private spawnTracer(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, colorHex: number) {
    _v1.set(x1, y1, z1);
    _v2.set(x2, y2, z2);
    const len = _v1.distanceTo(_v2);
    const geo = new THREE.BoxGeometry(0.05, 0.05, len);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(_v1).lerp(_v2, 0.5);
    mesh.lookAt(_v2);
    this.scene.add(mesh);
    this.tracers.push({ mesh, life: 0.08 });
  }

  private stepTracers(dt: number) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      this.tracers[i].life -= dt;
      if (this.tracers[i].life <= 0) {
        this.scene.remove(this.tracers[i].mesh);
        this.tracers[i].mesh.geometry.dispose();
        (this.tracers[i].mesh.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }
  }

  private stepCollectiblesAndCash(dt: number) {
    // Dropped cash stacks with subtle magnetic pull
    for (let i = this.cashDrops.length - 1; i >= 0; i--) {
      const d = this.cashDrops[i];
      d.bobPhase += dt * 3;
      d.mesh.position.y = d.y + Math.sin(d.bobPhase) * 0.12;
      d.mesh.rotation.y += dt * 2.2;
      const dist = Math.hypot(d.x - this.playerX, d.z - this.playerZ);
      if (dist < 4.5) {
        d.x += (this.playerX - d.x) * Math.min(1, dt * 7);
        d.z += (this.playerZ - d.z) * Math.min(1, dt * 7);
        d.mesh.position.x = d.x;
        d.mesh.position.z = d.z;
      }
      if (dist < 1.6) {
        this.addCash(d.value, 'Cash Picked Up');
        this.scene.remove(d.mesh);
        this.cashDrops.splice(i, 1);
      }
    }

    // Golden Briefcases
    for (const [id, entry] of this.collectibleMeshes.entries()) {
      if (entry.collected) continue;
      const p = entry.mesh.position;
      if (Math.hypot(p.x - this.playerX, p.z - this.playerZ) < 2.8) {
        entry.collected = true;
        entry.mesh.visible = false;
        if (!this.save.collectiblesFound.includes(id)) {
          this.save.collectiblesFound.push(id);
        }
        this.addCash(entry.value, `Golden Briefcase (${this.save.collectiblesFound.length}/${COLLECTIBLES.length})`);
        this.sound.playMissionComplete();
        this.spawnBurst(p.x, p.y + 0.4, p.z, 0xf5b82e, 18, 5, 7);
      }
    }
  }

  private stepMission(dt: number) {
    if (!this.activeMission) return;
    if (this.activeMission.timeRemaining !== null) {
      this.activeMission.timeRemaining -= dt;
      if (this.activeMission.timeRemaining <= 0) {
        this.pushToast(`${this.activeMission.title} failed — time expired`, 'warn');
        this.activeMission = null;
        this.missionBeacon.visible = false;
        return;
      }
    }

    const kind = this.activeMission.kind;
    if (kind === 'heist' || kind === 'shootout' || kind === 'pier_sweep' || kind === 'neon_shootout') return;

    const dist = Math.hypot(this.activeMission.targetX - this.playerX, this.activeMission.targetZ - this.playerZ);
    const radius =
      kind === 'heli_tour' || kind === 'super_sky_run'
        ? 16
        : kind === 'boatrace' || kind === 'rescue' || kind === 'island' || kind === 'atoll_dash'
          ? 11.5
          : kind === 'race' || kind === 'coast_gp' || kind === 'airfield' || kind === 'grandtour' || kind === 'grand_circuit'
            ? 9.2
            : 5.2;
    if (dist < radius) {
      const stopMissions = kind === 'courier' || kind === 'island' || kind === 'harbor' || kind === 'rescue';
      if (stopMissions) {
        if (this.activeMission.step >= this.activeMission.totalSteps) {
          this.stats.missionsCompleted++;
          this.addCash(this.activeMission.reward, `${this.activeMission.title} Complete!`);
          this.sound.playMissionComplete();
          this.activeMission = null;
          this.missionBeacon.visible = false;
        } else {
          this.activeMission.step++;
          const next = this.courierStops[this.activeMission.step - 1];
          this.activeMission.targetX = next.x;
          this.activeMission.targetZ = next.z;
          this.activeMission.objective = next.label;
          this.addCash(175, 'Checkpoint Reached');
          this.updateBeaconVisual();
        }
      } else {
        const list =
          kind === 'airfield'
            ? AIRFIELD_CHECKPOINTS
            : kind === 'canyon'
              ? CANYON_CHECKPOINTS
              : kind === 'boatrace'
                ? BOAT_RACE_CHECKPOINTS
                : kind === 'grandtour'
                  ? GRAND_TOUR_CHECKPOINTS
                  : kind === 'coast_gp'
                    ? COAST_GP_CHECKPOINTS
                    : kind === 'atoll_dash'
                      ? ATOLL_DASH_CHECKPOINTS
                      : kind === 'heli_tour'
                        ? HELI_TOUR_CHECKPOINTS
                        : kind === 'grand_circuit'
                          ? GRAND_CIRCUIT_CHECKPOINTS
                          : kind === 'super_sky_run'
                            ? SUPER_SKY_RUN_CHECKPOINTS
                            : RACE_CHECKPOINTS;
        if (this.raceIndex >= list.length - 1) {
          this.stats.missionsCompleted++;
          this.addCash(this.activeMission.reward, `${this.activeMission.title} Won!`);
          this.sound.playMissionComplete();
          this.activeMission = null;
          this.missionBeacon.visible = false;
        } else {
          this.raceIndex++;
          const next = list[this.raceIndex];
          this.activeMission.step = this.raceIndex + 1;
          this.activeMission.targetX = next.x;
          this.activeMission.targetZ = next.z;
          this.activeMission.objective = `${kind === 'heli_tour' || kind === 'super_sky_run' ? 'Sky Ring' : 'Gate'} ${this.activeMission.step}/${list.length}`;
          this.sound.playCash();
          this.updateBeaconVisual();
        }
      }
    }
  }

  private handleEnterExitVehicle() {
    if (this.carEnterAnim) return;
    if (this.activeVehicle) {
      const v = this.activeVehicle;
      const spec = VEHICLE_SPECS[v.kind];
      v.isPlayer = false;
      v.parked = true;
      v.vx = 0;
      v.vz = 0;
      v.yawVel = 0;
      if (v.rig.staticHelmetGroup) v.rig.staticHelmetGroup.visible = true;
      this.playerRig.group.scale.setScalar(
        this.heroMode === 'hulk' ? 1.52 : this.heroMode === 'superman' ? 1.04 : 1.0,
      );

      // Helicopter mid-air exit: player stands on top deck while chopper hovers & then gently auto-lands!
      const floorH = Math.max(WATER_SURFACE_Y + 0.55, this.rooftopHeightUnder(v.x, v.y, v.z));
      if (spec.isAircraft && v.y > floorH + 1.4) {
        this.activeVehicle = null;
        this.standingOnHeli = v;
        v.autoLandTimer = 2.6;
        this.playerX = v.x;
        this.playerZ = v.z;
        this.playerY = v.y + 1.52;
        this.playerYaw = v.yaw;
        this.playerVx = 0;
        this.playerVz = 0;
        this.playerVy = 0;
        this.playerGrounded = true;
        this.playerRig.group.visible = true;
        this.touchAscend = false;
        this.touchDescend = false;
        this.sound.playDoorSlam();
        this.pushToast('On chopper deck — auto-landing in 2.6s!', 'mission');
        this.emitHud();
        return;
      }

      // Ground/water exit beside driver door
      const offset = spec.width * 0.5 + 0.92;
      const candidates = [
        [v.x + Math.cos(v.yaw) * offset, v.z - Math.sin(v.yaw) * offset],
        [v.x - Math.cos(v.yaw) * offset, v.z + Math.sin(v.yaw) * offset],
        [v.x - Math.sin(v.yaw) * (spec.length * 0.5 + 1.0), v.z - Math.cos(v.yaw) * (spec.length * 0.5 + 1.0)],
      ];
      let ex = candidates[0][0];
      let ez = candidates[0][1];
      for (const [cx, cz] of candidates) {
        const sHit = this.resolveSolidStatic(cx, cz, 0.55);
        const vHit = this.resolveCircleAgainstVehicles(cx, cz, 0.55);
        if (!sHit.hit && !vHit.hit) {
          ex = cx;
          ez = cz;
          break;
        }
      }
      const sFinal = this.resolveSolidStatic(ex, ez, 0.55);
      const vFinal = this.resolveCircleAgainstVehicles(sFinal.x, sFinal.z, 0.55);
      this.playerX = vFinal.x;
      this.playerZ = vFinal.z;
      const exitInWater = isInWater(this.playerX, this.playerZ);
      this.playerY = exitInWater ? WATER_SURFACE_Y - 0.55 : groundHeightAt(this.playerX, this.playerZ);
      this.playerYaw = v.yaw;
      this.playerVx = 0;
      this.playerVz = 0;
      this.playerRig.group.visible = true;
      this.activeVehicle = null;
      this.standingOnHeli = null;
      this.touchAscend = false;
      this.touchDescend = false;
      if (v.rig.shadowDisc) {
        v.rig.shadowDisc.position.y = 0.05;
        v.rig.shadowDisc.scale.set(1, 1, 1);
      }
      this.lastDriftRatio = 0;
      this.lastIsBoosting = false;
      if (exitInWater) {
        this.sound.playSplash();
      } else {
        this.sound.playDoorSlam();
      }
      this.emitHud();
      return;
    }

    if (this.nearestVehicle) {
      const v = this.nearestVehicle;
      if (v.exploded) {
        this.pushToast('Vehicle is wrecked — press V for a fresh ride!', 'warn');
        return;
      }
      const spec = VEHICLE_SPECS[v.kind];
      this.workoutActive = false;
      this.standingOnHeli = null;
      // Trigger smooth door-open + throw-NPC-out + enter-car animation for land vehicles!
      if (!spec.isWatercraft && !spec.isAircraft) {
        v.speed = 0;
        v.vx = 0;
        v.vz = 0;
        v.parked = true;
        this.carEnterAnim = {
          vehicle: v,
          timer: 0,
          duration: v.isTraffic || v.rig.seatedDriver?.visible ? 1.28 : 0.68,
          thrownNpc: false,
          startX: this.playerX,
          startY: this.playerY,
          startZ: this.playerZ,
        };
        v.doorTarget = -1.26;
        this.emitHud();
        return;
      }
      this.activeVehicle = v;
      v.isPlayer = true;
      v.isTraffic = false;
      v.parked = false;
      v.autoLandTimer = 0;
      if (v.rig.seatedDriver) v.rig.seatedDriver.visible = false;
      this.syncPlayerSeatedInVehicle(v, 0.016);
      if (spec.isAircraft) {
        this.sound.playDoorSlam();
        this.pushToast(`Flying ${spec.name} — [Space] Up · [C] Down`, 'mission');
      } else {
        this.sound.playSplash();
        this.pushToast(`Piloting ${spec.name}`, 'neutral');
      }
      this.emitHud();
    }
  }

  private handleInteract() {
    const hs = this.nearestHotspot;
    if (!hs) return;

    if (hs.kind === 'cafe') {
      this.health = this.maxHealth;
      this.stamina = this.maxStamina;
      if (this.cash >= 40) {
        this.cash -= 40;
        this.persistSave();
      }
      this.sound.playCash();
      this.pushToast('Oceanview Café — Full HP & Stamina', 'cash');
    } else if (hs.kind === 'gym') {
      this.maxStamina = Math.min(160, this.maxStamina + 10);
      this.stamina = this.maxStamina;
      this.addCash(150, 'Gym Training Bonus');
    } else if (hs.kind === 'atm') {
      if (this.atmCooldown > 0) {
        this.pushToast(`ATM recharging (${Math.ceil(this.atmCooldown)}s)`, 'warn');
        return;
      }
      this.atmCooldown = 28;
      this.stats.missionsCompleted++;
      this.addCash(1200, 'ATM Cracked!');
      this.addHeat(2.6);
      this.spawnBurst(hs.x, 1.2, hs.z, 0x22c55e, 22, 6, 9);
      this.sound.playMissionComplete();
      if (this.activeMission?.kind === 'heist') {
        this.activeMission = null;
        this.missionBeacon.visible = false;
      }
    } else if (hs.kind === 'gunshop') {
      this.toggleGunShop(true);
    } else if (hs.kind === 'garage') {
      if (this.activeVehicle) {
        this.activeVehicle.health = this.activeVehicle.maxHealth;
        this.activeVehicle.onFire = false;
        this.activeVehicle.burnTimer = 0;
        this.activeVehicle.exploded = false;
        repairVehicleVisuals(this.activeVehicle.rig);
        this.pushToast('Dents fixed & car restored — repaint in Phone!', 'cash');
      }
      this.togglePhone(true);
    } else if (hs.kind === 'courier') {
      this.startMission('courier');
    } else if (hs.kind === 'race') {
      this.startMission('race');
    } else if (hs.kind === 'marina') {
      this.startMission('boatrace');
    } else if (hs.kind === 'airfield') {
      this.startMission('airfield');
    } else if (hs.kind === 'harbor') {
      this.startMission('harbor');
    } else if (hs.kind === 'island') {
      this.addCash(400, 'Coral Island Bonus!');
      this.sound.playMissionComplete();
    }
    this.emitHud();
  }

  private updateProximityPrompts() {
    this.nearestHotspot = null;
    this.nearestVehicle = null;
    let prompt: string | null = null;

    let bestHsDist = 999;
    for (const hs of HOTSPOTS) {
      const d = Math.hypot(hs.x - this.playerX, hs.z - this.playerZ);
      if (d <= hs.radius + 1.2 && d < bestHsDist) {
        bestHsDist = d;
        this.nearestHotspot = hs;
      }
    }

    if (!this.activeVehicle) {
      let bestVehDist = 5.4;
      for (const v of this.vehicles) {
        const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
        if (d < bestVehDist) {
          bestVehDist = d;
          this.nearestVehicle = v;
        }
      }
    }

    if (this.nearestHotspot) {
      prompt = `[E] ${this.nearestHotspot.actionLabel}`;
    } else if (this.nearestVehicle) {
      const sp = VEHICLE_SPECS[this.nearestVehicle.kind];
      prompt = `[F] ${sp.isAircraft ? 'Fly' : sp.isWatercraft ? 'Pilot' : 'Drive'} ${sp.name}`;
    }
    this.interactPrompt = prompt;
  }

  private stepParticles(dt: number) {
    let anyChange = false;
    for (let i = 0; i < this.particleCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyChange = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _mat4.makeScale(0, 0, 0);
        this.particleMesh.setMatrixAt(i, _mat4);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.size * (p.life / p.maxLife);
      _v1.set(p.x, p.y, p.z);
      _scale.set(s, s, s);
      _quat.identity();
      _mat4.compose(_v1, _quat, _scale);
      this.particleMesh.setMatrixAt(i, _mat4);
      this.particleMesh.setColorAt(i, _color.setHex(p.colorHex));
    }
    if (anyChange) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }
  }

  private updateCamera(dt: number) {
    const inCar = Boolean(this.activeVehicle);
    const isFlying = Boolean(this.activeVehicle && VEHICLE_SPECS[this.activeVehicle.kind].isAircraft);
    const speedRatio = inCar
      ? Math.min(1, Math.abs(this.activeVehicle!.speed) / VEHICLE_SPECS[this.activeVehicle!.kind].maxSpeed)
      : 0;

    const superFly = this.isSuperFlying && !inCar;
    // Wide-angle cinematic third-person FOV so wet asphalt, neon signs, skyscrapers & sunset fill the frame
    const desiredFov = isFlying ? 72 + speedRatio * 8 : superFly ? 74 : inCar ? 68 + speedRatio * 14 : 66;
    if (Math.abs(this.camera.fov - desiredFov) > 0.1) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    const dist = isFlying ? 15.8 + speedRatio * 4.5 : superFly ? 9.4 : inCar ? 9.8 + speedRatio * 2.4 : 7.4;
    const height = isFlying
      ? 5.6 + this.cameraPitch * 6.5
      : superFly
        ? 3.1 + this.cameraPitch * 5.2
        : inCar
          ? 3.3 + this.cameraPitch * 3.8
          : 2.05 + this.cameraPitch * 4.0;

    const desiredPos = _v1.set(
      this.playerX - Math.sin(this.cameraYaw) * dist + this.cameraBumpX,
      this.playerY + height + this.cameraBumpY,
      this.playerZ - Math.cos(this.cameraYaw) * dist + this.cameraBumpZ,
    );

    const desiredLook = _v2.set(
      this.playerX + Math.sin(this.cameraYaw) * (isFlying ? 7.5 : superFly ? 5.5 : inCar ? 5.0 : 2.8),
      this.playerY + (isFlying ? 1.8 : superFly ? 1.2 : inCar ? 1.45 : 1.65),
      this.playerZ + Math.cos(this.cameraYaw) * (isFlying ? 7.5 : superFly ? 5.5 : inCar ? 5.0 : 2.8),
    );

    // Side-angle cinematic framing during carjack / door-open / throw-NPC sequence
    if (this.carEnterAnim) {
      const av = this.carEnterAnim.vehicle;
      const sx = -Math.cos(av.yaw);
      const sz = Math.sin(av.yaw);
      desiredPos.set(av.x + sx * 6.4 - Math.sin(av.yaw) * 1.4, av.y + 2.6, av.z + sz * 6.4 - Math.cos(av.yaw) * 1.4);
      desiredLook.set(av.x + sx * 0.9, av.y + 1.05, av.z + sz * 0.9);
    }

    // Visceral decaying trauma + directional crash bump shake
    const shake = this.shakeTrauma * this.shakeTrauma * 0.68;
    if (shake > 0.002) {
      desiredPos.x += (Math.random() - 0.5) * shake;
      desiredPos.y += (Math.random() - 0.5) * shake;
    }

    const dampK = 1 - Math.exp(-12 * dt);
    this.cameraPos.lerp(desiredPos, dampK);
    this.cameraTarget.lerp(desiredLook, 1 - Math.exp(-16 * dt));

    this.camera.position.copy(this.cameraPos);
    this.camera.lookAt(this.cameraTarget);
  }

  private emitHud() {
    const blips: MinimapBlip[] = [];
    for (const hs of HOTSPOTS) {
      blips.push({ x: hs.x, z: hs.z, kind: 'hotspot', color: hs.color });
    }
    for (const [id, entry] of this.collectibleMeshes.entries()) {
      if (!entry.collected) {
        const c = COLLECTIBLES.find((cc) => cc.id === id);
        if (c) blips.push({ x: c.x, z: c.z, kind: 'collectible', color: '#f5b82e' });
      }
    }
    for (const v of this.vehicles) {
      if (v.isPlayer) continue;
      if (v.isPolice && this.policeMode === 'none' && !v.exploded) continue;
      const sp = VEHICLE_SPECS[v.kind];
      blips.push({
        x: v.x,
        z: v.z,
        kind: v.isPolice ? 'police' : sp.isAircraft ? 'heli' : sp.isWatercraft || sp.isAmphibious ? 'boat' : 'vehicle',
        color: v.isPolice ? '#3b82f6' : sp.isAircraft ? '#a78bfa' : sp.isWatercraft ? '#22d3ee' : sp.isAmphibious ? '#facc15' : '#cbd5e1',
      });
    }
    for (const n of this.npcs) {
      if (!n.alive || n.role === 'civilian') continue;
      blips.push({ x: n.x, z: n.z, kind: 'police', color: this.missionTargetNpcIds.has(n.id) ? '#ff2a2a' : '#ef4444' });
    }
    for (const rp of this.remotePlayers.values()) {
      blips.push({
        x: rp.x,
        z: rp.z,
        kind: 'online',
        color: '#10b981',
      });
    }
    if (this.activeMission) {
      blips.push({
        x: this.activeMission.targetX,
        z: this.activeMission.targetZ,
        kind: 'mission',
        color: '#22d3ee',
      });
    }

    const spec = WEAPONS[this.weapon];
    const isFlying = Boolean(this.activeVehicle && VEHICLE_SPECS[this.activeVehicle.kind].isAircraft);
    const floorHere = this.activeVehicle ? Math.max(WATER_SURFACE_Y, groundHeightAt(this.playerX, this.playerZ)) : 0;
    const snap: HudSnapshot = {
      phase: this.phase,
      cash: Math.round(this.cash),
      bestCash: Math.round(this.bestCash),
      health: Math.round(this.health),
      maxHealth: this.maxHealth,
      armor: Math.round(this.armor),
      maxArmor: this.maxArmor,
      stamina: Math.round(this.stamina),
      maxStamina: this.maxStamina,
      wantedStars: this.wantedStars,
      wantedHeat: this.wantedHeat,
      policeMode: this.policeMode,
      evading: this.evading,
      evasionProgress: this.wantedStars > 0 ? Math.min(1, this.evasionTimer / Math.max(1, evasionDurationForStars(this.wantedStars))) : 0,
      weapon: this.weapon,
      ammo: this.ammoByWeapon[this.weapon],
      ammoMax: spec.ammoMax,
      reloading: this.reloadTimer > 0,
      inVehicle: Boolean(this.activeVehicle),
      vehicleName: this.activeVehicle ? VEHICLE_SPECS[this.activeVehicle.kind].name : '',
      vehicleKind: this.activeVehicle?.kind ?? null,
      vehicleHealth: this.activeVehicle ? Math.round(this.activeVehicle.health) : 0,
      vehicleMaxHealth: this.activeVehicle ? this.activeVehicle.maxHealth : 100,
      speedMph: this.activeVehicle ? msToMph(this.activeVehicle.speed) : 0,
      isBoosting: Boolean(
        this.activeVehicle &&
          (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBoost) &&
          this.stamina > 4,
      ),
      isSwimming: this.isSwimming,
      isFlying,
      isSuperFlying: this.isSuperFlying,
      heroMode: this.heroMode,
      webSwinging: this.webSwingActive,
      eyeLaserActive: this.eyeLaserTimer > 0,
      altitudeMeters:
        isFlying || this.isSuperFlying
          ? Math.max(0, Math.round(this.playerY - (this.isSuperFlying ? Math.max(0, groundHeightAt(this.playerX, this.playerZ)) : floorHere)))
          : 0,
      waterDroplets: this.waterDroplets,
      impactFlash: this.impactFlash,
      timeOfDayLabel: formatGameClock(this.gameHour),
      timePreset: timePresetFromHour(this.gameHour),
      radioStation: this.sound.getRadioStation(),
      muted: this.sound.isMuted(),
      phoneOpen: this.phoneOpen,
      mapOpen: this.mapOpen,
      gunShopOpen: this.gunShopOpen,
      waypointX: this.waypointX,
      waypointZ: this.waypointZ,
      interactPrompt: this.interactPrompt,
      activeMission: this.activeMission ? { ...this.activeMission } : null,
      collectiblesFound: this.save.collectiblesFound.length,
      collectiblesTotal: COLLECTIBLES.length,
      selectedPaint: this.save.selectedPaint,
      selectedOutfit: this.save.selectedOutfit,
      ownedPaints: [...this.save.ownedPaints],
      ownedOutfits: [...this.save.ownedOutfits],
      ownedWeapons: [...this.save.ownedWeapons],
      stats: { ...this.stats },
      toast: this.toast,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      cameraYaw: this.cameraYaw,
      blips,
      isTouchDevice: this.isTouchDevice,
      damageFlash: this.damageFlash,
      onlineCount: this.remotePlayers.size,
    };

    this.callbacks.onHudUpdate(snap);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    for (const entry of this.remotePlayers.values()) {
      entry.labelTex.dispose();
      (entry.labelSprite.material as THREE.SpriteMaterial).dispose();
    }
    this.remotePlayers.clear();
    this.sound.dispose();
    this.craterGeo?.dispose();
    this.craterMat?.dispose();
    this.rubbleGeo?.dispose();
    this.rubbleMat?.dispose();
    this.shockwaveGeo?.dispose();
    for (const s of this.shockwaves) {
      (s.mesh.material as THREE.Material).dispose();
    }
    this.shockwaves = [];
    clearModelTextureCaches();
    this.textures.disposeAll();
    this.renderer.dispose();
  }
}
