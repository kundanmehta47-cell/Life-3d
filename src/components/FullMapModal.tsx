import { useEffect, useRef } from 'react';
import { MapPin, Navigation, X } from 'lucide-react';
import {
  AIRFIELD_RUNWAY,
  BUILDINGS,
  COLLECTIBLES,
  EW_ROADS_Z,
  HELIPADS,
  HOTSPOTS,
  LIGHTHOUSES,
  NS_ROADS_X,
  ROAD_WIDTH,
  SHIPPING_CONTAINERS,
} from '../game/cityLayout';
import { CORAL_ISLAND, EMERALD_KEY, PALMS_COVE, SOUTH_ATOLL, SUNSET_REEF } from '../game/rules';
import { type MinimapBlip } from '../game/types';

interface FullMapModalProps {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MinimapBlip[];
  waypointX: number | null;
  waypointZ: number | null;
  onClose: () => void;
  onSetWaypoint: (x: number, z: number) => void;
  onClearWaypoint: () => void;
  onFastTravel: (x: number, z: number, label: string) => void;
}

const WORLD_MIN_X = -336;
const WORLD_MAX_X = 332;
const WORLD_MIN_Z = -312;
const WORLD_MAX_Z = 312;

const DISTRICTS = [
  { name: 'NORTH BAY AIRFIELD', x: -72, z: -214 },
  { name: 'NORTH RESORT', x: -160, z: -262 },
  { name: 'NORTH BAY', x: 32, z: -158 },
  { name: 'PALMS COVE', x: 246, z: -178 },
  { name: 'WEST VALLEY', x: -234, z: -88 },
  { name: 'PALM HEIGHTS', x: -172, z: 32 },
  { name: 'DOWNTOWN', x: -94, z: -62 },
  { name: 'OCEANFRONT', x: 18, z: -92 },
  { name: 'SUNCOAST BEACH', x: 64, z: -2 },
  { name: 'CORAL ISLAND', x: 158, z: -66 },
  { name: 'EMERALD KEY', x: 226, z: -6 },
  { name: 'HARBOR PORT', x: -74, z: 146 },
  { name: 'SOUTH HARBOR', x: -136, z: 228 },
  { name: 'MARINA PIER', x: 88, z: 132 },
  { name: 'SOUTH ATOLL', x: 162, z: 126 },
  { name: 'SUNSET REEF', x: 238, z: 208 },
];

