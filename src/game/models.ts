import * as THREE from 'three';
import { type BuildingDef, type HeroMode, type VehicleKind } from './types';
import { type ProceduralTextureSet } from './textures';
import { computeBonnetCrashPose, computeDentDeformation, damageTierFromHealth } from './rules';

// Shared static PBR materials (huge draw-call & shader compile savings across 70+ vehicles & city)
const SHARED_TRIM_MAT = new THREE.MeshStandardMaterial({ color: 0x13171f, roughness: 0.72, metalness: 0.22 });
const SHARED_CHROME_MAT = new THREE.MeshStandardMaterial({ color: 0xf2f6fb, metalness: 0.94, roughness: 0.12 });
const SHARED_GLASS_MAT = new THREE.MeshPhysicalMaterial({
  color: 0x0c1928,
  metalness: 0.35,
  roughness: 0.05,
  clearcoat: 1.0,
  transparent: true,
  opacity: 0.86,
});
const SHARED_RUBBER_MAT = new THREE.MeshStandardMaterial({ color: 0x131519, roughness: 0.92, metalness: 0.02 });
const SHARED_BRAKE_MAT = new THREE.MeshStandardMaterial({ color: 0x9aa4b0, metalness: 0.85, roughness: 0.35 });
const SHARED_PLATE_MAT = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.5 });
const SHARED_CALIPER_MAT = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35, metalness: 0.3 });
const SHARED_WHITE_MAT = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22, metalness: 0.16 });
const SHARED_TEAK_MAT = new THREE.MeshStandardMaterial({ color: 0xb98552, roughness: 0.68 });
const SHARED_SUNPAD_MAT = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.78 });
const SHARED_INTERIOR_MAT = new THREE.MeshStandardMaterial({ color: 0x12151c, roughness: 0.9 });
const SHARED_POLICE_STRIPE_MAT = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.28 });
const SHARED_DARK_METAL_MAT = new THREE.MeshStandardMaterial({ color: 0x242830, metalness: 0.8, roughness: 0.3 });
const SHARED_GRIP_MAT = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.8 });
const SHARED_MUZZLE_MAT = new THREE.MeshBasicMaterial({ color: 0xffe484, transparent: true, opacity: 0.9 });
const SHARED_LASER_MAT = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: 0.72 });
const SHARED_LEDGE_MAT = new THREE.MeshStandardMaterial({ color: 0xd5cbc0, roughness: 0.84 });
const SHARED_CROWN_MAT = new THREE.MeshStandardMaterial({ color: 0xe6e0d6, roughness: 0.72 });
const SHARED_AC_MAT = new THREE.MeshStandardMaterial({ color: 0x8d99a6, metalness: 0.4, roughness: 0.6 });
const SHARED_SPIRE_MAT = new THREE.MeshStandardMaterial({ color: 0xd0d8e0, metalness: 0.85, roughness: 0.2 });
const SHARED_PALM_TRUNK_MAT = new THREE.MeshStandardMaterial({ color: 0x7a5c40, roughness: 0.92 });
const SHARED_PALM_LEAF_MAT = new THREE.MeshStandardMaterial({ color: 0x2a763c, roughness: 0.64, side: THREE.DoubleSide });
const SHARED_PALM_DARK_LEAF_MAT = new THREE.MeshStandardMaterial({ color: 0x1f5f2e, roughness: 0.68, side: THREE.DoubleSide });
const SHARED_PALM_NUT_MAT = new THREE.MeshStandardMaterial({ color: 0x5c3e24, roughness: 0.85 });
const SHARED_LAMP_METAL_MAT = new THREE.MeshStandardMaterial({ color: 0x262c36, metalness: 0.76, roughness: 0.32 });
const SHARED_BENCH_WOOD_MAT = new THREE.MeshStandardMaterial({ color: 0x8b623c, roughness: 0.8 });
const SHARED_BENCH_IRON_MAT = new THREE.MeshStandardMaterial({ color: 0x222832, metalness: 0.75, roughness: 0.35 });
const SHARED_LIGHT_BOX_MAT = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.6 });
const SHARED_SIGN_RED_MAT = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
const SHARED_SIGN_AMBER_MAT = new THREE.MeshBasicMaterial({ color: 0xf5b82e });
const SHARED_SIGN_GREEN_MAT = new THREE.MeshBasicMaterial({ color: 0x22c55e });
const SHARED_CAPE_MAT = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.58, side: THREE.DoubleSide });
const SHARED_EYE_GLOW_MAT = new THREE.MeshBasicMaterial({ color: 0xff2222 });
const SHARED_SPIDEY_EYE_MAT = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
const SHARED_SPIDEY_TRIM_MAT = new THREE.MeshBasicMaterial({ color: 0x0f172a });

// Shared static character & palm geometries (dramatically lowers RAM & draw-setup overhead)
const SHARED_LEG_GEO = new THREE.CapsuleGeometry(0.088, 0.44, 6, 12);
const SHARED_SHOE_GEO = new THREE.CapsuleGeometry(0.068, 0.14, 6, 10);
const SHARED_TORSO_GEO = new THREE.CylinderGeometry(0.24, 0.19, 0.62, 16);
const SHARED_NECK_GEO = new THREE.CylinderGeometry(0.075, 0.085, 0.14, 14);
const SHARED_BELT_GEO = new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16);
const SHARED_ARM_GEO = new THREE.CapsuleGeometry(0.072, 0.38, 6, 12);
const SHARED_HAND_GEO = new THREE.SphereGeometry(0.068, 12, 10);
const SHARED_SKULL_GEO = new THREE.SphereGeometry(0.175, 20, 16);
const SHARED_HAIR_GEO = new THREE.SphereGeometry(0.184, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56);
const SHARED_HAIR_BACK_GEO = new THREE.SphereGeometry(0.18, 18, 14, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.35, Math.PI * 0.42);
const SHARED_HAIR_SWEEP_GEO = new THREE.CapsuleGeometry(0.068, 0.18, 6, 12);
const SHARED_HAIR_LONG_GEO = new THREE.CylinderGeometry(0.175, 0.195, 0.28, 16, 1, false, Math.PI * 0.45, Math.PI * 1.1);
const SHARED_HAIR_BUN_GEO = new THREE.SphereGeometry(0.088, 14, 12);
const SHARED_HAIR_CURL_GEO = new THREE.SphereGeometry(0.055, 10, 8);
const SHARED_NOSE_GEO = new THREE.SphereGeometry(0.026, 12, 10);
const SHARED_EAR_GEO = new THREE.SphereGeometry(0.032, 10, 8);
const SHARED_BROW_GEO = (() => {
  const g = new THREE.CapsuleGeometry(0.0085, 0.044, 4, 8);
  g.rotateZ(Math.PI / 2);
  return g;
})();
const SHARED_EYE_WHITE_GEO = new THREE.SphereGeometry(0.024, 12, 10);
const SHARED_EYE_IRIS_GEO = new THREE.SphereGeometry(0.013, 10, 8);
const SHARED_LIP_GEO = (() => {
  const g = new THREE.CapsuleGeometry(0.0085, 0.046, 4, 8);
  g.rotateZ(Math.PI / 2);
  return g;
})();
const SHARED_HELMET_GEO = new THREE.SphereGeometry(0.195, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62);
const SHARED_CAP_GEO = new THREE.CylinderGeometry(0.175, 0.17, 0.1, 18);
const SHARED_BRIM_GEO = (() => {
  const g = new THREE.CylinderGeometry(0.135, 0.145, 0.022, 16, 1, false, -Math.PI * 0.48, Math.PI * 0.96);
  g.scale(0.92, 1, 1.15);
  return g;
})();
const SHARED_SHADES_GEO = (() => {
  const g = new THREE.CapsuleGeometry(0.034, 0.18, 4, 10);
  g.rotateZ(Math.PI / 2);
  g.scale(1, 0.95, 0.72);
  return g;
})();
const SHARED_VEST_GEO = (() => {
  const g = new THREE.CylinderGeometry(0.24, 0.22, 0.44, 16);
  g.scale(1.08, 1, 0.74);
  return g;
})();
const SHARED_BADGE_GEO = new THREE.CylinderGeometry(0.034, 0.034, 0.02, 12);
const SHARED_CAPE_GEO = (() => {
  const g = new THREE.PlaneGeometry(0.56, 1.06, 6, 8);
  g.translate(0, -0.52, 0);
  return g;
})();
const SHARED_EYE_GLOW_GEO = new THREE.SphereGeometry(0.024, 10, 8);
const SHARED_SPIDEY_TRIM_GEO = (() => {
  const g = new THREE.SphereGeometry(0.056, 12, 10);
  g.scale(1.18, 0.82, 0.26);
  return g;
})();
const SHARED_SPIDEY_LENS_GEO = (() => {
  const g = new THREE.SphereGeometry(0.044, 12, 10);
  g.scale(1.14, 0.74, 0.3);
  return g;
})();
const SHARED_PSLIDE_GEO = new THREE.BoxGeometry(0.065, 0.085, 0.3);
const SHARED_PGRIP_GEO = new THREE.BoxGeometry(0.055, 0.14, 0.08);
const SHARED_SBODY_GEO = new THREE.BoxGeometry(0.09, 0.12, 0.42);
const SHARED_SMAG_GEO = new THREE.BoxGeometry(0.055, 0.22, 0.07);
const SHARED_MUZZLE_GEO = new THREE.SphereGeometry(0.14, 6, 6);
const SHARED_LASER_GEO = (() => {
  const g = new THREE.BoxGeometry(0.025, 0.025, 18);
  g.translate(0, 0, 9);
  return g;
})();

const SHARED_EYE_WHITE_MAT = new THREE.MeshStandardMaterial({ color: 0xf7f5f2, roughness: 0.18 });
const SHARED_EYE_IRIS_MAT = new THREE.MeshStandardMaterial({ color: 0x261b14, roughness: 0.12 });
const SHARED_LIP_MAT = new THREE.MeshStandardMaterial({ color: 0xa8645a, roughness: 0.48 });
const SHARED_FEMALE_LIP_MAT = new THREE.MeshStandardMaterial({ color: 0xbe6d6a, roughness: 0.36 });
const SHARED_SHEARLING_MAT = new THREE.MeshStandardMaterial({ color: 0xe6dac0, roughness: 0.96, metalness: 0.0 });
const SHARED_BOOT_MAT = new THREE.MeshStandardMaterial({ color: 0x4b2f20, roughness: 0.62, metalness: 0.06 });
const SHARED_HEEL_MAT = new THREE.MeshStandardMaterial({ color: 0xf1ece6, roughness: 0.28, metalness: 0.08 });
const SHARED_CROP_TEE_MAT = new THREE.MeshStandardMaterial({ color: 0xf6f6f3, roughness: 0.72, metalness: 0.0 });
const SHARED_BELT_LEATHER_MAT = new THREE.MeshStandardMaterial({ color: 0x4a2f1d, roughness: 0.58, metalness: 0.08 });
const SHARED_BRASS_MAT = new THREE.MeshStandardMaterial({ color: 0xd4a94f, roughness: 0.28, metalness: 0.88 });
const SHARED_F1_YELLOW_MAT = new THREE.MeshPhysicalMaterial({
  color: 0xfacc15,
  roughness: 0.18,
  metalness: 0.18,
  clearcoat: 1.0,
  clearcoatRoughness: 0.05,
});
const SHARED_F1_RED_MAT = new THREE.MeshPhysicalMaterial({
  color: 0xe11d48,
  roughness: 0.2,
  metalness: 0.2,
  clearcoat: 1.0,
});
const SHARED_HYPER_WHITE_SEAT_MAT = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.46, metalness: 0.05 });
const SHARED_BEACON_MAT = new THREE.MeshBasicMaterial({ color: 0xff3b3b });
const SHARED_PODIUM_MAT = new THREE.MeshStandardMaterial({ color: 0x3b4554, roughness: 0.48, metalness: 0.24 });
const SHARED_STORE_GLASS_MAT = new THREE.MeshPhysicalMaterial({
  color: 0x7da4c2,
  metalness: 0.62,
  roughness: 0.14,
  clearcoat: 1.0,
  envMapIntensity: 1.25,
});
const SHARED_MISTRAL_DRL_MAT = new THREE.MeshBasicMaterial({ color: 0xf8fbff });
const SHARED_MISTRAL_TAIL_MAT = new THREE.MeshBasicMaterial({ color: 0xff1e2d });
const SHARED_TRI_BLUE_MAT = new THREE.MeshBasicMaterial({ color: 0x1d4ed8 });
const SHARED_TRI_WHITE_MAT = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
const SHARED_TRI_RED_MAT = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
const SHARED_HELMET_VISOR_MAT = new THREE.MeshPhysicalMaterial({ color: 0x0b101b, metalness: 0.9, roughness: 0.06, clearcoat: 1.0 });

// Smooth sculpted anatomical head (jawline taper, slight cranium fullness, rounded chin)
const SHARED_SCULPT_HEAD_GEO = (() => {
  const g = new THREE.SphereGeometry(0.168, 22, 18);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    if (y < 0) {
      const t = Math.min(1, -y / 0.168);
      // Taper lower face into realistic sculpted jaw & chin
      x *= 1 - t * 0.27;
      z *= 1 - t * 0.08;
      if (z > 0) z += t * 0.018 * (1 - Math.abs(x) / 0.18); // subtle chin projection
      y *= 1.08;
    } else {
      const t = y / 0.168;
      x *= 0.94 + Math.sin(t * Math.PI) * 0.04;
      y *= 1.04;
      if (z < 0) z *= 1.06; // fuller back of skull
    }
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
})();

// Sculpted anatomical female head (softer narrow jaw & higher cheekbones)
const SHARED_FEMALE_HEAD_GEO = (() => {
  const g = new THREE.SphereGeometry(0.156, 22, 18);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    if (y < 0) {
      const t = Math.min(1, -y / 0.156);
      x *= 1 - t * 0.34;
      z *= 1 - t * 0.06;
      if (z > 0) z += t * 0.02 * (1 - Math.abs(x) / 0.16);
      y *= 1.07;
    } else {
      x *= 0.94;
      y *= 1.05;
      if (z < 0) z *= 1.07;
    }
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
})();

// Anatomical sculpted male torso (broad chest, tapered waist, slight hip base)
const SHARED_MALE_TORSO_GEO = (() => {
  const pts = [
    new THREE.Vector2(0.01, -0.31),
    new THREE.Vector2(0.175, -0.3),
    new THREE.Vector2(0.185, -0.18),
    new THREE.Vector2(0.18, -0.05),
    new THREE.Vector2(0.205, 0.1),
    new THREE.Vector2(0.23, 0.22),
    new THREE.Vector2(0.215, 0.3),
    new THREE.Vector2(0.1, 0.32),
    new THREE.Vector2(0.01, 0.32),
  ];
  const g = new THREE.LatheGeometry(pts, 20);
  g.scale(1.12, 1.0, 0.68);
  g.computeVertexNormals();
  return g;
})();

// Anatomical sculpted female waist & cropped torso (narrow waist, curved bust & ribs)
const SHARED_FEMALE_TORSO_TOP_GEO = (() => {
  const pts = [
    new THREE.Vector2(0.01, -0.01),
    new THREE.Vector2(0.132, 0.0),
    new THREE.Vector2(0.145, 0.06),
    new THREE.Vector2(0.178, 0.14),
    new THREE.Vector2(0.182, 0.22),
    new THREE.Vector2(0.165, 0.285),
    new THREE.Vector2(0.085, 0.31),
    new THREE.Vector2(0.01, 0.31),
  ];
  const g = new THREE.LatheGeometry(pts, 20);
  g.scale(1.06, 1.0, 0.72);
  g.computeVertexNormals();
  return g;
})();

const SHARED_FEMALE_MIDRIFF_GEO = (() => {
  const pts = [
    new THREE.Vector2(0.01, -0.12),
    new THREE.Vector2(0.168, -0.11),
    new THREE.Vector2(0.142, -0.04),
    new THREE.Vector2(0.126, 0.04),
    new THREE.Vector2(0.132, 0.11),
    new THREE.Vector2(0.01, 0.11),
  ];
  const g = new THREE.LatheGeometry(pts, 20);
  g.scale(1.08, 1.0, 0.72);
  g.computeVertexNormals();
  return g;
})();

const SHARED_FEMALE_SHORTS_GEO = (() => {
  const pts = [
    new THREE.Vector2(0.01, -0.1),
    new THREE.Vector2(0.195, -0.09),
    new THREE.Vector2(0.205, 0.0),
    new THREE.Vector2(0.182, 0.085),
    new THREE.Vector2(0.17, 0.12),
    new THREE.Vector2(0.01, 0.12),
  ];
  const g = new THREE.LatheGeometry(pts, 20);
  g.scale(1.08, 1.0, 0.76);
  g.computeVertexNormals();
  return g;
})();

// Articulated thigh + calf geometries (zero straight cylinder legs!)
const SHARED_MALE_THIGH_GEO = new THREE.CylinderGeometry(0.092, 0.074, 0.38, 14);
const SHARED_MALE_CALF_GEO = new THREE.CylinderGeometry(0.072, 0.06, 0.37, 14);
const SHARED_MALE_UPPER_ARM_GEO = new THREE.CylinderGeometry(0.074, 0.06, 0.28, 12);
const SHARED_MALE_FOREARM_GEO = new THREE.CylinderGeometry(0.056, 0.045, 0.26, 12);
const SHARED_FEMALE_THIGH_GEO = new THREE.CylinderGeometry(0.088, 0.062, 0.39, 16);
const SHARED_FEMALE_CALF_GEO = new THREE.CylinderGeometry(0.06, 0.036, 0.39, 16);
const SHARED_FEMALE_UPPER_ARM_GEO = new THREE.CylinderGeometry(0.048, 0.04, 0.26, 12);
const SHARED_FEMALE_FOREARM_GEO = new THREE.CylinderGeometry(0.039, 0.03, 0.25, 12);
const SHARED_FEMALE_SLEEVE_GEO = new THREE.CylinderGeometry(0.058, 0.052, 0.15, 12);
const SHARED_MALE_BOOT_UPPER_GEO = new THREE.CapsuleGeometry(0.058, 0.12, 6, 10);
const SHARED_MALE_BOOT_SOLE_GEO = new THREE.CylinderGeometry(0.06, 0.062, 0.25, 12);
SHARED_MALE_BOOT_SOLE_GEO.rotateX(Math.PI / 2);
SHARED_MALE_BOOT_SOLE_GEO.scale(1.0, 0.36, 1.0);
const SHARED_MALE_BEARD_GEO = (() => {
  const g = new THREE.SphereGeometry(0.172, 18, 12, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.56, Math.PI * 0.44);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    pos.setXYZ(i, x * 0.86, y * 1.12 - 0.012, z * 1.04 + 0.014);
  }
  g.computeVertexNormals();
  return g;
})();

const SHARED_HAIR_LOCK_GEO = (() => {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.012, -0.06, -0.01),
    new THREE.Vector3(0.02, -0.14, 0.008),
    new THREE.Vector3(0.01, -0.21, 0.028),
  ]);
  const g = new THREE.TubeGeometry(curve, 10, 0.026, 7, false);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.min(1, Math.max(0, -y / 0.21));
    const taper = 1.0 - t * 0.65;
    pos.setX(i, pos.getX(i) * taper);
    pos.setZ(i, pos.getZ(i) * (0.65 + (1 - t) * 0.35));
  }
  g.computeVertexNormals();
  return g;
})();

const SHARED_PALM_SEG_GEOS = Array.from({ length: 6 }, (_, i) =>
  new THREE.CylinderGeometry(0.25 - i * 0.028, 0.28 - i * 0.028, 1.45, 7),
);
const SHARED_PALM_BLADE1_GEO = new THREE.BoxGeometry(0.76, 0.06, 2.35);
const SHARED_PALM_BLADE2_GEO = new THREE.BoxGeometry(0.54, 0.05, 2.0);
const SHARED_PALM_TIP_GEO = new THREE.BoxGeometry(0.3, 0.04, 1.15);
const SHARED_PALM_NUT_GEO = new THREE.SphereGeometry(0.16, 6, 6);

const facadeMapCache = new Map<string, THREE.CanvasTexture>();
const storeMatCache = new Map<string, THREE.MeshPhysicalMaterial>();
const facadeEmisCache = new Map<string, THREE.CanvasTexture>();
const facadeBumpCache = new Map<string, THREE.CanvasTexture>();
const facadeRoughCache = new Map<string, THREE.CanvasTexture>();
const roundedBoxCache = new Map<string, THREE.BufferGeometry>();
const carBodyGeoCache = new Map<string, THREE.BufferGeometry>();
const wheelGeoCache = new Map<string, {
  tire: THREE.BufferGeometry;
  rim: THREE.BufferGeometry;
  rotor: THREE.BufferGeometry;
  caliper: THREE.BufferGeometry;
  spoke: THREE.BufferGeometry;
  cap: THREE.BufferGeometry;
}>();
const wellGeoCache = new Map<string, THREE.BufferGeometry>();
const shadowPlaneGeoCache = new Map<string, THREE.BufferGeometry>();

/**
 * Averages vertex normals across duplicate ExtrudeGeometry vertices within a crease angle,
 * turning faceted bevel strips into silky showroom-smooth automotive curves at zero runtime cost.
 */
