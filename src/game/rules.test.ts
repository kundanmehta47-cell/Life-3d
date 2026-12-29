import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDamageWithArmor,
  calculateStuntBonus,
  canAcquireAttackToken,
  clampToWorld,
  computeAerodynamicGripBonus,
  computeDentDeformation,
  computeBonnetCrashPose,
  computeExplosionFalloff,
  computeHairSwayAngles,
  computeImpactSpinAndTilt,
  CORAL_ISLAND,
  damageTierFromHealth,
  effectiveWantedHeat,
  EMERALD_KEY,
  shouldBlastOnCrash,
  shouldIgniteOnCrash,
  evasionBonusForStars,
  formatGameClock,
  groundHeightAt,
  isInWater,
  isOnIsland,
  msToMph,
  PALMS_COVE,
  resolveCircleCircle,
  resolveCircleOBB,
  resolveCircleRect,
  resolveCircleRect3D,
  resolveEntityAgainstRamp,
  resolveVehicleCollisionImpulse,
  shouldVehicleIgnite,
  SOUTH_ATOLL,
  SUNSET_REEF,
  stepAutoLandAltitude,
  stepSuspensionSpring,
  stepWantedHeat,
  timePresetFromHour,
  wantedStarsFromHeat,
  wrapAngleDelta,
} from './rules';

test('groundHeightAt slopes smoothly into ocean east of beach while pier stays flat above water', () => {
  assert.equal(groundHeightAt(0, 0), 0);
  assert.ok(groundHeightAt(65, 0) < 0);
  assert.equal(isInWater(72, 0), true);
  assert.equal(isInWater(72, 12), false); // on wooden pier
  assert.ok(groundHeightAt(72, 12) > 0.5);
});

test('resolveCircleRect pushes circle out cleanly without NaN', () => {
  const rect = { x: 0, z: 0, w: 10, d: 10 };
  const outside = resolveCircleRect(8, 0, 1, rect);
  assert.equal(outside.hit, false);

  const overlapping = resolveCircleRect(5.4, 0, 1, rect);
  assert.equal(overlapping.hit, true);
  assert.ok(overlapping.x >= 5.99);
  assert.equal(overlapping.nx, 1);

  const inside = resolveCircleRect(0.2, 0.2, 1, rect);
  assert.equal(inside.hit, true);
  assert.ok(Number.isFinite(inside.x) && Number.isFinite(inside.z));
});

test('wanted level escalation, evasion countdown, and cash bonus work accurately', () => {
  assert.equal(wantedStarsFromHeat(0), 0);
  assert.equal(wantedStarsFromHeat(1.0), 1);
  assert.equal(wantedStarsFromHeat(4.0), 3);
  assert.equal(wantedStarsFromHeat(10.0), 5);

  const seen = stepWantedHeat(2.0, 5, true, 1);
  assert.equal(seen.evasionTimer, 0);
  assert.equal(seen.evading, false);

  const hiding = stepWantedHeat(2.0, 15.5, false, 1);
  assert.equal(hiding.clearedStars, 2);
  assert.equal(hiding.stars, 0);
  assert.equal(evasionBonusForStars(hiding.clearedStars), 240);
});

test('stepAutoLandAltitude hovers before gently descending and computeHairSwayAngles stays bounded', () => {
  const hover = stepAutoLandAltitude(18, 0, 0, 2.0, 0.05);
  assert.equal(hover.landed, false);
  assert.ok(Math.abs(hover.hoverDelayTimer - 1.95) < 1e-6);
  assert.ok(hover.y >= 17.9);

  const descend = stepAutoLandAltitude(18, 0, 0, 0, 0.1);
  assert.equal(descend.landed, false);
  assert.ok(descend.y < 18 && descend.vy < 0);

  const touchdown = stepAutoLandAltitude(0.05, 0, -1.2, 0, 0.1);
  assert.equal(touchdown.landed, true);
  assert.equal(touchdown.y, 0);
  assert.equal(touchdown.vy, 0);

  const calm = computeHairSwayAngles(0, 0, 0, 0.5, 0);
  const fast = computeHairSwayAngles(25, 4, -8, 0.5, 0);
  assert.ok(fast.pitch < calm.pitch);
  assert.ok(Math.abs(fast.pitch) <= 0.43);
  assert.ok(Math.abs(fast.roll) <= 0.29);
});

