import type { HeroMode, SaveData, WeaponId } from './types';

export const MULTIPLAYER_ROOM = 'suncoast-main' as const;

const SLUG_RE = /^[a-zA-Z0-9_-]+$/;
const VALID_HEROES = new Set<HeroMode>(['classic', 'spiderman', 'hulk', 'superman']);
const VALID_WEAPONS = new Set<WeaponId>(['fists', 'pistol', 'smg', 'shotgun', 'rifle']);

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

export function sanitizeSlug(val: unknown, fallback: string, maxLen = 32): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim().slice(0, maxLen);
  if (trimmed.length === 0 || !SLUG_RE.test(trimmed)) return fallback;
  return trimmed;
}

export function sanitizeDisplayName(raw: string | null | undefined, maxLen = 32): string {
  const cleaned = (raw ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : 'Suncoast Player';
}

export function sanitizeHeroMode(val: unknown): HeroMode {
  return typeof val === 'string' && VALID_HEROES.has(val as HeroMode)
    ? (val as HeroMode)
    : 'classic';
}

export function wrapYawForSync(yaw: number): number {
  if (!Number.isFinite(yaw)) return 0;
  let w = yaw % (Math.PI * 2);
  if (w > Math.PI) w -= Math.PI * 2;
  if (w < -Math.PI) w += Math.PI * 2;
  return clamp(w, -20, 20);
}

export interface SanitizedCloudSave {
  displayName: string;
  cash: number;
  bestCash: number;
  ownedPaints: string[];
  ownedOutfits: string[];
  ownedWeapons: WeaponId[];
  selectedPaint: string;
  selectedOutfit: string;
  collectiblesFound: number[];
  heroMode: HeroMode;
}

export function sanitizeCloudSave(save: SaveData, displayName: string): SanitizedCloudSave {
  const paints = Array.from(
    new Set(save.ownedPaints.map((p) => sanitizeSlug(p, 'coral', 32))),
  ).slice(0, 20);
  if (paints.length === 0) paints.push('coral');

  const outfits = Array.from(
    new Set(save.ownedOutfits.map((o) => sanitizeSlug(o, 'cream', 32))),
  ).slice(0, 20);
  if (outfits.length === 0) outfits.push('cream');

  const weapons = Array.from(
    new Set(save.ownedWeapons.filter((w): w is WeaponId => VALID_WEAPONS.has(w))),
  ).slice(0, 10);
  if (weapons.length === 0) weapons.push('fists');

  const collectibles = Array.from(
    new Set(
      save.collectiblesFound
        .filter((n) => typeof n === 'number' && Number.isFinite(n))
        .map((n) => Math.round(n)),
    ),
  ).slice(0, 50);

  return {
    displayName: sanitizeDisplayName(displayName, 40),
    cash: Math.round(clamp(save.cash, 0, 100000000)),
    bestCash: Math.round(clamp(Math.max(save.bestCash, save.cash), 0, 100000000)),
    ownedPaints: paints,
    ownedOutfits: outfits,
    ownedWeapons: weapons,
    selectedPaint: sanitizeSlug(save.selectedPaint, 'coral', 32),
    selectedOutfit: sanitizeSlug(save.selectedOutfit, 'cream', 32),
    collectiblesFound: collectibles,
    heroMode: sanitizeHeroMode(save.heroMode),
  };
}

export interface LocalPresenceState {
  displayName: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  heroMode: HeroMode;
  outfit: string;
  inVehicle: boolean;
  isSuperFlying: boolean;
  isWebSwinging: boolean;
  isEyeLaser: boolean;
}

export function sanitizePresencePayload(state: LocalPresenceState): LocalPresenceState & {
  room: typeof MULTIPLAYER_ROOM;
  active: boolean;
} {
  return {
    displayName: sanitizeDisplayName(state.displayName, 32),
    room: MULTIPLAYER_ROOM,
    active: true,
    x: Number(clamp(state.x, -350, 350).toFixed(2)),
    y: Number(clamp(state.y, -15, 260).toFixed(2)),
    z: Number(clamp(state.z, -350, 350).toFixed(2)),
    yaw: Number(wrapYawForSync(state.yaw).toFixed(3)),
    heroMode: sanitizeHeroMode(state.heroMode),
    outfit: sanitizeSlug(state.outfit, 'cream', 32),
    inVehicle: Boolean(state.inVehicle),
    isSuperFlying: Boolean(state.isSuperFlying),
    isWebSwinging: Boolean(state.isWebSwinging),
    isEyeLaser: Boolean(state.isEyeLaser),
  };
}
