import { useEffect, useRef } from 'react';
import {
  AIRFIELD_RUNWAY,
  BUILDINGS,
  EW_ROADS_Z,
  HELIPADS,
  LIGHTHOUSES,
  NS_ROADS_X,
  ROAD_WIDTH,
  SHIPPING_CONTAINERS,
} from '../game/cityLayout';
import { CORAL_ISLAND, EMERALD_KEY, PALMS_COVE, SOUTH_ATOLL, SUNSET_REEF } from '../game/rules';
import { type MinimapBlip } from '../game/types';

interface MinimapProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MinimapBlip[];
  wantedStars: number;
  waypointX?: number | null;
  waypointZ?: number | null;
  compact?: boolean;
  onOpenFullMap?: () => void;
}

export function Minimap({
  playerX,
  playerZ,
  playerYaw,
  blips,
  wantedStars,
  waypointX = null,
  waypointZ = null,
  compact = false,
  onOpenFullMap,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapW = compact ? 132 : 172;
  const mapH = compact ? 94 : 124;

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const w = c.width;
    const h = c.height;
    const scale = compact ? 0.62 : 0.78;

    // Deep slate coastal base
    ctx.fillStyle = '#1f3042';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w * 0.5, h * 0.5);

    const toMapX = (wx: number) => (wx - playerX) * scale;
    const toMapY = (wz: number) => (wz - playerZ) * scale;

    // Palm Heights & Sunset Hills greenery west of city
    ctx.fillStyle = '#2d4b3e';
    ctx.fillRect(toMapX(-360), toMapY(-380), 396 * scale, 760 * scale);

    // Golden sandy beach
    ctx.fillStyle = '#cbb286';
    ctx.fillRect(toMapX(35), toMapY(-380), 34 * scale, 760 * scale);

    // Shallow turquoise water band & deep Atlantic ocean
    ctx.fillStyle = '#1ca6b5';
    ctx.fillRect(toMapX(64), toMapY(-380), 32 * scale, 760 * scale);
    ctx.fillStyle = '#0d5e80';
    ctx.fillRect(toMapX(94), toMapY(-380), 360 * scale, 760 * scale);

    // Surf foam edge line
    ctx.strokeStyle = 'rgba(240, 250, 255, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(toMapX(66), toMapY(-380));
    ctx.lineTo(toMapX(66), toMapY(380));
    ctx.stroke();

    // Offshore Islands (Coral Island, South Atoll, Emerald Key, Palms Cove & Sunset Reef)
    for (const isl of [CORAL_ISLAND, SOUTH_ATOLL, EMERALD_KEY, PALMS_COVE, SUNSET_REEF]) {
      // Shallow lagoon halo
      ctx.fillStyle = 'rgba(28, 185, 200, 0.58)';
      ctx.beginPath();
      ctx.arc(toMapX(isl.x), toMapY(isl.z), (isl.radius + 9) * scale, 0, Math.PI * 2);
      ctx.fill();
      // Beach rim
      ctx.fillStyle = '#d3bc90';
      ctx.beginPath();
      ctx.arc(toMapX(isl.x), toMapY(isl.z), isl.radius * scale, 0, Math.PI * 2);
      ctx.fill();
      // Lush interior
      ctx.fillStyle = '#2d6144';
      ctx.beginPath();
      ctx.arc(toMapX(isl.x), toMapY(isl.z), Math.max(4, isl.radius - 7) * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    // Helipads
    for (const hp of HELIPADS) {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(toMapX(hp.x), toMapY(hp.z), hp.radius * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // Wooden piers (Main, South Marina + T-dock, North Bay, Coral Island dock)
    ctx.fillStyle = '#9c744e';
    ctx.fillRect(toMapX(52), toMapY(8.2), 56 * scale, 7.6 * scale);
    ctx.fillRect(toMapX(54), toMapY(96), 62 * scale, 8 * scale);
    ctx.fillRect(toMapX(96), toMapY(78), 18 * scale, 44 * scale);
    ctx.fillRect(toMapX(52), toMapY(-111.8), 50 * scale, 7.6 * scale);
    ctx.fillRect(toMapX(116), toMapY(-27.6), 18 * scale, 7.2 * scale);

    // North Bay Airfield runway strip
    ctx.fillStyle = '#333f50';
    ctx.fillRect(
      toMapX(AIRFIELD_RUNWAY.x - AIRFIELD_RUNWAY.w * 0.5),
      toMapY(AIRFIELD_RUNWAY.z - AIRFIELD_RUNWAY.d * 0.5),
      AIRFIELD_RUNWAY.w * scale,
      AIRFIELD_RUNWAY.d * scale,
    );
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(toMapX(AIRFIELD_RUNWAY.x - AIRFIELD_RUNWAY.w * 0.44), toMapY(AIRFIELD_RUNWAY.z));
    ctx.lineTo(toMapX(AIRFIELD_RUNWAY.x + AIRFIELD_RUNWAY.w * 0.44), toMapY(AIRFIELD_RUNWAY.z));
    ctx.stroke();
    ctx.setLineDash([]);

    // Roadways + crisp lane centerlines
    ctx.fillStyle = '#435061';
    for (const rx of NS_ROADS_X) {
      ctx.fillRect(toMapX(rx - ROAD_WIDTH * 0.5), toMapY(-263), ROAD_WIDTH * scale, 526 * scale);
    }
    for (const rz of EW_ROADS_Z) {
      ctx.fillRect(toMapX(-266), toMapY(rz - ROAD_WIDTH * 0.5), 298 * scale, ROAD_WIDTH * scale);
    }
    ctx.strokeStyle = 'rgba(245, 200, 96, 0.32)';
    ctx.lineWidth = 0.8;
    ctx.setLineDash([3, 3]);
    for (const rx of NS_ROADS_X) {
      ctx.beginPath();
      ctx.moveTo(toMapX(rx), toMapY(-263));
      ctx.lineTo(toMapX(rx), toMapY(263));
      ctx.stroke();
    }
    for (const rz of EW_ROADS_Z) {
      ctx.beginPath();
      ctx.moveTo(toMapX(-266), toMapY(rz));
      ctx.lineTo(toMapX(32), toMapY(rz));
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Shipping port containers
    for (const sc of SHIPPING_CONTAINERS) {
      ctx.fillStyle = '#5a6573';
      ctx.fillRect(toMapX(sc.x - sc.w * 0.5), toMapY(sc.z - sc.d * 0.5), sc.w * scale, sc.d * scale);
    }

    // Building footprints
    for (const b of BUILDINGS) {
      ctx.fillStyle = b.style === 'tower' ? '#172230' : '#2a384b';
      ctx.fillRect(toMapX(b.x - b.w * 0.5), toMapY(b.z - b.d * 0.5), b.w * scale, b.d * scale);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 0.6;
      ctx.strokeRect(toMapX(b.x - b.w * 0.5), toMapY(b.z - b.d * 0.5), b.w * scale, b.d * scale);
    }

    // Lighthouses
    for (const lh of LIGHTHOUSES) {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(toMapX(lh.x), toMapY(lh.z), 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // GPS route dashed line to custom Waypoint OR active Mission beacon
    const missionBlip = blips.find((b) => b.kind === 'mission');
    const routeTarget = waypointX !== null && waypointZ !== null
      ? { x: waypointX, z: waypointZ, color: '#38bdf8' }
      : missionBlip
        ? { x: missionBlip.x, z: missionBlip.z, color: '#22d3ee' }
        : null;

    if (routeTarget) {
      ctx.strokeStyle = routeTarget.color;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(toMapX(routeTarget.x), toMapY(routeTarget.z));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // World entity blips
    for (const b of blips) {
      const bx = toMapX(b.x);
      const bz = toMapY(b.z);
      if (Math.abs(bx) > w * 0.55 || Math.abs(bz) > h * 0.55) continue;

      if (b.kind === 'mission') {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(bx, bz, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (b.kind === 'police') {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(bx, bz, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else if (b.kind === 'heli') {
        ctx.fillStyle = '#a78bfa';
        ctx.beginPath();
        ctx.moveTo(bx, bz - 4.2);
        ctx.lineTo(bx + 3.8, bz + 3.4);
        ctx.lineTo(bx - 3.8, bz + 3.4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else if (b.kind === 'boat') {
        ctx.fillStyle = b.color || '#22d3ee';
        ctx.beginPath();
        ctx.arc(bx, bz, 3.0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(12,22,36,0.85)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      } else if (b.kind === 'hotspot') {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(bx, bz, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'online') {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(bx, bz, 4.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      } else if (b.kind === 'collectible') {
        ctx.fillStyle = '#f5b82e';
        ctx.beginPath();
        ctx.arc(bx, bz, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(226,232,240,0.68)';
        ctx.fillRect(bx - 1.5, bz - 1.5, 3, 3);
      }
    }

    // Custom Waypoint pin icon
    if (waypointX !== null && waypointZ !== null) {
      const wx = toMapX(waypointX);
      const wz = toMapY(waypointZ);
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(wx, wz, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Player directional GPS arrow
    ctx.rotate(-playerYaw + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5.2, 5.5);
    ctx.lineTo(0, 2.6);
    ctx.lineTo(-5.2, 5.5);
    ctx.closePath();
    ctx.fillStyle = '#fff8ef';
    ctx.fill();
    ctx.strokeStyle = '#0c1624';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }, [playerX, playerZ, playerYaw, blips, wantedStars, waypointX, waypointZ, compact, mapW, mapH]);

  return (
    <button
      type="button"
      onClick={(e) => {
        e.currentTarget.blur();
        onOpenFullMap?.();
      }}
      title="Open Full Map [M]"
      aria-label="Open Full City Map"
      className={`group relative overflow-hidden rounded-sm border-2 shadow-[0_6px_18px_rgba(6,10,20,0.62)] bg-[#1b2736] pointer-events-auto cursor-pointer transition-colors ${
        wantedStars > 0 ? 'border-[#ff5757]' : 'border-[#f4ede0]/70 hover:border-[#38bdf8]'
      }`}
      style={{ width: mapW, height: mapH }}
    >
      <canvas ref={canvasRef} width={mapW} height={mapH} className="block w-full h-full" />
      <span className="absolute top-1 left-1.5 text-[10px] font-display tracking-widest text-white/85 hud-text-shadow pointer-events-none">
        N
      </span>
      <span className="absolute bottom-1 right-1.5 px-1 rounded-[2px] bg-[#0f172a]/80 text-[9px] font-display tracking-wider uppercase text-[#7dd3fc] pointer-events-none">
        Map [M]
      </span>
    </button>
  );
}
