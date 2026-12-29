import {
  type BuildingDef,
  type HotspotDef,
  type RampDef,
  type Rect2D,
  type VehicleKind,
} from './types';

export const ROAD_WIDTH = 13.5;

/**
 * Massive Suncoast Vice road network (~440m x 440m playable coast + offshore islands).
 * Five North-South avenues & eight East-West streets connect:
 * - Oceanfront Blvd & Suncoast Beach (x=22..72)
 * - Downtown Financial District (x=-62..-18)
 * - Westside & Harbor Industrial Port (x=-122..-62, z=70..165)
 * - Palm Heights & Sunset Hills Villas (x=-172..-122)
 * - North Bay Airfield & Resort Peninsula (z=-195..-108)
 */
export const NS_ROADS_X = [-256, -204, -152, -108, -62, -18, 22];
export const EW_ROADS_Z = [-248, -198, -148, -104, -60, -20, 20, 60, 104, 148, 198, 248];

export const AIRFIELD_RUNWAY: Rect2D = { x: -72, z: -178, w: 184, d: 22 };

export const ROAD_RECTS: Rect2D[] = [
  ...NS_ROADS_X.map((x) => ({ x, z: 0, w: ROAD_WIDTH, d: 520 })),
  ...EW_ROADS_Z.map((z) => ({ x: -117, z, w: 294, d: ROAD_WIDTH })),
  AIRFIELD_RUNWAY,
];

export const SIDEWALK_RECTS: Rect2D[] = [
  { x: 32.5, z: 0, w: 7.5, d: 520 }, // Expanded oceanfront boardwalk promenade
  { x: -117, z: 0, w: 300, d: 528 }, // Expanded city block apron
];

export const SHIPPING_CONTAINERS: { x: number; z: number; w: number; d: number; h: number; color: number }[] = [
  { x: -42, z: 124, w: 9, d: 3.4, h: 3.2, color: 0xe6533c },
  { x: -42, z: 128.5, w: 9, d: 3.4, h: 3.2, color: 0x2563eb },
  { x: -42, z: 133, w: 9, d: 3.4, h: 3.2, color: 0x22c55e },
  { x: -30, z: 126, w: 3.4, d: 10, h: 3.2, color: 0xf59e0b },
  { x: -84, z: 122, w: 10, d: 3.4, h: 3.2, color: 0x0ea5e9 },
  { x: -84, z: 126.5, w: 10, d: 3.4, h: 3.2, color: 0xe6533c },
  { x: -84, z: 131, w: 10, d: 3.4, h: 3.2, color: 0xfacc15 },
  { x: 4, z: 124, w: 9.5, d: 3.5, h: 3.2, color: 0x14b8a6 },
  { x: 4, z: 128.8, w: 9.5, d: 3.5, h: 3.2, color: 0xf97316 },
  { x: -130, z: 126, w: 9.5, d: 3.5, h: 3.2, color: 0x3b82f6 },
  { x: -130, z: 131, w: 9.5, d: 3.5, h: 3.2, color: 0xef4444 },
  { x: -178, z: 222, w: 10, d: 3.5, h: 3.4, color: 0x0ea5e9 },
  { x: -178, z: 227, w: 10, d: 3.5, h: 3.4, color: 0xf97316 },
];

export const LIGHTHOUSES: { x: number; z: number; h: number }[] = [
  { x: 168, z: -32, h: 24 }, // Coral Island iconic red/white lighthouse
  { x: 46, z: -132, h: 20 }, // North Bay Peninsula lighthouse
];

