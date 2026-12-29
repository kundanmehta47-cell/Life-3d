import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MULTIPLAYER_ROOM,
  sanitizeCloudSave,
  sanitizeDisplayName,
  sanitizeHeroMode,
  sanitizePresencePayload,
  sanitizeSlug,
  wrapYawForSync,
} from './firebaseSanitize';

test('sanitizeDisplayName trims, normalizes whitespace, and enforces maxLength', () => {
  assert.equal(sanitizeDisplayName('  Ace   Pilot  ', 32), 'Ace Pilot');
  assert.equal(sanitizeDisplayName('', 32), 'Suncoast Player');
  assert.equal(sanitizeDisplayName('x'.repeat(80), 32).length, 32);
});

test('sanitizeSlug blocks path/junk characters and falls back cleanly', () => {
  assert.equal(sanitizeSlug('coral-v2_ok', 'coral'), 'coral-v2_ok');
  assert.equal(sanitizeSlug('../evil/id', 'coral'), 'coral');
  assert.equal(sanitizeSlug('bad id with spaces', 'coral'), 'coral');
});

test('sanitizeCloudSave enforces blueprint array caps and value bounds', () => {
  const dirty = sanitizeCloudSave(
    {
      cash: 999999999,
      bestCash: -10,
      ownedPaints: Array.from({ length: 40 }, (_, i) => `paint_${i}`),
      ownedOutfits: Array.from({ length: 30 }, (_, i) => `outfit_${i}`),
      ownedWeapons: ['fists', 'invalid' as never, 'rifle', 'smg'],
      selectedPaint: 'bad paint!',
      selectedOutfit: 'teal',
      collectiblesFound: Array.from({ length: 80 }, (_, i) => i),
      heroMode: 'batman' as never,
    },
    '  Player One  ',
  );

  assert.equal(dirty.cash, 100000000);
  assert.equal(dirty.bestCash, 100000000);
  assert.equal(dirty.ownedPaints.length, 20);
  assert.equal(dirty.ownedOutfits.length, 20);
  assert.deepEqual(dirty.ownedWeapons, ['fists', 'rifle', 'smg']);
  assert.equal(dirty.selectedPaint, 'coral');
  assert.equal(dirty.selectedOutfit, 'teal');
  assert.equal(dirty.collectiblesFound.length, 50);
  assert.equal(dirty.heroMode, 'classic');
  assert.equal(dirty.displayName, 'Player One');
});

test('sanitizePresencePayload clamps coordinates, wraps yaw, and locks room name', () => {
  const p = sanitizePresencePayload({
    displayName: 'SkyHero',
    x: 9999,
    y: 450,
    z: -9999,
    yaw: Math.PI * 10.5,
    heroMode: 'superman',
    outfit: 'cobalt',
    inVehicle: false,
    isSuperFlying: true,
    isWebSwinging: false,
    isEyeLaser: true,
  });

  assert.equal(p.room, MULTIPLAYER_ROOM);
  assert.equal(p.active, true);
  assert.equal(p.x, 350);
  assert.equal(p.y, 260);
  assert.equal(p.z, -350);
  assert.ok(p.yaw >= -Math.PI && p.yaw <= Math.PI);
  assert.equal(sanitizeHeroMode('hulk'), 'hulk');
  assert.equal(wrapYawForSync(Number.NaN), 0);
});