function smoothBodyNormals(geo: THREE.BufferGeometry, creaseDeg = 52) {
  geo.computeVertexNormals();
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const count = pos.count;
  const buckets = new Map<string, number[]>();

  for (let i = 0; i < count; i++) {
    const k = `${Math.round(pos.getX(i) * 500)},${Math.round(pos.getY(i) * 500)},${Math.round(pos.getZ(i) * 500)}`;
    let list = buckets.get(k);
    if (!list) {
      list = [];
      buckets.set(k, list);
    }
    list.push(i);
  }

  const cosThresh = Math.cos((creaseDeg * Math.PI) / 180);
  const outX = new Float32Array(count);
  const outY = new Float32Array(count);
  const outZ = new Float32Array(count);

  for (const list of buckets.values()) {
    if (list.length <= 1) {
      const idx = list[0];
      outX[idx] = norm.getX(idx);
      outY[idx] = norm.getY(idx);
      outZ[idx] = norm.getZ(idx);
      continue;
    }
    for (let a = 0; a < list.length; a++) {
      const ia = list[a];
      const ax = norm.getX(ia);
      const ay = norm.getY(ia);
      const az = norm.getZ(ia);
      let sx = ax;
      let sy = ay;
      let sz = az;
      for (let b = 0; b < list.length; b++) {
        if (a === b) continue;
        const ib = list[b];
        const bx = norm.getX(ib);
        const by = norm.getY(ib);
        const bz = norm.getZ(ib);
        if (ax * bx + ay * by + az * bz >= cosThresh) {
          sx += bx;
          sy += by;
          sz += bz;
        }
      }
      const len = Math.hypot(sx, sy, sz) || 1;
      outX[ia] = sx / len;
      outY[ia] = sy / len;
      outZ[ia] = sz / len;
    }
  }

  for (let i = 0; i < count; i++) {
    norm.setXYZ(i, outX[i], outY[i], outZ[i]);
  }
  norm.needsUpdate = true;
}

function getRoundedBoxGeo(w: number, h: number, d: number, r = 0.08, segs = 3): THREE.BufferGeometry {
  const key = `${w.toFixed(2)}_${h.toFixed(2)}_${d.toFixed(2)}_${r.toFixed(2)}_${segs}`;
  let geo = roundedBoxCache.get(key);
  if (!geo) {
    const cr = Math.min(r, w * 0.42, h * 0.42, d * 0.42);
    const hw = w * 0.5 - cr;
    const hh = h * 0.5 - cr;
    const sh = new THREE.Shape();
    sh.moveTo(-hw, -hh - cr);
    sh.lineTo(hw, -hh - cr);
    sh.quadraticCurveTo(hw + cr, -hh - cr, hw + cr, -hh);
    sh.lineTo(hw + cr, hh);
    sh.quadraticCurveTo(hw + cr, hh + cr, hw, hh + cr);
    sh.lineTo(-hw, hh + cr);
    sh.quadraticCurveTo(-hw - cr, hh + cr, -hw - cr, hh);
    sh.lineTo(-hw - cr, -hh);
    sh.quadraticCurveTo(-hw - cr, -hh - cr, -hw, -hh - cr);
    geo = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.01, d - cr * 2),
      bevelEnabled: true,
      bevelThickness: cr,
      bevelSize: cr * 0.5,
      bevelSegments: segs,
      curveSegments: Math.max(4, segs * 2),
    });
    geo.center();
    smoothBodyNormals(geo, 52);
    roundedBoxCache.set(key, geo);
  }
  return geo;
}

function getSharedWheelGeos(radius: number, width: number) {
  const key = `${radius.toFixed(2)}_${width.toFixed(2)}`;
  let entry = wheelGeoCache.get(key);
  if (!entry) {
    const tire = new THREE.CylinderGeometry(radius, radius, width, 28);
    tire.rotateZ(Math.PI / 2);
    const rim = new THREE.CylinderGeometry(radius * 0.65, radius * 0.65, width + 0.015, 24);
    rim.rotateZ(Math.PI / 2);
    const rotor = new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, width + 0.025, 18);
    rotor.rotateZ(Math.PI / 2);
    const caliper = new THREE.CapsuleGeometry(radius * 0.07, radius * 0.14, 4, 8);
    const spoke = new THREE.CapsuleGeometry(0.026, radius * 0.5, 4, 8);
    spoke.rotateX(Math.PI / 2);
    const cap = new THREE.CylinderGeometry(radius * 0.14, radius * 0.14, width + 0.05, 14);
    cap.rotateZ(Math.PI / 2);
    entry = { tire, rim, rotor, caliper, spoke, cap };
    wheelGeoCache.set(key, entry);
  }
  return entry;
}

export function clearModelTextureCaches() {
  facadeMapCache.forEach((t) => t.dispose());
  facadeMapCache.clear();
  storeMatCache.forEach((m) => m.dispose());
  storeMatCache.clear();
  facadeEmisCache.forEach((t) => t.dispose());
  facadeEmisCache.clear();
  facadeBumpCache.forEach((t) => t.dispose());
  facadeBumpCache.clear();
  facadeRoughCache.forEach((t) => t.dispose());
  facadeRoughCache.clear();
  roundedBoxCache.forEach((g) => g.dispose());
  roundedBoxCache.clear();
  carBodyGeoCache.forEach((g) => g.dispose());
  carBodyGeoCache.clear();
  wheelGeoCache.forEach((e) => {
    e.tire.dispose();
    e.rim.dispose();
    e.rotor.dispose();
    e.caliper.dispose();
    e.spoke.dispose();
    e.cap.dispose();
  });
  wheelGeoCache.clear();
  wellGeoCache.forEach((g) => g.dispose());
  wellGeoCache.clear();
  shadowPlaneGeoCache.forEach((g) => g.dispose());
  shadowPlaneGeoCache.clear();
}

export interface VehicleRig {
  group: THREE.Group;
  bodyPaintMat: THREE.MeshPhysicalMaterial;
  bodyMesh?: THREE.Mesh;
  baseBodyGeo?: THREE.BufferGeometry;
  dentBasePositions?: Float32Array;
  dentCount: number;
  scuffLevel: number;
  baseColorHex: number;
  basePaintMap?: THREE.Texture | null;
  baseRoughness?: number;
  baseMetalness?: number;
  bodyLocalY: number;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  headlightMats: THREE.MeshStandardMaterial[];
  taillightMat: THREE.MeshStandardMaterial;
  sirenRed?: THREE.MeshStandardMaterial;
  sirenBlue?: THREE.MeshStandardMaterial;
  mainRotor?: THREE.Object3D;
  tailRotor?: THREE.Object3D;
  bodyTiltGroup: THREE.Group;
  shadowDisc: THREE.Mesh;
  driverDoorPivot?: THREE.Object3D;
  bonnetPivot?: THREE.Object3D;
  bonnetBaseY?: number;
  bonnetDamage?: number;
  glassMeshes: THREE.Mesh[];
  glassBroken: boolean;
  seatedDriver?: THREE.Group;
  staticHelmetGroup?: THREE.Group;
  seatOffset?: { x: number; y: number; z: number; scale?: number; openTop?: boolean };
}

const SHARED_OPEN_GLASS_MAT = new THREE.MeshPhysicalMaterial({
  color: 0xcbe8f6,
  roughness: 0.06,
  metalness: 0.05,
  transmission: 0.0,
  transparent: true,
  opacity: 0.34,
  envMapIntensity: 1.5,
  depthWrite: false,
});