export const BUILDINGS: BuildingDef[] = [
  // Oceanfront Glass Skyscrapers & Luxury Towers (facing east ocean)
  { id: 'h1', x: 3, z: -40, w: 20, d: 18, h: 52, color: 0x9ab8d4, accent: 0x2ec4b6, style: 'tower', label: 'PALMS' },
  { id: 'h2', x: 3, z: -8, w: 19, d: 13, h: 66, color: 0xbdd2e6, accent: 0xf25f4c, style: 'tower', label: 'SOLARIS' },
  { id: 'h3', x: 3, z: 40, w: 20, d: 17, h: 48, color: 0x89b9cc, accent: 0xe8617a, style: 'tower', label: 'CORAL' },
  { id: 'h4', x: 3, z: -82, w: 20, d: 18, h: 72, color: 0xaac4dc, accent: 0x38bdf8, style: 'tower', label: 'MIRAGE' },
  { id: 'h5', x: 3, z: -126, w: 22, d: 18, h: 80, color: 0x9fd0da, accent: 0xff6b57, style: 'tower', label: 'OASIS' },
  { id: 'h6', x: 3, z: 82, w: 21, d: 17, h: 58, color: 0xa2c6d8, accent: 0x24b4a5, style: 'tower', label: 'AQUA' },

  // Café & Retail Strip along Oceanfront
  { id: 'cafe_b', x: 1, z: 10.5, w: 14, d: 6.2, h: 8.5, color: 0xf2dfbe, accent: 0xe8941c, style: 'shop', label: 'CAFE' },

  // Downtown Financial District Supertall Skyscrapers (x=-62..-18)
  { id: 'dt1', x: -40, z: -40, w: 19, d: 18, h: 94, color: 0x89abc9, accent: 0x4cc9f0, style: 'tower' },
  { id: 'dt2', x: -40, z: -2, w: 20, d: 16, h: 116, color: 0xc2d4e4, accent: 0xf5b82e, style: 'tower', label: 'APEX' },
  { id: 'bank_b', x: -38, z: 12, w: 14, d: 8, h: 18, color: 0xd6e1ea, accent: 0x22c55e, style: 'bank', label: 'VICE BANK' },
  { id: 'dt3', x: -40, z: 40, w: 19, d: 16, h: 84, color: 0x9ab9d4, accent: 0xff6b57, style: 'tower' },
  { id: 'dt4', x: -40, z: -82, w: 20, d: 18, h: 106, color: 0x86adc9, accent: 0x3ed6b5, style: 'tower' },
  { id: 'dt5', x: -40, z: -126, w: 20, d: 16, h: 88, color: 0xcad6e6, accent: 0x818cf8, style: 'tower' },
  { id: 'dt6', x: -40, z: 82, w: 20, d: 18, h: 74, color: 0xadc2d6, accent: 0xf5b82e, style: 'tower', label: 'PLAZA' },

  // West Downtown / Mid-Town Skyscrapers (x=-108..-62)
  { id: 'g1', x: -84, z: -40, w: 14, d: 18, h: 14, color: 0xc9d6e4, accent: 0x3b82f6, style: 'shop', label: 'AUTO' },
  { id: 'mt1', x: -84, z: -2, w: 18, d: 18, h: 86, color: 0x9cb9d4, accent: 0x22d3ee, style: 'tower' },
  { id: 'mt2', x: -84, z: 40, w: 18, d: 17, h: 68, color: 0xa0c2d6, accent: 0x2dd4bf, style: 'tower', label: 'METRO' },
  { id: 'mt3', x: -84, z: -82, w: 19, d: 17, h: 78, color: 0xb2cce0, accent: 0xff6b57, style: 'tower' },
  { id: 'mt4', x: -84, z: 82, w: 20, d: 18, h: 60, color: 0xb8cade, accent: 0xe8617a, style: 'tower' },

  // North Bay Airfield Hangars & Tall Control Tower (near z=-178 runway)
  { id: 'af_hangar1', x: -120, z: -158, w: 24, d: 14, h: 12, color: 0xd4dbe3, accent: 0x3b82f6, style: 'shop', label: 'HANGAR 1' },
  { id: 'af_hangar2', x: -46, z: -158, w: 22, d: 13, h: 11.5, color: 0xdfe4ea, accent: 0xf97316, style: 'shop', label: 'HANGAR 2' },
  { id: 'af_tower', x: -84, z: -158, w: 9, d: 9, h: 48, color: 0xf2f4f7, accent: 0x22d3ee, style: 'tower', label: 'ATC' },
  { id: 'af_resort', x: 3, z: -178, w: 22, d: 16, h: 56, color: 0xb2cadc, accent: 0xf5b82e, style: 'tower', label: 'NORTH BAY' },

  // Harbor & Industrial Port Towers (south z=118..160)
  { id: 'port1', x: -40, z: 166, w: 22, d: 14, h: 24, color: 0xb9c8d8, accent: 0xf97316, style: 'tower', label: 'PORT A' },
  { id: 'port2', x: -84, z: 166, w: 22, d: 14, h: 22, color: 0xb0c2d4, accent: 0x0ea5e9, style: 'tower', label: 'PORT B' },
  { id: 'port3', x: 3, z: 166, w: 18, d: 13, h: 28, color: 0xa4c0d2, accent: 0x22c55e, style: 'tower', label: 'MARINA' },
  { id: 'port4', x: -130, z: 166, w: 20, d: 14, h: 20, color: 0xc2ccd6, accent: 0xef4444, style: 'tower', label: 'DEPOT' },

  // Palm Heights & Sunset Hills Residential Skyscrapers (x=-152..-108)
  { id: 'ph1', x: -130, z: -40, w: 14, d: 16, h: 46, color: 0xa8c4dc, accent: 0x2dd4bf, style: 'tower' },
  { id: 'ph2', x: -130, z: -2, w: 14, d: 15, h: 54, color: 0xbad0e0, accent: 0xf59e0b, style: 'tower' },
  { id: 'ph3', x: -130, z: 40, w: 14, d: 16, h: 44, color: 0xb0c4dc, accent: 0x3b82f6, style: 'tower' },
  { id: 'ph4', x: -130, z: -82, w: 14, d: 16, h: 52, color: 0xa4bed6, accent: 0xff6b57, style: 'tower' },
  { id: 'ph5', x: -130, z: 82, w: 14, d: 15, h: 48, color: 0xbad2e6, accent: 0x22c55e, style: 'tower' },
  { id: 'ph_west1', x: -176, z: -36, w: 14, d: 16, h: 40, color: 0xa6bfd6, accent: 0xf5b82e, style: 'tower' },
  { id: 'ph_west2', x: -176, z: 36, w: 14, d: 16, h: 46, color: 0xb2cbd8, accent: 0x24b4a5, style: 'tower' },
  { id: 'ph_west3', x: -176, z: 0, w: 15, d: 14, h: 62, color: 0xc2d4e4, accent: 0xff6b57, style: 'tower', label: 'SUNSET' },

  // Vice Armory Gun Shop (prominent Oceanfront Boardwalk corner right across from spawn — off the road!)
  { id: 'armory_b', x: 43.2, z: -12, w: 8.2, d: 6.4, h: 7.2, color: 0x2d343e, accent: 0xef4444, style: 'shop', label: 'GUN SHOP' },

  // Coral Island Beach Cabana & Emerald Key Helipad Lodge
  { id: 'island_cabana', x: 150, z: -18, w: 9, d: 7, h: 6.4, color: 0xf5e8d2, accent: 0x22d3ee, style: 'villa', label: 'ISLAND' },
  { id: 'emerald_villa', x: 222, z: 24, w: 11, d: 8, h: 7.5, color: 0xe6f5ec, accent: 0x10b981, style: 'villa', label: 'EMERALD' },

  // Expanded North Resort & Skyscraper Strip (z = -222..-275)
  { id: 'nr1', x: 2, z: -222, w: 20, d: 18, h: 68, color: 0x8ec8d2, accent: 0xff6b57, style: 'tower', label: 'BAYVIEW' },
  { id: 'nr2', x: -40, z: -222, w: 20, d: 18, h: 98, color: 0xa0bed8, accent: 0x38bdf8, style: 'tower', label: 'HORIZON' },
  { id: 'nr3', x: -84, z: -222, w: 20, d: 18, h: 82, color: 0xc4d2e0, accent: 0xf5b82e, style: 'tower' },
  { id: 'nr4', x: -130, z: -222, w: 18, d: 16, h: 58, color: 0xb2cbd8, accent: 0x22c55e, style: 'tower', label: 'COVE' },
  { id: 'nr5', x: -178, z: -222, w: 18, d: 16, h: 48, color: 0xadc8d8, accent: 0x14b8a6, style: 'tower' },

  // Expanded South Harbor Mega Skyscraper District (z = 222)
  { id: 'sh1', x: 2, z: 222, w: 20, d: 18, h: 62, color: 0xaec2d4, accent: 0x38bdf8, style: 'tower', label: 'SOUTHPORT' },
  { id: 'sh2', x: -40, z: 222, w: 22, d: 18, h: 84, color: 0x9ab4ca, accent: 0xf97316, style: 'tower', label: 'CARGO HQ' },
  { id: 'sh3', x: -84, z: 222, w: 20, d: 16, h: 36, color: 0xbdc9d6, accent: 0x0ea5e9, style: 'tower', label: 'DOCKS' },
  { id: 'sh4', x: -130, z: 222, w: 20, d: 16, h: 34, color: 0xb9c5d2, accent: 0xef4444, style: 'tower', label: 'FREIGHT' },
  { id: 'sh5', x: -230, z: 222, w: 18, d: 16, h: 44, color: 0xb4cad8, accent: 0x22c55e, style: 'tower', label: 'SOUTHEND' },

  // Expanded West Valley Skyscraper District (x = -230, between -256 and -204 avenues)
  { id: 'wv1', x: -230, z: -126, w: 16, d: 16, h: 46, color: 0xa6c0d8, accent: 0xff6b57, style: 'tower' },
  { id: 'wv2', x: -230, z: -82, w: 16, d: 16, h: 58, color: 0xa8c8e2, accent: 0x3b82f6, style: 'tower', label: 'VALLEY' },
  { id: 'wv3', x: -230, z: -40, w: 16, d: 16, h: 44, color: 0x9ebcd4, accent: 0x10b981, style: 'tower' },
  { id: 'wv4', x: -230, z: 0, w: 18, d: 18, h: 76, color: 0xadc6de, accent: 0xf5b82e, style: 'tower', label: 'WESTONE' },
  { id: 'wv5', x: -230, z: 40, w: 16, d: 16, h: 50, color: 0xb2c2dc, accent: 0xec4899, style: 'tower' },
  { id: 'wv6', x: -230, z: 82, w: 16, d: 16, h: 48, color: 0xa4c2d4, accent: 0x14b8a6, style: 'tower' },
  { id: 'wv7', x: -230, z: 126, w: 16, d: 16, h: 42, color: 0xb4c8de, accent: 0x6366f1, style: 'tower', label: 'WEST MART' },

  // Palms Cove & Sunset Reef offshore cabanas
  { id: 'cove_lodge', x: 242, z: -144, w: 11, d: 8, h: 6.5, color: 0xfff5e4, accent: 0x06b6d4, style: 'villa', label: 'PALMS COVE' },
  { id: 'reef_shack', x: 234, z: 164, w: 9, d: 7, h: 5.5, color: 0xffe8d6, accent: 0xf97316, style: 'villa', label: 'REEF' },
];

