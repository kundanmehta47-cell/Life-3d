import { type Rect2D, type TimePreset } from './types';

export const WORLD_HALF_SIZE = 348;
export const BEACH_LINE_X = 54;
export const WATER_LINE_X = 72;
export const WATER_SURFACE_Y = -0.35;

export const CORAL_ISLAND = { x: 158, z: -24, radius: 34 };
export const SOUTH_ATOLL = { x: 162, z: 96, radius: 22 };
export const EMERALD_KEY = { x: 226, z: 32, radius: 28 };
export const PALMS_COVE = { x: 246, z: -138, radius: 30 };
export const SUNSET_REEF = { x: 238, z: 168, radius: 26 };

/**
 * Pure deterministic ground height function for the ultra-expanded Suncoast Vice map (~680m x 680m).
 * Flat mega-city west to x=-216, elevated Sunset Ridge hills west of x=-216,
 * sandy beach east of x=54 sloping into the Atlantic ocean, wooden piers,
 * and five walkable offshore islands (Coral Island, South Atoll, Emerald Key, Palms Cove, Sunset Reef).
 */
export function groundHeightAt(x: number, z: number): number {
  // Main Oceanfront Pier (near player spawn)
  if (x >= 52 && x <= 108 && Math.abs(z - 12) <= 3.8) {
    return 0.72;
  }
  // South Marina Pier + T-dock
  if (x >= 54 && x <= 116 && Math.abs(z - 100) <= 4.0) {
    return 0.72;
  }
  if (x >= 96 && x <= 114 && Math.abs(z - 100) <= 22) {
    return 0.72;
  }
  // North Bay Lighthouse Pier
  if (x >= 52 && x <= 102 && Math.abs(z + 108) <= 3.8) {
    return 0.72;
  }
  // Coral Island boat dock (west side of island)
  if (x >= 116 && x <= 134 && Math.abs(z + 24) <= 3.6) {
    return 0.72;
  }

  // Offshore Coral Island plateau (gentle sandy beach rising to level grassy summit)
  const dCoral = Math.hypot(x - CORAL_ISLAND.x, z - CORAL_ISLAND.z);
  if (dCoral < CORAL_ISLAND.radius) {
    const t = 1 - dCoral / CORAL_ISLAND.radius;
    if (t >= 0.42) return 1.65;
    const s = t / 0.42;
    return -1.4 + s * s * (3 - 2 * s) * 3.05;
  }

  // Offshore South Atoll
  const dAtoll = Math.hypot(x - SOUTH_ATOLL.x, z - SOUTH_ATOLL.z);
  if (dAtoll < SOUTH_ATOLL.radius) {
    const t = 1 - dAtoll / SOUTH_ATOLL.radius;
    if (t >= 0.46) return 1.35;
    const s = t / 0.46;
    return -1.3 + s * s * (3 - 2 * s) * 2.65;
  }

  // Offshore Emerald Key (far east archipelago island with helipad!)
  const dEmerald = Math.hypot(x - EMERALD_KEY.x, z - EMERALD_KEY.z);
  if (dEmerald < EMERALD_KEY.radius) {
    const t = 1 - dEmerald / EMERALD_KEY.radius;
    if (t >= 0.44) return 1.5;
    const s = t / 0.44;
    return -1.4 + s * s * (3 - 2 * s) * 2.9;
  }

  // Offshore Palms Cove (northeast luxury island)
  const dCove = Math.hypot(x - PALMS_COVE.x, z - PALMS_COVE.z);
  if (dCove < PALMS_COVE.radius) {
    const t = 1 - dCove / PALMS_COVE.radius;
    if (t >= 0.44) return 1.55;
    const s = t / 0.44;
    return -1.4 + s * s * (3 - 2 * s) * 2.95;
  }

  // Offshore Sunset Reef (southeast tropical key)
  const dReef = Math.hypot(x - SUNSET_REEF.x, z - SUNSET_REEF.z);
  if (dReef < SUNSET_REEF.radius) {
    const t = 1 - dReef / SUNSET_REEF.radius;
    if (t >= 0.45) return 1.4;
    const s = t / 0.45;
    return -1.4 + s * s * (3 - 2 * s) * 2.8;
  }

  // Beach slope into turquoise Atlantic ocean (east of beach line)
  if (x > BEACH_LINE_X) {
    const t = Math.min(1, (x - BEACH_LINE_X) / 28);
    return -2.8 * t * t;
  }

  // Sunset Ridge scenic overlook hills west of expanded Westside avenues (x < -274)
  if (x < -274 && z > -280 && z < 280) {
    const tx = Math.min(1, (-274 - x) / 68);
    const tz = Math.max(0, 1 - Math.abs(z) / 290);
    return tx * tx * 9.2 * (0.42 + 0.58 * tz) + Math.sin(z * 0.04) * tx * 1.1;
  }

  return 0;
}