const DRIVER_TORSO_GEO = new THREE.CapsuleGeometry(0.16, 0.28, 4, 8);
const DRIVER_HEAD_GEO = new THREE.SphereGeometry(0.135, 10, 8);
const DRIVER_HAIR_GEO = new THREE.SphereGeometry(0.145, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
const DRIVER_ARM_GEO = new THREE.CapsuleGeometry(0.05, 0.3, 4, 6);
const DRIVER_SKIN_MAT = new THREE.MeshStandardMaterial({ color: 0xe3b391, roughness: 0.58 });
const DRIVER_HAIR_MAT = new THREE.MeshStandardMaterial({ color: 0x241d19, roughness: 0.6 });
const DRIVER_SHIRT_PALETTE = [
  new THREE.MeshStandardMaterial({ color: 0x2b4d78, roughness: 0.72 }),
  new THREE.MeshStandardMaterial({ color: 0x7c2f36, roughness: 0.72 }),
  new THREE.MeshStandardMaterial({ color: 0x2b5f4a, roughness: 0.72 }),
  new THREE.MeshStandardMaterial({ color: 0x383c46, roughness: 0.72 }),
  new THREE.MeshStandardMaterial({ color: 0xc8c3ba, roughness: 0.72 }),
];

function createCompactSeatedDriver(variantIdx: number, isPolice = false): THREE.Group {
  const g = new THREE.Group();
  const shirtMat = isPolice
    ? DRIVER_SHIRT_PALETTE[0]
    : DRIVER_SHIRT_PALETTE[Math.abs(variantIdx) % DRIVER_SHIRT_PALETTE.length];
  const torso = new THREE.Mesh(DRIVER_TORSO_GEO, shirtMat);
  torso.position.set(0, 0.22, -0.02);
  torso.rotation.x = -0.14;
  const head = new THREE.Mesh(DRIVER_HEAD_GEO, DRIVER_SKIN_MAT);
  head.position.set(0, 0.56, -0.05);
  const hair = new THREE.Mesh(DRIVER_HAIR_GEO, DRIVER_HAIR_MAT);
  hair.position.set(0, 0.58, -0.06);
  const armL = new THREE.Mesh(DRIVER_ARM_GEO, shirtMat);
  armL.position.set(-0.18, 0.28, 0.16);
  armL.rotation.x = 1.18;
  armL.rotation.z = -0.18;
  const armR = new THREE.Mesh(DRIVER_ARM_GEO, shirtMat);
  armR.position.set(0.18, 0.28, 0.16);
  armR.rotation.x = 1.18;
  armR.rotation.z = 0.18;
  g.add(torso, head, hair, armL, armR);
  return g;
}

export interface CharacterRig {
  group: THREE.Group;
  visualRoot: THREE.Group;
  torsoMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshPhysicalMaterial;
  hairMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  hairMesh?: THREE.Object3D;
  faceGroup?: THREE.Object3D;
  beardMesh?: THREE.Object3D;
  jacketOverlayGroup?: THREE.Object3D;
  shadesMesh?: THREE.Object3D;
  capeMesh?: THREE.Object3D;
  spideyEyesGroup?: THREE.Object3D;
  eyeGlowL?: THREE.Mesh;
  eyeGlowR?: THREE.Mesh;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  head: THREE.Object3D;
  weaponPivot: THREE.Object3D;
  pistolMesh: THREE.Group;
  smgMesh: THREE.Group;
  muzzleFlash: THREE.Mesh;
  laserLine: THREE.Mesh;
  shadowDisc: THREE.Mesh;
  baseSkinHex: number;
  basePantsHex: number;
  baseOutfitHex: number;
  baseHairHex: number;
  baseTorsoMap?: THREE.Texture | null;
  baseShoeHex?: number;
}

function makeShadowDisc(tex: THREE.CanvasTexture, sx: number, sz: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const key = `${sx.toFixed(1)}_${sz.toFixed(1)}`;
  let geo = shadowPlaneGeoCache.get(key);
  if (!geo) {
    geo = new THREE.PlaneGeometry(sx, sz);
    geo.rotateX(-Math.PI / 2);
    shadowPlaneGeoCache.set(key, geo);
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.03;
  return mesh;
}

export function createVehicleModel(
  kind: VehicleKind,
  paintHex: number,
  textures: ProceduralTextureSet,
  castShadow: boolean,
): VehicleRig {
  const group = new THREE.Group();
  const bodyTiltGroup = new THREE.Group();
  group.add(bodyTiltGroup);

  const bodyPaintMat = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    map: textures.carPaintSheen,
    roughnessMap: textures.carRoughness,
    metalness: kind === 'police' ? 0.52 : 0.82,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.55,
  });
  const trimMat = SHARED_TRIM_MAT;
  const chromeMat = SHARED_CHROME_MAT;
  const glassMat = SHARED_GLASS_MAT;
  const rubberMat = SHARED_RUBBER_MAT;
  const brakeDiscMat = SHARED_BRAKE_MAT;
  const plateMat = SHARED_PLATE_MAT;
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e6,
    emissive: 0xfff2c2,
    emissiveIntensity: 0.45,
    roughness: 0.1,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xd91b1b,
    emissive: 0xff2222,
    emissiveIntensity: 0.4,
    roughness: 0.15,
  });

  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];
  let mainRotor: THREE.Object3D | undefined;
  let tailRotor: THREE.Object3D | undefined;
  let bodyMesh: THREE.Mesh | undefined;
  let baseBodyGeo: THREE.BufferGeometry | undefined;
  let bodyLocalY = 0.4;
  let driverDoorPivot: THREE.Object3D | undefined;
  let bonnetPivot: THREE.Object3D | undefined;
  let bonnetBaseY = 0;
  let seatedDriver: THREE.Group | undefined;
  let staticHelmetGroup: THREE.Group | undefined;
  let seatOffset: { x: number; y: number; z: number; scale?: number; openTop?: boolean } | undefined;
  const glassMeshes: THREE.Mesh[] = [];

  const addWheel = (x: number, y: number, z: number, radius: number, width: number, isFront: boolean) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    const spin = new THREE.Group();
    const wGeos = getSharedWheelGeos(radius, width);

    const tire = new THREE.Mesh(wGeos.tire, rubberMat);
    tire.castShadow = castShadow;
    spin.add(tire);

    const rim = new THREE.Mesh(wGeos.rim, chromeMat);
    spin.add(rim);

    // Recessed brake rotor inner disc + painted sport caliper
    const rotor = new THREE.Mesh(wGeos.rotor, brakeDiscMat);
    spin.add(rotor);

    const caliper = new THREE.Mesh(wGeos.caliper, SHARED_CALIPER_MAT);
    caliper.position.set(0, radius * 0.32, radius * 0.24);
    pivot.add(caliper);

    // 5-spoke alloy rim
    for (let i = 0; i < 5; i++) {
      const spoke = new THREE.Mesh(wGeos.spoke, chromeMat);
      spoke.rotation.x = (i / 5) * Math.PI * 2;
      spoke.position.set(0, Math.cos((i / 5) * Math.PI * 2) * radius * 0.18, Math.sin((i / 5) * Math.PI * 2) * radius * 0.18);
      spin.add(spoke);
    }

    const cap = new THREE.Mesh(wGeos.cap, trimMat);
    spin.add(cap);

    pivot.add(spin);
    group.add(pivot);
    wheels.push(spin);
    if (isFront) frontSteerPivots.push(pivot);
  };

  let sirenRed: THREE.MeshStandardMaterial | undefined;
  let sirenBlue: THREE.MeshStandardMaterial | undefined;
  let shadowW = 2.6;
  let shadowL = 5.1;

  if (kind === 'scooter') {
    shadowW = 1.4;
    shadowL = 2.6;
    const deck = new THREE.Mesh(getRoundedBoxGeo(0.48, 0.14, 1.38, 0.055, 2), bodyPaintMat);
    deck.position.set(0, 0.34, 0.05);
    deck.castShadow = castShadow;
    bodyTiltGroup.add(deck);

    const rearPod = new THREE.Mesh(getRoundedBoxGeo(0.58, 0.44, 0.74, 0.14, 3), bodyPaintMat);
    rearPod.position.set(0, 0.56, -0.45);
    rearPod.castShadow = castShadow;
    bodyTiltGroup.add(rearPod);

    const seat = new THREE.Mesh(getRoundedBoxGeo(0.44, 0.14, 0.68, 0.06, 2), trimMat);
    seat.position.set(0, 0.82, -0.35);
    bodyTiltGroup.add(seat);

    const stem = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.76, 0.22, 0.08, 2), bodyPaintMat);
    stem.position.set(0, 0.68, 0.58);
    stem.rotation.x = -0.22;
    bodyTiltGroup.add(stem);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.76, 14), chromeMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.07, 0.5);
    bodyTiltGroup.add(handlebar);

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), headlightMat);
    lamp.position.set(0, 0.94, 0.69);
    bodyTiltGroup.add(lamp);

    const tail = new THREE.Mesh(getRoundedBoxGeo(0.22, 0.08, 0.06, 0.025, 2), taillightMat);
    tail.position.set(0, 0.66, -0.82);
    bodyTiltGroup.add(tail);

    addWheel(0, 0.28, 0.72, 0.28, 0.16, true);
    addWheel(0, 0.28, -0.66, 0.28, 0.18, false);
    seatOffset = { x: 0, y: 0.46, z: -0.26, scale: 0.92, openTop: true };
    seatedDriver = createCompactSeatedDriver(paintHex & 7);
    seatedDriver.position.set(0, 0.84, -0.22);
    seatedDriver.visible = false;
    bodyTiltGroup.add(seatedDriver);
  } else if (kind === 'jetski') {
    shadowW = 1.8;
    shadowL = 3.5;
    // Sleek sculpted WaveRunner hull
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.42, 2.75), bodyPaintMat);
    hull.position.set(0, 0.24, 0.05);
    hull.castShadow = castShadow;
    bodyTiltGroup.add(hull);

    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.9, 4), bodyPaintMat);
    bow.rotation.x = Math.PI * 0.5;
    bow.rotation.y = Math.PI * 0.25;
    bow.scale.set(1.15, 1.0, 0.5);
    bow.position.set(0, 0.3, 1.65);
    bodyTiltGroup.add(bow);

    const deckWhite = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.12, 2.4),
      SHARED_WHITE_MAT,
    );
    deckWhite.position.set(0, 0.48, -0.05);
    bodyTiltGroup.add(deckWhite);

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 1.2), trimMat);
    seat.position.set(0, 0.66, -0.22);
    bodyTiltGroup.add(seat);

    const hoodPod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.85), bodyPaintMat);
    hoodPod.position.set(0, 0.66, 0.68);
    hoodPod.rotation.x = -0.3;
    bodyTiltGroup.add(hoodPod);

    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.88, 10), chromeMat);
    bar.rotation.z = Math.PI * 0.5;
    bar.position.set(0, 0.88, 0.42);
    bodyTiltGroup.add(bar);

    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.32, 10), trimMat);
    nozzle.rotation.x = Math.PI * 0.5;
    nozzle.position.set(0, 0.18, -1.38);
    bodyTiltGroup.add(nozzle);
    seatOffset = { x: 0, y: 0.36, z: -0.24, scale: 0.92, openTop: true };
    seatedDriver = createCompactSeatedDriver((paintHex >> 4) & 7);
    seatedDriver.position.set(0, 0.72, -0.2);
    seatedDriver.visible = false;
    bodyTiltGroup.add(seatedDriver);
  } else if (kind === 'speedboat') {
    shadowW = 2.9;
    shadowL = 6.8;
    const whiteMat = SHARED_WHITE_MAT;
    const teakMat = SHARED_TEAK_MAT;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.72, 4.9), whiteMat);
    hull.position.set(0, 0.38, -0.25);
    hull.castShadow = castShadow;
    bodyTiltGroup.add(hull);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.22, 4.95), bodyPaintMat);
    stripe.position.set(0, 0.42, -0.25);
    bodyTiltGroup.add(stripe);

    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.3, 4), whiteMat);
    bow.rotation.x = Math.PI * 0.5;
    bow.rotation.y = Math.PI * 0.25;
    bow.scale.set(1.12, 1.0, 0.48);
    bow.position.set(0, 0.42, 2.85);
    bodyTiltGroup.add(bow);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 2.3), teakMat);
    deck.position.set(0, 0.76, 1.1);
    bodyTiltGroup.add(deck);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.44, 0.16), glassMat);
    wind.position.set(0, 1.02, 0.32);
    wind.rotation.x = -0.52;
    bodyTiltGroup.add(wind);
    glassMeshes.push(wind);
    seatOffset = { x: -0.35, y: 0.44, z: -0.54, scale: 0.92, openTop: true };
    seatedDriver = createCompactSeatedDriver((paintHex >> 2) & 7);
    seatedDriver.position.set(-0.35, 0.78, -0.52);
    seatedDriver.visible = false;
    bodyTiltGroup.add(seatedDriver);

    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.22, 1.85), trimMat);
    cockpit.position.set(0, 0.68, -0.95);
    bodyTiltGroup.add(cockpit);

    // Twin outboard motors
    for (const mx of [-0.52, 0.52]) {
      const motor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.66, 0.42), trimMat);
      motor.position.set(mx, 0.56, -2.86);
      bodyTiltGroup.add(motor);
    }
    const navRed = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), taillightMat);
    navRed.position.set(-1.1, 0.8, 1.6);
    const navWht = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), headlightMat);
    navWht.position.set(0, 1.25, -2.55);
    bodyTiltGroup.add(navRed, navWht);
  } else if (kind === 'yacht') {
    shadowW = 4.0;
    shadowL = 9.4;
    const whiteMat = SHARED_WHITE_MAT;
    const teakMat = SHARED_TEAK_MAT;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.25, 1.15, 7.6), whiteMat);
    hull.position.set(0, 0.55, -0.35);
    hull.castShadow = castShadow;
    bodyTiltGroup.add(hull);

    const accentBand = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.28, 7.5), bodyPaintMat);
    accentBand.position.set(0, 0.72, -0.35);
    bodyTiltGroup.add(accentBand);

    const bow = new THREE.Mesh(new THREE.ConeGeometry(2.05, 2.7, 4), whiteMat);
    bow.rotation.x = Math.PI * 0.5;
    bow.rotation.y = Math.PI * 0.25;
    bow.scale.set(1.12, 1.0, 0.55);
    bow.position.set(0, 0.62, 4.35);
    bodyTiltGroup.add(bow);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.14, 7.0), teakMat);
    deck.position.set(0, 1.18, -0.2);
    bodyTiltGroup.add(deck);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.25, 3.85), whiteMat);
    cabin.position.set(0, 1.82, -0.3);
    cabin.castShadow = castShadow;
    bodyTiltGroup.add(cabin);

    const bridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.58, 2.8), glassMat);
    bridgeGlass.position.set(0, 1.98, 0.15);
    bodyTiltGroup.add(bridgeGlass);
    glassMeshes.push(bridgeGlass);

    const flyRoof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 2.9), whiteMat);
    flyRoof.position.set(0, 2.52, -0.55);
    bodyTiltGroup.add(flyRoof);

    const sunPad = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 1.9), SHARED_SUNPAD_MAT);
    sunPad.position.set(0, 1.32, 2.55);
    bodyTiltGroup.add(sunPad);
  } else if (kind === 'amphibious') {
    shadowW = 2.9;
    shadowL = 4.9;
    // Rugged Hydro Buggy: floats on water + oversized off-road pontoon tires!
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.58, 4.05), bodyPaintMat);
    hull.position.set(0, 0.68, 0);
    hull.castShadow = castShadow;
    bodyTiltGroup.add(hull);

    const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.24, 4.25), trimMat);
    skirt.position.set(0, 0.44, 0);
    bodyTiltGroup.add(skirt);

    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.26, 2.3), trimMat);
    deck.position.set(0, 1.05, -0.15);
    bodyTiltGroup.add(deck);

    // Roll cage bars
    for (const rx of [-0.76, 0.76]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.95, 8), chromeMat);
      bar.rotation.x = Math.PI * 0.5;
      bar.position.set(rx, 1.68, -0.2);
      const postF = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 8), chromeMat);
      postF.position.set(rx, 1.34, 0.68);
      postF.rotation.x = -0.35;
      const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.72, 8), chromeMat);
      postR.position.set(rx, 1.34, -1.08);
      bodyTiltGroup.add(bar, postF, postR);
    }

    // Rear water-jet/air-fan duct ring
    const duct = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 16), trimMat);
    duct.position.set(0, 1.24, -1.96);
    bodyTiltGroup.add(duct);

    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.1), headlightMat);
    hlL.position.set(-0.62, 0.82, 2.04);
    const hlR = hlL.clone();
    hlR.position.x = 0.62;
    bodyTiltGroup.add(hlL, hlR);

    addWheel(-1.12, 0.46, 1.32, 0.46, 0.4, true);
    addWheel(1.12, 0.46, 1.32, 0.46, 0.4, true);
    addWheel(-1.12, 0.46, -1.32, 0.46, 0.42, false);
    addWheel(1.12, 0.46, -1.32, 0.46, 0.42, false);
    seatOffset = { x: -0.32, y: 0.68, z: -0.1, scale: 0.9, openTop: true };
    seatedDriver = createCompactSeatedDriver((paintHex >> 3) & 7);
    seatedDriver.position.set(-0.32, 1.06, -0.06);
    seatedDriver.visible = false;
    bodyTiltGroup.add(seatedDriver);
  } else if (kind === 'helicopter' || kind === 'gunship') {
    const isGun = kind === 'gunship';
    shadowW = isGun ? 5.6 : 5.0;
    shadowL = isGun ? 8.8 : 8.0;
    // Landing skids + cross struts
    for (const sx of [-1.05, 1.05]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 10), trimMat);
      skid.rotation.x = Math.PI * 0.5;
      skid.position.set(sx, 0.14, 0.15);
      const stF = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.72, 0.12), trimMat);
      stF.position.set(sx * 0.85, 0.48, 0.95);
      stF.rotation.z = sx > 0 ? 0.34 : -0.34;
      const stR = stF.clone();
      stR.position.z = -0.65;
      bodyTiltGroup.add(skid, stF, stR);
    }

    // Sleek sculpted rounded helicopter cabin fuselage
    const hull = new THREE.Mesh(getRoundedBoxGeo(1.94, 1.38, 3.7, 0.34, 3), bodyPaintMat);
    hull.position.set(0, 1.38, 0.15);
    hull.castShadow = castShadow;
    bodyTiltGroup.add(hull);
    bodyMesh = hull;
    baseBodyGeo = hull.geometry;
    bodyLocalY = 1.38;

    // Tinted panoramic cockpit bubble nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), SHARED_OPEN_GLASS_MAT);
    nose.scale.set(0.96, 0.76, 1.3);
    nose.position.set(0, 1.36, 1.9);
    bodyTiltGroup.add(nose);
    glassMeshes.push(nose);
    seatOffset = { x: -0.38, y: 0.68, z: 1.0, scale: 0.88, openTop: true };
    seatedDriver = createCompactSeatedDriver(0, true);
    seatedDriver.position.set(-0.38, 1.12, 1.02);
    seatedDriver.visible = false;
    bodyTiltGroup.add(seatedDriver);

    const chin = new THREE.Mesh(getRoundedBoxGeo(1.72, 0.42, 1.25, 0.14, 2), bodyPaintMat);
    chin.position.set(0, 0.92, 2.05);
    bodyTiltGroup.add(chin);

    // Turbine cowling housing on roof
    const cowling = new THREE.Mesh(getRoundedBoxGeo(1.18, 0.56, 2.2, 0.16, 2), trimMat);
    cowling.position.set(0, 2.22, -0.35);
    bodyTiltGroup.add(cowling);

    // Tapered rounded tail boom + horizontal & vertical stabilizers
    const boom = new THREE.Mesh(getRoundedBoxGeo(0.56, 0.52, 4.1, 0.16, 2), bodyPaintMat);
    boom.position.set(0, 1.62, -3.35);
    boom.castShadow = castShadow;
    bodyTiltGroup.add(boom);

    const hStab = new THREE.Mesh(getRoundedBoxGeo(2.2, 0.1, 0.55, 0.04, 2), bodyPaintMat);
    hStab.position.set(0, 1.64, -4.6);
    const vFin = new THREE.Mesh(getRoundedBoxGeo(0.14, 1.35, 0.75, 0.05, 2), isGun ? trimMat : bodyPaintMat);
    vFin.position.set(0, 2.02, -5.25);
    vFin.rotation.x = -0.22;
    bodyTiltGroup.add(hStab, vFin);

    // Gunship side weapon stub wings + rocket pods
    if (isGun) {
      const stub = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.18, 0.9), trimMat);
      stub.position.set(0, 1.26, -0.1);
      bodyTiltGroup.add(stub);
      for (const px of [-1.85, 1.85]) {
        const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.25, 10), trimMat);
        pod.rotation.x = Math.PI * 0.5;
        pod.position.set(px, 1.04, 0.05);
        bodyTiltGroup.add(pod);
      }
    }

    // Navigation & spotlight beacons
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), headlightMat);
    spot.position.set(0, 0.76, 2.55);
    const navTail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), taillightMat);
    navTail.position.set(0, 2.7, -5.42);
    bodyTiltGroup.add(spot, navTail);

    // Spinning Main Rotor (4-blade cross for Osprey, 2-blade sleek wide span for Maverick)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.65, 10), trimMat);
    mast.position.set(0, 2.68, -0.15);
    bodyTiltGroup.add(mast);
    mainRotor = new THREE.Group();
    mainRotor.position.set(0, 2.98, -0.15);
    const bladeCount = isGun ? 4 : 2;
    for (let i = 0; i < bladeCount; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(isGun ? 0.34 : 0.38, 0.05, isGun ? 9.6 : 8.6), trimMat);
      blade.rotation.y = (i / bladeCount) * Math.PI * 2;
      mainRotor.add(blade);
    }
    const rotorHub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 10), chromeMat);
    mainRotor.add(rotorHub);
    bodyTiltGroup.add(mainRotor);

    // Spinning Tail Rotor
    tailRotor = new THREE.Group();
    tailRotor.position.set(0.18, 2.04, -5.32);
    const tb1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.38, 0.14), chromeMat);
    const tb2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.38), chromeMat);
    tailRotor.add(tb1, tb2);
    bodyTiltGroup.add(tailRotor);
  } else if (kind === 'buggy') {
    shadowW = 2.7;
    shadowL = 4.4;
    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.48, 3.6), bodyPaintMat);
    tub.position.set(0, 0.62, 0);
    tub.castShadow = castShadow;
    bodyTiltGroup.add(tub);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.28, 1.25), bodyPaintMat);
    hood.position.set(0, 0.86, 1.05);
    hood.rotation.x = 0.16;
    bodyTiltGroup.add(hood);

    const cageMat = chromeMat;
    for (const rx of [-0.72, 0.72]) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.85, 8), cageMat);
      top.rotation.x = Math.PI * 0.5;
      top.position.set(rx, 1.56, -0.2);
      const pF = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.78, 8), cageMat);
      pF.position.set(rx, 1.22, 0.62);
      pF.rotation.x = -0.35;
      const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.75, 8), cageMat);
      pR.position.set(rx, 1.22, -1.04);
      bodyTiltGroup.add(top, pF, pR);
    }
    const barF = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.12, 0.1), trimMat);
    barF.position.set(0, 1.62, 0.58);
    const hlL = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), headlightMat);
    hlL.position.set(-0.56, 0.86, 1.82);
    const hlR = hlL.clone();
    hlR.position.x = 0.56;
    bodyTiltGroup.add(barF, hlL, hlR);

    addWheel(-1.02, 0.44, 1.28, 0.44, 0.36, true);
    addWheel(1.02, 0.44, 1.28, 0.44, 0.36, true);
    addWheel(-1.04, 0.48, -1.26, 0.48, 0.42, false);
    addWheel(1.04, 0.48, -1.26, 0.48, 0.42, false);
    seatOffset = { x: -0.32, y: 0.46, z: -0.1, scale: 0.9, openTop: true };
    seatedDriver = createCompactSeatedDriver((paintHex >> 1) & 7);
    seatedDriver.position.set(-0.32, 0.85, -0.08);
    seatedDriver.visible = false;
    bodyTiltGroup.add(seatedDriver);
  } else if (kind === 'hypercar') {
    // Bespoke Bugatti Mistral W16-inspired black open-top carbon hypercar roadster
    const w = 2.18;
    const len = 4.78;
    const halfL = len * 0.5;
    const wheelR = 0.36;
    const baseY = wheelR * 0.48;
    shadowW = w + 1.05;
    shadowL = len + 1.1;

    bodyPaintMat.map = textures.carbonWeave;
    bodyPaintMat.color.setHex(paintHex);
    bodyPaintMat.metalness = 0.72;
    bodyPaintMat.roughness = 0.16;
    bodyPaintMat.clearcoat = 1.0;
    bodyPaintMat.clearcoatRoughness = 0.03;
    bodyPaintMat.envMapIntensity = 1.9;
    bodyPaintMat.needsUpdate = true;

    const carbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x161920,
      map: textures.carbonWeave,
      metalness: 0.58,
      roughness: 0.24,
      clearcoat: 0.85,
      envMapIntensity: 1.4,
    });

    // Sculpted low open-top side profile (dips cleanly into open cockpit between front cowl and twin rear buttresses)
    let bodyGeo = carBodyGeoCache.get('hypercar_roadster');
    if (!bodyGeo) {
      const sh = new THREE.Shape();
      sh.moveTo(-halfL + 0.16, 0.06);
      sh.lineTo(halfL - 0.16, 0.06);
      sh.quadraticCurveTo(halfL + 0.04, 0.08, halfL, 0.3);
      sh.bezierCurveTo(halfL * 0.94, 0.62, halfL * 0.66, 0.72, halfL * 0.34, 0.74);
      // Dip down along open cockpit door beltline
      sh.quadraticCurveTo(0.28, 0.71, 0.05, 0.54);
      sh.quadraticCurveTo(-0.36, 0.54, -0.52, 0.78);
      // Sweeping rear engine deck & aero haunches
      sh.bezierCurveTo(-0.78, 0.92, -halfL * 0.56, 0.92, -halfL * 0.86, 0.76);
      sh.quadraticCurveTo(-halfL - 0.02, 0.68, -halfL + 0.04, 0.36);
      sh.quadraticCurveTo(-halfL, 0.08, -halfL + 0.16, 0.06);
      sh.closePath();

      bodyGeo = new THREE.ExtrudeGeometry(sh, {
        depth: w - 0.28,
        bevelEnabled: true,
        bevelThickness: 0.16,
        bevelSize: 0.12,
        bevelSegments: 5,
        curveSegments: 14,
      });
      bodyGeo.translate(0, 0, -(w - 0.28) * 0.5);
      bodyGeo.rotateY(-Math.PI / 2); // +Z forward nose
      smoothBodyNormals(bodyGeo, 62);
      carBodyGeoCache.set('hypercar_roadster', bodyGeo);
    }

    const hull = new THREE.Mesh(bodyGeo, bodyPaintMat);
    hull.position.y = baseY;
    hull.castShadow = castShadow;
    hull.receiveShadow = true;
    bodyTiltGroup.add(hull);
    bodyMesh = hull;
    baseBodyGeo = bodyGeo;
    bodyLocalY = baseY;

    // Sleek integrated fender swells & tapered rear aero buttresses flush with body silhouette
    const archGeo = getRoundedBoxGeo(0.32, 0.3, 1.24, 0.14, 3);
    for (const sx of [-1, 1]) {
      const fArch = new THREE.Mesh(archGeo, bodyPaintMat);
      fArch.position.set(sx * (w * 0.37), baseY + 0.36, 1.42);
      fArch.castShadow = castShadow;
      const rArch = new THREE.Mesh(getRoundedBoxGeo(0.38, 0.34, 1.42, 0.16, 3), bodyPaintMat);
      rArch.position.set(sx * (w * 0.38), baseY + 0.4, -1.32);
      rArch.castShadow = castShadow;
      bodyTiltGroup.add(fArch, rArch);

      // Iconic subtle blue-white-red French tricolor sill stripe behind front wheel
      const triY = baseY + 0.2;
      const triX = sx * (w * 0.478);
      const bS = new THREE.Mesh(getRoundedBoxGeo(0.025, 0.05, 0.16, 0.01, 1), SHARED_TRI_BLUE_MAT);
      bS.position.set(triX, triY, 0.72);
      const wS = new THREE.Mesh(getRoundedBoxGeo(0.025, 0.05, 0.16, 0.01, 1), SHARED_TRI_WHITE_MAT);
      wS.position.set(triX, triY, 0.55);
      const rS = new THREE.Mesh(getRoundedBoxGeo(0.025, 0.05, 0.16, 0.01, 1), SHARED_TRI_RED_MAT);
      rS.position.set(triX, triY, 0.38);
      bodyTiltGroup.add(bS, wS, rS);

      // Side C-intake dark aero recess scoop
      const scoop = new THREE.Mesh(getRoundedBoxGeo(0.1, 0.28, 0.86, 0.04, 2), trimMat);
      scoop.position.set(sx * (w * 0.455), baseY + 0.45, -0.68);
      scoop.rotation.y = sx * -0.05;
      bodyTiltGroup.add(scoop);

      // Low sleek tapered rear headrest buttresses merging smoothly into the engine deck
      const buttress = new THREE.Mesh(getRoundedBoxGeo(0.36, 0.18, 1.44, 0.09, 3), bodyPaintMat);
      buttress.position.set(sx * 0.44, baseY + 0.82, -1.16);
      buttress.rotation.x = 0.09;
      buttress.castShadow = castShadow;
      bodyTiltGroup.add(buttress);

      // Side aero wing mirrors on slim rounded stalks
      const stalk = new THREE.Mesh(getRoundedBoxGeo(0.14, 0.036, 0.07, 0.015, 1), carbonMat);
      stalk.position.set(sx * 0.96, baseY + 0.72, 0.62);
      stalk.rotation.z = sx * 0.24;
      const mirrorCap = new THREE.Mesh(getRoundedBoxGeo(0.2, 0.09, 0.14, 0.04, 2), bodyPaintMat);
      mirrorCap.position.set(sx * 1.05, baseY + 0.78, 0.62);
      bodyTiltGroup.add(stalk, mirrorCap);
    }

    // Articulated sculpted front bonnet/hood (bends, twists, and pops open on crashes!)
    bonnetBaseY = baseY + 0.69;
    bonnetPivot = new THREE.Group();
    bonnetPivot.position.set(0, bonnetBaseY, 0.78);
    const hBonnetLen = Math.max(0.95, halfL - 0.92);
    const hBonnetShell = new THREE.Mesh(
      getRoundedBoxGeo(w * 0.64, 0.09, hBonnetLen, 0.045, 3),
      bodyPaintMat,
    );
    hBonnetShell.position.set(0, -0.06, hBonnetLen * 0.48);
    hBonnetShell.rotation.x = 0.16;
    hBonnetShell.castShadow = castShadow;
    const hBonnetCrease = new THREE.Mesh(
      getRoundedBoxGeo(0.08, 0.055, hBonnetLen * 0.88, 0.02, 2),
      carbonMat,
    );
    hBonnetCrease.position.set(0, -0.025, hBonnetLen * 0.46);
    hBonnetCrease.rotation.x = 0.16;
    const hBonnetVent = new THREE.Mesh(
      getRoundedBoxGeo(0.56, 0.04, 0.24, 0.015, 1),
      trimMat,
    );
    hBonnetVent.position.set(0, -0.015, 0.36);
    hBonnetVent.rotation.x = 0.16;
    bonnetPivot.add(hBonnetShell, hBonnetCrease, hBonnetVent);
    bodyTiltGroup.add(bonnetPivot);

    // Center engine deck spine bridge + carbon intake vents between twin buttresses
    const deckVents = new THREE.Mesh(getRoundedBoxGeo(0.54, 0.09, 1.12, 0.035, 2), carbonMat);
    deckVents.position.set(0, baseY + 0.8, -1.24);
    bodyTiltGroup.add(deckVents);
    const engineFin = new THREE.Mesh(getRoundedBoxGeo(0.05, 0.14, 1.02, 0.02, 1), bodyPaintMat);
    engineFin.position.set(0, baseY + 0.86, -1.28);
    bodyTiltGroup.add(engineFin);

    // Open-top cockpit tub with white/black sculpted bucket racing seats & center console
    const tubFloor = new THREE.Mesh(getRoundedBoxGeo(1.56, 0.16, 1.48, 0.04, 1), trimMat);
    tubFloor.position.set(0, baseY + 0.36, 0.02);
    bodyTiltGroup.add(tubFloor);

    const consoleTunnel = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.34, 1.24, 0.08, 2), carbonMat);
    consoleTunnel.position.set(0, baseY + 0.56, 0.04);
    bodyTiltGroup.add(consoleTunnel);

    for (const sx of [-0.4, 0.4]) {
      // Sculpted black inner cushion + crisp white leather side bolsters (matches reference!)
      const seatBack = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.56, 0.14, 0.05, 2), trimMat);
      seatBack.position.set(sx, baseY + 0.72, -0.34);
      seatBack.rotation.x = -0.26;
      const seatBase = new THREE.Mesh(getRoundedBoxGeo(0.44, 0.12, 0.46, 0.04, 2), trimMat);
      seatBase.position.set(sx, baseY + 0.45, -0.02);
      const bolsterL = new THREE.Mesh(getRoundedBoxGeo(0.08, 0.48, 0.16, 0.03, 2), SHARED_HYPER_WHITE_SEAT_MAT);
      bolsterL.position.set(sx - 0.21, baseY + 0.72, -0.3);
      bolsterL.rotation.x = -0.26;
      const bolsterR = bolsterL.clone();
      bolsterR.position.x = sx + 0.21;
      const headrestGlow = new THREE.Mesh(getRoundedBoxGeo(0.24, 0.05, 0.12, 0.02, 1), SHARED_HYPER_WHITE_SEAT_MAT);
      headrestGlow.position.set(sx, baseY + 0.99, -0.4);
      bodyTiltGroup.add(seatBack, seatBase, bolsterL, bolsterR, headrestGlow);
    }

    // White accent dash cowling + steering wheel (left side driver)
    const dash = new THREE.Mesh(getRoundedBoxGeo(1.52, 0.24, 0.46, 0.08, 2), carbonMat);
    dash.position.set(0, baseY + 0.68, 0.62);
    const dashWhite = new THREE.Mesh(getRoundedBoxGeo(0.48, 0.16, 0.34, 0.06, 2), SHARED_HYPER_WHITE_SEAT_MAT);
    dashWhite.position.set(-0.4, baseY + 0.76, 0.62);
    const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 20), trimMat);
    steerWheel.position.set(-0.4, baseY + 0.76, 0.39);
    steerWheel.rotation.x = -0.28;
    const steerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), chromeMat);
    steerHub.rotation.x = Math.PI / 2;
    steerHub.position.set(-0.4, baseY + 0.76, 0.4);
    bodyTiltGroup.add(dash, dashWhite, steerWheel, steerHub);

    // Wrap-around frameless tinted windshield glass + sleek A-pillar frame
    const wsGlass = new THREE.Mesh(getRoundedBoxGeo(1.58, 0.44, 0.05, 0.02, 2), SHARED_OPEN_GLASS_MAT);
    wsGlass.position.set(0, baseY + 0.92, 0.56);
    wsGlass.rotation.x = -0.92;
    bodyTiltGroup.add(wsGlass);
    glassMeshes.push(wsGlass);
    // Articulated left-side scissor/swing driver door for carjack & entry animation
    driverDoorPivot = new THREE.Group();
    driverDoorPivot.position.set(-w * 0.47, baseY + 0.48, 0.56);
    const hDoor = new THREE.Mesh(getRoundedBoxGeo(0.09, 0.42, 1.02, 0.03, 2), bodyPaintMat);
    hDoor.position.set(-0.02, 0.0, -0.48);
    const hDoorStripe = new THREE.Mesh(getRoundedBoxGeo(0.025, 0.05, 0.48, 0.01, 1), carbonMat);
    hDoorStripe.position.set(-0.07, 0.04, -0.48);
    driverDoorPivot.add(hDoor, hDoorStripe);
    bodyTiltGroup.add(driverDoorPivot);
    seatOffset = { x: -0.4, y: baseY + 0.02, z: -0.02, scale: 0.86, openTop: true };
    seatedDriver = createCompactSeatedDriver(3);
    seatedDriver.position.set(-0.4, baseY + 0.46, -0.08);
    seatedDriver.visible = false;
    bodyTiltGroup.add(seatedDriver);
    const wsArch = new THREE.Mesh(getRoundedBoxGeo(1.64, 0.05, 0.06, 0.02, 1), carbonMat);
    wsArch.position.set(0, baseY + 1.07, 0.41);
    bodyTiltGroup.add(wsArch);
    for (const sx of [-0.79, 0.79]) {
      const aPillar = new THREE.Mesh(getRoundedBoxGeo(0.06, 0.48, 0.06, 0.02, 1), carbonMat);
      aPillar.position.set(sx, baseY + 0.92, 0.55);
      aPillar.rotation.x = -0.92;
      aPillar.rotation.z = sx * -0.18;
      bodyTiltGroup.add(aPillar);
    }

    // Iconic horseshoe front grille + red oval badge + twin lower intakes
    const horseArch = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 10, 20, Math.PI), chromeMat);
    horseArch.position.set(0, baseY + 0.3, halfL + 0.07);
    const horseMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.08, 16), trimMat);
    horseMesh.rotation.x = Math.PI / 2;
    horseMesh.scale.set(1.0, 1.0, 1.25);
    horseMesh.position.set(0, baseY + 0.28, halfL + 0.04);
    const badge = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), SHARED_F1_RED_MAT);
    badge.scale.set(1.2, 0.72, 0.38);
    badge.position.set(0, baseY + 0.46, halfL + 0.095);
    bodyTiltGroup.add(horseArch, horseMesh, badge);

    for (const sx of [-1, 1]) {
      const intake = new THREE.Mesh(getRoundedBoxGeo(0.68, 0.2, 0.14, 0.05, 2), trimMat);
      intake.position.set(sx * 0.62, baseY + 0.21, halfL - 0.02);
      intake.rotation.y = sx * 0.16;
      bodyTiltGroup.add(intake);

      // Signature diagonal 4-bar glowing white LED headlights
      for (let i = 0; i < 4; i++) {
        const bar = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.026, 0.045, 0.01, 1), SHARED_MISTRAL_DRL_MAT);
        bar.position.set(
          sx * (0.64 + i * 0.06),
          baseY + 0.48 + i * 0.055,
          halfL - 0.12 - i * 0.11,
        );
        bar.rotation.y = sx * -0.42;
        bar.rotation.z = sx * 0.18;
        bodyTiltGroup.add(bar);
      }
    }

    // Front carbon splitter lip
    const splitter = new THREE.Mesh(getRoundedBoxGeo(w - 0.06, 0.05, 0.56, 0.02, 2), carbonMat);
    splitter.position.set(0, baseY + 0.06, halfL - 0.1);
    bodyTiltGroup.add(splitter);

    // Signature full-width X-pattern glowing red LED taillight bar
    for (const sx of [-1, 1]) {
      const xTop = new THREE.Mesh(getRoundedBoxGeo(0.86, 0.042, 0.05, 0.012, 1), SHARED_MISTRAL_TAIL_MAT);
      xTop.position.set(sx * 0.54, baseY + 0.58, -halfL - 0.015);
      xTop.rotation.z = sx * 0.19;
      xTop.rotation.y = sx * 0.14;
      const xBot = new THREE.Mesh(getRoundedBoxGeo(0.84, 0.038, 0.05, 0.012, 1), SHARED_MISTRAL_TAIL_MAT);
      xBot.position.set(sx * 0.54, baseY + 0.44, -halfL - 0.015);
      xBot.rotation.z = sx * -0.18;
      xBot.rotation.y = sx * 0.14;
      bodyTiltGroup.add(xTop, xBot);
    }
    const tailCenter = new THREE.Mesh(getRoundedBoxGeo(0.32, 0.042, 0.05, 0.01, 1), SHARED_MISTRAL_TAIL_MAT);
    tailCenter.position.set(0, baseY + 0.51, -halfL - 0.045);
    bodyTiltGroup.add(tailCenter);

    // Quad-fin sculpted rear carbon diffuser + central exhaust outlet
    const diffuserBase = new THREE.Mesh(getRoundedBoxGeo(w * 0.88, 0.12, 0.48, 0.03, 2), carbonMat);
    diffuserBase.position.set(0, baseY + 0.14, -halfL + 0.08);
    bodyTiltGroup.add(diffuserBase);
    for (const fx of [-0.66, -0.32, 0, 0.32, 0.66]) {
      const fin = new THREE.Mesh(getRoundedBoxGeo(0.045, 0.24, 0.36, 0.015, 1), carbonMat);
      fin.position.set(fx, baseY + 0.2, -halfL - 0.04);
      fin.rotation.x = -0.18;
      bodyTiltGroup.add(fin);
    }
    const exMain = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.2, 12), trimMat);
    exMain.rotation.x = Math.PI / 2;
    exMain.position.set(0, baseY + 0.27, -halfL - 0.04);
    bodyTiltGroup.add(exMain);

    // Elevated active rear wing spoiler on twin swept struts
    const wingBlade = new THREE.Mesh(getRoundedBoxGeo(w * 0.94, 0.065, 0.38, 0.025, 2), carbonMat);
    wingBlade.position.set(0, baseY + 0.99, -halfL + 0.22);
    wingBlade.rotation.x = 0.08;
    wingBlade.castShadow = castShadow;
    bodyTiltGroup.add(wingBlade);
    for (const sx of [-0.56, 0.56]) {
      const strut = new THREE.Mesh(getRoundedBoxGeo(0.065, 0.36, 0.22, 0.02, 1), carbonMat);
      strut.position.set(sx, baseY + 0.82, -halfL + 0.26);
      strut.rotation.x = 0.24;
      const endplate = new THREE.Mesh(getRoundedBoxGeo(0.04, 0.18, 0.44, 0.015, 1), carbonMat);
      endplate.position.set(sx > 0 ? w * 0.47 : -w * 0.47, baseY + 0.96, -halfL + 0.22);
      bodyTiltGroup.add(strut, endplate);
    }

    // Multi-spoke Mistral dark alloy wheels with bright machined rim segments
    const addHyperWheel = (x: number, y: number, z: number, r: number, width: number, isFront: boolean) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const spin = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, width, 24), rubberMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = castShadow;
      spin.add(tire);
      const rimRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.72, 0.026, 8, 24), chromeMat);
      rimRing.rotation.y = Math.PI / 2;
      rimRing.position.x = x > 0 ? width * 0.46 : -width * 0.46;
      spin.add(rimRing);
      const innerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r * 0.7, width * 0.92, 20), trimMat);
      innerBarrel.rotation.z = Math.PI / 2;
      spin.add(innerBarrel);
      const rotor = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.5, r * 0.5, width * 0.98, 16), brakeDiscMat);
      rotor.rotation.z = Math.PI / 2;
      spin.add(rotor);
      for (let i = 0; i < 10; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.02, r * 0.68, 0.028), i % 2 === 0 ? trimMat : chromeMat);
        spoke.rotation.x = (i / 10) * Math.PI * 2;
        spin.add(spoke);
      }
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, width + 0.04, 12), SHARED_F1_RED_MAT);
      cap.rotation.z = Math.PI / 2;
      spin.add(cap);
      pivot.add(spin);
      group.add(pivot);
      wheels.push(spin);
      if (isFront) frontSteerPivots.push(pivot);
    };

    const wx = w * 0.47;
    addHyperWheel(-wx, wheelR, 1.44, wheelR, 0.3, true);
    addHyperWheel(wx, wheelR, 1.44, wheelR, 0.3, true);
    addHyperWheel(-wx, wheelR + 0.02, -1.32, wheelR + 0.02, 0.36, false);
    addHyperWheel(wx, wheelR + 0.02, -1.32, wheelR + 0.02, 0.36, false);
  } else if (kind === 'f1') {
    // Bespoke Oracle Red Bull RB-21 style open-wheel Formula 1 racing car
    const len = 5.38;
    const halfL = len * 0.5;
    const fWheelR = 0.34;
    const rWheelR = 0.37;
    const baseY = 0.14;
    shadowW = 2.65;
    shadowL = len + 0.85;

    const navyMat = bodyPaintMat;
    navyMat.color.setHex(0xffffff);
    navyMat.map = textures.f1Livery;
    navyMat.metalness = 0.24;
    navyMat.roughness = 0.34;
    navyMat.clearcoat = 0.45;
    navyMat.clearcoatRoughness = 0.14;
    navyMat.envMapIntensity = 0.55;
    navyMat.needsUpdate = true;

    const navySolidMat = new THREE.MeshPhysicalMaterial({
      color: 0x0c1738,
      metalness: 0.26,
      roughness: 0.34,
      clearcoat: 0.45,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.55,
    });
    const carbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x15181e,
      map: textures.carbonWeave,
      metalness: 0.48,
      roughness: 0.32,
      clearcoat: 0.5,
    });
    const wingPlateMat = new THREE.MeshStandardMaterial({
      map: textures.f1WingTex,
      roughness: 0.28,
      metalness: 0.25,
    });
    const tireFaceMat = new THREE.MeshStandardMaterial({
      map: textures.f1TireSidewall,
      roughness: 0.72,
      metalness: 0.05,
    });

    // Flat aerodynamic carbon Venturi floor plank & sculpted edge fences
    const floor = new THREE.Mesh(getRoundedBoxGeo(1.66, 0.06, 3.05, 0.02, 2), carbonMat);
    floor.position.set(0, baseY + 0.03, -0.35);
    floor.castShadow = castShadow;
    bodyTiltGroup.add(floor);

    // Narrow sculpted central monocoque spine (tapers cleanly from cockpit nose down toward front wing)
    let monoGeo = carBodyGeoCache.get('f1_monocoque');
    if (!monoGeo) {
      const sh = new THREE.Shape();
      sh.moveTo(-2.1, 0.08);
      sh.lineTo(1.75, 0.08);
      sh.lineTo(2.48, 0.08);
      sh.quadraticCurveTo(2.58, 0.16, 2.38, 0.22);
      sh.lineTo(1.05, 0.42);
      sh.lineTo(0.28, 0.48);
      sh.lineTo(-0.35, 0.44);
      // Engine cover spine rising smoothly behind cockpit
      sh.lineTo(-0.46, 0.86);
      sh.quadraticCurveTo(-0.85, 0.88, -1.65, 0.62);
      sh.lineTo(-2.18, 0.4);
      sh.lineTo(-2.22, 0.14);
      sh.closePath();

      monoGeo = new THREE.ExtrudeGeometry(sh, {
        depth: 0.56,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.05,
        bevelSegments: 3,
        curveSegments: 10,
      });
      monoGeo.translate(0, 0, -0.28);
      monoGeo.rotateY(-Math.PI / 2); // +Z forward nose
      smoothBodyNormals(monoGeo, 55);
      carBodyGeoCache.set('f1_monocoque', monoGeo);
    }
    const monocoque = new THREE.Mesh(monoGeo, navySolidMat);
    monocoque.position.y = baseY;
    monocoque.castShadow = castShadow;
    monocoque.receiveShadow = true;
    bodyTiltGroup.add(monocoque);
    bodyMesh = monocoque;
    baseBodyGeo = monoGeo;
    bodyLocalY = baseY;

    // Bright signature yellow tapered nosecone tip + red racing crest
    const noseTip = new THREE.Mesh(getRoundedBoxGeo(0.36, 0.16, 1.05, 0.07, 3), SHARED_F1_YELLOW_MAT);
    noseTip.position.set(0, baseY + 0.21, 1.98);
    noseTip.rotation.x = 0.14;
    noseTip.castShadow = castShadow;
    bodyTiltGroup.add(noseTip);
    const noseRed = new THREE.Mesh(getRoundedBoxGeo(0.32, 0.06, 0.52, 0.02, 1), SHARED_F1_RED_MAT);
    noseRed.position.set(0, baseY + 0.29, 1.54);
    noseRed.rotation.x = 0.14;
    bodyTiltGroup.add(noseRed);

    // Wide sculpted multi-element front wing + tall curved endplates
    for (let i = 0; i < 3; i++) {
      const slat = new THREE.Mesh(
        getRoundedBoxGeo(2.02 - i * 0.04, 0.036, 0.22 - i * 0.03, 0.014, 2),
        i === 1 ? SHARED_F1_RED_MAT : carbonMat,
      );
      slat.position.set(0, baseY + 0.06 + i * 0.048, halfL - 0.14 - i * 0.18);
      slat.rotation.x = 0.14 + i * 0.08;
      slat.castShadow = castShadow;
      bodyTiltGroup.add(slat);
    }
    for (const sx of [-1.01, 1.01]) {
      const endP = new THREE.Mesh(getRoundedBoxGeo(0.04, 0.34, 0.62, 0.015, 2), wingPlateMat);
      endP.position.set(sx, baseY + 0.2, halfL - 0.28);
      bodyTiltGroup.add(endP);
    }

    // Sculpted wide sidepods with bold ORACLE RACING TEAM livery texture
    for (const sx of [-1, 1]) {
      const pod = new THREE.Mesh(getRoundedBoxGeo(0.56, 0.38, 2.08, 0.12, 3), navySolidMat);
      pod.position.set(sx * 0.56, baseY + 0.29, -0.45);
      pod.castShadow = castShadow;
      bodyTiltGroup.add(pod);
      // Crisp upright sponsor livery decal panel along outer sidepod flank
      const sideDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.31), navyMat);
      sideDecal.position.set(sx * 0.848, baseY + 0.29, -0.48);
      sideDecal.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      bodyTiltGroup.add(sideDecal);
      // Sidepod radiator inlet duct opening
      const inlet = new THREE.Mesh(getRoundedBoxGeo(0.42, 0.24, 0.18, 0.04, 1), trimMat);
      inlet.position.set(sx * 0.56, baseY + 0.31, 0.54);
      bodyTiltGroup.add(inlet);
      // Slim wing mirror stalks
      const mir = new THREE.Mesh(getRoundedBoxGeo(0.22, 0.07, 0.12, 0.025, 1), navySolidMat);
      mir.position.set(sx * 0.58, baseY + 0.55, 0.36);
      bodyTiltGroup.add(mir);
    }

    // Tall sculpted yellow airbox intake cowl + shark fin + T-cam pod + red bull flank accent
    const airbox = new THREE.Mesh(getRoundedBoxGeo(0.42, 0.34, 0.96, 0.11, 3), SHARED_F1_YELLOW_MAT);
    airbox.position.set(0, baseY + 0.84, -0.58);
    airbox.castShadow = castShadow;
    bodyTiltGroup.add(airbox);
    const intakeHole = new THREE.Mesh(getRoundedBoxGeo(0.26, 0.17, 0.08, 0.03, 1), trimMat);
    intakeHole.position.set(0, baseY + 0.85, -0.11);
    bodyTiltGroup.add(intakeHole);
    const tCam = new THREE.Mesh(getRoundedBoxGeo(0.36, 0.045, 0.18, 0.015, 1), carbonMat);
    tCam.position.set(0, baseY + 1.07, -0.46);
    bodyTiltGroup.add(tCam);
    const sharkFin = new THREE.Mesh(getRoundedBoxGeo(0.038, 0.36, 1.15, 0.012, 1), SHARED_F1_RED_MAT);
    sharkFin.position.set(0, baseY + 0.72, -1.4);
    bodyTiltGroup.add(sharkFin);

    // Open cockpit + curved carbon Halo safety hoop + driver helmet silhouette
    const cockpitHole = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.24, 0.82, 0.06, 2), trimMat);
    cockpitHole.position.set(0, baseY + 0.44, 0.05);
    bodyTiltGroup.add(cockpitHole);
    const helmetGroup = new THREE.Group();
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), SHARED_WHITE_MAT);
    helmet.position.set(0, baseY + 0.62, -0.05);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.12), SHARED_HELMET_VISOR_MAT);
    visor.position.set(0, baseY + 0.64, 0.08);
    helmetGroup.add(helmet, visor);
    staticHelmetGroup = helmetGroup;
    bodyTiltGroup.add(helmetGroup);
    seatOffset = { x: 0, y: baseY - 0.16, z: -0.02, scale: 0.82, openTop: true };

    const haloCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.27, baseY + 0.65, -0.26),
      new THREE.Vector3(-0.29, baseY + 0.74, 0.14),
      new THREE.Vector3(0, baseY + 0.76, 0.52),
      new THREE.Vector3(0.29, baseY + 0.74, 0.14),
      new THREE.Vector3(0.27, baseY + 0.65, -0.26),
    ]);
    const halo = new THREE.Mesh(new THREE.TubeGeometry(haloCurve, 22, 0.036, 8, false), carbonMat);
    const haloPost = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.34, 8), carbonMat);
    haloPost.position.set(0, baseY + 0.6, 0.54);
    haloPost.rotation.x = -0.35;
    bodyTiltGroup.add(halo, haloPost);

    // Tall rear wing with DRS upper flap, swan-neck pylons, RED BULL endplates & rain light
    const rearMain = new THREE.Mesh(getRoundedBoxGeo(1.16, 0.055, 0.4, 0.02, 2), carbonMat);
    rearMain.position.set(0, baseY + 0.88, -halfL + 0.3);
    rearMain.rotation.x = 0.18;
    rearMain.castShadow = castShadow;
    const drsFlap = new THREE.Mesh(getRoundedBoxGeo(1.14, 0.045, 0.24, 0.016, 1), SHARED_WHITE_MAT);
    drsFlap.position.set(0, baseY + 0.99, -halfL + 0.16);
    drsFlap.rotation.x = 0.42;
    bodyTiltGroup.add(rearMain, drsFlap);
    for (const sx of [-0.59, 0.59]) {
      const rPlate = new THREE.Mesh(getRoundedBoxGeo(0.036, 0.56, 0.56, 0.015, 2), wingPlateMat);
      rPlate.position.set(sx, baseY + 0.78, -halfL + 0.26);
      bodyTiltGroup.add(rPlate);
    }
    for (const sx of [-0.14, 0.14]) {
      const pylon = new THREE.Mesh(getRoundedBoxGeo(0.04, 0.5, 0.18, 0.01, 1), carbonMat);
      pylon.position.set(sx, baseY + 0.62, -halfL + 0.44);
      bodyTiltGroup.add(pylon);
    }
    const rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.06), SHARED_MISTRAL_TAIL_MAT);
    rainLight.position.set(0, baseY + 0.26, -halfL + 0.18);
    bodyTiltGroup.add(rainLight);

    // Exposed front & rear double-wishbone suspension arms
    const wishboneGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.74, 8);
    wishboneGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1, 1]) {
      const fUp = new THREE.Mesh(wishboneGeo, carbonMat);
      fUp.position.set(sx * 0.56, baseY + 0.34, 1.48);
      fUp.rotation.y = sx * 0.2;
      const fLo = new THREE.Mesh(wishboneGeo, carbonMat);
      fLo.position.set(sx * 0.56, baseY + 0.17, 1.48);
      const rUp = new THREE.Mesh(wishboneGeo, carbonMat);
      rUp.position.set(sx * 0.58, baseY + 0.36, -1.68);
      rUp.rotation.y = sx * -0.18;
      const rLo = new THREE.Mesh(wishboneGeo, carbonMat);
      rLo.position.set(sx * 0.58, baseY + 0.18, -1.68);
      bodyTiltGroup.add(fUp, fLo, rUp, rLo);
    }

    // Wide Pirelli-style slick tires with red & yellow sidewall decal rings
    const addF1Wheel = (x: number, y: number, z: number, r: number, width: number, isFront: boolean) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      const spin = new THREE.Group();
      const tread = new THREE.Mesh(new THREE.CylinderGeometry(r, r, width, 24), rubberMat);
      tread.rotation.z = Math.PI / 2;
      tread.castShadow = castShadow;
      spin.add(tread);
      // Sidewall decal rings on outer & inner faces
      const sideDiscGeo = new THREE.CircleGeometry(r * 0.94, 24);
      const outDisc = new THREE.Mesh(sideDiscGeo, tireFaceMat);
      outDisc.position.x = x > 0 ? width * 0.5 + 0.008 : -width * 0.5 - 0.008;
      outDisc.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
      spin.add(outDisc);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.34, r * 0.34, width + 0.03, 12), trimMat);
      hub.rotation.z = Math.PI / 2;
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, width + 0.06, 8), SHARED_F1_YELLOW_MAT);
      nut.rotation.z = Math.PI / 2;
      spin.add(hub, nut);
      pivot.add(spin);
      group.add(pivot);
      wheels.push(spin);
      if (isFront) frontSteerPivots.push(pivot);
    };

    addF1Wheel(-0.92, fWheelR, 1.56, fWheelR, 0.36, true);
    addF1Wheel(0.92, fWheelR, 1.56, fWheelR, 0.36, true);
    addF1Wheel(-0.94, rWheelR, -1.68, rWheelR, 0.44, false);
    addF1Wheel(0.94, rWheelR, -1.68, rWheelR, 0.44, false);
  } else {
    const isSports = kind === 'sports' || kind === 'rally';
    const isHyper = false;
    const isRally = kind === 'rally';
    const isMuscle = kind === 'muscle';
    const isLimo = kind === 'limo';
    const isSuv = kind === 'suv';
    const isTruck = kind === 'truck';
    const isVan = kind === 'van';
    const isPolice = kind === 'police';

    const w = isTruck ? 2.28 : isVan ? 2.2 : isSuv ? 2.2 : isLimo ? 2.18 : isHyper ? 2.18 : isMuscle ? 2.12 : isSports ? 2.1 : 2.0;
    const len = isLimo ? 7.1 : isTruck ? 5.25 : isVan ? 5.05 : isSuv ? 4.78 : isMuscle ? 4.76 : isHyper ? 4.66 : isRally ? 4.38 : isSports ? 4.48 : 4.38;
    const chassisH = isTruck || isVan || isSuv ? 0.82 : isHyper ? 0.42 : isSports ? 0.48 : 0.62;
    const wheelR = isTruck ? 0.48 : isSuv || isVan ? 0.44 : isHyper ? 0.34 : isSports ? 0.35 : 0.37;
    const baseY = wheelR + 0.04;
    shadowW = w + 0.95;
    shadowL = len + 1.0;

    // Smooth Bezier-curved aerodynamic side-profile chassis (shared pristine buffer per VehicleKind!)
    const halfL = len * 0.5;
    const cabH = isVan ? 1.05 : isTruck ? 0.72 : isSuv ? 0.74 : isHyper ? 0.38 : isSports ? 0.44 : 0.54;
    const noseH = isHyper ? 0.28 : isSports ? 0.34 : isTruck || isSuv ? 0.7 : isVan ? 0.68 : isMuscle ? 0.52 : 0.48;
    const hoodEnd = isVan ? halfL * 0.66 : isTruck ? halfL * 0.42 : isMuscle ? halfL * 0.26 : isSports ? halfL * 0.34 : isSuv ? halfL * 0.42 : halfL * 0.36;
    const roofFront = isVan ? halfL * 0.48 : isHyper ? 0.22 : isSports ? 0.16 : isSuv ? 0.36 : isTruck ? 0.32 : 0.26;
    const roofRear = isVan ? -halfL * 0.94 : isTruck ? -halfL * 0.18 : isSuv ? -halfL * 0.84 : isSports ? -halfL * 0.5 : -halfL * 0.54;
    const trunkEnd = isVan ? -halfL * 0.98 : isTruck ? -halfL * 0.22 : isSports ? -halfL * 0.88 : isSuv ? -halfL * 0.95 : -halfL * 0.84;

    let bodyGeo = carBodyGeoCache.get(kind);
    if (!bodyGeo) {
      const sideShape = new THREE.Shape();
      sideShape.moveTo(-halfL + 0.18, 0.08);
      sideShape.lineTo(halfL - 0.18, 0.08);
      // Smooth rounded front bumper chin
      sideShape.quadraticCurveTo(halfL + 0.02, 0.1, halfL, noseH);
      // Silky aerodynamic hood sweep
      sideShape.bezierCurveTo(
        halfL * 0.96, chassisH * 0.98,
        halfL * 0.64, chassisH * 1.04,
        hoodEnd, chassisH,
      );
      // Smooth raked windshield & curved roofline crown
      sideShape.quadraticCurveTo(
        (hoodEnd + roofFront) * 0.52, chassisH + cabH * 0.82,
        roofFront, chassisH + cabH,
      );
      sideShape.bezierCurveTo(
        roofFront * 0.5, chassisH + cabH + (isSports || isHyper ? 0.08 : 0.05),
        roofRear * 0.5, chassisH + cabH + (isSports || isHyper ? 0.07 : 0.05),
        roofRear, chassisH + cabH,
      );
      // Sleek curved fastback / rear hatch to trunk deck
      sideShape.quadraticCurveTo(
        (roofRear + trunkEnd) * 0.5, chassisH + cabH * 0.68,
        trunkEnd, chassisH + (isSports ? 0.06 : 0.03),
      );
      // Smooth rounded rear bumper tail
      sideShape.quadraticCurveTo(-halfL - 0.02, chassisH * 0.92, -halfL + 0.02, chassisH * 0.48);
      sideShape.quadraticCurveTo(-halfL, 0.1, -halfL + 0.18, 0.08);
      sideShape.closePath();

      bodyGeo = new THREE.ExtrudeGeometry(sideShape, {
        depth: w - 0.24,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.1,
        bevelSegments: 4,
        curveSegments: 10,
      });
      bodyGeo.translate(0, 0, -(w - 0.24) * 0.5);
      bodyGeo.rotateY(-Math.PI / 2); // Forward nose along +Z
      smoothBodyNormals(bodyGeo, 58);
      carBodyGeoCache.set(kind, bodyGeo);
    }

    const lower = new THREE.Mesh(bodyGeo, bodyPaintMat);
    lower.position.y = baseY;
    lower.castShadow = castShadow;
    lower.receiveShadow = true;
    bodyTiltGroup.add(lower);
    bodyMesh = lower;
    baseBodyGeo = bodyGeo;
    bodyLocalY = baseY;

    // Smooth rounded lower diffuser & side rocker skirts
    const skirt = new THREE.Mesh(getRoundedBoxGeo(w + 0.04, 0.16, len + 0.06, 0.05, 2), trimMat);
    skirt.position.y = baseY + 0.08;
    bodyTiltGroup.add(skirt);

    // Sleek rounded cabin glass greenhouse (sits cleanly proud of the curved side beltline)
    const cabLen = Math.abs(roofFront - roofRear) + 0.24;
    const cabZ = (roofFront + roofRear) * 0.5;
    const glassWrap = new THREE.Mesh(
      getRoundedBoxGeo(w + 0.07, cabH * 0.66, cabLen * 0.88, 0.09, 2),
      glassMat,
    );
    glassWrap.position.set(0, baseY + chassisH + cabH * 0.44, cabZ);
    bodyTiltGroup.add(glassWrap);
    glassMeshes.push(glassWrap);

    // Center B-pillar trim splitting front & rear side windows
    const bPillar = new THREE.Mesh(getRoundedBoxGeo(w + 0.095, cabH * 0.68, 0.13, 0.03, 1), trimMat);
    bPillar.position.set(0, baseY + chassisH + cabH * 0.44, cabZ - 0.06);
    bodyTiltGroup.add(bPillar);

    // Sloped flush front windshield glass pane (positioned proud of the curved hood-to-roof transition)
    const ws = new THREE.Mesh(getRoundedBoxGeo(w * 0.86, cabH * 1.18, 0.08, 0.025, 1), SHARED_OPEN_GLASS_MAT);
    ws.position.set(0, baseY + chassisH + cabH * 0.52, (hoodEnd + roofFront) * 0.5 + 0.24);
    ws.rotation.x = Math.atan2(hoodEnd - roofFront, cabH) * -0.95;
    bodyTiltGroup.add(ws);
    glassMeshes.push(ws);

    // Sloped rear backlight glass pane (positioned proud of the curved fastback deck)
    const rearGlass = new THREE.Mesh(getRoundedBoxGeo(w * 0.84, cabH * 1.14, 0.08, 0.025, 1), glassMat);
    rearGlass.position.set(0, baseY + chassisH + cabH * 0.5, (trunkEnd + roofRear) * 0.5 - 0.18);
    rearGlass.rotation.x = Math.atan2(roofRear - trunkEnd, cabH) * 0.88;
    bodyTiltGroup.add(rearGlass);
    glassMeshes.push(rearGlass);

    // Articulated left-side driver door panel (swings open smoothly during carjack/enter animation)
    driverDoorPivot = new THREE.Group();
    driverDoorPivot.position.set(-w * 0.5, baseY + chassisH * 0.54, roofFront + 0.22);
    const doorPanel = new THREE.Mesh(
      getRoundedBoxGeo(0.08, chassisH * 0.72, Math.max(0.95, Math.min(1.25, cabLen * 0.46)), 0.03, 2),
      isPolice ? SHARED_POLICE_STRIPE_MAT : bodyPaintMat,
    );
    doorPanel.position.set(-0.02, 0, -0.52);
    const doorWin = new THREE.Mesh(
      getRoundedBoxGeo(0.05, cabH * 0.54, 0.82, 0.015, 1),
      SHARED_OPEN_GLASS_MAT,
    );
    doorWin.position.set(-0.02, chassisH * 0.42, -0.5);
    driverDoorPivot.add(doorPanel, doorWin);
    bodyTiltGroup.add(driverDoorPivot);
    glassMeshes.push(doorWin);

    // Seated NPC driver visible through windshield when car is driven by traffic AI
    seatedDriver = createCompactSeatedDriver(paintHex >> 3, isPolice);
    seatedDriver.position.set(-0.42, baseY + chassisH * 0.86, cabZ - 0.08);
    seatedDriver.visible = false;
    bodyTiltGroup.add(seatedDriver);

    // Articulated smooth car bonnet/hood (bends, twists, and pops open on crashes!)
    const bonnetHingeZ = hoodEnd + 0.04;
    const bonnetLen = Math.max(0.68, halfL - bonnetHingeZ - 0.04);
    const bonnetSlope = Math.atan2(chassisH - noseH, Math.max(0.6, halfL - hoodEnd)) * 0.72;
    bonnetBaseY = baseY + chassisH + 0.02;
    bonnetPivot = new THREE.Group();
    bonnetPivot.position.set(0, bonnetBaseY, bonnetHingeZ);
    const bonnetPanel = new THREE.Mesh(
      getRoundedBoxGeo(w * 0.78, 0.085, bonnetLen, 0.042, 3),
      bodyPaintMat,
    );
    bonnetPanel.position.set(0, -bonnetLen * 0.5 * Math.sin(bonnetSlope), bonnetLen * 0.5 * Math.cos(bonnetSlope));
    bonnetPanel.rotation.x = bonnetSlope;
    bonnetPanel.castShadow = castShadow;
    const bonnetSeam = new THREE.Mesh(
      getRoundedBoxGeo(w * 0.42, 0.042, bonnetLen * 0.84, 0.02, 2),
      bodyPaintMat,
    );
    bonnetSeam.position.set(
      0,
      0.028 - bonnetLen * 0.46 * Math.sin(bonnetSlope),
      bonnetLen * 0.46 * Math.cos(bonnetSlope),
    );
    bonnetSeam.rotation.x = bonnetSlope;
    bonnetPivot.add(bonnetPanel, bonnetSeam);
    bodyTiltGroup.add(bonnetPivot);

    // Dark interior dashboard & headrest seats visible behind smoked glass
    const interiorMat = SHARED_INTERIOR_MAT;
    const dash = new THREE.Mesh(getRoundedBoxGeo(w * 0.78, 0.24, 0.45, 0.06, 1), interiorMat);
    dash.position.set(0, baseY + chassisH + 0.18, roofFront + 0.05);
    bodyTiltGroup.add(dash);
    const seatGeo = getRoundedBoxGeo(0.46, 0.42, 0.28, 0.06, 1);
    for (const sx of [-0.42, 0.42]) {
      const seat = new THREE.Mesh(seatGeo, interiorMat);
      seat.position.set(sx, baseY + chassisH + 0.2, cabZ - 0.15);
      bodyTiltGroup.add(seat);
    }

    // Smooth aerodynamic side-view mirrors & recessed door handles
    const mirrorGeo = getRoundedBoxGeo(0.24, 0.11, 0.15, 0.04, 2);
    const handleGeo = getRoundedBoxGeo(0.05, 0.05, 0.22, 0.015, 1);
    for (const sx of [-1, 1]) {
      const mirror = new THREE.Mesh(mirrorGeo, bodyPaintMat);
      mirror.position.set(sx * (w * 0.5 + 0.08), baseY + chassisH + 0.1, roofFront + 0.25);
      bodyTiltGroup.add(mirror);
      const handle = new THREE.Mesh(handleGeo, trimMat);
      handle.position.set(sx * (w * 0.5 + 0.02), baseY + chassisH - 0.12, cabZ - 0.12);
      bodyTiltGroup.add(handle);
    }

    // Smooth front radiator grille intake & chrome badge strip
    const grille = new THREE.Mesh(getRoundedBoxGeo(w * 0.58, 0.22, 0.09, 0.035, 2), trimMat);
    grille.position.set(0, baseY + 0.24, halfL + 0.06);
    bodyTiltGroup.add(grille);

    const grilleChrome = new THREE.Mesh(getRoundedBoxGeo(w * 0.56, 0.045, 0.1, 0.015, 1), chromeMat);
    grilleChrome.position.set(0, baseY + 0.28, halfL + 0.07);
    bodyTiltGroup.add(grilleChrome);

    // Rear license plate
    const plate = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.16, 0.05, 0.015, 1), plateMat);
    plate.position.set(0, baseY + 0.26, -halfL - 0.06);
    bodyTiltGroup.add(plate);

    // Police livery doors, push bar & lightbar
    if (isPolice) {
      const doorStripe = new THREE.Mesh(
        getRoundedBoxGeo(w + 0.05, chassisH * 0.86, 1.95, 0.05, 2),
        SHARED_POLICE_STRIPE_MAT,
      );
      doorStripe.position.set(0, baseY + chassisH * 0.5, -0.05);
      bodyTiltGroup.add(doorStripe);

      const pushBar = new THREE.Mesh(getRoundedBoxGeo(w * 0.62, 0.36, 0.16, 0.04, 2), chromeMat);
      pushBar.position.set(0, baseY + 0.34, halfL + 0.18);
      bodyTiltGroup.add(pushBar);

      sirenRed = new THREE.MeshStandardMaterial({
        color: 0xff2222,
        emissive: 0xff2222,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      });
      sirenBlue = new THREE.MeshStandardMaterial({
        color: 0x2277ff,
        emissive: 0x2277ff,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      });
      const barBase = new THREE.Mesh(getRoundedBoxGeo(1.18, 0.08, 0.28, 0.03, 1), trimMat);
      barBase.position.set(0, baseY + chassisH + cabH + 0.12, cabZ + 0.2);
      bodyTiltGroup.add(barBase);
      const redBeacon = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.12, 0.24, 0.035, 1), sirenRed);
      redBeacon.position.set(-0.32, baseY + chassisH + cabH + 0.19, cabZ + 0.2);
      const blueBeacon = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.12, 0.24, 0.035, 1), sirenBlue);
      blueBeacon.position.set(0.32, baseY + chassisH + cabH + 0.19, cabZ + 0.2);
      bodyTiltGroup.add(redBeacon, blueBeacon);
    }

    // Sports rear wing spoiler (sleek beveled blade)
    if (isSports) {
      const wing = new THREE.Mesh(getRoundedBoxGeo(w * 0.96, 0.06, 0.34, 0.025, 2), trimMat);
      wing.position.set(0, baseY + chassisH + 0.34, -halfL + 0.26);
      bodyTiltGroup.add(wing);
      const strutGeo = getRoundedBoxGeo(0.08, 0.28, 0.2, 0.02, 1);
      const strutL = new THREE.Mesh(strutGeo, trimMat);
      strutL.position.set(-w * 0.32, baseY + chassisH + 0.2, -halfL + 0.26);
      const strutR = strutL.clone();
      strutR.position.x = w * 0.32;
      bodyTiltGroup.add(strutL, strutR);
    }

    // SUV roof rails
    if (isSuv) {
      const railGeo = getRoundedBoxGeo(0.07, 0.08, 2.3, 0.025, 1);
      const railL = new THREE.Mesh(railGeo, chromeMat);
      railL.position.set(-w * 0.38, baseY + chassisH + cabH + 0.13, cabZ);
      const railR = railL.clone();
      railR.position.x = w * 0.38;
      bodyTiltGroup.add(railL, railR);
    }

    // Sleek contoured LED headlights & full/twin taillights
    const hlGeo = getRoundedBoxGeo(0.5, 0.12, 0.09, 0.035, 2);
    const hlL = new THREE.Mesh(hlGeo, headlightMat);
    hlL.position.set(-w * 0.34, baseY + chassisH * 0.62, halfL + 0.06);
    const hlR = hlL.clone();
    hlR.position.x = w * 0.34;
    bodyTiltGroup.add(hlL, hlR);

    if (isSports) {
      const tlBar = new THREE.Mesh(getRoundedBoxGeo(w * 0.88, 0.1, 0.09, 0.03, 2), taillightMat);
      tlBar.position.set(0, baseY + chassisH * 0.66, -halfL - 0.05);
      bodyTiltGroup.add(tlBar);
    } else {
      const tlGeo = getRoundedBoxGeo(0.48, 0.13, 0.09, 0.035, 2);
      const tlL = new THREE.Mesh(tlGeo, taillightMat);
      tlL.position.set(-w * 0.33, baseY + chassisH * 0.62, -halfL - 0.05);
      const tlR = tlL.clone();
      tlR.position.x = w * 0.33;
      bodyTiltGroup.add(tlL, tlR);
    }

    // Rear diffuser vertical aero fins
    const finGeo = getRoundedBoxGeo(0.04, 0.14, 0.14, 0.015, 1);
    for (const fx of [-0.52, -0.26, 0, 0.26, 0.52]) {
      const fin = new THREE.Mesh(finGeo, trimMat);
      fin.position.set(fx, baseY + 0.08, -halfL - 0.06);
      bodyTiltGroup.add(fin);
    }

    // Dual chrome exhaust tips
    const exGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10);
    exGeo.rotateX(Math.PI / 2);
    const exL = new THREE.Mesh(exGeo, chromeMat);
    exL.position.set(-0.44, baseY + 0.08, -halfL - 0.08);
    const exR = exL.clone();
    exR.position.x = 0.44;
    bodyTiltGroup.add(exL, exR);

    // 4 shared recessed dark wheel well cavities + articulated alloy wheels
    const wheelX = w * 0.48;
    const frontZ = len * 0.31;
    const rearZ = -len * 0.31;
    const wellKey = wheelR.toFixed(2);
    let wellGeo = wellGeoCache.get(wellKey);
    if (!wellGeo) {
      wellGeo = new THREE.CylinderGeometry(wheelR + 0.09, wheelR + 0.09, 0.38, 14);
      wellGeo.rotateZ(Math.PI / 2);
      wellGeoCache.set(wellKey, wellGeo);
    }
    for (const wx of [-wheelX + 0.06, wheelX - 0.06]) {
      for (const wz of [frontZ, rearZ]) {
        const well = new THREE.Mesh(wellGeo, trimMat);
        well.position.set(wx, wheelR + 0.04, wz);
        bodyTiltGroup.add(well);
      }
    }
    // Pickup bed rail liner, muscle V8 blower scoop, or hypercar rear wing
    if (isTruck) {
      const bedLiner = new THREE.Mesh(getRoundedBoxGeo(w - 0.32, 0.12, len * 0.38, 0.04, 1), trimMat);
      bedLiner.position.set(0, baseY + chassisH + 0.04, -len * 0.28);
      bodyTiltGroup.add(bedLiner);
    } else if (isMuscle) {
      const blower = new THREE.Mesh(getRoundedBoxGeo(0.62, 0.2, 0.82, 0.05, 2), chromeMat);
      blower.position.set(0, baseY + chassisH + 0.1, halfL * 0.52);
      bodyTiltGroup.add(blower);
    } else if (isHyper) {
      const wingBlade = new THREE.Mesh(getRoundedBoxGeo(w + 0.18, 0.08, 0.42, 0.03, 2), trimMat);
      wingBlade.position.set(0, baseY + chassisH + 0.44, -halfL + 0.26);
      const strutGeo = getRoundedBoxGeo(0.08, 0.38, 0.2, 0.02, 1);
      const strutL = new THREE.Mesh(strutGeo, trimMat);
      strutL.position.set(-0.58, baseY + chassisH + 0.24, -halfL + 0.28);
      const strutR = strutL.clone();
      strutR.position.x = 0.58;
      bodyTiltGroup.add(wingBlade, strutL, strutR);
    }

    addWheel(-wheelX, wheelR, frontZ, wheelR, isTruck ? 0.34 : 0.28, true);
    addWheel(wheelX, wheelR, frontZ, wheelR, isTruck ? 0.34 : 0.28, true);
    addWheel(-wheelX, wheelR, rearZ, wheelR, isTruck ? 0.36 : 0.3, false);
    addWheel(wheelX, wheelR, rearZ, wheelR, isTruck ? 0.36 : 0.3, false);
  }

  const shadowDisc = makeShadowDisc(textures.contactShadow, shadowW, shadowL);
  group.add(shadowDisc);

  return {
    group,
    bodyPaintMat,
    bodyMesh,
    baseBodyGeo,
    dentCount: 0,
    scuffLevel: 0,
    baseColorHex: paintHex,
    basePaintMap: bodyPaintMat.map,
    baseRoughness: bodyPaintMat.roughness,
    baseMetalness: bodyPaintMat.metalness,
    bodyLocalY,
    wheels,
    frontSteerPivots,
    headlightMats: [headlightMat],
    taillightMat,
    sirenRed,
    sirenBlue,
    mainRotor,
    tailRotor,
    bodyTiltGroup,
    shadowDisc,
    driverDoorPivot,
    bonnetPivot,
    bonnetBaseY,
    bonnetDamage: 0,
    glassMeshes,
    glassBroken: false,
    seatedDriver,
    staticHelmetGroup,
    seatOffset,
  };
}