export const HELIPADS: { id: string; x: number; z: number; radius: number }[] = [
  { id: 'hp_airfield', x: -138, z: -178, radius: 6.5 },
  { id: 'hp_marina', x: 46, z: 76, radius: 5.8 },
  { id: 'hp_emerald', x: 232, z: 40, radius: 5.8 },
  { id: 'hp_hills', x: -186, z: 0, radius: 5.8 },
  { id: 'hp_cove', x: 254, z: -130, radius: 5.8 },
  { id: 'hp_southport', x: -20, z: 222, radius: 5.8 },
];

// Padded by +0.45m to match protruding awnings/corner fins so neither player nor cars clip visually
export const BUILDING_RECTS: Rect2D[] = BUILDINGS.map((b) => ({
  x: b.x,
  z: b.z,
  w: b.w + 0.45,
  d: b.d + 0.45,
}));

export const BUILDING_COLLIDERS_3D: (Rect2D & { h: number })[] = BUILDINGS.map((b) => ({
  x: b.x,
  z: b.z,
  w: b.w + 0.45,
  d: b.d + 0.45,
  h: b.h + 0.6,
}));

export const HOTSPOTS: HotspotDef[] = [
  { id: 'hs_cafe', kind: 'cafe', name: 'Oceanview Café', actionLabel: 'Order Food & Drink', x: 11.5, z: 10.5, radius: 3.1, color: '#f59e0b', hex: 0xf59e0b },
  { id: 'hs_gunshop', kind: 'gunshop', name: 'Vice Armory', actionLabel: 'Open Gun Shop', x: 37.6, z: -12, radius: 3.8, color: '#ef4444', hex: 0xef4444 },
  { id: 'hs_atm', kind: 'atm', name: 'Suncoast Bank ATM', actionLabel: 'Crack ATM (+$1,200)', x: -29.2, z: 12, radius: 3.0, color: '#22c55e', hex: 0x22c55e },
  { id: 'hs_garage', kind: 'garage', name: 'Auto Respray', actionLabel: 'Repair & Customize', x: -75.5, z: -40, radius: 4.5, color: '#3b82f6', hex: 0x3b82f6 },
  { id: 'hs_gym', kind: 'gym', name: 'Boardwalk Gym', actionLabel: 'Train Stamina (+$150)', x: 43, z: -34, radius: 3.4, color: '#ec4899', hex: 0xec4899 },
  { id: 'hs_courier', kind: 'courier', name: 'Courier Dispatch', actionLabel: 'Start Delivery Run', x: 14, z: -32, radius: 3.2, color: '#14b8a6', hex: 0x14b8a6 },
  { id: 'hs_race', kind: 'race', name: 'Boulevard Sprint', actionLabel: 'Start Street Race', x: 22, z: 48, radius: 4.0, color: '#f97316', hex: 0xf97316 },
  { id: 'hs_marina', kind: 'marina', name: 'South Marina Dock', actionLabel: 'Launch Boat Race', x: 76, z: 100, radius: 4.8, color: '#06b6d4', hex: 0x06b6d4 },
  { id: 'hs_airfield', kind: 'airfield', name: 'North Bay Airfield', actionLabel: 'Start Runway Sprint', x: -12, z: -178, radius: 5.0, color: '#a78bfa', hex: 0xa78bfa },
  { id: 'hs_harbor', kind: 'harbor', name: 'Harbor Port Depot', actionLabel: 'Start Cargo Sweep', x: -62, z: 132, radius: 4.8, color: '#fb923c', hex: 0xfb923c },
  { id: 'hs_island', kind: 'island', name: 'Coral Island Cove', actionLabel: 'Island Lighthouse Bonus', x: 158, z: -24, radius: 4.6, color: '#22d3ee', hex: 0x22d3ee },
];