export function isOnPier(x: number, z: number): boolean {
  if (x >= 52 && x <= 108 && Math.abs(z - 12) <= 3.8) return true;
  if (x >= 54 && x <= 116 && Math.abs(z - 100) <= 4.0) return true;
  if (x >= 96 && x <= 114 && Math.abs(z - 100) <= 22) return true;
  if (x >= 52 && x <= 102 && Math.abs(z + 108) <= 3.8) return true;
  if (x >= 116 && x <= 134 && Math.abs(z + 24) <= 3.6) return true;
  return false;
}

export function isOnIsland(x: number, z: number): boolean {
  return (
    Math.hypot(x - CORAL_ISLAND.x, z - CORAL_ISLAND.z) < CORAL_ISLAND.radius - 3 ||
    Math.hypot(x - SOUTH_ATOLL.x, z - SOUTH_ATOLL.z) < SOUTH_ATOLL.radius - 3 ||
    Math.hypot(x - EMERALD_KEY.x, z - EMERALD_KEY.z) < EMERALD_KEY.radius - 3 ||
    Math.hypot(x - PALMS_COVE.x, z - PALMS_COVE.z) < PALMS_COVE.radius - 3 ||
    Math.hypot(x - SUNSET_REEF.x, z - SUNSET_REEF.z) < SUNSET_REEF.radius - 3
  );
}

export function isOnSand(x: number, z: number): boolean {
  if (isOnPier(x, z)) return false;
  if (x > 40 && x < WATER_LINE_X) return true;
  if (isOnIsland(x, z) && groundHeightAt(x, z) < 1.25) return true;
  return false;
}

export function isInWater(x: number, z: number): boolean {
  if (isOnPier(x, z)) return false;
  return groundHeightAt(x, z) < WATER_SURFACE_Y - 0.15;
}

/**
 * Resolve circle vs axis-aligned rectangle collision in XZ plane.
 * Returns push vector (dx, dz) and whether a collision occurred.
 */
export function resolveCircleRect(
  cx: number,
  cz: number,
  radius: number,
  rect: Rect2D,
): { hit: boolean; x: number; z: number; nx: number; nz: number } {
  const halfW = rect.w * 0.5;
  const halfD = rect.d * 0.5;
  const closestX = Math.max(rect.x - halfW, Math.min(cx, rect.x + halfW));
  const closestZ = Math.max(rect.z - halfD, Math.min(cz, rect.z + halfD));

  const dx = cx - closestX;
  const dz = cz - closestZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { hit: false, x: cx, z: cz, nx: 0, nz: 0 };
  }

  if (distSq < 1e-8) {
    // Center is inside rect — push out via shortest axis
    const overlapLeft = Math.abs(cx - (rect.x - halfW));
    const overlapRight = Math.abs(rect.x + halfW - cx);
    const overlapTop = Math.abs(cz - (rect.z - halfD));
    const overlapBottom = Math.abs(rect.z + halfD - cz);
    const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
    if (minOverlap === overlapLeft) return { hit: true, x: rect.x - halfW - radius, z: cz, nx: -1, nz: 0 };
    if (minOverlap === overlapRight) return { hit: true, x: rect.x + halfW + radius, z: cz, nx: 1, nz: 0 };
    if (minOverlap === overlapTop) return { hit: true, x: cx, z: rect.z - halfD - radius, nx: 0, nz: -1 };
    return { hit: true, x: cx, z: rect.z + halfD + radius, nx: 0, nz: 1 };
  }

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const nz = dz / dist;
  const push = radius - dist;
  return { hit: true, x: cx + nx * push, z: cz + nz * push, nx, nz };
}

/**
 * Clamp entity to the expanded Suncoast Vice outdoor perimeter (~688m x 688m),
 * kept strictly within the deployed multiplayer coordinate bounds (-350..350).
 */
export function clampToWorld(x: number, z: number, margin = 2.0): { x: number; z: number } {
  const minX = -346 + margin;
  const maxX = 346 - margin;
  const minZ = -346 + margin;
  const maxZ = 346 - margin;
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    z: Math.max(minZ, Math.min(maxZ, z)),
  };
}

/**
 * 3D solid building collision helper so flying helicopters & Superman collide with walls below roof height
 * and can land cleanly on top of skyscrapers.
 */
export function resolveCircleRect3D(
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  rect: Rect2D & { h: number },
): { hit: boolean; x: number; z: number; nx: number; nz: number } {
  if (cy >= rect.h + 0.15) {
    return { hit: false, x: cx, z: cz, nx: 0, nz: 0 };
  }
  return resolveCircleRect(cx, cz, radius, rect);
}