/**
 * Shatters all vehicle window glass panes on heavy impact/gunfire/explosion.
 * Returns true only on the first break so shard particles spawn once.
 */
export function shatterVehicleGlass(rig: VehicleRig): boolean {
  if (rig.glassBroken || rig.glassMeshes.length === 0) return false;
  rig.glassBroken = true;
  for (const gm of rig.glassMeshes) {
    gm.visible = false;
  }
  return true;
}

/**
 * Applies smooth real-time 3D vertex denting + progressive metallic scuff/scrape shading to a crashed vehicle.
 * Undamaged vehicles share one GPU buffer; cloning happens lazily ONLY on the first real crash!
 */
export function applyVehicleDent(
  rig: VehicleRig,
  localHitX: number,
  localHitY: number,
  localHitZ: number,
  inwardLocalX: number,
  inwardLocalY: number,
  inwardLocalZ: number,
  impactSpeed: number,
  healthRatio: number,
  textures: ProceduralTextureSet,
) {
  if (!rig.bodyMesh || !rig.baseBodyGeo) return;
  const severity = Math.min(1.0, Math.max(0.18, (impactSpeed - 2.0) / 16));

  // Lazy clone shared body geometry ONLY on first dent so undamaged fleet stays ultra-light
  if (!rig.dentBasePositions) {
    const cloned = rig.baseBodyGeo.clone();
    const pos = cloned.attributes.position as THREE.BufferAttribute;
    rig.dentBasePositions = new Float32Array(pos.array as Float32Array);
    rig.bodyMesh.geometry = cloned;
  }

  // Convert local vehicle hit point into bodyMesh local space (subtract bodyLocalY offset)
  const hitY = Math.max(0.18, localHitY - rig.bodyLocalY);
  const posAttr = rig.bodyMesh.geometry.attributes.position as THREE.BufferAttribute;
  const baseArr = rig.dentBasePositions;
  const arr = posAttr.array as Float32Array;
  const radius = 0.88 + severity * 0.72;
  const depth = 0.09 + severity * 0.2;
  let anyChanged = false;

  for (let i = 0; i < posAttr.count; i++) {
    const i3 = i * 3;
    const res = computeDentDeformation(
      baseArr[i3],
      baseArr[i3 + 1],
      baseArr[i3 + 2],
      arr[i3],
      arr[i3 + 1],
      arr[i3 + 2],
      localHitX,
      hitY,
      localHitZ,
      inwardLocalX,
      inwardLocalY,
      inwardLocalZ,
      radius,
      depth,
      0.34,
    );
    if (res.changed) {
      arr[i3] = res.x;
      arr[i3 + 1] = res.y;
      arr[i3 + 2] = res.z;
      anyChanged = true;
    }
  }

  if (anyChanged) {
    posAttr.needsUpdate = true;
    rig.bodyMesh.geometry.computeVertexNormals();
  }

  rig.dentCount++;
  rig.scuffLevel = Math.min(1, Math.max(rig.scuffLevel + severity * 0.22, 1 - healthRatio));
  const tier = damageTierFromHealth(healthRatio);

  // Progressive metallic paint wear, crumpled crease bump & subtle darkening on wrecked panels
  if (!rig.bodyPaintMat.bumpMap) {
    rig.bodyPaintMat.bumpMap = textures.carScuffBump;
    rig.bodyPaintMat.needsUpdate = true;
  }
  rig.bodyPaintMat.bumpScale = 0.025 + rig.scuffLevel * 0.14;
  rig.bodyPaintMat.roughness = 0.18 + rig.scuffLevel * 0.42;
  rig.bodyPaintMat.clearcoat = Math.max(0.28, 1.0 - rig.scuffLevel * 0.65);

  const shade = 1 - rig.scuffLevel * 0.22;
  const baseC = new THREE.Color(rig.baseColorHex);
  rig.bodyPaintMat.color.setRGB(baseC.r * shade, baseC.g * shade, baseC.b * shade);

  // Slight crooked body tilt when heavily dented / wrecked
  if (tier === 'wrecked') {
    rig.bodyMesh.rotation.z = THREE.MathUtils.clamp(localHitX * -0.022, -0.045, 0.045);
  }
  // Dim headlights slightly after serious front collision
  if (localHitZ > 1.0 && impactSpeed > 7 && rig.headlightMats[0]) {
    rig.headlightMats[0].emissiveIntensity = Math.max(0.12, rig.headlightMats[0].emissiveIntensity * 0.72);
  }
}