export function FullMapModal({
  playerX,
  playerZ,
  playerYaw,
  blips,
  waypointX,
  waypointZ,
  onClose,
  onSetWaypoint,
  onClearWaypoint,
  onFastTravel,
}: FullMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const mapW = 720;
  const mapH = 580;
  const spanX = WORLD_MAX_X - WORLD_MIN_X;
  const spanZ = WORLD_MAX_Z - WORLD_MIN_Z;

  const worldToPx = (wx: number, wz: number) => ({
    px: ((wx - WORLD_MIN_X) / spanX) * mapW,
    py: ((wz - WORLD_MIN_Z) / spanZ) * mapH,
  });

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    // West coastal greenery & Sunset Hills ridge
    ctx.fillStyle = '#254436';
    ctx.fillRect(0, 0, mapW, mapH);

    // Elevated Sunset Ridge contour west of avenues
    const hillTL = worldToPx(-334, -278);
    const hillBR = worldToPx(-272, 278);
    ctx.fillStyle = '#315743';
    ctx.fillRect(hillTL.px, hillTL.py, hillBR.px - hillTL.px, hillBR.py - hillTL.py);
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hillTL.px + 8, hillTL.py + 16, hillBR.px - hillTL.px - 16, hillBR.py - hillTL.py - 32);

    // Expanded urban concrete city apron
    const apronTL = worldToPx(-274, -274);
    const apronBR = worldToPx(40, 274);
    ctx.fillStyle = '#273444';
    ctx.fillRect(apronTL.px, apronTL.py, apronBR.px - apronTL.px, apronBR.py - apronTL.py);

    // Sandy beach zone
    const sandTL = worldToPx(35, WORLD_MIN_Z);
    const sandBR = worldToPx(68, WORLD_MAX_Z);
    ctx.fillStyle = '#cdb588';
    ctx.fillRect(sandTL.px, sandTL.py, sandBR.px - sandTL.px, sandBR.py - sandTL.py);

    // Shallow turquoise coast -> deep Atlantic ocean
    const shallowTL = worldToPx(64, WORLD_MIN_Z);
    const shallowBR = worldToPx(98, WORLD_MAX_Z);
    ctx.fillStyle = '#1ba5b5';
    ctx.fillRect(shallowTL.px, shallowTL.py, shallowBR.px - shallowTL.px, shallowBR.py - shallowTL.py);

    const deepTL = worldToPx(96, WORLD_MIN_Z);
    ctx.fillStyle = '#0d5e80';
    ctx.fillRect(deepTL.px, deepTL.py, mapW - deepTL.px, mapH);

    // Shoreline whitewater line
    const surf = worldToPx(66, 0);
    ctx.strokeStyle = 'rgba(240, 250, 255, 0.78)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(surf.px, 0);
    ctx.lineTo(surf.px, mapH);
    ctx.stroke();

    // Offshore islands (Coral Island, South Atoll, Emerald Key, Palms Cove & Sunset Reef)
    for (const isl of [CORAL_ISLAND, SOUTH_ATOLL, EMERALD_KEY, PALMS_COVE, SUNSET_REEF]) {
      const center = worldToPx(isl.x, isl.z);
      const rPx = (isl.radius / spanX) * mapW;
      ctx.fillStyle = 'rgba(28, 185, 200, 0.55)';
      ctx.beginPath();
      ctx.arc(center.px, center.py, rPx + 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d3bc90';
      ctx.beginPath();
      ctx.arc(center.px, center.py, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2d6144';
      ctx.beginPath();
      ctx.arc(center.px, center.py, Math.max(8, rPx - 10), 0, Math.PI * 2);
      ctx.fill();
    }

    // Helipads with H emblem
    for (const hp of HELIPADS) {
      const center = worldToPx(hp.x, hp.z);
      const rPx = Math.max(7, (hp.radius / spanX) * mapW);
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(center.px, center.py, rPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', center.px, center.py + 0.5);
      ctx.textBaseline = 'alphabetic';
    }

    // Wooden piers: Main, South Marina + T-dock, North Bay, Coral Island Dock
    ctx.fillStyle = '#9e7650';
    const piers = [
      { x0: 52, z0: 8.2, x1: 108, z1: 15.8 },
      { x0: 54, z0: 96, x1: 116, z1: 104 },
      { x0: 96, z0: 78, x1: 114, z1: 122 },
      { x0: 52, z0: -111.8, x1: 102, z1: -104.2 },
      { x0: 116, z0: -27.6, x1: 134, z1: -20.4 },
    ];
    for (const pr of piers) {
      const a = worldToPx(pr.x0, pr.z0);
      const b = worldToPx(pr.x1, pr.z1);
      ctx.fillRect(a.px, a.py, b.px - a.px, b.py - a.py);
    }

    // North Bay Airfield Runway
    const rwTL = worldToPx(AIRFIELD_RUNWAY.x - AIRFIELD_RUNWAY.w * 0.5, AIRFIELD_RUNWAY.z - AIRFIELD_RUNWAY.d * 0.5);
    const rwBR = worldToPx(AIRFIELD_RUNWAY.x + AIRFIELD_RUNWAY.w * 0.5, AIRFIELD_RUNWAY.z + AIRFIELD_RUNWAY.d * 0.5);
    ctx.fillStyle = '#334155';
    ctx.fillRect(rwTL.px, rwTL.py, rwBR.px - rwTL.px, rwBR.py - rwTL.py);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(rwTL.px + 12, (rwTL.py + rwBR.py) * 0.5);
    ctx.lineTo(rwBR.px - 12, (rwTL.py + rwBR.py) * 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Roads & dashed lane markings
    ctx.fillStyle = '#485566';
    for (const rx of NS_ROADS_X) {
      const a = worldToPx(rx - ROAD_WIDTH * 0.5, -263);
      const b = worldToPx(rx + ROAD_WIDTH * 0.5, 263);
      ctx.fillRect(a.px, a.py, b.px - a.px, b.py - a.py);
    }
    for (const rz of EW_ROADS_Z) {
      const a = worldToPx(-266, rz - ROAD_WIDTH * 0.5);
      const b = worldToPx(32, rz + ROAD_WIDTH * 0.5);
      ctx.fillRect(a.px, a.py, b.px - a.px, b.py - a.py);
    }
    ctx.strokeStyle = 'rgba(245, 200, 96, 0.45)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([6, 6]);
    for (const rx of NS_ROADS_X) {
      const a = worldToPx(rx, -263);
      const b = worldToPx(rx, 263);
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }
    for (const rz of EW_ROADS_Z) {
      const a = worldToPx(-266, rz);
      const b = worldToPx(32, rz);
      ctx.beginPath();
      ctx.moveTo(a.px, a.py);
      ctx.lineTo(b.px, b.py);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Harbor shipping containers
    for (const sc of SHIPPING_CONTAINERS) {
      const a = worldToPx(sc.x - sc.w * 0.5, sc.z - sc.d * 0.5);
      const b = worldToPx(sc.x + sc.w * 0.5, sc.z + sc.d * 0.5);
      ctx.fillStyle = `#${sc.color.toString(16).padStart(6, '0')}`;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(a.px, a.py, b.px - a.px, b.py - a.py);
    }
    ctx.globalAlpha = 1;

    // Building footprints + labels
    for (const b of BUILDINGS) {
      const a = worldToPx(b.x - b.w * 0.5, b.z - b.d * 0.5);
      const c2 = worldToPx(b.x + b.w * 0.5, b.z + b.d * 0.5);
      ctx.fillStyle = b.style === 'tower' ? '#16212f' : b.style === 'bank' ? '#243c33' : '#2d3b4e';
      ctx.fillRect(a.px, a.py, c2.px - a.px, c2.py - a.py);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 0.9;
      ctx.strokeRect(a.px, a.py, c2.px - a.px, c2.py - a.py);

      if (b.label) {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.font = 'bold 7px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.label, (a.px + c2.px) * 0.5, (a.py + c2.py) * 0.5 + 2.5);
      }
    }

    // Lighthouses
    for (const lh of LIGHTHOUSES) {
      const lp = worldToPx(lh.x, lh.z);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(lp.px, lp.py, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // District captions
    ctx.textAlign = 'center';
    ctx.font = '700 10px sans-serif';
    for (const d of DISTRICTS) {
      const p = worldToPx(d.x, d.z);
      ctx.fillStyle = 'rgba(8, 14, 24, 0.78)';
      ctx.fillText(d.name, p.px + 1, p.py + 1);
      ctx.fillStyle = 'rgba(255, 244, 214, 0.92)';
      ctx.fillText(d.name, p.px, p.py);
    }

    // Route line to waypoint or mission
    const playerPx = worldToPx(playerX, playerZ);
    const missionBlip = blips.find((b) => b.kind === 'mission');
    const route = waypointX !== null && waypointZ !== null
      ? worldToPx(waypointX, waypointZ)
      : missionBlip
        ? worldToPx(missionBlip.x, missionBlip.z)
        : null;
    if (route) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(playerPx.px, playerPx.py);
      ctx.lineTo(route.px, route.py);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Vehicles, boats, police, collectibles, missions
    for (const b of blips) {
      const p = worldToPx(b.x, b.z);
      if (b.kind === 'vehicle') {
        ctx.fillStyle = 'rgba(226,232,240,0.82)';
        ctx.fillRect(p.px - 2.2, p.py - 2.2, 4.4, 4.4);
      } else if (b.kind === 'heli') {
        ctx.fillStyle = '#a78bfa';
        ctx.beginPath();
        ctx.moveTo(p.px, p.py - 6.2);
        ctx.lineTo(p.px + 5.6, p.py + 4.8);
        ctx.lineTo(p.px - 5.6, p.py + 4.8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (b.kind === 'boat') {
        ctx.fillStyle = b.color || '#22d3ee';
        ctx.beginPath();
        ctx.arc(p.px, p.py, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (b.kind === 'police') {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(p.px, p.py, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (b.kind === 'collectible') {
        ctx.fillStyle = '#f5b82e';
        ctx.beginPath();
        ctx.arc(p.px, p.py, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (b.kind === 'online') {
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(p.px, p.py, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (b.kind === 'mission') {
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(p.px, p.py, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Hotspots with labeled rings
    for (const hs of HOTSPOTS) {
      const p = worldToPx(hs.x, hs.z);
      ctx.fillStyle = hs.color;
      ctx.beginPath();
      ctx.arc(p.px, p.py, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Custom waypoint marker
    if (waypointX !== null && waypointZ !== null) {
      const wp = worldToPx(waypointX, waypointZ);
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(wp.px, wp.py, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(wp.px, wp.py, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player GPS Arrow
    ctx.save();
    ctx.translate(playerPx.px, playerPx.py);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(7.5, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-7.5, 8);
    ctx.closePath();
    ctx.fillStyle = '#fff8ef';
    ctx.fill();
    ctx.strokeStyle = '#0c1624';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }, [playerX, playerZ, playerYaw, blips, waypointX, waypointZ]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;
    const wx = WORLD_MIN_X + rx * spanX;
    const wz = WORLD_MIN_Z + ry * spanZ;
    onSetWaypoint(wx, wz);
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060c18]/86 p-3 sm:p-5 pointer-events-auto">
      <div className="w-full max-w-[1040px] max-h-[92vh] flex flex-col bg-[#0f1a2b] border border-white/20 rounded-md shadow-[0_24px_70px_rgba(0,0,0,0.65)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/15 bg-[#0b1320]">
          <div className="flex items-center gap-2.5">
            <Navigation className="w-5 h-5 text-[#38bdf8]" />
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider uppercase text-white">
              Suncoast Vice City Map
            </h2>
            <span className="hidden sm:inline text-xs text-white/60">
              Click anywhere to set a GPS waypoint
            </span>
          </div>
          <div className="flex items-center gap-2">
            {waypointX !== null && (
              <button
                type="button"
                onClick={onClearWaypoint}
                className="px-3 py-1.5 rounded-sm bg-[#1e293b] border border-white/20 text-xs font-display uppercase tracking-wider text-white/85 hover:text-white cursor-pointer"
              >
                Clear Pin
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Full Map"
              className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[#ff6b57] text-[#111827] font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
            >
              <X className="w-4 h-4" />
              Close [M]
            </button>
          </div>
        </div>

        {/* Body: Interactive Canvas + Quick Locations Sidebar */}
        <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 flex items-center justify-center p-2 sm:p-4 bg-[#0b1320] overflow-hidden">
            <canvas
              ref={canvasRef}
              width={mapW}
              height={mapH}
              onClick={handleCanvasClick}
              className="w-full h-auto max-h-[68vh] object-contain rounded-sm border border-white/20 cursor-crosshair"
            />
          </div>

          <aside className="w-full md:w-[252px] border-t md:border-t-0 md:border-l border-white/15 bg-[#0f1a2b] p-3 overflow-y-auto flex flex-col gap-2">
            <div className="text-[11px] font-display uppercase tracking-widest text-[#7dd3fc] mb-0.5">
              Locations & Fast Travel
            </div>
            {HOTSPOTS.map((hs) => (
              <div
                key={hs.id}
                className="flex items-center justify-between gap-2 p-2 rounded-sm bg-[#152236] border border-white/10"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: hs.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{hs.name}</div>
                    <div className="text-[10px] text-white/55 truncate">{hs.actionLabel}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onSetWaypoint(hs.x, hs.z)}
                    title="Set GPS Waypoint"
                    className="p-1.5 rounded-sm bg-[#1d2f48] border border-white/15 text-[#7dd3fc] hover:bg-[#254063] cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onFastTravel(hs.x, hs.z, hs.name)}
                    className="px-2 py-1 rounded-sm bg-[#3ed6b5] text-[#0c1624] text-[10px] font-display font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Go
                  </button>
                </div>
              </div>
            ))}

            <div className="mt-2 pt-2 border-t border-white/10 text-[11px] text-white/65 grid grid-cols-2 gap-1.5">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#fff8ef]" /> You</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#38bdf8]" /> Waypoint</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#22d3ee]" /> Watercraft</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm bg-[#a78bfa]" /> Helicopter</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#ef4444]" /> Gun Shop</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#f5b82e]" /> Briefcase ({COLLECTIBLES.length})</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#3b82f6]" /> Police</span>
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#facc15]" /> Helipad</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