/**
 * Compute discrete wanted stars (0..5) from continuous heat value.
 */
export function wantedStarsFromHeat(heat: number): number {
  if (heat <= 0.08) return 0;
  if (heat < 1.9) return 1;
  if (heat < 3.9) return 2;
  if (heat < 6.5) return 3;
  if (heat < 9.6) return 4;
  return 5;
}

/**
 * Evasion duration scales up modestly with higher wanted levels.
 */
export function evasionDurationForStars(stars: number): number {
  if (stars <= 0) return 0;
  return 7.5 + stars * 2.6;
}

/**
 * Cash reward earned for escaping a police chase.
 */
export function evasionBonusForStars(stars: number): number {
  if (stars <= 0) return 0;
  return stars * 120;
}

/**
 * Computes helicopter hover countdown and gradual auto-land descent after the pilot exits mid-air.
 */
export function stepAutoLandAltitude(
  y: number,
  floorY: number,
  vy: number,
  hoverDelayTimer: number,
  dt: number,
): { y: number; vy: number; hoverDelayTimer: number; landed: boolean } {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const alt = y - floorY;
  if (alt <= 0.06) {
    return { y: floorY, vy: 0, hoverDelayTimer: 0, landed: true };
  }
  if (hoverDelayTimer > 0) {
    const nextTimer = Math.max(0, hoverDelayTimer - safeDt);
    const nextVy = vy * Math.exp(-5 * safeDt);
    return { y: Math.max(floorY, y + nextVy * safeDt), vy: nextVy, hoverDelayTimer: nextTimer, landed: false };
  }
  // Smooth flare-out descent: faster high up, gentle cushion touch-down near ground
  const targetVy = alt > 4.0 ? -4.8 : -Math.max(1.2, alt * 1.15);
  const nextVy = vy + (targetVy - vy) * Math.min(1, safeDt * 3.8);
  const nextY = Math.max(floorY, y + nextVy * safeDt);
  const landed = nextY <= floorY + 0.04;
  return { y: landed ? floorY : nextY, vy: landed ? 0 : nextVy, hoverDelayTimer: 0, landed };
}

/**
 * Returns subtle secondary-motion hair sway angles driven by speed, turn rate, vertical motion & breeze.
 */
export function computeHairSwayAngles(
  horizSpeed: number,
  yawRate: number,
  verticalVel: number,
  timeSec: number,
  phaseSeed = 0,
): { pitch: number; roll: number } {
  const wind = Math.sin(timeSec * 2.4 + phaseSeed) * 0.045;
  const pitch = Math.max(-0.34, Math.min(0.42, -horizSpeed * 0.022 + verticalVel * 0.015 + wind));
  const roll = Math.max(-0.28, Math.min(0.28, yawRate * 0.055 + Math.cos(timeSec * 1.9 + phaseSeed) * 0.032));
  return { pitch, roll };
}

/**
 * Returns effective wanted heat respecting the No Police mode toggle.
 */
export function effectiveWantedHeat(heat: number, policeEnabled: boolean): number {
  if (!policeEnabled) return 0;
  return Math.max(0, Math.min(10, heat));
}

/**
 * Vehicles ignite right before blasting (5th/6th crash when threshold is 6 or 7).
 */
export function shouldIgniteOnCrash(crashCount: number, maxCrashesBeforeBlast = 6): boolean {
  return crashCount >= Math.max(1, maxCrashesBeforeBlast - 1) && crashCount < maxCrashesBeforeBlast;
}

/**
 * Vehicles blast ONLY after accumulating 6–7 solid crashes.
 */
export function shouldBlastOnCrash(crashCount: number, maxCrashesBeforeBlast = 6): boolean {
  return crashCount >= Math.max(1, maxCrashesBeforeBlast);
}

/**
 * Computes progressive front car bonnet/hood bend, twist & pop-up offset from normalized damage [0..1].
 */
export function computeBonnetCrashPose(bonnetDamage: number): {
  pitch: number;
  roll: number;
  liftY: number;
} {
  const d = Math.max(0, Math.min(1, bonnetDamage));
  return {
    pitch: d === 0 ? 0 : -d * 0.56, // Bends upward open from windshield hinge
    roll: d > 0.15 ? Math.sin(d * 6.5) * 0.08 * d : 0, // Slightly crooked ajar twist
    liftY: d * 0.14,
  };
}

/**
 * Update wanted state cleanly given elapsed time and whether police have LOS.
 */