/**
 * Progressively scorches a burning vehicle as fire intensifies before explosion.
 */
export function applyVehicleBurnVisuals(rig: VehicleRig, burnLevel: number, textures: ProceduralTextureSet) {
  const b = Math.max(0, Math.min(1, burnLevel));
  if (!rig.bodyPaintMat.bumpMap) {
    rig.bodyPaintMat.bumpMap = textures.carScuffBump;
    rig.bodyPaintMat.needsUpdate = true;
  }
  const baseC = new THREE.Color(rig.baseColorHex);
  const dark = 1 - b * 0.72;
  rig.bodyPaintMat.color.setRGB(
    baseC.r * dark + b * 0.08,
    baseC.g * dark * 0.85,
    baseC.b * dark * 0.72,
  );
  rig.bodyPaintMat.roughness = 0.25 + b * 0.65;
  rig.bodyPaintMat.clearcoat = Math.max(0.05, 1.0 - b * 0.9);
  rig.bodyPaintMat.emissive.setHex(0xff3c00);
  rig.bodyPaintMat.emissiveIntensity = b * 0.38;
}

/**
 * Transforms a blasted vehicle into a charred, blackened smoking wreck.
 */
export function applyVehicleWreckedVisuals(rig: VehicleRig, textures: ProceduralTextureSet) {
  if (!rig.bodyPaintMat.bumpMap) {
    rig.bodyPaintMat.bumpMap = textures.carScuffBump;
    rig.bodyPaintMat.needsUpdate = true;
  }
  rig.bodyPaintMat.color.setHex(0x1b1d22);
  rig.bodyPaintMat.roughness = 0.92;
  rig.bodyPaintMat.metalness = 0.25;
  rig.bodyPaintMat.clearcoat = 0.0;
  rig.bodyPaintMat.bumpScale = 0.2;
  rig.bodyPaintMat.emissive.setHex(0x3a1204);
  rig.bodyPaintMat.emissiveIntensity = 0.16;
  if (rig.headlightMats[0]) rig.headlightMats[0].emissiveIntensity = 0;
  rig.taillightMat.emissiveIntensity = 0;
  if (rig.bodyMesh) {
    rig.bodyMesh.rotation.z = 0.05;
    rig.bodyMesh.rotation.x = -0.025;
  }
  shatterVehicleGlass(rig);
  applyVehicleBonnetDamage(rig, 1.0);
  if (rig.seatedDriver) rig.seatedDriver.visible = false;
  if (rig.staticHelmetGroup) rig.staticHelmetGroup.visible = true;
}