export const RAMPS: RampDef[] = [
  { id: 'r1', x: 22, z: -38, w: 5.5, length: 10, height: 2.2, rotY: Math.PI },
  { id: 'r2', x: 45, z: 36, w: 5.2, length: 9, height: 1.9, rotY: Math.PI },
  { id: 'r3', x: -18, z: 38, w: 5.2, length: 9, height: 2.0, rotY: 0 },
  { id: 'r4', x: -102, z: -178, w: 6.5, length: 12, height: 2.8, rotY: Math.PI * 0.5 }, // Airfield hypercar ramp!
  { id: 'r5', x: -18, z: -84, w: 5.4, length: 10, height: 2.3, rotY: Math.PI },
  { id: 'r6', x: -62, z: 82, w: 5.4, length: 10, height: 2.2, rotY: 0 },
  { id: 'r7', x: -152, z: -10, w: 5.5, length: 10, height: 2.1, rotY: 0 }, // Palm Heights jump
  { id: 'r8', x: 48, z: -78, w: 5.2, length: 9, height: 2.0, rotY: 0 }, // Beach launch toward North Pier
  { id: 'r9', x: 22, z: 126, w: 5.4, length: 10, height: 2.1, rotY: 0 }, // South Marina ramp
  { id: 'r10', x: -204, z: -60, w: 5.6, length: 10, height: 2.2, rotY: 0 }, // West Valley jump
  { id: 'r11', x: -256, z: 60, w: 5.6, length: 10, height: 2.3, rotY: Math.PI }, // Sunset Strip jump
  { id: 'r12', x: 22, z: -222, w: 5.5, length: 10, height: 2.4, rotY: Math.PI }, // North Resort jump
  { id: 'r13', x: -40, z: 248, w: 5.6, length: 10, height: 2.2, rotY: Math.PI * 0.5 }, // Southport launch
];

export const COLLECTIBLES: { id: number; x: number; z: number; value: number }[] = [
  { id: 1, x: 102, z: 12, value: 300 }, // End of Main Pier
  { id: 2, x: 45, z: -56, value: 250 }, // North beach cabana
  { id: 3, x: -40, z: -20, value: 250 }, // Downtown plaza
  { id: 4, x: -72, z: 16, value: 300 }, // Westside courtyard
  { id: 5, x: 47, z: 54, value: 250 }, // South lifeguard shore
  { id: 6, x: 3, z: -60, value: 350 }, // North boulevard strip
  { id: 7, x: 158, z: -24, value: 600 }, // Coral Island summit!
  { id: 8, x: 162, z: 96, value: 550 }, // South Atoll!
  { id: 9, x: -145, z: -178, value: 500 }, // Airfield west threshold
  { id: 10, x: 10, z: -178, value: 450 }, // Airfield east end
  { id: 11, x: 96, z: -108, value: 400 }, // North Lighthouse Pier
  { id: 12, x: 110, z: 114, value: 400 }, // South Marina T-dock
  { id: 13, x: -162, z: 0, value: 450 }, // Sunset Hills Overlook
  { id: 14, x: -120, z: 126, value: 350 }, // Harbor west yard
  { id: 15, x: -50, z: 132, value: 350 }, // Harbor container stack
  { id: 16, x: -152, z: -104, value: 350 }, // North Hills crossroads
  { id: 17, x: -62, z: -104, value: 300 }, // Midtown north plaza
  { id: 18, x: 22, z: 148, value: 350 }, // Harbor east entrance
  { id: 19, x: 246, z: -138, value: 700 }, // Palms Cove summit!
  { id: 20, x: 238, z: 168, value: 650 }, // Sunset Reef key!
  { id: 21, x: -256, z: -248, value: 500 }, // Far Northwest corner
  { id: 22, x: -256, z: 248, value: 500 }, // Far Southwest corner
  { id: 23, x: 22, z: -248, value: 450 }, // North Resort beach end
  { id: 24, x: 22, z: 248, value: 450 }, // Southport beach end
];

// Mission Checkpoint Routes (10 missions!)
export const COURIER_CHECKPOINTS: { x: number; z: number; label: string }[] = [
  { x: 31, z: -52, label: 'North Beach Hotel' },
  { x: -18, z: -50, label: 'Downtown North' },
  { x: -62, z: -12, label: 'Midtown Tower' },
  { x: 31, z: 46, label: 'South Promenade' },
  { x: 60, z: 12, label: 'Ocean Pier Entrance' },
  { x: -18, z: 96, label: 'Harbor Plaza' },
  { x: -108, z: -60, label: 'Westside Station' },
  { x: 22, z: -104, label: 'Mirage Resort' },
];