test('stunt bonus, damage armor absorption, and clock formatting match rules', () => {
  assert.equal(calculateStuntBonus(0.5, 10), 0);
  assert.ok(calculateStuntBonus(1.2, 20) >= 350);

  const hit = applyDamageWithArmor(100, 50, 40);
  assert.equal(hit.armor, 24);
  assert.equal(hit.health, 86);
  assert.equal(hit.defeated, false);

  const lethal = applyDamageWithArmor(10, 0, 25);
  assert.equal(lethal.health, 0);
  assert.equal(lethal.defeated, true);

  assert.equal(formatGameClock(16.5), '16:30');
  assert.equal(timePresetFromHour(16.5), 'golden');
  assert.equal(timePresetFromHour(22.5), 'night');
  assert.equal(msToMph(30), 95);
});

test('angle wrapping, expanded world clamping, and attack token caps hold', () => {
  assert.ok(Math.abs(wrapAngleDelta(Math.PI * 1.9) - -Math.PI * 0.1) < 1e-6);
  const clamped = clampToWorld(500, -500);
  assert.equal(clamped.x, 344);
  assert.equal(clamped.z, -344);
  assert.equal(canAcquireAttackToken(1, 1), true);
  assert.equal(canAcquireAttackToken(4, 5), false);
});

test('resolveCircleRect3D blocks below roof height and allows landing/flying above roof', () => {
  const tower = { x: 0, z: 0, w: 12, d: 12, h: 24 };
  const wallHit = resolveCircleRect3D(6.3, 12, 0, 0.8, tower);
  assert.equal(wallHit.hit, true);
  assert.ok(wallHit.x >= 6.79);
  assert.equal(wallHit.nx, 1);

  const aboveRoof = resolveCircleRect3D(2, 24.5, 0, 0.8, tower);
  assert.equal(aboveRoof.hit, false);
});

test('Coral Island, South Atoll, Emerald Key, Marina piers, and impact spin/tilt physics hold', () => {
  assert.equal(isOnIsland(CORAL_ISLAND.x, CORAL_ISLAND.z), true);
  assert.ok(groundHeightAt(CORAL_ISLAND.x, CORAL_ISLAND.z) > 1.5);
  assert.equal(isInWater(CORAL_ISLAND.x, CORAL_ISLAND.z), false);
  assert.equal(isOnIsland(SOUTH_ATOLL.x, SOUTH_ATOLL.z), true);
  assert.equal(isOnIsland(EMERALD_KEY.x, EMERALD_KEY.z), true);
  assert.ok(groundHeightAt(EMERALD_KEY.x, EMERALD_KEY.z) >= 1.45);
  assert.equal(isInWater(EMERALD_KEY.x, EMERALD_KEY.z), false);
  assert.equal(isOnIsland(PALMS_COVE.x, PALMS_COVE.z), true);
  assert.ok(groundHeightAt(PALMS_COVE.x, PALMS_COVE.z) > 1.2);
  assert.equal(isInWater(PALMS_COVE.x, PALMS_COVE.z), false);
  assert.equal(isOnIsland(SUNSET_REEF.x, SUNSET_REEF.z), true);
  assert.ok(groundHeightAt(SUNSET_REEF.x, SUNSET_REEF.z) > 1.2);
  assert.equal(isInWater(SUNSET_REEF.x, SUNSET_REEF.z), false);
  assert.ok(computeAerodynamicGripBonus(40, 40, 1.0) > computeAerodynamicGripBonus(5, 40, 1.0));
  assert.equal(isInWater(120, 0), true);
  assert.equal(isInWater(104, 100), false); // South Marina Pier
  assert.equal(isInWater(80, -108), false); // North Lighthouse Pier

  // Front-right corner impact produces noticeable yaw spin, nose pitch dive & suspension bump
  const bump = computeImpactSpinAndTilt(1.0, 2.1, -0.3, -0.95, 18, 1.4);
  assert.ok(Math.abs(bump.yawImpulse) > 0.1);
  assert.ok(bump.pitchImpulse < -0.5);
  assert.ok(bump.suspImpulse < -1.0);
});