/**
 * Progressively bends, twists, and pops open a vehicle's bonnet/hood on collisions.
 */
export function applyVehicleBonnetDamage(rig: VehicleRig, damage: number) {
  if (!rig.bonnetPivot) return;
  const clamped = Math.max(0, Math.min(1, damage));
  rig.bonnetDamage = clamped;
  const pose = computeBonnetCrashPose(clamped);
  rig.bonnetPivot.rotation.x = pose.pitch;
  rig.bonnetPivot.rotation.z = pose.roll;
  rig.bonnetPivot.position.y = (rig.bonnetBaseY ?? 0) + pose.liftY;
}

/**
 * Restores a vehicle to pristine factory showroom condition (Auto Respray / repair).
 */
export function repairVehicleVisuals(rig: VehicleRig, newPaintHex?: number) {
  if (newPaintHex !== undefined) {
    rig.baseColorHex = newPaintHex;
  }
  if (rig.bodyMesh && rig.baseBodyGeo && rig.dentBasePositions) {
    rig.bodyMesh.geometry.dispose();
    rig.bodyMesh.geometry = rig.baseBodyGeo;
    rig.dentBasePositions = undefined;
  }
  if (rig.bodyMesh) {
    rig.bodyMesh.rotation.set(0, 0, 0);
  }
  rig.dentCount = 0;
  rig.scuffLevel = 0;
  rig.bodyPaintMat.map = rig.basePaintMap ?? null;
  rig.bodyPaintMat.bumpMap = null;
  rig.bodyPaintMat.bumpScale = 0;
  rig.bodyPaintMat.roughness = rig.baseRoughness ?? 0.18;
  rig.bodyPaintMat.metalness = rig.baseMetalness ?? 0.82;
  rig.bodyPaintMat.clearcoat = 1.0;
  rig.bodyPaintMat.emissive.setHex(0x000000);
  rig.bodyPaintMat.emissiveIntensity = 0;
  rig.bodyPaintMat.color.setHex(rig.baseColorHex);
  rig.bodyPaintMat.needsUpdate = true;
  if (rig.headlightMats[0]) {
    rig.headlightMats[0].emissiveIntensity = 0.45;
  }
  rig.taillightMat.emissiveIntensity = 0.4;
  rig.glassBroken = false;
  for (const gm of rig.glassMeshes) {
    gm.visible = true;
  }
  if (rig.driverDoorPivot) {
    rig.driverDoorPivot.rotation.y = 0;
  }
  if (rig.bonnetPivot) {
    rig.bonnetDamage = 0;
    rig.bonnetPivot.rotation.set(0, 0, 0);
    rig.bonnetPivot.position.y = rig.bonnetBaseY ?? rig.bonnetPivot.position.y;
  }
}

export function createCharacterModel(
  outfitHex: number,
  skinHex: number,
  pantsHex: number,
  hairHex: number,
  textures: ProceduralTextureSet,
  role: 'player' | 'civilian' | 'officer' | 'swat' = 'civilian',
  bodyVariant: 'male' | 'female' = 'male',
): CharacterRig {
  const group = new THREE.Group();
  const visualRoot = new THREE.Group();
  group.add(visualRoot);

  const isFemale = role === 'civilian' && bodyVariant === 'female';
  const useDenimJacket = role === 'player' || (!isFemale && role === 'civilian' && (outfitHex % 2 === 0));

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinHex,
    map: textures.skinSmooth,
    roughness: 0.54,
    metalness: 0.0,
    sheen: 0.3,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color(0xffccb6),
  });
  const baseTorsoMap = role === 'officer' || role === 'swat'
    ? null
    : isFemale
      ? null
      : useDenimJacket
        ? textures.denimJacket
        : textures.classicShirt;
  const torsoMat = new THREE.MeshStandardMaterial({
    color: role === 'officer'
      ? 0x1e3557
      : role === 'swat'
        ? 0x20242c
        : isFemale
          ? 0xf6f6f3
          : useDenimJacket
            ? 0xffffff
            : outfitHex,
    map: baseTorsoMap,
    roughness: isFemale ? 0.72 : useDenimJacket ? 0.78 : 0.66,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: role === 'officer' || role === 'swat'
      ? 0x171d29
      : isFemale
        ? 0xffffff
        : useDenimJacket && role === 'player'
          ? 0x25282e
          : pantsHex,
    map: isFemale ? textures.denimShorts : null,
    roughness: 0.8,
  });
  const baseShoeHex = isFemale ? 0xf1ece6 : role === 'officer' || role === 'swat' ? 0x171a20 : 0x4b2f20;
  const shoeMat = new THREE.MeshStandardMaterial({
    color: baseShoeHex,
    roughness: isFemale ? 0.28 : 0.56,
    metalness: 0.05,
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: hairHex,
    map: textures.hairStrands,
    bumpMap: textures.hairBump,
    bumpScale: 0.028,
    roughness: 0.42,
    metalness: 0.06,
    sheen: 0.45,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xcab6a4),
  });
  const darkMetal = SHARED_DARK_METAL_MAT;

  // Articulated two-part anatomical legs (thigh + calf + sculpted boots / high-heel pumps)
  const buildLeg = (sideX: number) => {
    const leg = new THREE.Group();
    leg.position.set(sideX, 0.78, 0);
    if (isFemale) {
      const thigh = new THREE.Mesh(SHARED_FEMALE_THIGH_GEO, skinMat);
      thigh.position.y = -0.19;
      thigh.castShadow = true;
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), skinMat);
      knee.position.set(0, -0.37, 0.008);
      const calf = new THREE.Mesh(SHARED_FEMALE_CALF_GEO, skinMat);
      calf.position.set(0, -0.54, -0.006);
      calf.castShadow = true;
      // Sleek light high-heel pump matching reference screenshot
      const pump = new THREE.Group();
      pump.position.set(0, -0.73, 0.032);
      const vamp = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.11, 5, 10), shoeMat);
      vamp.rotation.x = Math.PI / 2 - 0.18;
      vamp.scale.set(0.95, 1.0, 0.52);
      vamp.position.set(0, -0.015, 0.035);
      const heelSpike = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.085, 8), shoeMat);
      heelSpike.position.set(0, -0.015, -0.055);
      heelSpike.rotation.x = 0.08;
      const arch = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.09, 4, 8), shoeMat);
      arch.rotation.x = Math.PI / 2 + 0.42;
      arch.position.set(0, 0.002, -0.006);
      pump.add(vamp, heelSpike, arch);
      leg.add(thigh, knee, calf, pump);
    } else {
      const thigh = new THREE.Mesh(SHARED_MALE_THIGH_GEO, pantsMat);
      thigh.position.y = -0.19;
      thigh.castShadow = true;
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), pantsMat);
      knee.position.set(0, -0.37, 0.006);
      const calf = new THREE.Mesh(SHARED_MALE_CALF_GEO, pantsMat);
      calf.position.set(0, -0.535, -0.004);
      calf.castShadow = true;
      // Sculpted lace-up brown leather boot (rounded upper + rugged lug sole)
      const boot = new THREE.Group();
      boot.position.set(0, -0.72, 0.036);
      const upper = new THREE.Mesh(SHARED_MALE_BOOT_UPPER_GEO, shoeMat);
      upper.rotation.x = Math.PI / 2;
      upper.scale.set(1.0, 1.0, 0.78);
      upper.position.set(0, 0.0, 0.02);
      const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.065, 0.09, 12), shoeMat);
      ankle.position.set(0, 0.04, -0.02);
      const sole = new THREE.Mesh(SHARED_MALE_BOOT_SOLE_GEO, trimMatForBoot());
      sole.position.set(0, -0.036, 0.018);
      boot.add(upper, ankle, sole);
      leg.add(thigh, knee, calf, boot);
    }
    return leg;
  };

  function trimMatForBoot() {
    return SHARED_TRIM_MAT;
  }

  const leftLeg = buildLeg(isFemale ? -0.108 : -0.125);
  const rightLeg = buildLeg(isFemale ? 0.108 : 0.125);

  let jacketOverlayGroup: THREE.Object3D | undefined;

  if (isFemale) {
    // Slender contoured female torso: fitted white cropped t-shirt + bare midriff + denim shorts
    const cropTop = new THREE.Mesh(SHARED_FEMALE_TORSO_TOP_GEO, torsoMat);
    cropTop.position.y = 1.06;
    cropTop.castShadow = true;
    const midriff = new THREE.Mesh(SHARED_FEMALE_MIDRIFF_GEO, skinMat);
    midriff.position.y = 0.96;
    midriff.castShadow = true;
    const shorts = new THREE.Mesh(SHARED_FEMALE_SHORTS_GEO, pantsMat);
    shorts.position.y = 0.8;
    shorts.castShadow = true;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.15, 12), skinMat);
    neck.position.y = 1.42;
    visualRoot.add(cropTop, midriff, shorts, neck);
  } else {
    // Sculpted anatomical male torso (broad chest, tapered waist)
    const torso = new THREE.Mesh(SHARED_MALE_TORSO_GEO, torsoMat);
    torso.position.y = 1.08;
    torso.castShadow = true;
    visualRoot.add(torso);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.084, 0.15, 12), skinMat);
    neck.position.y = 1.44;
    visualRoot.add(neck);

    // Classic leather belt + brass buckle (hidden in superhero modes when overlay hides)
    const jOverlay = new THREE.Group();
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.186, 0.186, 0.055, 16), SHARED_BELT_LEATHER_MAT);
    belt.scale.set(1.12, 1.0, 0.72);
    belt.position.y = 0.795;
    const buckle = new THREE.Mesh(getRoundedBoxGeo(0.068, 0.048, 0.026, 0.01, 2), SHARED_BRASS_MAT);
    buckle.position.set(0, 0.795, 0.135);
    jOverlay.add(belt, buckle);

    // Raised cream fleece shearling collar, front olive t-shirt strip, lapels & waist hem
    if (useDenimJacket) {
      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.118, 0.03, 12, 22, Math.PI * 1.45),
        SHARED_SHEARLING_MAT,
      );
      collar.rotation.x = Math.PI / 2 + 0.16;
      collar.rotation.z = Math.PI * 0.78;
      collar.position.set(0, 1.385, -0.008);
      jOverlay.add(collar);
      // Olive-grey cotton tee strictly on front chest center between open denim lapels
      const teeFront = new THREE.Mesh(
        getRoundedBoxGeo(0.13, 0.48, 0.042, 0.018, 2),
        new THREE.MeshStandardMaterial({ color: 0x9b9682, roughness: 0.85 }),
      );
      teeFront.position.set(0, 1.09, 0.132);
      jOverlay.add(teeFront);
      for (const s of [-1, 1]) {
        const lapel = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.44, 5, 8), SHARED_SHEARLING_MAT);
        lapel.position.set(s * 0.07, 1.085, 0.145);
        jOverlay.add(lapel);
      }
      const hemFleece = new THREE.Mesh(
        new THREE.TorusGeometry(0.184, 0.018, 8, 20),
        SHARED_SHEARLING_MAT,
      );
      hemFleece.rotation.x = Math.PI / 2;
      hemFleece.scale.set(1.06, 0.7, 1.0);
      hemFleece.position.y = 0.822;
      jOverlay.add(hemFleece);
    }

    jacketOverlayGroup = jOverlay;
    visualRoot.add(jOverlay);
  }

  if (role === 'swat') {
    const vest = new THREE.Mesh(
      SHARED_VEST_GEO,
      new THREE.MeshStandardMaterial({ color: 0x353b45, roughness: 0.6 }),
    );
    vest.position.y = 1.1;
    visualRoot.add(vest);
  } else if (role === 'officer') {
    const badge = new THREE.Mesh(
      SHARED_BADGE_GEO,
      new THREE.MeshStandardMaterial({ color: 0xf5b82e, metalness: 0.9, roughness: 0.2 }),
    );
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0.11, 1.2, 0.155);
    visualRoot.add(badge);
  }

  // Articulated two-part anatomical arms (upper arm + elbow + tapered forearm + sculpted hand)
  const buildArm = (sideX: number) => {
    const arm = new THREE.Group();
    arm.position.set(sideX, isFemale ? 1.31 : 1.33, 0);
    if (isFemale) {
      const sleeve = new THREE.Mesh(SHARED_FEMALE_SLEEVE_GEO, torsoMat);
      sleeve.position.y = -0.065;
      sleeve.castShadow = true;
      const upper = new THREE.Mesh(SHARED_FEMALE_UPPER_ARM_GEO, skinMat);
      upper.position.y = -0.14;
      upper.castShadow = true;
      const forearm = new THREE.Mesh(SHARED_FEMALE_FOREARM_GEO, skinMat);
      forearm.position.set(0, -0.365, 0.014);
      forearm.rotation.x = -0.08;
      forearm.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
      hand.scale.set(0.85, 1.4, 0.58);
      hand.position.set(0, -0.51, 0.025);
      arm.add(sleeve, upper, forearm, hand);
    } else {
      // Smooth rounded shoulder cap so jacket arms drape naturally (zero boxy corners!)
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), torsoMat);
      shoulder.position.set(0, 0.0, 0);
      const upper = new THREE.Mesh(SHARED_MALE_UPPER_ARM_GEO, torsoMat);
      upper.position.y = -0.13;
      upper.castShadow = true;
      const forearm = new THREE.Mesh(SHARED_MALE_FOREARM_GEO, torsoMat);
      forearm.position.set(0, -0.355, 0.012);
      forearm.rotation.x = -0.08;
      forearm.castShadow = true;
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), skinMat);
      hand.scale.set(0.92, 1.28, 0.68);
      hand.position.set(0, -0.51, 0.025);
      if (useDenimJacket) {
        const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.016, 7, 14), SHARED_SHEARLING_MAT);
        cuff.rotation.x = Math.PI / 2;
        cuff.position.set(0, -0.455, 0.018);
        cuff.userData.isJacketTrim = true;
        arm.add(cuff);
      }
      arm.add(shoulder, upper, forearm, hand);
    }
    return arm;
  };

  const leftArm = buildArm(isFemale ? -0.225 : -0.255);
  const rightArm = buildArm(isFemale ? 0.225 : 0.255);

  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0, -0.5, 0.12);
  rightArm.add(weaponPivot);

  const pistolMesh = new THREE.Group();
  const pSlide = new THREE.Mesh(SHARED_PSLIDE_GEO, darkMetal);
  const pGrip = new THREE.Mesh(SHARED_PGRIP_GEO, SHARED_GRIP_MAT);
  pGrip.position.set(0, -0.09, -0.07);
  pistolMesh.add(pSlide, pGrip);
  pistolMesh.visible = false;

  const smgMesh = new THREE.Group();
  const sBody = new THREE.Mesh(SHARED_SBODY_GEO, darkMetal);
  const sMag = new THREE.Mesh(SHARED_SMAG_GEO, darkMetal);
  sMag.position.set(0, -0.13, 0.06);
  smgMesh.add(sBody, sMag);
  smgMesh.visible = false;

  const muzzleFlash = new THREE.Mesh(SHARED_MUZZLE_GEO, SHARED_MUZZLE_MAT);
  muzzleFlash.position.set(0, 0.02, 0.28);
  muzzleFlash.visible = false;

  const laserLine = new THREE.Mesh(SHARED_LASER_GEO, SHARED_LASER_MAT);
  laserLine.position.set(0, 0.02, 0.22);
  laserLine.visible = false;

  weaponPivot.add(pistolMesh, smgMesh, muzzleFlash, laserLine);

  // Smooth sculpted anatomical head (jawline taper, cheekbones, chin)
  const head = new THREE.Group();
  head.position.set(0, isFemale ? 1.56 : 1.59, 0);
  const skull = new THREE.Mesh(isFemale ? SHARED_FEMALE_HEAD_GEO : SHARED_SCULPT_HEAD_GEO, skinMat);
  skull.castShadow = true;
  head.add(skull);

  let hairMesh: THREE.Object3D | undefined;
  let faceGroup: THREE.Object3D | undefined;
  let beardMesh: THREE.Object3D | undefined;
  let shadesMesh: THREE.Object3D | undefined;
  let capeMesh: THREE.Object3D | undefined;
  let spideyEyesGroup: THREE.Object3D | undefined;
  let eyeGlowL: THREE.Mesh | undefined;
  let eyeGlowR: THREE.Mesh | undefined;

  // Expressive sculpted facial anatomy (ears, nose bridge, sclera/iris eyes, brows & lips)
  const face = new THREE.Group();
  const eyeX = isFemale ? 0.05 : 0.054;
  const eyeZ = isFemale ? 0.136 : 0.146;
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(SHARED_EAR_GEO, skinMat);
    ear.scale.set(0.55, 1.1, 0.68);
    ear.position.set(s * (isFemale ? 0.14 : 0.152), -0.005, -0.005);
    const eyeW = new THREE.Mesh(SHARED_EYE_WHITE_GEO, SHARED_EYE_WHITE_MAT);
    eyeW.scale.set(0.95, isFemale ? 0.92 : 0.8, 0.72);
    eyeW.position.set(s * eyeX, 0.024, eyeZ);
    const iris = new THREE.Mesh(SHARED_EYE_IRIS_GEO, SHARED_EYE_IRIS_MAT);
    iris.position.set(s * eyeX, 0.024, eyeZ + 0.014);
    const brow = new THREE.Mesh(SHARED_BROW_GEO, hairMat);
    brow.scale.set(isFemale ? 0.82 : 1.0, isFemale ? 0.75 : 1.05, 1.0);
    brow.position.set(s * eyeX, 0.056, eyeZ + 0.004);
    brow.rotation.z = s * (isFemale ? -0.08 : -0.05);
    face.add(ear, eyeW, iris, brow);
  }
  const nose = new THREE.Mesh(SHARED_NOSE_GEO, skinMat);
  nose.scale.set(isFemale ? 0.64 : 0.74, 1.12, 1.24);
  nose.position.set(0, -0.012, eyeZ + 0.022);
  const lips = new THREE.Mesh(SHARED_LIP_GEO, isFemale ? SHARED_FEMALE_LIP_MAT : SHARED_LIP_MAT);
  lips.scale.set(isFemale ? 0.86 : 0.92, isFemale ? 1.25 : 1.0, 1.0);
  lips.position.set(0, -0.068, eyeZ + 0.004);
  face.add(nose, lips);
  faceGroup = face;
  head.add(face);

  // Rugged sculpted full beard & mustache for male player / select rugged male civilians
  if (!isFemale && (role === 'player' || (role === 'civilian' && outfitHex % 2 === 0))) {
    const bGroup = new THREE.Group();
    const beard = new THREE.Mesh(SHARED_MALE_BEARD_GEO, hairMat);
    beard.castShadow = true;
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.058, 4, 8), hairMat);
    stache.rotation.z = Math.PI / 2;
    stache.position.set(0, -0.05, eyeZ + 0.014);
    bGroup.add(beard, stache);
    beardMesh = bGroup;
    head.add(bGroup);
  }

  if (role === 'swat') {
    const helmet = new THREE.Mesh(
      SHARED_HELMET_GEO,
      new THREE.MeshStandardMaterial({ color: 0x1a1e26, roughness: 0.45, metalness: 0.35 }),
    );
    helmet.position.y = 0.02;
    head.add(helmet);
  } else if (role === 'officer') {
    const cap = new THREE.Mesh(
      SHARED_CAP_GEO,
      new THREE.MeshStandardMaterial({ color: 0x1e3557, roughness: 0.65 }),
    );
    cap.position.set(0, 0.13, 0);
    const brim = new THREE.Mesh(SHARED_BRIM_GEO, new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
    brim.position.set(0, 0.09, 0.14);
    head.add(cap, brim);
  } else if (isFemale) {
    // Brunette hair with sculpted half-up top bun & curved shoulder-length framing strands (matches reference!)
    const hGroup = new THREE.Group();
    const crown = new THREE.Mesh(SHARED_HAIR_GEO, hairMat);
    crown.scale.set(0.89, 0.99, 0.94);
    crown.position.set(0, 0.032, -0.012);
    crown.castShadow = true;
    hGroup.add(crown);

    const nape = new THREE.Mesh(SHARED_HAIR_BACK_GEO, hairMat);
    nape.scale.set(0.92, 1.0, 0.95);
    nape.position.set(0, -0.01, -0.022);
    nape.rotation.y = Math.PI;
    hGroup.add(nape);

    // Cute half-up top bun on crown
    const topBun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), hairMat);
    topBun.position.set(0, 0.175, -0.095);
    hGroup.add(topBun);

    // Curved tapered shoulder-length locks around back and framing cheeks
    for (let i = 0; i < 9; i++) {
      const a = -1.25 + (i / 8) * 2.5;
      const lock = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, hairMat);
      lock.position.set(Math.sin(a) * 0.135, 0.03, -Math.cos(a) * 0.125 - 0.015);
      lock.rotation.y = a;
      lock.rotation.x = 0.08;
      hGroup.add(lock);
    }
    for (const s of [-1, 1]) {
      const bang = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, hairMat);
      bang.scale.set(0.72, 0.65, 0.72);
      bang.position.set(s * 0.105, 0.1, 0.095);
      bang.rotation.z = s * -0.24;
      bang.rotation.x = -0.14;
      hGroup.add(bang);
    }
    hairMesh = hGroup;
    head.add(hGroup);
  } else {
    // Smooth layered wavy male hair hugging the crown cleanly (zero sticking-out side bumps!)
    const hGroup = new THREE.Group();
    const crown = new THREE.Mesh(SHARED_HAIR_GEO, hairMat);
    crown.scale.set(0.95, 1.07, 1.02);
    crown.position.set(0, 0.032, -0.012);
    crown.castShadow = true;
    hGroup.add(crown);

    const nape = new THREE.Mesh(SHARED_HAIR_BACK_GEO, hairMat);
    nape.position.set(0, 0.0, -0.025);
    nape.rotation.y = Math.PI;
    hGroup.add(nape);

    // Subtle organic brushed front volume hugging the hairline
    const topWave = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 10), hairMat);
    topWave.scale.set(1.08, 0.42, 0.92);
    topWave.position.set(0.0, 0.145, 0.042);
    topWave.rotation.x = 0.28;
    hGroup.add(topWave);
    for (let i = 0; i < 6; i++) {
      const a = -1.1 + (i / 5) * 2.2;
      const lock = new THREE.Mesh(SHARED_HAIR_LOCK_GEO, hairMat);
      lock.scale.set(0.75, 0.5, 0.72);
      lock.position.set(Math.sin(a) * 0.135, 0.015, -Math.cos(a) * 0.13);
      lock.rotation.y = a;
      hGroup.add(lock);
    }
    hairMesh = hGroup;
    head.add(hGroup);
  }

  if (role === 'swat') {
    const shades = new THREE.Mesh(SHARED_SHADES_GEO, SHARED_GLASS_MAT);
    shades.position.set(0, 0.022, 0.158);
    shadesMesh = shades;
    head.add(shades);
  }

  // Hero-specific attachments on player rig (zero teardown on mode switch!)
  if (role === 'player') {
    // Superman billowing crimson cape
    const capePivot = new THREE.Group();
    capePivot.position.set(0, 1.36, -0.17);
    const cape = new THREE.Mesh(SHARED_CAPE_GEO, SHARED_CAPE_MAT);
    cape.rotation.x = 0.18;
    capePivot.add(cape);
    capePivot.visible = false;
    capeMesh = capePivot;
    visualRoot.add(capePivot);

    // Spider-Man angular expressive white lenses seated flush inside mask silhouette
    const eyes = new THREE.Group();
    for (const s of [-1, 1]) {
      const trim = new THREE.Mesh(SHARED_SPIDEY_TRIM_GEO, SHARED_SPIDEY_TRIM_MAT);
      trim.scale.set(0.84, 0.9, 0.85);
      trim.position.set(s * 0.054, 0.032, 0.154);
      trim.rotation.z = s * 0.22;
      trim.rotation.y = s * 0.16;
      const lens = new THREE.Mesh(SHARED_SPIDEY_LENS_GEO, SHARED_SPIDEY_EYE_MAT);
      lens.scale.set(0.84, 0.9, 0.85);
      lens.position.set(s * 0.054, 0.034, 0.158);
      lens.rotation.z = s * 0.22;
      lens.rotation.y = s * 0.16;
      eyes.add(trim, lens);
    }
    eyes.visible = false;
    spideyEyesGroup = eyes;
    head.add(eyes);

    // Superman glowing crimson eye laser emitters
    eyeGlowL = new THREE.Mesh(SHARED_EYE_GLOW_GEO, SHARED_EYE_GLOW_MAT);
    eyeGlowL.position.set(-0.054, 0.03, 0.164);
    eyeGlowL.visible = false;
    eyeGlowR = new THREE.Mesh(SHARED_EYE_GLOW_GEO, SHARED_EYE_GLOW_MAT);
    eyeGlowR.position.set(0.054, 0.03, 0.164);
    eyeGlowR.visible = false;
    head.add(eyeGlowL, eyeGlowR);
  }

  visualRoot.add(leftLeg, rightLeg, leftArm, rightArm, head);

  const shadowDisc = makeShadowDisc(textures.contactShadow, isFemale ? 1.0 : 1.15, isFemale ? 1.0 : 1.15);
  group.add(shadowDisc);

  return {
    group,
    visualRoot,
    torsoMat,
    pantsMat,
    skinMat,
    hairMat,
    shoeMat,
    hairMesh,
    faceGroup,
    beardMesh,
    jacketOverlayGroup,
    shadesMesh,
    capeMesh,
    spideyEyesGroup,
    eyeGlowL,
    eyeGlowR,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    head,
    weaponPivot,
    pistolMesh,
    smgMesh,
    muzzleFlash,
    laserLine,
    shadowDisc,
    baseSkinHex: skinHex,
    basePantsHex: pantsHex,
    baseOutfitHex: outfitHex,
    baseHairHex: hairHex,
    baseTorsoMap,
    baseShoeHex,
  };
}