export function stepWantedHeat(
  currentHeat: number,
  evasionTimer: number,
  policeHasSight: boolean,
  dt: number,
): { heat: number; evasionTimer: number; clearedStars: number; stars: number; evading: boolean } {
  const prevStars = wantedStarsFromHeat(currentHeat);
  if (prevStars === 0) {
    return { heat: 0, evasionTimer: 0, clearedStars: 0, stars: 0, evading: false };
  }

  if (policeHasSight) {
    return {
      heat: currentHeat,
      evasionTimer: 0,
      clearedStars: 0,
      stars: prevStars,
      evading: false,
    };
  }

  const nextTimer = evasionTimer + dt;
  const needed = evasionDurationForStars(prevStars);
  if (nextTimer >= needed) {
    return {
      heat: 0,
      evasionTimer: 0,
      clearedStars: prevStars,
      stars: 0,
      evading: false,
    };
  }

  return {
    heat: currentHeat,
    evasionTimer: nextTimer,
    clearedStars: 0,
    stars: prevStars,
    evading: true,
  };
}

/**
 * Stunt jump cash payout from airborne duration and distance.
 */
export function calculateStuntBonus(airTimeSec: number, distanceM: number): number {
  if (airTimeSec < 0.75 || distanceM < 8) return 0;
  return Math.round((airTimeSec * 90 + distanceM * 14) / 10) * 10;
}

/**
 * Convert meters/second to arcade MPH for vehicle HUD display.
 */
export function msToMph(speedMs: number): number {
  return Math.round(Math.abs(speedMs) * 3.15);
}

/**
 * Format simulated 24-hour clock hour (0..24) as HH:MM.
 */