export const RACE_CHECKPOINTS: { x: number; z: number }[] = [
  { x: 22, z: 20 },
  { x: 22, z: -20 },
  { x: 22, z: -60 },
  { x: -18, z: -60 },
  { x: -18, z: -20 },
  { x: -18, z: 20 },
  { x: -18, z: 60 },
  { x: 22, z: 60 },
];

export const ISLAND_RUN_CHECKPOINTS: { x: number; z: number; label: string }[] = [
  { x: 100, z: 12, label: 'Main Pier Launch' },
  { x: 126, z: -24, label: 'Coral Island Dock' },
  { x: 158, z: -24, label: 'Coral Island Summit' },
  { x: 162, z: 96, label: 'South Atoll' },
  { x: 98, z: 100, label: 'South Marina Dock' },
];

export const AIRFIELD_CHECKPOINTS: { x: number; z: number }[] = [
  { x: 6, z: -178 },
  { x: -34, z: -178 },
  { x: -74, z: -178 },
  { x: -114, z: -178 },
  { x: -152, z: -178 },
];

export const HARBOR_CARGO_CHECKPOINTS: { x: number; z: number; label: string }[] = [
  { x: -40, z: 138, label: 'Container Row A' },
  { x: -84, z: 138, label: 'Container Row B' },
  { x: -130, z: 142, label: 'West Freight Yard' },
  { x: 4, z: 140, label: 'East Marina Depot' },
];

export const CANYON_CHECKPOINTS: { x: number; z: number }[] = [
  { x: -108, z: 60 },
  { x: -152, z: 60 },
  { x: -152, z: 20 },
  { x: -152, z: -20 },
  { x: -152, z: -60 },
  { x: -152, z: -104 },
];

export const BOAT_RACE_CHECKPOINTS: { x: number; z: number }[] = [
  { x: 112, z: 64 },
  { x: 134, z: 26 },
  { x: 112, z: -18 },
  { x: 122, z: -68 },
  { x: 175, z: -78 },
  { x: 196, z: 32 },
];

export const RESCUE_CHECKPOINTS: { x: number; z: number; label: string }[] = [
  { x: 128, z: 14, label: 'East Reef Buoy' },
  { x: 142, z: 64, label: 'South Channel Buoy' },
  { x: 124, z: -84, label: 'North Bay Buoy' },
  { x: 100, z: 12, label: 'Return to Main Pier' },
];

export const GRAND_TOUR_CHECKPOINTS: { x: number; z: number }[] = [
  { x: 22, z: -104 },
  { x: -62, z: -178 },
  { x: -152, z: -104 },
  { x: -152, z: 0 },
  { x: -152, z: 104 },
  { x: -62, z: 148 },
  { x: 22, z: 148 },
  { x: 22, z: 60 },
  { x: -18, z: -20 },
  { x: 22, z: 20 },
];

export const SHOOTOUT_TARGETS: { x: number; z: number }[] = [
  { x: -14, z: -24 },
  { x: -24, z: -24 },
  { x: -22, z: -12 },
  { x: -12, z: -12 },
  { x: -18, z: -34 },
];

export const PIER_SWEEP_TARGETS: { x: number; z: number }[] = [
  { x: 64, z: 100 },
  { x: 78, z: 100 },
  { x: 92, z: 100 },
  { x: 104, z: 86 },
  { x: 104, z: 100 },
  { x: 104, z: 114 },
];

export const HELI_TOUR_CHECKPOINTS: { x: number; z: number; y: number }[] = [
  { x: 46, z: 12, y: 24 },
  { x: 158, z: -24, y: 30 },
  { x: 226, z: 32, y: 28 },
  { x: 162, z: 96, y: 26 },
  { x: -40, z: -20, y: 36 },
  { x: -138, z: -178, y: 22 },
];

export const COAST_GP_CHECKPOINTS: { x: number; z: number }[] = [
  { x: 22, z: -20 },
  { x: 22, z: -60 },
  { x: 22, z: -104 },
  { x: 22, z: -148 },
  { x: -62, z: -148 },
  { x: -108, z: -104 },
  { x: -108, z: -20 },
  { x: -108, z: 60 },
  { x: -18, z: 104 },
  { x: 22, z: 60 },
];

export const ATOLL_DASH_CHECKPOINTS: { x: number; z: number }[] = [
  { x: 100, z: 12 },
  { x: 158, z: -24 },
  { x: 226, z: 32 },
  { x: 162, z: 96 },
  { x: 98, z: 100 },
];

export const NEON_SHOOTOUT_TARGETS: { x: number; z: number }[] = [
  { x: 42, z: 16 },
  { x: 48, z: 4 },
  { x: 46, z: -24 },
  { x: 44, z: -48 },
  { x: 64, z: 12 },
  { x: 82, z: 12 },
  { x: 96, z: 12 },
];

export const GRAND_CIRCUIT_CHECKPOINTS: { x: number; z: number }[] = [
  { x: 22, z: -20 },
  { x: 22, z: -104 },
  { x: 22, z: -148 },
  { x: -18, z: -178 },
  { x: -114, z: -178 },
  { x: -152, z: -104 },
  { x: -152, z: 0 },
  { x: -152, z: 104 },
  { x: -62, z: 148 },
  { x: 22, z: 148 },
  { x: 22, z: 60 },
  { x: 22, z: 20 },
];

export const SUPER_SKY_RUN_CHECKPOINTS: { x: number; z: number; y: number }[] = [
  { x: 22, z: -20, y: 28 },
  { x: -40, z: -2, y: 60 },
  { x: -40, z: -82, y: 54 },
  { x: -138, z: -178, y: 24 },
  { x: 46, z: -132, y: 32 },
  { x: 158, z: -24, y: 34 },
  { x: 226, z: 32, y: 30 },
  { x: 162, z: 96, y: 28 },
];