/**
 * Seamlessly swaps player skin & superhero attachments in-place (Classic / Spider-Man / Hulk / Superman).
 */
export function applyHeroSkin(
  rig: CharacterRig,
  mode: HeroMode,
  outfitHex: number,
  textures: ProceduralTextureSet,
) {
  rig.baseOutfitHex = outfitHex;
  rig.torsoMat.map = null;
  rig.torsoMat.emissiveIntensity = 0;
  if (rig.capeMesh) rig.capeMesh.visible = false;
  if (rig.spideyEyesGroup) rig.spideyEyesGroup.visible = false;
  if (rig.hairMesh) rig.hairMesh.visible = true;
  if (rig.faceGroup) rig.faceGroup.visible = true;
  if (rig.beardMesh) rig.beardMesh.visible = false;
  if (rig.jacketOverlayGroup) rig.jacketOverlayGroup.visible = false;
  if (rig.shadesMesh) rig.shadesMesh.visible = true;
  if (rig.eyeGlowL) rig.eyeGlowL.visible = false;
  if (rig.eyeGlowR) rig.eyeGlowR.visible = false;
  const setSleeveTrimVisible = (visible: boolean) => {
    for (const arm of [rig.leftArm, rig.rightArm]) {
      for (const ch of arm.children) {
        if (ch.userData.isJacketTrim) ch.visible = visible;
      }
    }
  };
  setSleeveTrimVisible(false);
  rig.hairMat.color.setHex(rig.baseHairHex);

  if (mode === 'spiderman') {
    rig.group.scale.setScalar(1.0);
    rig.torsoMat.color.setHex(0xffffff);
    rig.torsoMat.map = textures.spideySuit;
    rig.torsoMat.roughness = 0.4;
    rig.torsoMat.metalness = 0.1;
    rig.pantsMat.color.setHex(0x1d4ed8);
    rig.skinMat.map = null;
    rig.skinMat.color.setHex(0xdc2626); // Full crimson mask
    rig.skinMat.roughness = 0.42;
    rig.skinMat.sheen = 0.12;
    rig.shoeMat.color.setHex(0xdc2626);
    if (rig.hairMesh) rig.hairMesh.visible = false;
    if (rig.faceGroup) rig.faceGroup.visible = false;
    if (rig.shadesMesh) rig.shadesMesh.visible = false;
    if (rig.spideyEyesGroup) rig.spideyEyesGroup.visible = true;
  } else if (mode === 'hulk') {
    rig.group.scale.setScalar(1.52);
    rig.torsoMat.color.setHex(0xffffff);
    rig.torsoMat.map = textures.hulkBody;
    rig.torsoMat.roughness = 0.5;
    rig.torsoMat.metalness = 0.04;
    rig.pantsMat.color.setHex(0x6d28d9); // Classic torn purple shorts
    rig.skinMat.map = textures.skinSmooth;
    rig.skinMat.color.setHex(0x22a84a);
    rig.skinMat.roughness = 0.5;
    rig.skinMat.sheen = 0.24;
    rig.skinMat.sheenColor.setHex(0x86efac);
    rig.hairMat.color.setHex(0x0f1a12); // Wild dark green-black hair
    rig.shoeMat.color.setHex(0x1ea345);
    if (rig.shadesMesh) rig.shadesMesh.visible = false;
  } else if (mode === 'superman') {
    rig.group.scale.setScalar(1.04);
    rig.torsoMat.color.setHex(0xffffff);
    rig.torsoMat.map = textures.superSuit;
    rig.torsoMat.roughness = 0.42;
    rig.torsoMat.metalness = 0.14;
    rig.pantsMat.color.setHex(0x1d4ed8);
    rig.skinMat.map = textures.skinSmooth;
    rig.skinMat.color.setHex(0xe8b590);
    rig.skinMat.roughness = 0.54;
    rig.skinMat.sheen = 0.28;
    rig.skinMat.sheenColor.setHex(0xffccb6);
    rig.hairMat.color.setHex(0x141720); // Iconic sleek jet-black hair
    rig.shoeMat.color.setHex(0xdc2626); // Iconic red boots
    if (rig.shadesMesh) rig.shadesMesh.visible = false;
    if (rig.capeMesh) rig.capeMesh.visible = true;
  } else {
    rig.group.scale.setScalar(1.0);
    const keepDenim = rig.baseTorsoMap === textures.denimJacket;
    rig.torsoMat.color.setHex(keepDenim ? 0xffffff : outfitHex);
    rig.torsoMat.map = rig.baseTorsoMap ?? textures.classicShirt;
    rig.torsoMat.roughness = keepDenim ? 0.78 : 0.66;
    rig.torsoMat.metalness = 0.02;
    rig.pantsMat.color.setHex(keepDenim ? 0x25282e : rig.basePantsHex);
    rig.skinMat.map = textures.skinSmooth;
    rig.skinMat.color.setHex(rig.baseSkinHex);
    rig.skinMat.roughness = 0.54;
    rig.skinMat.sheen = 0.3;
    rig.skinMat.sheenColor.setHex(0xffccb6);
    rig.shoeMat.color.setHex(rig.baseShoeHex ?? 0x4b2f20);
    if (rig.beardMesh) rig.beardMesh.visible = true;
    if (rig.jacketOverlayGroup) rig.jacketOverlayGroup.visible = true;
    setSleeveTrimVisible(keepDenim);
  }
  rig.torsoMat.needsUpdate = true;
  rig.skinMat.needsUpdate = true;
}

export interface NeonSignTrack {
  mat: THREE.MeshStandardMaterial;
  base: number;
  phase: number;
  speed: number;
}

const NEON_PALETTE = ['#ff2e93', '#00f2ff', '#ff6b4a', '#ffd166', '#c084fc'];
const NEON_BLADE_WORDS = ['MIAMI', 'PALMS', 'CLUB', 'LOUNGE', 'OCEAN', 'OPEN'];
const SHARED_LAMP_HALO_MAT = new THREE.MeshBasicMaterial({
  color: 0xffc978,
  transparent: true,
  opacity: 0.24,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const SHARED_NEON_GLOW_GEO = new THREE.PlaneGeometry(3.2, 3.2);

export function createBuildingMesh(
  b: BuildingDef,
  textures: ProceduralTextureSet,
  castShadow: boolean,
  emissiveMatList: THREE.MeshStandardMaterial[],
  neonTracks?: NeonSignTrack[],
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(b.x, 0, b.z);

  const isTower = b.style === 'tower';
  const bodyTex = isTower ? textures.facadeTower : textures.facadeArtDeco;
  const repeatX = Math.max(1, Math.round(b.w / 10));
  const repeatY = Math.max(1, Math.round(b.h / (isTower ? 15 : 10)));
  const cacheKey = `${isTower ? 't' : 'd'}_${repeatX}x${repeatY}`;
  let faceMap = facadeMapCache.get(cacheKey);
  if (!faceMap) {
    faceMap = bodyTex.clone();
    faceMap.repeat.set(repeatX, repeatY);
    faceMap.needsUpdate = true;
    facadeMapCache.set(cacheKey, faceMap);
  }

  const emisKey = `${repeatX}x${repeatY}`;
  let emisMap = facadeEmisCache.get(emisKey);
  if (!emisMap) {
    emisMap = textures.facadeEmissive.clone();
    emisMap.repeat.set(repeatX, repeatY);
    emisMap.needsUpdate = true;
    facadeEmisCache.set(emisKey, emisMap);
  }

  let bumpMap: THREE.CanvasTexture | null = null;
  let roughMap: THREE.CanvasTexture | null = null;
  if (!isTower) {
    let bm = facadeBumpCache.get(emisKey);
    if (!bm) {
      bm = textures.facadeBump.clone();
      bm.repeat.set(repeatX, repeatY);
      bm.needsUpdate = true;
      facadeBumpCache.set(emisKey, bm);
    }
    let rm = facadeRoughCache.get(emisKey);
    if (!rm) {
      rm = textures.facadeRoughness.clone();
      rm.repeat.set(repeatX, repeatY);
      rm.needsUpdate = true;
      facadeRoughCache.set(emisKey, rm);
    }
    bumpMap = bm;
    roughMap = rm;
  }

  const bodyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(b.color).multiplyScalar(isTower ? 0.96 : 0.9),
    map: faceMap,
    bumpMap,
    bumpScale: isTower ? 0 : 0.12,
    roughnessMap: roughMap,
    emissive: 0xffffff,
    emissiveMap: emisMap,
    emissiveIntensity: 0.0,
    roughness: isTower ? 0.14 : 0.78,
    metalness: isTower ? 0.72 : 0.04,
    envMapIntensity: isTower ? 1.45 : 0.85,
  });
  emissiveMatList.push(bodyMat);

  const mainMesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), bodyMat);
  mainMesh.position.y = b.h * 0.5;
  mainMesh.castShadow = castShadow;
  mainMesh.receiveShadow = true;
  group.add(mainMesh);

  // Ground-floor architectural lobby podium & sky-reflective mullioned storefront glazing
  const podium = new THREE.Mesh(
    new THREE.BoxGeometry(b.w + 0.34, 3.1, b.d + 0.34),
    SHARED_PODIUM_MAT,
  );
  podium.position.y = 1.55;
  group.add(podium);
  const storeKey = `store_${repeatX}`;
  let storeMat = storeMatCache.get(storeKey);
  if (!storeMat) {
    let storeMap = facadeMapCache.get(storeKey);
    if (!storeMap) {
      storeMap = textures.facadeTower.clone();
      storeMap.repeat.set(Math.max(2, repeatX * 2), 0.32);
      storeMap.needsUpdate = true;
      facadeMapCache.set(storeKey, storeMap);
    }
    storeMat = new THREE.MeshPhysicalMaterial({
      color: 0xb9daf0,
      map: storeMap,
      metalness: 0.56,
      roughness: 0.14,
      clearcoat: 0.9,
      envMapIntensity: 1.3,
    });
    storeMatCache.set(storeKey, storeMat);
  }
  const storeGlass = new THREE.Mesh(
    new THREE.BoxGeometry(b.w + 0.38, 2.25, b.d + 0.38),
    storeMat || SHARED_STORE_GLASS_MAT,
  );
  storeGlass.position.y = 1.45;
  group.add(storeGlass);
  group.userData.storeGlass = storeGlass;

  // Accent parapet & Art Deco cornice trim
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(b.accent).multiplyScalar(0.9),
    emissive: b.accent,
    emissiveIntensity: 0.0,
    roughness: 0.44,
    metalness: 0.22,
  });
  emissiveMatList.push(accentMat);

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.76, 0.78, b.d + 0.76), accentMat);
  parapet.position.y = b.h + 0.24;
  group.add(parapet);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.92, 0.28, b.d + 0.92), SHARED_CROWN_MAT);
  topTrim.position.y = b.h + 0.66;
  group.add(topTrim);

  // Architectural structural corner piers (gives rich silhouette depth to skyscrapers AND hotels!)
  const pierMat = isTower ? SHARED_CROWN_MAT : new THREE.MeshStandardMaterial({ color: new THREE.Color(b.accent).multiplyScalar(0.86), roughness: 0.56 });
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(isTower ? 0.68 : 0.48, b.h, isTower ? 0.68 : 0.48), pierMat);
      pier.position.set(sx * (b.w * 0.5 + 0.08), b.h * 0.5, sz * (b.d * 0.5 + 0.08));
      group.add(pier);
    }
  }

  // Sleek skyscraper vertical metallic mullion fins + mid setback belts
  if (isTower) {
    const finCount = Math.max(2, Math.floor(b.w / 6));
    for (let i = 1; i < finCount; i++) {
      const fx = -b.w * 0.5 + (i / finCount) * b.w;
      for (const sz of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, b.h, 0.34), SHARED_SPIRE_MAT);
        fin.position.set(fx, b.h * 0.5, sz * (b.d * 0.5 + 0.14));
        group.add(fin);
      }
    }
    const midBandMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(b.accent),
      emissive: b.accent,
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.65,
    });
    emissiveMatList.push(midBandMat);
    const halo = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.52, 0.45, b.d + 0.52), midBandMat);
    halo.position.y = b.h - 0.15;
    group.add(halo);
    if (b.h >= 40) {
      const lowerBand = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.46, 0.38, b.d + 0.46), SHARED_CROWN_MAT);
      lowerBand.position.y = b.h * 0.62;
      group.add(lowerBand);
    }
  }

  // Protruding horizontal Art Deco balcony ledges every floor band on hotels/apartments
  if (b.style === 'artdeco' || b.style === 'villa') {
    for (let y = 5.2; y < b.h - 2.0; y += 4.6) {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.64, 0.28, b.d + 0.64), SHARED_LEDGE_MAT);
      ledge.position.y = y;
      group.add(ledge);
    }
  }

  const awning = new THREE.Mesh(
    new THREE.BoxGeometry(b.w + 1.15, 0.34, b.d + 1.15),
    accentMat,
  );
  awning.position.y = 3.28;
  group.add(awning);

  if (isTower) {
    // Iconic multi-tier stepped glass skyscraper setback tiers + sky halo + tapered spire
    const tier1W = b.w * 0.78;
    const tier1D = b.d * 0.78;
    const tier1H = b.h >= 54 ? 9.2 : b.h >= 38 ? 6.5 : 4.2;
    const tier1 = new THREE.Mesh(new THREE.BoxGeometry(tier1W, tier1H, tier1D), bodyMat);
    tier1.position.y = b.h + tier1H * 0.5;
    tier1.castShadow = castShadow;
    group.add(tier1);

    const tier1Cap = new THREE.Mesh(new THREE.BoxGeometry(tier1W + 0.44, 0.32, tier1D + 0.44), accentMat);
    tier1Cap.position.y = b.h + tier1H + 0.1;
    group.add(tier1Cap);

    const tier2W = tier1W * 0.68;
    const tier2D = tier1D * 0.68;
    const tier2H = b.h >= 66 ? 7.4 : b.h >= 46 ? 4.8 : 2.6;
    const tier2 = new THREE.Mesh(new THREE.BoxGeometry(tier2W, tier2H, tier2D), bodyMat);
    tier2.position.y = b.h + tier1H + tier2H * 0.5;
    group.add(tier2);

    const mech = new THREE.Mesh(new THREE.BoxGeometry(tier2W * 0.58, 1.8, tier2D * 0.58), SHARED_AC_MAT);
    mech.position.y = b.h + tier1H + tier2H + 0.9;
    group.add(mech);

    const spireH = b.h >= 68 ? 16.5 : b.h >= 48 ? 12.0 : 8.5;
    const spireBaseY = b.h + tier1H + tier2H + 1.6;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.42, spireH, 12), SHARED_SPIRE_MAT);
    spire.position.y = spireBaseY + spireH * 0.5;
    group.add(spire);

    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), SHARED_BEACON_MAT);
    beacon.position.y = spireBaseY + spireH + 0.2;
    group.add(beacon);
  } else {
    const crownW = b.w * 0.6;
    const crownD = b.d * 0.6;
    const crownH = 2.1;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(crownW, crownH, crownD), SHARED_CROWN_MAT);
    crown.position.y = b.h + crownH * 0.5;
    group.add(crown);

    // Upper mechanical penthouse & twin AC units on roof
    const mech = new THREE.Mesh(new THREE.BoxGeometry(crownW * 0.58, 1.4, crownD * 0.58), SHARED_AC_MAT);
    mech.position.y = b.h + crownH + 0.7;
    group.add(mech);

    const acUnit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 1.5), SHARED_AC_MAT);
    acUnit.position.set(b.w * 0.26, b.h + 0.55, -b.d * 0.26);
    group.add(acUnit);
  }

  const neonHash = Math.abs(Math.round(b.x * 7 + b.z * 13));
  const neonHexStr = NEON_PALETTE[neonHash % NEON_PALETTE.length];
  const neonHex = new THREE.Color(neonHexStr).getHex();
  const neonTubeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: neonHex,
    emissiveIntensity: 1.55,
    roughness: 0.14,
    metalness: 0.1,
  });
  if (neonTracks) {
    neonTracks.push({
      mat: neonTubeMat,
      base: isTower ? 1.35 : 1.75,
      phase: (neonHash % 31) * 0.42,
      speed: 3.4 + (neonHash % 5) * 0.9,
    });
  }
  // Horizontal buzzing Miami neon accent strip wrapping the awning edge
  const awningNeon = new THREE.Mesh(
    new THREE.BoxGeometry(b.w + 1.24, 0.12, b.d + 1.24),
    neonTubeMat,
  );
  awningNeon.position.y = 3.12;
  group.add(awningNeon);

  // Subtle vertical neon edge accent strips on Art Deco & Tower street-facing corners
  if (!isTower || b.x > -70) {
    const stripH = Math.min(b.h * 0.72, isTower ? 22 : b.h - 2.2);
    const vStripGeo = new THREE.BoxGeometry(0.14, stripH, 0.14);
    const vStripL = new THREE.Mesh(vStripGeo, neonTubeMat);
    vStripL.position.set(b.w * 0.5 + 0.28, 3.3 + stripH * 0.5, -b.d * 0.42);
    const vStripR = vStripL.clone();
    vStripR.position.z = b.d * 0.42;
    group.add(vStripL, vStripR);
  }

  // Iconic protruding glowing neon blade sign facing Oceanfront Blvd & avenues
  if (b.label || (b.x > -68 && neonHash % 2 === 0)) {
    const word = b.label ?? NEON_BLADE_WORDS[neonHash % NEON_BLADE_WORDS.length];
    const signTex = textures.signTexture(word, '#111622', neonHexStr);
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xffffff,
      emissiveMap: signTex,
      emissiveIntensity: b.label ? 1.28 : 1.15,
      roughness: 0.22,
    });
    if (neonTracks) {
      neonTracks.push({
        mat: signMat,
        base: b.label ? 1.32 : 1.18,
        phase: (neonHash % 19) * 0.77,
        speed: 4.2 + (neonHash % 4) * 1.1,
      });
    }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.55, 6.4), signMat);
    sign.position.set(b.w * 0.5 + 0.34, Math.min(b.h - 2.0, 5.4), 0);
    group.add(sign);
  }

  return group;
}