export function formatGameClock(hourFloat: number): string {
  const h = ((Math.floor(hourFloat) % 24) + 24) % 24;
  const m = Math.floor(((hourFloat % 1) + 1) % 1 * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function timeHourForPreset(preset: TimePreset): number {
  switch (preset) {
    case 'morning':
      return 8.5;
    case 'golden':
      return 16.5;
    case 'sunset':
      return 18.85;
    case 'night':
      return 22.5;
  }
}

export function timePresetFromHour(hour: number): TimePreset {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 6 && h < 12) return 'morning';
  if (h >= 12 && h < 17.6) return 'golden';
  if (h >= 17.6 && h < 20.4) return 'sunset';
  return 'night';
}

export interface SkyLightingPalette {
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  sunHex: number;
  sunIntensity: number;
  sunElevation: number;
  sunAzimuth: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  nightFactor: number; // 0 = full day, 1 = full night
  exposure: number;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHex(hexA: number, hexB: number, t: number): number {
  const ar = (hexA >> 16) & 255;
  const ag = (hexA >> 8) & 255;
  const ab = hexA & 255;
  const br = (hexB >> 16) & 255;
  const bg = (hexB >> 8) & 255;
  const bb = hexB & 255;
  const r = Math.round(lerpNum(ar, br, t));
  const g = Math.round(lerpNum(ag, bg, t));
  const b = Math.round(lerpNum(ab, bb, t));
  return (r << 16) | (g << 8) | b;
}

const KEY_MORNING: SkyLightingPalette = {
  skyHex: 0x9ad7f0,
  fogHex: 0xcbe8f3,
  fogDensity: 0.0046,
  sunHex: 0xfff5e0,
  sunIntensity: 2.35,
  sunElevation: 0.72,
  sunAzimuth: -0.9,
  hemiSkyHex: 0x8fd2f4,
  hemiGroundHex: 0xc9b597,
  hemiIntensity: 1.05,
  nightFactor: 0,
  exposure: 1.08,
};

const KEY_GOLDEN: SkyLightingPalette = {
  skyHex: 0x4c8ec9,
  fogHex: 0xf4a87e,
  fogDensity: 0.0054,
  sunHex: 0xffa652,
  sunIntensity: 2.85,
  sunElevation: 0.24,
  sunAzimuth: 1.05,
  hemiSkyHex: 0x7ba4d9,
  hemiGroundHex: 0xa8614a,
  hemiIntensity: 0.78,
  nightFactor: 0.26,
  exposure: 1.06,
};

const KEY_SUNSET: SkyLightingPalette = {
  skyHex: 0xf08c7a,
  fogHex: 0xe8897e,
  fogDensity: 0.0056,
  sunHex: 0xff7b4d,
  sunIntensity: 2.25,
  sunElevation: 0.16,
  sunAzimuth: 1.35,
  hemiSkyHex: 0xb07bc4,
  hemiGroundHex: 0x4b384f,
  hemiIntensity: 0.82,
  nightFactor: 0.52,
  exposure: 1.06,
};

const KEY_NIGHT: SkyLightingPalette = {
  skyHex: 0x111a2e,
  fogHex: 0x172238,
  fogDensity: 0.0064,
  sunHex: 0x7aa4e0,
  sunIntensity: 0.78,
  sunElevation: 0.55,
  sunAzimuth: -1.1,
  hemiSkyHex: 0x3a528a,
  hemiGroundHex: 0x2a1f36,
  hemiIntensity: 0.72,
  nightFactor: 1.0,
  exposure: 1.18,
};

function blendPalettes(a: SkyLightingPalette, b: SkyLightingPalette, t: number): SkyLightingPalette {
  const c = Math.max(0, Math.min(1, t));
  return {
    skyHex: lerpHex(a.skyHex, b.skyHex, c),
    fogHex: lerpHex(a.fogHex, b.fogHex, c),
    fogDensity: lerpNum(a.fogDensity, b.fogDensity, c),
    sunHex: lerpHex(a.sunHex, b.sunHex, c),
    sunIntensity: lerpNum(a.sunIntensity, b.sunIntensity, c),
    sunElevation: lerpNum(a.sunElevation, b.sunElevation, c),
    sunAzimuth: lerpNum(a.sunAzimuth, b.sunAzimuth, c),
    hemiSkyHex: lerpHex(a.hemiSkyHex, b.hemiSkyHex, c),
    hemiGroundHex: lerpHex(a.hemiGroundHex, b.hemiGroundHex, c),
    hemiIntensity: lerpNum(a.hemiIntensity, b.hemiIntensity, c),
    nightFactor: lerpNum(a.nightFactor, b.nightFactor, c),
    exposure: lerpNum(a.exposure, b.exposure, c),
  };
}

export function getLightingPaletteForHour(hourFloat: number): SkyLightingPalette {
  const h = ((hourFloat % 24) + 24) % 24;
  if (h >= 6 && h < 12) return blendPalettes(KEY_MORNING, KEY_GOLDEN, (h - 6) / 6);
  if (h >= 12 && h < 17.5) return KEY_GOLDEN;
  if (h >= 17.5 && h < 19.5) return blendPalettes(KEY_GOLDEN, KEY_SUNSET, (h - 17.5) / 2);
  if (h >= 19.5 && h < 21.5) return blendPalettes(KEY_SUNSET, KEY_NIGHT, (h - 19.5) / 2);
  if (h >= 4.5 && h < 6) return blendPalettes(KEY_NIGHT, KEY_MORNING, (h - 4.5) / 1.5);
  return KEY_NIGHT;
}

/**
 * Normalize angle difference into [-PI, PI] for shortest-arc steering/rotation.
 */
export function wrapAngleDelta(delta: number): number {
  let d = delta % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Apply damage against armor first, then health. Returns updated values.
 */
export function applyDamageWithArmor(
  health: number,
  armor: number,
  incomingDamage: number,
): { health: number; armor: number; defeated: boolean } {
  const dmg = Math.max(0, incomingDamage);
  const armorAbsorb = Math.min(armor, dmg * 0.65);
  const nextArmor = Math.max(0, armor - armorAbsorb);
  const healthDmg = dmg - armorAbsorb;
  const nextHealth = Math.max(0, health - healthDmg);
  return {
    health: nextHealth,
    armor: nextArmor,
    defeated: nextHealth <= 0,
  };
}

/**
 * Simple attack token pool so large crowds stay readable and fair.
 */
export function canAcquireAttackToken(activeAttackers: number, wantedStars: number): boolean {
  const limit = Math.min(4, Math.max(2, 1 + Math.floor(wantedStars * 0.7)));
  return activeAttackers < limit;
}

export function isPointInRect(px: number, pz: number, r: Rect2D, pad = 0): boolean {
  return (
    Math.abs(px - r.x) <= r.w * 0.5 + pad &&
    Math.abs(pz - r.z) <= r.d * 0.5 + pad
  );
}

/**
 * Damped harmonic spring solver for vehicle vertical bounce, body pitch, and cornering roll.
 */
export function stepSuspensionSpring(
  pos: number,
  vel: number,
  target: number,
  stiffness: number,
  damping: number,
  dt: number,
): { pos: number; vel: number } {
  const clampedDt = Math.min(0.05, Math.max(0, dt));
  const force = (target - pos) * stiffness - vel * damping;
  const nextVel = vel + force * clampedDt;
  const nextPos = pos + nextVel * clampedDt;
  return { pos: nextPos, vel: nextVel };
}

/**
 * Mass-weighted 2D rigid-body impulse collision solver with restitution & tangential friction.
 */
export function resolveVehicleCollisionImpulse(
  ax: number,
  az: number,
  avx: number,
  avz: number,
  aMass: number,
  bx: number,
  bz: number,
  bvx: number,
  bvz: number,
  bMass: number,
  minDist: number,
  restitution = 0.34,
): {
  hit: boolean;
  ax: number;
  az: number;
  avx: number;
  avz: number;
  bx: number;
  bz: number;
  bvx: number;
  bvz: number;
  impactSpeed: number;
} {
  const dx = ax - bx;
  const dz = az - bz;
  const dist = Math.hypot(dx, dz);
  if (dist >= minDist || dist < 0.0001) {
    return { hit: false, ax, az, avx, avz, bx, bz, bvx, bvz, impactSpeed: 0 };
  }

  const nx = dx / dist;
  const nz = dz / dist;
  const overlap = minDist - dist;
  const invA = 1 / Math.max(0.2, aMass);
  const invB = 1 / Math.max(0.2, bMass);
  const invSum = invA + invB;

  const sepA = (overlap * invA) / invSum;
  const sepB = (overlap * invB) / invSum;
  const outAx = ax + nx * sepA;
  const outAz = az + nz * sepA;
  const outBx = bx - nx * sepB;
  const outBz = bz - nz * sepB;

  const rvx = avx - bvx;
  const rvz = avz - bvz;
  const velAlongNormal = rvx * nx + rvz * nz;

  if (velAlongNormal > 0) {
    return { hit: true, ax: outAx, az: outAz, avx, avz, bx: outBx, bz: outBz, bvx, bvz, impactSpeed: 0 };
  }

  const j = (-(1 + restitution) * velAlongNormal) / invSum;
  const impX = j * nx;
  const impZ = j * nz;

  // Mild tangential scuff friction
  const tx = -nz;
  const tz = nx;
  const vt = rvx * tx + rvz * tz;
  const jt = (-vt * 0.14) / invSum;

  return {
    hit: true,
    ax: outAx,
    az: outAz,
    avx: avx + (impX + jt * tx) * invA,
    avz: avz + (impZ + jt * tz) * invA,
    bx: outBx,
    bz: outBz,
    bvx: bvx - (impX + jt * tx) * invB,
    bvz: bvz - (impZ + jt * tz) * invB,
    impactSpeed: Math.abs(velAlongNormal),
  };
}

/**
 * Push a circle out of a solid static circle prop (palm trunk, streetlamp, pole, umbrella).
 */
export function resolveCircleCircle(
  px: number,
  pz: number,
  pr: number,
  cx: number,
  cz: number,
  cr: number,
): { hit: boolean; x: number; z: number; nx: number; nz: number; depth: number } {
  const dx = px - cx;
  const dz = pz - cz;
  const minDist = pr + cr;
  const distSq = dx * dx + dz * dz;
  if (distSq >= minDist * minDist) {
    return { hit: false, x: px, z: pz, nx: 0, nz: 0, depth: 0 };
  }
  const dist = Math.sqrt(distSq);
  const nx = dist > 0.0001 ? dx / dist : 1;
  const nz = dist > 0.0001 ? dz / dist : 0;
  const depth = minDist - dist;
  return { hit: true, x: px + nx * depth, z: pz + nz * depth, nx, nz, depth };
}

/**
 * Exact Circle vs Oriented Bounding Box (OBB) solver matching rectangular vehicles at any yaw.
 */
export function resolveCircleOBB(
  px: number,
  pz: number,
  pr: number,
  boxX: number,
  boxZ: number,
  halfW: number,
  halfL: number,
  yaw: number,
): { hit: boolean; x: number; z: number; nx: number; nz: number; depth: number } {
  // Transform circle center into box local space (where +Z local is vehicle forward at yaw=0)
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const dx = px - boxX;
  const dz = pz - boxZ;
  const localX = dx * cosY - dz * sinY;
  const localZ = dx * sinY + dz * cosY;

  const clampedX = Math.max(-halfW, Math.min(halfW, localX));
  const clampedZ = Math.max(-halfL, Math.min(halfL, localZ));
  const diffX = localX - clampedX;
  const diffZ = localZ - clampedZ;
  const distSq = diffX * diffX + diffZ * diffZ;

  if (distSq >= pr * pr) {
    return { hit: false, x: px, z: pz, nx: 0, nz: 0, depth: 0 };
  }

  let lnx = 0;
  let lnz = 0;
  let depth = 0;
  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    lnx = diffX / dist;
    lnz = diffZ / dist;
    depth = pr - dist;
  } else {
    // Center inside box: eject along shallowest face
    const ox = halfW - Math.abs(localX);
    const oz = halfL - Math.abs(localZ);
    if (ox < oz) {
      lnx = localX >= 0 ? 1 : -1;
      depth = ox + pr;
    } else {
      lnz = localZ >= 0 ? 1 : -1;
      depth = oz + pr;
    }
  }

  // Rotate normal back into world space
  const nx = lnx * cosY + lnz * sinY;
  const nz = -lnx * sinY + lnz * cosY;
  return {
    hit: true,
    x: px + nx * depth,
    z: pz + nz * depth,
    nx,
    nz,
    depth,
  };
}

/**
 * Compute realistic vehicle bump & off-center angular recoil on collision.
 * Local coordinates: +Z forward, +X right.
 * Clipping the front-right corner pitches the nose down, rolls left, and spins yaw counterclockwise!
 */
export function computeImpactSpinAndTilt(
  localContactX: number,
  localContactZ: number,
  localNormalX: number,
  localNormalZ: number,
  impactSpeed: number,
  mass: number,
): { yawImpulse: number; pitchImpulse: number; rollImpulse: number; suspImpulse: number } {
  const mag = Math.min(40, Math.max(0, impactSpeed));
  const invMass = 1 / Math.max(0.45, Math.sqrt(mass));
  // 2D cross product (r x n) in XZ yields authentic spin torque about Y axis
  const torque = localContactX * localNormalZ - localContactZ * localNormalX;
  const yawImpulse = Math.max(-4.5, Math.min(4.5, torque * mag * 0.056 * invMass));
  // Forward impact dives the nose sharply; rear impact squats the tail
  const pitchImpulse = Math.max(-3.6, Math.min(3.6, localNormalZ * mag * 0.21 * invMass));
  // Side impact jolts body roll outward
  const rollImpulse = Math.max(-3.8, Math.min(3.8, -localNormalX * mag * 0.22 * invMass));
  // Vertical suspension bump jolt proportional to impact strength
  const suspImpulse = -Math.min(6.4, mag * 0.34 * invMass);
  return { yawImpulse, pitchImpulse, rollImpulse, suspImpulse };
}

/**
 * Speed-scaled aerodynamic downforce grip bonus for sports cars, hypercars & rally cars.
 */
export function computeAerodynamicGripBonus(speed: number, maxSpeed: number, downforce = 0): number {
  if (downforce <= 0 || maxSpeed <= 0) return 0;
  const ratio = Math.min(1.25, Math.abs(speed) / maxSpeed);
  return ratio * ratio * downforce * 3.8;
}

export type VehicleDamageTier = 'pristine' | 'scuffed' | 'dented' | 'wrecked';

/**
 * Classifies vehicle visual wear from remaining HP ratio (0..1).
 */
export function damageTierFromHealth(healthRatio: number): VehicleDamageTier {
  if (healthRatio >= 0.88) return 'pristine';
  if (healthRatio >= 0.62) return 'scuffed';
  if (healthRatio >= 0.34) return 'dented';
  return 'wrecked';
}

/**
 * Computes smooth inward vertex dent offset for a single chassis vertex in local space.
 * Protects the floor/underbody and clamps total crush against the pristine base mesh so panels never invert.
 */
export function computeDentDeformation(
  baseX: number,
  baseY: number,
  baseZ: number,
  curX: number,
  curY: number,
  curZ: number,
  hitX: number,
  hitY: number,
  hitZ: number,
  inwardX: number,
  inwardY: number,
  inwardZ: number,
  radius: number,
  depth: number,
  maxCrush = 0.34,
): { x: number; y: number; z: number; changed: boolean } {
  // Leave lower underbody / floorpan untouched so wheel clearance & ground plane stay clean
  if (baseY < 0.14) {
    return { x: curX, y: curY, z: curZ, changed: false };
  }
  const dx = curX - hitX;
  const dy = curY - hitY;
  const dz = curZ - hitZ;
  const dSq = dx * dx + dy * dy + dz * dz;
  const rSq = radius * radius;
  if (dSq >= rSq || radius <= 0 || depth <= 0) {
    return { x: curX, y: curY, z: curZ, changed: false };
  }
  const d = Math.sqrt(dSq);
  // Smooth raised-cosine dent crater with slight rim crease
  const t = d / radius;
  const falloff = 0.5 * (1 + Math.cos(Math.PI * t));
  const dentAmt = depth * falloff;

  // Deterministic subtle sheet-metal buckle along Y so dents look organically creased
  const buckle = Math.sin(baseX * 19.3 + baseZ * 13.7 + baseY * 11.1) * 0.08 * falloff;

  let nx = curX + inwardX * dentAmt;
  let ny = curY + inwardY * dentAmt + buckle * Math.min(0.28, depth);
  let nz = curZ + inwardZ * dentAmt;

  // Clamp maximum total offset from pristine base vertex so panels never turn inside-out
  const ox = nx - baseX;
  const oy = ny - baseY;
  const oz = nz - baseZ;
  const offLen = Math.hypot(ox, oy, oz);
  if (offLen > maxCrush) {
    const s = maxCrush / offLen;
    nx = baseX + ox * s;
    ny = baseY + oy * s;
    nz = baseZ + oz * s;
  }

  return { x: nx, y: ny, z: nz, changed: true };
}

export interface RampGeom {
  x: number;
  z: number;
  w: number;
  length: number;
  height: number;
  rotY: number;
}

/**
 * Solid ramp collision matching Three.js right-handed Y rotation (low end at local -Z, high lip at local +Z).
 * Entities entering from the low end or already above the slope ride/walk cleanly on top of the deck.
 * Entities hitting the vertical side walls or tall back face (including NPCs, bots, traffic & cars)
 * are pushed solidly out so nothing ever passes through a ramp!
 */
export function resolveEntityAgainstRamp(
  px: number,
  py: number,
  pz: number,
  radius: number,
  ramp: RampGeom,
): {
  hit: boolean;
  onRamp: boolean;
  rampY: number;
  x: number;
  z: number;
  nx: number;
  nz: number;
  progress: number;
} {
  const cosR = Math.cos(ramp.rotY);
  const sinR = Math.sin(ramp.rotY);
  const dx = px - ramp.x;
  const dz = pz - ramp.z;
  // Exact inverse of Three.js rotation.y = ramp.rotY
  const lx = dx * cosR - dz * sinR;
  const lz = dx * sinR + dz * cosR;

  const halfW = ramp.w * 0.5;
  const halfL = ramp.length * 0.5;

  if (Math.abs(lx) >= halfW + radius || Math.abs(lz) >= halfL + radius) {
    return { hit: false, onRamp: false, rampY: 0, x: px, z: pz, nx: 0, nz: 0, progress: 0 };
  }

  const progress = Math.max(0, Math.min(1, (lz + halfL) / ramp.length));
  const slopeY = progress * ramp.height;

  // Allow entities above the ramp lip to clear cleanly
  if (py >= ramp.height + 0.15) {
    return { hit: false, onRamp: false, rampY: 0, x: px, z: pz, nx: 0, nz: 0, progress };
  }

  // Within deck footprint horizontally
  const inDeckX = Math.abs(lx) <= halfW + 0.08;
  const inDeckZ = Math.abs(lz) <= halfL + 0.12;
  if (inDeckX && inDeckZ && (py >= slopeY - 0.62 || lz < -halfL + 0.85)) {
    return { hit: false, onRamp: true, rampY: slopeY, x: px, z: pz, nx: 0, nz: 0, progress };
  }

  // Ignore tiny low lip edge right at the ground entrance so cars/players roll up smoothly
  if (lz < -halfL + 0.55 && slopeY < 0.35) {
    return { hit: false, onRamp: inDeckX, rampY: Math.max(0, slopeY), x: px, z: pz, nx: 0, nz: 0, progress };
  }

  // Push out solidly from the closest vertical face (left side, right side, or high back wall)
  const penLeft = lx + (halfW + radius);
  const penRight = (halfW + radius) - lx;
  const penBack = (halfL + radius) - lz;

  let lnx = 0;
  let lnz = 0;
  let outLx = lx;
  let outLz = lz;

  if (penBack <= penLeft && penBack <= penRight) {
    outLz = halfL + radius;
    lnz = 1;
  } else if (penLeft < penRight) {
    outLx = -(halfW + radius);
    lnx = -1;
  } else {
    outLx = halfW + radius;
    lnx = 1;
  }

  // Transform back to world space via forward rotation.y = ramp.rotY
  const wx = ramp.x + outLx * cosR + outLz * sinR;
  const wz = ramp.z - outLx * sinR + outLz * cosR;
  const wnx = lnx * cosR + lnz * sinR;
  const wnz = -lnx * sinR + lnz * cosR;

  return { hit: true, onRamp: false, rampY: 0, x: wx, z: wz, nx: wnx, nz: wnz, progress };
}

/**
 * Returns true when a vehicle's remaining health ratio triggers the critical engine fire stage before blasting.
 */
export function shouldVehicleIgnite(healthRatio: number): boolean {
  return healthRatio <= 0.32;
}

/**
 * Smooth quadratic explosion damage/impulse falloff (1.0 at blast epicenter, 0.0 outside maxRadius).
 */
export function computeExplosionFalloff(dist: number, maxRadius: number): number {
  if (maxRadius <= 0 || dist >= maxRadius) return 0;
  const t = 1 - Math.max(0, dist) / maxRadius;
  return t * t;
}