test('suspension spring converges smoothly and vehicle impulse conserves mass ratio', () => {
  let s = { pos: 0, vel: -2.0 };
  for (let i = 0; i < 60; i++) {
    s = stepSuspensionSpring(s.pos, s.vel, 0, 80, 12, 1 / 60);
  }
  assert.ok(Math.abs(s.pos) < 0.08);
  assert.ok(Math.abs(s.vel) < 0.25);

  // Heavy SUV (mass 2.1) hits light scooter (mass 0.45) head-on
  const hit = resolveVehicleCollisionImpulse(
    0, 0, 15, 0, 2.1,
    1.8, 0, -5, 0, 0.45,
    2.6, 0.35,
  );
  assert.equal(hit.hit, true);
  assert.ok(hit.impactSpeed >= 19.9);
  assert.ok(Math.abs(hit.bvx - -5) > Math.abs(hit.avx - 15) * 3);
  assert.ok(hit.ax < 0 && hit.bx > 1.8);
});

test('solid prop circle and vehicle OBB collisions push cleanly out with accurate normals', () => {
  const pole = resolveCircleCircle(0.5, 0, 0.55, 0, 0, 0.4);
  assert.equal(pole.hit, true);
  assert.ok(pole.x >= 0.94);

  // Car centered at (0,0), halfW=1.05, halfL=2.25, yaw=0 (facing +Z)
  const sideHit = resolveCircleOBB(1.2, 0, 0.5, 0, 0, 1.05, 2.25, 0);
  assert.equal(sideHit.hit, true);
  assert.ok(sideHit.x >= 1.54);

  // Front nose hit along +Z
  const frontHit = resolveCircleOBB(0, 2.4, 0.5, 0, 0, 1.05, 2.25, 0);
  assert.equal(frontHit.hit, true);
  assert.ok(frontHit.z >= 2.74);

  // Rotated car 90 deg (now long axis lies along X)
  const rotHit = resolveCircleOBB(2.4, 0, 0.5, 0, 0, 1.05, 2.25, Math.PI * 0.5);
  assert.equal(rotHit.hit, true);
  assert.ok(rotHit.x >= 2.74);

  // Inside center ejects cleanly without NaN
  const inside = resolveCircleOBB(0, 0, 0.5, 0, 0, 1.05, 2.25, 0.4);
  assert.equal(inside.hit, true);
  assert.ok(Number.isFinite(inside.x) && Number.isFinite(inside.z));
});

test('computeDentDeformation indents near impact, protects underbody, and clamps max crush', () => {
  // Direct hit on front bumper pushes vertex inward along -Z
  const d1 = computeDentDeformation(0, 0.5, 2.1, 0, 0.5, 2.1, 0, 0.5, 2.1, 0, 0, -1, 1.2, 0.22);
  assert.equal(d1.changed, true);
  assert.ok(d1.z < 1.95);

  // Vertex far from impact is untouched
  const far = computeDentDeformation(0, 0.5, -2.0, 0, 0.5, -2.0, 0, 0.5, 2.1, 0, 0, -1, 1.2, 0.22);
  assert.equal(far.changed, false);

  // Lower floorpan is untouched
  const floor = computeDentDeformation(0, 0.08, 2.1, 0, 0.08, 2.1, 0, 0.5, 2.1, 0, 0, -1, 1.2, 0.22);
  assert.equal(floor.changed, false);

  // Repeated extreme impacts clamp cleanly to maxCrush
  let cx = 0;
  let cy = 0.5;
  let cz = 2.1;
  for (let i = 0; i < 8; i++) {
    const r = computeDentDeformation(0, 0.5, 2.1, cx, cy, cz, 0, 0.5, 2.1, 0, 0, -1, 1.4, 0.25, 0.34);
    cx = r.x;
    cy = r.y;
    cz = r.z;
  }
  assert.ok(Math.hypot(cx - 0, cy - 0.5, cz - 2.1) <= 0.341);

  assert.equal(damageTierFromHealth(1.0), 'pristine');
  assert.equal(damageTierFromHealth(0.75), 'scuffed');
  assert.equal(damageTierFromHealth(0.45), 'dented');
  assert.equal(damageTierFromHealth(0.15), 'wrecked');
});