export function createPalmTree(scale = 1, castShadow = false): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = SHARED_PALM_TRUNK_MAT;
  const leafMat = SHARED_PALM_LEAF_MAT;

  const segments = 6;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < segments; i++) {
    const h = 1.45;
    const seg = new THREE.Mesh(SHARED_PALM_SEG_GEOS[i], trunkMat);
    const tilt = 0.055 * i;
    seg.position.set(cx + Math.sin(tilt) * h * 0.45, cy + h * 0.5, 0);
    seg.rotation.z = -tilt;
    seg.castShadow = castShadow;
    g.add(seg);
    cx += Math.sin(tilt) * h * 0.9;
    cy += h * 0.93;
  }

  const crown = new THREE.Group();
  crown.position.set(cx, cy + 0.1, 0);
  const darkLeafMat = SHARED_PALM_DARK_LEAF_MAT;
  const frondCount = 12;
  for (let i = 0; i < frondCount; i++) {
    const isUpper = i % 2 === 0;
    const ang = (i / frondCount) * Math.PI * 2 + (isUpper ? 0.12 : 0);
    const frondPivot = new THREE.Group();
    frondPivot.rotation.y = ang;
    const mat = isUpper ? leafMat : darkLeafMat;
    const pitchBase = isUpper ? 0.22 : -0.18;
    const blade1 = new THREE.Mesh(SHARED_PALM_BLADE1_GEO, mat);
    blade1.position.set(0, 0.34 + pitchBase, 1.05);
    blade1.rotation.x = isUpper ? -0.34 : -0.16;
    const blade2 = new THREE.Mesh(SHARED_PALM_BLADE2_GEO, mat);
    blade2.position.set(0, 0.04 + pitchBase * 0.6, 2.8);
    blade2.rotation.x = isUpper ? 0.28 : 0.44;
    const tip = new THREE.Mesh(SHARED_PALM_TIP_GEO, mat);
    tip.position.set(0, -0.58 + pitchBase * 0.4, 4.05);
    tip.rotation.x = 0.72;
    frondPivot.add(blade1, blade2, tip);
    crown.add(frondPivot);
  }
  for (let i = 0; i < 4; i++) {
    const nut = new THREE.Mesh(SHARED_PALM_NUT_GEO, SHARED_PALM_NUT_MAT);
    nut.position.set(Math.cos(i * 1.57) * 0.24, -0.12, Math.sin(i * 1.57) * 0.24);
    crown.add(nut);
  }
  g.add(crown);
  g.scale.setScalar(scale);
  return g;
}

export function createLifeguardTower(x: number, z: number, colorHex: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const wood = new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.8 });
  const accent = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.55 });

  for (const sx of [-1.2, 1.2]) {
    for (const sz of [-1.2, 1.2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.2, 0.22), wood);
      post.position.set(sx, 1.4, sz);
      g.add(post);
    }
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.22, 3.4), wood);
  deck.position.y = 3.0;
  g.add(deck);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.1, 2.4), accent);
  cabin.position.y = 4.15;
  g.add(cabin);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.0, 4), wood);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 5.65;
  g.add(roof);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 3.8), wood);
  ramp.position.set(0, 1.5, 2.9);
  ramp.rotation.x = 0.72;
  g.add(ramp);
  return g;
}

export function createBeachUmbrella(x: number, z: number, colorHex: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 2.65, 8),
    new THREE.MeshStandardMaterial({ color: 0xdcc8ab, roughness: 0.72 }),
  );
  pole.position.y = 1.28;
  g.add(pole);

  // Alternating striped canvas umbrella canopy
  const segCount = 8;
  const colMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.8, side: THREE.DoubleSide });
  const whtMat = new THREE.MeshStandardMaterial({ color: 0xf7f2ea, roughness: 0.82, side: THREE.DoubleSide });
  for (let i = 0; i < segCount; i++) {
    const wedge = new THREE.Mesh(
      new THREE.ConeGeometry(1.85, 0.68, 3, 1, false, (i / segCount) * Math.PI * 2, (Math.PI * 2) / segCount + 0.05),
      i % 2 === 0 ? colMat : whtMat,
    );
    wedge.position.y = 2.48;
    g.add(wedge);
  }

  // Pair of wooden lounge chairs with white towels
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xb88f62, roughness: 0.85 });
  const towelMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ee, roughness: 0.88 });
  for (const sx of [-0.75, 0.75]) {
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 1.7), woodMat);
    chair.position.set(sx, 0.28, 0.35);
    const towel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.05, 1.3), towelMat);
    towel.position.set(sx, 0.38, 0.35);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.12, 0.65), woodMat);
    back.position.set(sx, 0.52, -0.35);
    back.rotation.x = 0.65;
    g.add(chair, towel, back);
  }
  return g;
}

export function createCoastalBoat(x: number, z: number, rotY: number, accentHex: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, -0.15, z);
  g.rotation.y = rotY;
  const hullMat = new THREE.MeshPhysicalMaterial({ color: 0xf5f4f0, roughness: 0.22, clearcoat: 0.9 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x162e42, roughness: 0.08, metalness: 0.2, clearcoat: 1 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.95, 7.6), hullMat);
  hull.position.y = 0.38;
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.98, 2.5, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1, 1, 0.48);
  bow.position.set(0, 0.38, 4.95);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.18, 7.7), accentMat);
  stripe.position.y = 0.62;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 3.2), hullMat);
  cabin.position.set(0, 1.15, 0.4);
  const ws = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.46, 2.4), glassMat);
  ws.position.set(0, 1.24, 0.5);
  g.add(hull, bow, stripe, cabin, ws);
  return g;
}

export function createParkBench(x: number, z: number, rotY: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = SHARED_BENCH_WOOD_MAT;
  const iron = SHARED_BENCH_IRON_MAT;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.52), wood);
  seat.position.y = 0.46;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.44, 0.08), wood);
  back.position.set(0, 0.74, -0.22);
  back.rotation.x = -0.15;
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.48), iron);
  legL.position.set(-0.85, 0.24, 0);
  const legR = legL.clone();
  legR.position.x = 0.85;
  g.add(seat, back, legL, legR);
  return g;
}

export function createTrafficSignal(x: number, z: number, rotY: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const metal = SHARED_LAMP_METAL_MAT;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 6.0, 8), metal);
  pole.position.y = 3.0;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.14), metal);
  arm.position.set(1.6, 5.7, 0);
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.32), SHARED_LIGHT_BOX_MAT);
  box.position.set(2.9, 5.2, 0);
  const red = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), SHARED_SIGN_RED_MAT);
  red.position.set(2.9, 5.52, 0.16);
  const amber = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), SHARED_SIGN_AMBER_MAT);
  amber.position.set(2.9, 5.2, 0.16);
  const green = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), SHARED_SIGN_GREEN_MAT);
  green.position.set(2.9, 4.88, 0.16);
  g.add(pole, arm, box, red, amber, green);
  return g;
}

export function createStreetLamp(x: number, z: number, bulbMats: THREE.MeshStandardMaterial[]): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const metal = SHARED_LAMP_METAL_MAT;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 6.2, 8), metal);
  pole.position.y = 3.1;
  g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 0.12), metal);
  arm.position.set(x > 20 ? -0.55 : 0.55, 6.05, 0);
  g.add(arm);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3d1,
    emissive: 0xffd085,
    emissiveIntensity: 0.06,
    roughness: 0.2,
  });
  bulbMats.push(bulbMat);
  const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.32), bulbMat);
  bulb.position.set(x > 20 ? -1.05 : 1.05, 5.92, 0);
  const halo = new THREE.Mesh(SHARED_NEON_GLOW_GEO, SHARED_LAMP_HALO_MAT);
  halo.position.set(x > 20 ? -1.05 : 1.05, 5.6, 0);
  halo.rotation.x = Math.PI / 2;
  g.add(bulb, halo);
  return g;
}

export function createCollectibleBriefcase(x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf5b82e,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.48,
    metalness: 0.85,
    roughness: 0.18,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.58, 0.24), goldMat);
  body.position.y = 0.35;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), goldMat);
  handle.position.y = 0.7;
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.6, 0.27),
    new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.15 }),
  );
  band.position.y = 0.35;
  g.add(body, handle, band);
  return g;
}

/**
 * Procedural atmospheric sky dome with vertical gradient, soft sun disc corona & drifting cloud wisps.
 */
export function createSkyDome(): { mesh: THREE.Mesh; uniforms: Record<string, { value: THREE.Color | number | THREE.Vector3 }> } {
  const uniforms: Record<string, { value: THREE.Color | number | THREE.Vector3 }> = {
    topColor: { value: new THREE.Color(0x2874b5) },
    horizonColor: { value: new THREE.Color(0xf0c9a8) },
    sunColor: { value: new THREE.Color(0xffe7b8) },
    sunDir: { value: new THREE.Vector3(0.6, 0.35, 0.7).normalize() },
    uTime: { value: 0 },
    cloudOpacity: { value: 0.32 },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 sunColor;
      uniform vec3 sunDir;
      uniform float uTime;
      uniform float cloudOpacity;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        // 3-stop atmospheric coastal sky (prevents orange+blue muddying in the middle band)
        vec3 midSky = mix(topColor, vec3(0.68, 0.88, 1.0), 0.38);
        vec3 lowerBlend = mix(horizonColor, midSky, smoothstep(0.0, 0.22, h));
        vec3 col = mix(lowerBlend, topColor * 0.82, smoothstep(0.18, 0.78, h));

        // Soft glowing sun disc & warm Rayleigh atmospheric halo
        float sunAmt = max(dot(dir, normalize(sunDir)), 0.0);
        col += sunColor * pow(sunAmt, 10.0) * 0.32;
        col += sunColor * smoothstep(0.9965, 0.9992, sunAmt) * 1.15;

        // Luminous drifting coastal cumulus clouds
        if (dir.y > 0.03) {
          vec2 uv = dir.xz / (dir.y + 0.16) * 1.45 + vec2(uTime * 0.015, uTime * 0.006);
          float c = noise(uv) * 0.58 + noise(uv * 2.25 + 3.7) * 0.3 + noise(uv * 4.5 + 1.1) * 0.12;
          float mask = smoothstep(0.53, 0.78, c) * smoothstep(0.03, 0.18, dir.y);
          vec3 cloudShadow = mix(topColor, horizonColor, 0.55);
          vec3 cloudLit = mix(horizonColor, vec3(1.0, 0.99, 0.96), 0.84);
          vec3 cloudCol = mix(cloudShadow, cloudLit, smoothstep(0.52, 0.85, c));
          col = mix(col, cloudCol, mask * clamp(cloudOpacity * 1.65, 0.12, 0.85));
        }

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(560, 28, 18), mat);
  return { mesh, uniforms };
}

/**
 * Animated GLSL Ocean Shader with layered waves, Fresnel sky reflection, sun specular sparkle,
 * turquoise shallow-to-deep absorption, and rolling coastal surf foam around mainland + islands.
 */
export function createOceanShader(): {
  mesh: THREE.Mesh;
  uniforms: Record<string, { value: THREE.Color | number | THREE.Vector3 }>;
} {
  const uniforms: Record<string, { value: THREE.Color | number | THREE.Vector3 }> = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.38, 0.65).normalize() },
    uSunColor: { value: new THREE.Color(0xffdfa8) },
    uSkyColor: { value: new THREE.Color(0x6eb6e6) },
    uShallowColor: { value: new THREE.Color(0x1cb2b8) },
    uDeepColor: { value: new THREE.Color(0x0a496f) },
  };

  const geo = new THREE.PlaneGeometry(980, 1060, 60, 60);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWaveH;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float w1 = sin(wp.x * 0.14 + uTime * 1.45 + wp.z * 0.05) * 0.16;
        float w2 = cos(wp.z * 0.11 - uTime * 1.1 + wp.x * 0.08) * 0.11;
        float w3 = sin((wp.x - wp.z) * 0.24 + uTime * 2.1) * 0.05;
        float h = w1 + w2 + w3;
        wp.y += h;
        vWaveH = h;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      varying vec3 vWorldPos;
      varying float vWaveH;

      void main() {
        // Compute animated wave ripple normal
        float nx = cos(vWorldPos.x * 0.38 + uTime * 1.9 + vWorldPos.z * 0.14) * 0.16
                 + sin(vWorldPos.x * 0.82 - uTime * 2.6 + vWorldPos.z * 0.32) * 0.09;
        float nz = sin(vWorldPos.z * 0.34 - uTime * 1.55 + vWorldPos.x * 0.19) * 0.14
                 + cos(vWorldPos.z * 0.78 + uTime * 2.3 - vWorldPos.x * 0.25) * 0.08;
        vec3 N = normalize(vec3(-nx, 1.0, -nz));
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);

        // Shallow turquoise near shoreline AND around all 5 offshore islands!
        float mainlandDepth = smoothstep(64.0, 122.0, vWorldPos.x);
        float dCoral = length(vWorldPos.xz - vec2(158.0, -24.0));
        float dAtoll = length(vWorldPos.xz - vec2(162.0, 96.0));
        float dEmerald = length(vWorldPos.xz - vec2(226.0, 32.0));
        float dPalmsCove = length(vWorldPos.xz - vec2(246.0, -138.0));
        float dSunsetReef = length(vWorldPos.xz - vec2(238.0, 168.0));
        float islandShallow = max(
          max(
            max(1.0 - smoothstep(26.0, 56.0, dCoral), 1.0 - smoothstep(16.0, 40.0, dAtoll)),
            1.0 - smoothstep(22.0, 48.0, dEmerald)
          ),
          max(
            1.0 - smoothstep(28.0, 58.0, dPalmsCove),
            1.0 - smoothstep(24.0, 52.0, dSunsetReef)
          )
        );
        float depthT = clamp(mainlandDepth * (1.0 - islandShallow * 0.85), 0.0, 1.0);
        vec3 baseWater = mix(uShallowColor, uDeepColor, depthT);

        // Fresnel sky reflection
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.4);
        vec3 col = mix(baseWater, uSkyColor, clamp(fresnel * 0.82, 0.08, 0.78));

        // Sparkling golden sunlight specular path
        float spec = pow(max(dot(N, H), 0.0), 92.0) * 1.65;
        float glint = pow(max(dot(N, H), 0.0), 18.0) * 0.24;
        col += uSunColor * (spec + glint);

        // Rolling shoreline whitewater foam lines (main beach + all 5 islands)
        float shoreBand = 1.0 - smoothstep(62.0, 72.0, vWorldPos.x);
        float coralFoam = 1.0 - smoothstep(28.0, 35.0, dCoral);
        float atollFoam = 1.0 - smoothstep(17.0, 23.0, dAtoll);
        float emeraldFoam = 1.0 - smoothstep(23.0, 29.0, dEmerald);
        float coveFoam = 1.0 - smoothstep(29.0, 36.0, dPalmsCove);
        float reefFoam = 1.0 - smoothstep(25.0, 32.0, dSunsetReef);
        float surfLine = smoothstep(0.45, 0.85, sin(vWorldPos.x * 1.15 - uTime * 2.3 + sin(vWorldPos.z * 0.22) * 1.6));
        float crestFoam = smoothstep(0.22, 0.31, vWaveH) * 0.36;
        float foam = clamp(
          max(
            max(max(shoreBand, emeraldFoam), max(coralFoam, atollFoam)),
            max(coveFoam, reefFoam)
          ) * (0.45 + surfLine * 0.55) + crestFoam,
          0.0,
          1.0
        );
        col = mix(col, vec3(0.96, 0.98, 1.0), foam * 0.82);

        float alpha = mix(0.68, 0.94, depthT);
        gl_FragColor = vec4(col, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(448, -0.32, 0);
  return { mesh, uniforms };
}

/**
 * Lightweight coastal seagull with animated flapping wings circling the boardwalk & pier.
 */
export function createSeagull(): { group: THREE.Group; wingL: THREE.Mesh; wingR: THREE.Mesh } {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xf8f9fb, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.55), mat);
  const wingGeo = new THREE.BoxGeometry(0.95, 0.04, 0.28);
  const wingL = new THREE.Mesh(wingGeo, mat);
  wingL.position.set(-0.48, 0.04, 0);
  const wingR = new THREE.Mesh(wingGeo, mat);
  wingR.position.set(0.48, 0.04, 0);
  group.add(body, wingL, wingR);
  return { group, wingL, wingR };
}

/**
 * Iconic striped coastal lighthouse landmark for Coral Island & North Bay Point.
 */
export function createLighthouse(x: number, y: number, z: number, height = 22): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 0.72 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd94338, roughness: 0.65 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2632, roughness: 0.55, metalness: 0.4 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff5c0,
    emissive: 0xffd166,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });

  const bands = 4;
  const bh = (height * 0.82) / bands;
  for (let i = 0; i < bands; i++) {
    const rBot = 2.6 - i * 0.25;
    const rTop = 2.6 - (i + 1) * 0.25;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, bh, 14),
      i % 2 === 0 ? whiteMat : redMat,
    );
    seg.position.y = bh * 0.5 + i * bh;
    g.add(seg);
  }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 1.85, 0.45, 14), darkMat);
  deck.position.y = height * 0.82 + 0.22;
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 12), lampMat);
  lantern.position.y = height * 0.82 + 1.5;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.0, 12), redMat);
  cap.position.y = height * 0.82 + 3.5;
  g.add(deck, lantern, cap);
  return g;
}

/**
 * Colorful Harbor shipping container for the Industrial Port district.
 */
export function createShippingContainer(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  colorHex: number,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y + h * 0.5, z);
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.62, metalness: 0.28 }),
  );
  g.add(body);
  const ribMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.8, metalness: 0.35 });
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.18, h + 0.04, d + 0.06), ribMat);
  frameL.position.x = -w * 0.48;
  const frameR = frameL.clone();
  frameR.position.x = w * 0.48;
  g.add(frameL, frameR);
  return g;
}