export const PALM_POSITIONS: { x: number; z: number; scale: number }[] = (() => {
  const pts: { x: number; z: number; scale: number }[] = [];
  // Oceanfront boulevard palm colonnade (expanded length!)
  for (let z = -144; z <= 144; z += 18) {
    if (EW_ROADS_Z.some((rz) => Math.abs(z - rz) < 9)) continue;
    pts.push({ x: 31.5, z, scale: 0.94 + ((Math.abs(z * 13) % 7) * 0.04) });
  }
  // Beach shore palms
  for (let z = -140; z <= 140; z += 26) {
    if (Math.abs(z - 12) < 10 || Math.abs(z - 100) < 10 || Math.abs(z + 108) < 10) continue;
    pts.push({ x: 47.5, z, scale: 0.88 + ((Math.abs(z * 7) % 5) * 0.06) });
  }
  // Downtown avenue palms
  for (let z = -132; z <= 132; z += 34) {
    if (EW_ROADS_Z.some((rz) => Math.abs(z - rz) < 9)) continue;
    pts.push({ x: -10, z, scale: 0.96 });
    pts.push({ x: -52, z, scale: 0.92 });
  }
  // Palm Heights grove
  for (let z = -110; z <= 110; z += 32) {
    pts.push({ x: -164, z, scale: 1.0 + ((Math.abs(z * 5) % 4) * 0.06) });
  }
  // Coral Island lush palm ring
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    pts.push({
      x: 158 + Math.cos(a) * 18,
      z: -24 + Math.sin(a) * 18,
      scale: 0.9 + (i % 3) * 0.14,
    });
  }
  // South Atoll palms
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    pts.push({
      x: 162 + Math.cos(a) * 10,
      z: 96 + Math.sin(a) * 10,
      scale: 0.85 + (i % 2) * 0.15,
    });
  }
  // Emerald Key palms
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    pts.push({
      x: 226 + Math.cos(a) * 15,
      z: 32 + Math.sin(a) * 15,
      scale: 0.92 + (i % 2) * 0.16,
    });
  }
  // Palms Cove & Sunset Reef palms
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    pts.push({ x: 246 + Math.cos(a) * 16, z: -138 + Math.sin(a) * 16, scale: 0.95 });
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    pts.push({ x: 238 + Math.cos(a) * 13, z: 168 + Math.sin(a) * 13, scale: 0.9 });
  }
  // Extended North & South oceanfront palm colonnade
  for (let z = -256; z <= -162; z += 26) {
    if (EW_ROADS_Z.some((rz) => Math.abs(z - rz) < 10)) continue;
    pts.push({ x: 31.5, z, scale: 0.96 });
  }
  for (let z = 162; z <= 256; z += 26) {
    if (EW_ROADS_Z.some((rz) => Math.abs(z - rz) < 10)) continue;
    pts.push({ x: 31.5, z, scale: 0.96 });
  }
  // West Valley palm boulevard
  for (let z = -220; z <= 220; z += 44) {
    if (EW_ROADS_Z.some((rz) => Math.abs(z - rz) < 10)) continue;
    pts.push({ x: -246, z, scale: 1.02 });
  }
  return pts;
})();

export const STREETLAMP_POSITIONS: { x: number; z: number }[] = (() => {
  const pts: { x: number; z: number }[] = [];
  for (let z = -240; z <= 240; z += 42) {
    if (EW_ROADS_Z.some((rz) => Math.abs(z - rz) < 10)) continue;
    pts.push({ x: 29.8, z });
    pts.push({ x: 14.2, z: z + 10 });
    pts.push({ x: -10.5, z });
    pts.push({ x: -54.5, z });
    pts.push({ x: -196.5, z });
  }
  return pts;
})();

export const PLAYER_SPAWN = {
  x: 16.5,
  z: 10,
  yaw: Math.PI, // Facing across Oceanfront Blvd toward parked Apex GT, beach, boats & skyline
};