test('resolveEntityAgainstRamp blocks side/back penetration and supports rotated slopes', () => {
  const ramp = { x: 0, z: 0, w: 6, length: 10, height: 2.4, rotY: 0 };

  // Entering cleanly from the low end (-Z) climbs the slope
  const entry = resolveEntityAgainstRamp(0, 0, -4.5, 0.5, ramp);
  assert.equal(entry.hit, false);
  assert.equal(entry.onRamp, true);
  assert.ok(entry.rampY > 0 && entry.rampY < 0.3);

  // Walking along the deck at slope height stays smoothly on ramp
  const deck = resolveEntityAgainstRamp(0, 1.2, 0, 0.5, ramp);
  assert.equal(deck.hit, false);
  assert.equal(deck.onRamp, true);
  assert.ok(Math.abs(deck.rampY - 1.2) < 0.01);

  // Hitting the tall back wall at ground level pushes solidly outward along +Z
  const backWall = resolveEntityAgainstRamp(0, 0, 4.9, 0.6, ramp);
  assert.equal(backWall.hit, true);
  assert.ok(backWall.z >= 5.59);
  assert.equal(Math.round(backWall.nz), 1);

  // Hitting the side wall near the tall end pushes solidly outward along +X
  const sideWall = resolveEntityAgainstRamp(2.8, 0, 2.5, 0.6, ramp);
  assert.equal(sideWall.hit, true);
  assert.ok(sideWall.x >= 3.59);

  // Rotated ramp (rotY = +PI/2): local +Z points along world +X (high lip at +X, low end at -X)
  const rotRamp = { x: 0, z: 0, w: 6, length: 10, height: 2.4, rotY: Math.PI * 0.5 };
  const rotEntry = resolveEntityAgainstRamp(-4.5, 0, 0, 0.5, rotRamp);
  assert.equal(rotEntry.hit, false);
  assert.equal(rotEntry.onRamp, true);
  const rotBack = resolveEntityAgainstRamp(4.9, 0, 0, 0.6, rotRamp);
  assert.equal(rotBack.hit, true);
  assert.ok(rotBack.x >= 5.59);

  // Fire ignition & blast falloff helpers
  assert.equal(shouldVehicleIgnite(0.5), false);
  assert.equal(shouldVehicleIgnite(0.32), true);
  assert.equal(shouldVehicleIgnite(0.05), true);
  assert.equal(computeExplosionFalloff(0, 12), 1);
  assert.ok(computeExplosionFalloff(6, 12) > 0.2 && computeExplosionFalloff(6, 12) < 0.3);
  assert.equal(computeExplosionFalloff(12, 12), 0);
});

test('6-7 crash blast rule, bonnet crash bend pose, and No Police mode clamp hold', () => {
  // Normal 6-crash car never blasts prematurely on crashes 1..5, ignites on 5th, blasts on 6th
  for (let c = 0; c <= 4; c++) {
    assert.equal(shouldIgniteOnCrash(c, 6), false);
    assert.equal(shouldBlastOnCrash(c, 6), false);
  }
  assert.equal(shouldIgniteOnCrash(5, 6), true);
  assert.equal(shouldBlastOnCrash(5, 6), false);
  assert.equal(shouldBlastOnCrash(6, 6), true);

  // Heavy 7-crash vehicle ignites on 6th, blasts on 7th
  assert.equal(shouldIgniteOnCrash(6, 7), true);
  assert.equal(shouldBlastOnCrash(6, 7), false);
  assert.equal(shouldBlastOnCrash(7, 7), true);

  // Bonnet stays closed at 0 damage and lifts/bends open with damage
  const closed = computeBonnetCrashPose(0);
  assert.equal(closed.pitch, 0);
  assert.equal(closed.liftY, 0);
  const crumpled = computeBonnetCrashPose(0.8);
  assert.ok(crumpled.pitch < -0.35);
  assert.ok(crumpled.liftY > 0.08);

  // No Police mode strictly forces wanted heat to zero
  assert.equal(effectiveWantedHeat(7.5, false), 0);
  assert.equal(effectiveWantedHeat(7.5, true), 7.5);
  assert.equal(effectiveWantedHeat(15, true), 10);
});