export const INITIAL_VEHICLES: {
  kind: VehicleKind;
  x: number;
  z: number;
  yaw: number;
  colorHex: number;
  parked: boolean;
}[] = [
  // Signature player ride right beside spawn on Oceanfront Blvd!
  { kind: 'hypercar', x: 25.0, z: 6, yaw: 0, colorHex: 0x161920, parked: true },
  { kind: 'f1', x: 18.8, z: -18, yaw: Math.PI, colorHex: 0x101c3a, parked: false },
  { kind: 'scooter', x: 15.2, z: 2, yaw: 0.35, colorHex: 0x3ed6b5, parked: false },
  // Amphibious Hydro Buggy parked right on the nearby beach so you can drive straight into the ocean!
  { kind: 'amphibious', x: 46.5, z: 6, yaw: Math.PI * 0.5, colorHex: 0xfacc15, parked: true },
  // Watercraft right off the Main Pier near spawn — swim or walk down the pier to hop on!
  { kind: 'jetski', x: 84, z: 1, yaw: Math.PI * 0.5, colorHex: 0x06b6d4, parked: true },
  { kind: 'speedboat', x: 90, z: 22, yaw: Math.PI * 0.38, colorHex: 0xff5a5f, parked: true },
  { kind: 'yacht', x: 104, z: -2, yaw: 0.25, colorHex: 0xf8fafc, parked: true },
  // Every other land car is driven by an NPC across Oceanfront & Downtown!
  { kind: 'sports', x: 25.2, z: -26, yaw: 0, colorHex: 0x38bdf8, parked: false },
  { kind: 'muscle', x: 25.2, z: 36, yaw: Math.PI, colorHex: 0x8b5cf6, parked: false },
  { kind: 'suv', x: 25.2, z: -42, yaw: 0, colorHex: 0xe6e2da, parked: false },
  { kind: 'truck', x: -14.5, z: 34, yaw: 0, colorHex: 0xd97706, parked: false },
  { kind: 'van', x: -62, z: 122, yaw: 0, colorHex: 0xf1f5f9, parked: false },
  // Formula 1 & Hypercar cruising on the avenues!
  { kind: 'f1', x: -18, z: -140, yaw: 0, colorHex: 0x101c3a, parked: false },
  { kind: 'hypercar', x: -62, z: -110, yaw: Math.PI, colorHex: 0x161920, parked: false },
  // Harbor Port heavy trucks & vans
  { kind: 'truck', x: -46, z: 148, yaw: Math.PI * 0.5, colorHex: 0xef4444, parked: false },
  { kind: 'van', x: -94, z: 148, yaw: Math.PI * 0.5, colorHex: 0x0ea5e9, parked: false },
  // Palm Heights Villas exotic rides
  { kind: 'sports', x: -146, z: 12, yaw: 0, colorHex: 0x22c55e, parked: false },
  { kind: 'suv', x: -158, z: -26, yaw: 0, colorHex: 0x1e293b, parked: false },
  // South Marina Dock fleet (swimmable boats & jet skis!)
  { kind: 'jetski', x: 90, z: 90, yaw: Math.PI * 0.5, colorHex: 0xf97316, parked: true },
  { kind: 'jetski', x: 94, z: 112, yaw: Math.PI * 0.4, colorHex: 0x22c55e, parked: true },
  { kind: 'speedboat', x: 122, z: 100, yaw: Math.PI * 0.5, colorHex: 0x3b82f6, parked: true },
  { kind: 'yacht', x: 132, z: 86, yaw: -0.2, colorHex: 0xf4f1eb, parked: true },
  // North Lighthouse Pier boat + Coral Island beach buggy & boat!
  { kind: 'speedboat', x: 112, z: -108, yaw: Math.PI * 0.5, colorHex: 0xfacc15, parked: true },
  { kind: 'amphibious', x: 146, z: -30, yaw: 0, colorHex: 0x3ed6b5, parked: true },
  { kind: 'jetski', x: 126, z: -38, yaw: -Math.PI * 0.5, colorHex: 0xec4899, parked: true },
  // Flyable Helicopters parked on helipads across the map!
  { kind: 'helicopter', x: 46, z: 76, yaw: Math.PI * 0.5, colorHex: 0x3b82f6, parked: true },
  { kind: 'gunship', x: -138, z: -178, yaw: Math.PI * 0.5, colorHex: 0x334155, parked: true },
  { kind: 'helicopter', x: 232, z: 40, yaw: -Math.PI * 0.5, colorHex: 0x10b981, parked: true },
  { kind: 'helicopter', x: -186, z: 0, yaw: Math.PI * 0.5, colorHex: 0xf59e0b, parked: true },
  // Extra NPC-driven supercars, rally cars, dune buggies & stretch limo!
  { kind: 'rally', x: 25.2, z: 18, yaw: 0, colorHex: 0x0ea5e9, parked: false },
  { kind: 'buggy', x: 45, z: -10, yaw: Math.PI * 0.45, colorHex: 0xf97316, parked: true },
  { kind: 'limo', x: -14.6, z: -4, yaw: 0, colorHex: 0x111827, parked: false },
  { kind: 'hypercar', x: -14.6, z: -56, yaw: 0, colorHex: 0xec4899, parked: false },
  { kind: 'rally', x: -58.8, z: -82, yaw: 0, colorHex: 0x22c55e, parked: false },
  { kind: 'buggy', x: 46, z: 62, yaw: -Math.PI * 0.35, colorHex: 0xfacc15, parked: true },
  { kind: 'buggy', x: 218, z: 36, yaw: 0, colorHex: 0xf59e0b, parked: true },
  { kind: 'limo', x: 25.2, z: -84, yaw: 0, colorHex: 0xf8fafc, parked: false },
  { kind: 'jetski', x: 196, z: 32, yaw: Math.PI * 0.5, colorHex: 0x38bdf8, parked: true },
  { kind: 'speedboat', x: 204, z: 48, yaw: Math.PI * 0.4, colorHex: 0x10b981, parked: true },
  // Extra moving traffic for a lively mega-city!
  { kind: 'rally', x: 25.2, z: -108, yaw: 0, colorHex: 0xef4444, parked: false },
  { kind: 'hypercar', x: 18.8, z: 92, yaw: Math.PI, colorHex: 0x22d3ee, parked: false },
  { kind: 'sports', x: -104.8, z: 64, yaw: 0, colorHex: 0x8b5cf6, parked: false },
  { kind: 'buggy', x: -152, z: -48, yaw: 0, colorHex: 0x4ade80, parked: false },
  { kind: 'sedan', x: -18, z: 120, yaw: Math.PI, colorHex: 0xe2e8f0, parked: false },
  { kind: 'muscle', x: 22, z: -132, yaw: Math.PI, colorHex: 0xf59e0b, parked: false },
  // Moving NPC-driven bikes / scooters around Oceanfront & Downtown
  { kind: 'scooter', x: 25.0, z: -28, yaw: 0, colorHex: 0x06b6d4, parked: false },
  { kind: 'scooter', x: 18.8, z: 22, yaw: Math.PI, colorHex: 0xf43f5e, parked: false },
  { kind: 'scooter', x: -14.8, z: -18, yaw: 0, colorHex: 0x22c55e, parked: false },
  // Police Interceptor patrol
  { kind: 'police', x: -18, z: -34, yaw: Math.PI, colorHex: 0x1e2430, parked: false },
  { kind: 'police', x: -62, z: 42, yaw: 0, colorHex: 0x1e2430, parked: false },
  // Moving city traffic across the huge avenue network
  { kind: 'sedan', x: 25.2, z: -55, yaw: 0, colorHex: 0x7dd3fc, parked: false },
  { kind: 'sedan', x: 18.8, z: 48, yaw: Math.PI, colorHex: 0xfde68a, parked: false },
  { kind: 'suv', x: -14.8, z: -78, yaw: 0, colorHex: 0x99f6e4, parked: false },
  { kind: 'sports', x: -21.2, z: 28, yaw: Math.PI, colorHex: 0xf5b82e, parked: false },
  { kind: 'muscle', x: -58.8, z: -22, yaw: 0, colorHex: 0xf87171, parked: false },
  { kind: 'truck', x: -65.2, z: 68, yaw: Math.PI, colorHex: 0x64748b, parked: false },
  { kind: 'sedan', x: -104.8, z: -35, yaw: 0, colorHex: 0xfbcfe8, parked: false },
  { kind: 'van', x: -111.2, z: 32, yaw: Math.PI, colorHex: 0xf4f1eb, parked: false },
  { kind: 'suv', x: -148.8, z: -15, yaw: 0, colorHex: 0x60a5fa, parked: false },
  { kind: 'sedan', x: -10, z: -16.8, yaw: -Math.PI * 0.5, colorHex: 0x34d399, parked: false },
  { kind: 'sedan', x: -38, z: 23.2, yaw: Math.PI * 0.5, colorHex: 0xfdba74, parked: false },
  { kind: 'muscle', x: -86, z: -63.2, yaw: Math.PI * 0.5, colorHex: 0xc084fc, parked: false },
  { kind: 'suv', x: -42, z: 107.2, yaw: -Math.PI * 0.5, colorHex: 0xfbbf24, parked: false },
  // 14 Extra NPC-driven Vehicles across Mega Suncoast Vice!
  { kind: 'hypercar', x: 25.2, z: -72, yaw: 0, colorHex: 0xf43f5e, parked: false },
  { kind: 'rally', x: 18.8, z: -4, yaw: Math.PI, colorHex: 0x38bdf8, parked: false },
  { kind: 'muscle', x: -14.8, z: 18, yaw: 0, colorHex: 0x10b981, parked: false },
  { kind: 'buggy', x: 47, z: -44, yaw: Math.PI * 0.5, colorHex: 0xfbbf24, parked: true },
  { kind: 'limo', x: -62, z: -4, yaw: 0, colorHex: 0xe2e8f0, parked: false },
  { kind: 'sports', x: -58.8, z: 22, yaw: 0, colorHex: 0xf97316, parked: false },
  { kind: 'hypercar', x: -108, z: -118, yaw: 0, colorHex: 0xa855f7, parked: false },
  { kind: 'gunship', x: 158, z: -6, yaw: -Math.PI * 0.5, colorHex: 0x475569, parked: true },
  { kind: 'truck', x: -152, z: 58, yaw: 0, colorHex: 0x2563eb, parked: false },
  { kind: 'van', x: 18.8, z: 130, yaw: Math.PI, colorHex: 0x14b8a6, parked: false },
  { kind: 'rally', x: 22, z: 74, yaw: 0, colorHex: 0xfacc15, parked: false },
  { kind: 'sports', x: -18, z: -92, yaw: Math.PI, colorHex: 0xef4444, parked: false },
  { kind: 'muscle', x: -108, z: 14, yaw: 0, colorHex: 0x06b6d4, parked: false },
  { kind: 'sedan', x: -152, z: 96, yaw: Math.PI, colorHex: 0xf472b6, parked: false },
  // 12 Vehicles across expanded North Resort, Southport, West Valley, Palms Cove & Sunset Reef!
  { kind: 'hypercar', x: -204, z: -120, yaw: 0, colorHex: 0x38bdf8, parked: false },
  { kind: 'sports', x: -256, z: 24, yaw: 0, colorHex: 0xef4444, parked: false },
  { kind: 'limo', x: 22, z: -222, yaw: 0, colorHex: 0xf8fafc, parked: false },
  { kind: 'suv', x: 22, z: 218, yaw: Math.PI, colorHex: 0x10b981, parked: false },
  { kind: 'truck', x: -204, z: 218, yaw: 0, colorHex: 0xf59e0b, parked: false },
  { kind: 'helicopter', x: 254, z: -130, yaw: -Math.PI * 0.5, colorHex: 0x06b6d4, parked: true },
  { kind: 'helicopter', x: -20, z: 222, yaw: 0, colorHex: 0xf43f5e, parked: true },
  { kind: 'speedboat', x: 206, z: -138, yaw: Math.PI * 0.4, colorHex: 0xfacc15, parked: true },
  { kind: 'jetski', x: 204, z: 168, yaw: Math.PI * 0.5, colorHex: 0x22d3ee, parked: true },
  { kind: 'rally', x: -204, z: -20, yaw: 0, colorHex: 0xa855f7, parked: false },
  { kind: 'muscle', x: -256, z: -80, yaw: Math.PI, colorHex: 0xf97316, parked: false },
  { kind: 'hypercar', x: -18, z: -228, yaw: 0, colorHex: 0x22d3ee, parked: false },
];

export const NPC_SPAWN_ZONES: { x: number; z: number }[] = [
  { x: 31, z: -44 },
  { x: 16.2, z: 4.8 },
  { x: 31, z: 16 },
  { x: 31, z: 42 },
  { x: 31, z: -90 },
  { x: 31, z: 86 },
  { x: 42, z: 2 },
  { x: 44, z: -26 },
  { x: 46, z: 28 },
  { x: 14.5, z: -28 },
  { x: 14.5, z: 32 },
  { x: -10.2, z: -32 },
  { x: -10.2, z: 4 },
  { x: -25.8, z: -10 },
  { x: -25.8, z: 30 },
  { x: -54, z: 0 },
  { x: -54, z: -32 },
  { x: -96, z: -20 },
  { x: -96, z: 30 },
  { x: -140, z: 12 },
  { x: 64, z: 12 }, // Walking on main pier
  { x: 86, z: 11.5 }, // Walking on main pier
  { x: 76, z: 100 }, // Walking on South Marina Pier
  { x: 156, z: -20 }, // On Coral Island!
];
