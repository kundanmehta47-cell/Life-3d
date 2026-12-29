import type { CSSProperties } from 'react';
import { Car, Crosshair, Gamepad2, LogIn, Map as MapIcon, Pause, Radio, Shield, Smartphone, Sparkles, Users, Volume2, VolumeX } from 'lucide-react';
import { HERO_MODES, type HudSnapshot, WEAPONS, type WeaponId } from '../game/types';
import { Minimap } from './Minimap';
import { TouchControls } from './TouchControls';

const LENS_DROPLETS: { x: number; y: number; r: number; streak?: number; slide?: boolean; delay?: number }[] = [
  { x: 14, y: 19, r: 10, slide: true, delay: 0.2 }, { x: 26, y: 11, r: 6 }, { x: 9, y: 42, r: 14, streak: 30, slide: true, delay: 1.1 },
  { x: 19, y: 63, r: 8 }, { x: 34, y: 28, r: 5 }, { x: 42, y: 14, r: 9, slide: true, delay: 2.0 },
  { x: 58, y: 18, r: 7 }, { x: 67, y: 10, r: 11, streak: 24, slide: true, delay: 0.6 }, { x: 76, y: 25, r: 6 },
  { x: 84, y: 16, r: 12 }, { x: 91, y: 38, r: 15, streak: 36, slide: true, delay: 1.6 }, { x: 82, y: 54, r: 9 },
  { x: 72, y: 44, r: 5 }, { x: 88, y: 71, r: 10, slide: true, delay: 0.9 }, { x: 64, y: 76, r: 7 },
  { x: 48, y: 82, r: 12, streak: 22 }, { x: 29, y: 79, r: 9, slide: true, delay: 2.4 }, { x: 12, y: 77, r: 11 },
  { x: 52, y: 29, r: 4 }, { x: 38, y: 52, r: 5 }, { x: 61, y: 58, r: 6 },
  { x: 21, y: 35, r: 7 }, { x: 79, y: 36, r: 4 }, { x: 94, y: 59, r: 8, slide: true, delay: 1.4 },
];

interface GameHudProps {
  hud: HudSnapshot;
  onTogglePhone: () => void;
  onToggleMap: () => void;
  onOpenGunShop: () => void;
  onToggleMute: () => void;
  onCycleRadio: () => void;
  onCycleHero: () => void;
  onHeroPower: () => void;
  playerName: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onToggleTouchControls: () => void;
  onPause: () => void;
  onSelectWeapon: (w: WeaponId) => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchSteer: (steer: number) => void;
  onTouchDriveInput: (state: { gas?: boolean; brake?: boolean; handbrake?: boolean; boost?: boolean }) => void;
  onTouchFlightInput: (state: { ascend?: boolean; descend?: boolean }) => void;
  onAction: (action: 'interact' | 'vehicle' | 'fire' | 'jump' | 'horn' | 'workout') => void;
}

export function GameHud({
  hud,
  onTogglePhone,
  onToggleMap,
  onOpenGunShop,
  onToggleMute,
  onCycleRadio,
  onCycleHero,
  onHeroPower,
  playerName,
  onSignIn,
  onSignOut,
  onToggleTouchControls,
  onPause,
  onSelectWeapon,
  onTouchMove,
  onTouchSteer,
  onTouchDriveInput,
  onTouchFlightInput,
  onAction,
}: GameHudProps) {
  const hpPct = Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100));
  const armorPct = Math.max(0, Math.min(100, (hud.armor / hud.maxArmor) * 100));
  const stamPct = Math.max(0, Math.min(100, (hud.stamina / hud.maxStamina) * 100));
  const heroSpec = HERO_MODES.find((m) => m.id === hud.heroMode) ?? HERO_MODES[0];
  const heroPowerStyle =
    hud.heroMode === 'spiderman'
      ? 'bg-[#dc2626] border-[#fecaca] text-white'
      : hud.heroMode === 'hulk'
        ? 'bg-[#16a34a] border-[#bbf7d0] text-[#052e16]'
        : 'bg-[#2563eb] border-[#fca5a5] text-white';
  const heroPowerText =
    hud.heroMode === 'spiderman'
      ? hud.webSwinging ? 'Swinging...' : 'Web Swing [Q]'
      : hud.heroMode === 'hulk'
        ? 'Hulk Smash [Q]'
        : hud.eyeLaserActive ? 'Laser Firing!' : 'Eye Laser [Q]';
  const hasInteract = Boolean(hud.interactPrompt?.startsWith('[E]'));
  const interactShortLabel = hasInteract && hud.interactPrompt
    ? hud.interactPrompt.replace(/^\[E\]\s*/i, '').slice(0, 14)
    : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Low-HP / Impact red edge vignette */}
      {(hud.damageFlash > 0.04 || hpPct < 28) && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 110px rgba(239, 68, 68, ${Math.min(
              0.72,
              hud.damageFlash * 0.75 + (hpPct < 28 ? 0.25 : 0),
            )})`,
          }}
        />
      )}

      {/* High-energy Crash Bump white/amber shock vignette */}
      {hud.impactFlash > 0.04 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: `inset 0 0 140px rgba(255, 224, 150, ${Math.min(0.65, hud.impactFlash * 0.7)})`,
            backgroundColor: `rgba(255, 245, 220, ${Math.min(0.16, hud.impactFlash * 0.18)})`,
          }}
        />
      )}

      {/* Ultra-realistic glistening lens water droplets with specular streaks & slow gravity slide (zero backdrop-filter) */}
      {hud.waterDroplets > 0.04 && (
        <div
          className="fixed inset-0 pointer-events-none overflow-hidden"
          style={{ opacity: Math.min(1, hud.waterDroplets) }}
          aria-hidden="true"
        >
          {LENS_DROPLETS.map((d, idx) => {
            const size = d.r * (0.88 + Math.min(0.45, hud.waterDroplets * 0.4));
            const height = d.streak ? size + d.streak * hud.waterDroplets : size * 1.08;
            return (
              <span
                key={idx}
                className={`absolute rounded-full ${d.slide ? 'droplet-slide' : ''}`}
                style={
                  {
                    left: `${d.x}%`,
                    top: `${d.y}%`,
                    width: `${size}px`,
                    height: `${height}px`,
                    '--drop-dur': `${3.6 + (idx % 4) * 0.85}s`,
                    '--drop-delay': `${d.delay ?? 0}s`,
                    background:
                      'radial-gradient(ellipse at 32% 24%, rgba(255,255,255,0.95) 0%, rgba(220,248,255,0.52) 18%, rgba(16,96,136,0.14) 56%, rgba(210,245,255,0.55) 86%, rgba(8,32,48,0.28) 100%)',
                    boxShadow:
                      'inset 0 -2px 3px rgba(235,252,255,0.72), inset 1px 1px 2px rgba(255,255,255,0.65), 0 3px 6px rgba(0,22,40,0.34)',
                  } as CSSProperties
                }
              >
                {d.streak && (
                  <span
                    className="absolute left-1/2 -translate-x-1/2 -top-7 w-[2px] h-7 rounded-full"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(215,246,255,0.38) 65%, rgba(255,255,255,0.62) 100%)',
                    }}
                  />
                )}
              </span>
            );
          })}
        </div>
      )}

      {/* TOP-LEFT: Cash, Wanted Stars, Active Mission (+ compact Minimap on touch/tablet) */}
      <div className="fixed top-3 sm:top-4 left-3 sm:left-4 flex flex-col items-start gap-1.5">
        <div className="font-display text-2xl sm:text-4xl font-bold tracking-wide text-[#5ce8a7] hud-num-stroke tabular-nums leading-none">
          ${hud.cash.toLocaleString()}
        </div>

        {/* 5 discrete SVG Wanted Stars */}
        <div className="flex items-center gap-1" aria-label={`Wanted level ${hud.wantedStars} out of 5`}>
          {[1, 2, 3, 4, 5].map((star) => {
            const lit = star <= hud.wantedStars;
            return (
              <svg
                key={star}
                viewBox="0 0 24 24"
                className="w-4 h-4 sm:w-5 sm:h-5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]"
              >
                <path
                  d="M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.3l-5.9 3.1 1.2-6.5L2.5 9.3l6.6-.9z"
                  fill={lit ? (hud.evading ? '#f5b82e' : '#ff5757') : 'rgba(15,23,42,0.48)'}
                  stroke={lit ? '#0f172a' : 'rgba(255,255,255,0.28)'}
                  strokeWidth="1.6"
                />
              </svg>
            );
          })}
          {hud.wantedStars > 0 && (
            <span className="ml-1.5 text-[11px] font-display uppercase tracking-wider text-white/95 hud-text-shadow tabular-nums">
              {hud.evading ? `Evading ${Math.round(hud.evasionProgress * 100)}%` : 'Pursuit'}
            </span>
          )}
        </div>

        {/* On touch/tablet devices, place Minimap & vital bars here so bottom-left stays free for thumbs */}
        {hud.isTouchDevice && (
          <div className="mt-1 flex flex-col gap-1">
            <Minimap
              playerX={hud.playerX}
              playerZ={hud.playerZ}
              playerYaw={hud.playerYaw}
              blips={hud.blips}
              wantedStars={hud.wantedStars}
              waypointX={hud.waypointX}
              waypointZ={hud.waypointZ}
              compact
              onOpenFullMap={onToggleMap}
            />
            <div className="grid grid-cols-3 gap-1 w-[132px]">
              <div className="h-1.5 bg-[#0f172a]/85 rounded-[1px] overflow-hidden" title="Health">
                <div className="h-full bg-[#ef4444] transition-transform duration-150 origin-left" style={{ width: `${hpPct}%` }} />
              </div>
              <div className="h-1.5 bg-[#0f172a]/85 rounded-[1px] overflow-hidden" title="Armor">
                <div className="h-full bg-[#38bdf8] transition-transform duration-150 origin-left" style={{ width: `${armorPct}%` }} />
              </div>
              <div className="h-1.5 bg-[#0f172a]/85 rounded-[1px] overflow-hidden" title="Stamina / Boost">
                <div className="h-full bg-[#f5b82e] transition-transform duration-150 origin-left" style={{ width: `${stamPct}%` }} />
              </div>
            </div>
          </div>
        )}

        {hud.activeMission && (
          <div className="mt-1 px-2.5 py-1 rounded-sm bg-[#0f172a]/80 border border-[#22d3ee]/45 text-xs text-white/95 max-w-[230px] sm:max-w-[260px]">
            <div className="font-display tracking-wider uppercase text-[11px] text-[#22d3ee] flex items-center justify-between gap-2">
              <span>{hud.activeMission.title}</span>
              {hud.activeMission.timeRemaining !== null && (
                <span className="tabular-nums text-[#f5b82e]">
                  {Math.max(0, Math.ceil(hud.activeMission.timeRemaining))}s
                </span>
              )}
            </div>
            <div className="text-white/90 text-[12px] truncate">{hud.activeMission.objective}</div>
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Hero Mode Switcher + Utility Icon Buttons + Time + Briefcase count */}
      <div className="fixed top-3 sm:top-4 right-3 sm:right-4 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            data-online-toggle="true"
            onClick={(e) => {
              e.currentTarget.blur();
              if (playerName) onSignOut();
              else onSignIn();
            }}
            aria-label={playerName ? `Online as ${playerName} (click to sign out)` : 'Sign in for online multiplayer'}
            title={playerName ? `Online (${(hud.onlineCount ?? 0) + 1} players) · Click to sign out` : 'Sign in with Google for Online Multiplayer & Cloud Save'}
            className={`h-10 sm:h-9 px-2.5 flex items-center gap-1.5 rounded-sm border font-display text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors whitespace-nowrap ${
              playerName
                ? 'bg-[#0f2922]/90 border-[#10b981] text-[#a7f3d0]'
                : 'bg-[#0f172a]/85 border-[#3ed6b5]/60 text-white hover:bg-[#172840]'
            }`}
          >
            {playerName ? (
              <>
                <Users className="w-3.5 h-3.5 shrink-0 text-[#10b981]" />
                <span>{(hud.onlineCount ?? 0) + 1}</span>
              </>
            ) : (
              <>
                <LogIn className="w-3.5 h-3.5 shrink-0 text-[#3ed6b5]" />
                <span className="hidden sm:inline">Online</span>
              </>
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-hero-cycle="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleHero();
            }}
            aria-label={`Switch Hero Mode (${heroSpec.name})`}
            title={`Hero: ${heroSpec.name} (Click to switch)`}
            className="h-10 sm:h-9 px-2.5 flex items-center gap-1.5 rounded-sm border font-display text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors whitespace-nowrap"
            style={{
              backgroundColor: 'rgba(15, 23, 42, 0.88)',
              borderColor: heroSpec.accent,
              color: '#f8fafc',
            }}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" style={{ color: heroSpec.accent }} />
            <span>{heroSpec.name}</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMap();
            }}
            aria-label="Open Full Map"
            title="Full Map [M]"
            className={`w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-sm border cursor-pointer transition-colors ${
              hud.mapOpen
                ? 'bg-[#38bdf8] border-[#e0f2fe] text-[#0c1624]'
                : 'bg-[#0f172a]/75 border-white/20 text-white/85 hover:text-white'
            }`}
          >
            <MapIcon className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenGunShop();
            }}
            aria-label="Open Gun Shop"
            title="Vice Armory Gun Shop"
            className={`w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-sm border cursor-pointer transition-colors ${
              hud.gunShopOpen
                ? 'bg-[#ef4444] border-[#fecaca] text-white'
                : 'bg-[#0f172a]/75 border-[#ef4444]/50 text-[#fca5a5] hover:text-white'
            }`}
          >
            <Crosshair className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTouchControls();
            }}
            aria-label={hud.isTouchDevice ? 'Hide Touch Controls' : 'Show Touch Controls'}
            title={hud.isTouchDevice ? 'Hide Touch Controls' : 'Show Touch Controls'}
            className={`w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-sm border cursor-pointer transition-colors ${
              hud.isTouchDevice
                ? 'bg-[#173642]/90 border-[#3ed6b5] text-[#3ed6b5]'
                : 'bg-[#0f172a]/75 border-white/20 text-white/85 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onCycleRadio();
            }}
            aria-label="Cycle Radio Station"
            title={`Radio: ${hud.radioStation}`}
            className={`w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-sm border cursor-pointer transition-colors ${
              hud.radioStation !== 'off'
                ? 'bg-[#173642]/90 border-[#3ed6b5] text-[#3ed6b5]'
                : 'bg-[#0f172a]/75 border-white/20 text-white/85 hover:text-white'
            }`}
          >
            <Radio className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePhone();
            }}
            aria-label="Toggle Phone"
            title="Phone [Tab]"
            className={`w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-sm border cursor-pointer transition-colors ${
              hud.phoneOpen
                ? 'bg-[#ff6b57] border-[#ffd8d1] text-[#111827]'
                : 'bg-[#0f172a]/75 border-white/20 text-white/85 hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
            className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-sm bg-[#0f172a]/75 border border-white/20 text-white/85 hover:text-white cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause Game"
            className="w-10 h-10 sm:w-9 sm:h-9 flex items-center justify-center rounded-sm bg-[#0f172a]/75 border border-white/20 text-white/85 hover:text-white cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs font-display tracking-wider text-white/90 hud-text-shadow tabular-nums">
          {hud.isSuperFlying && !hud.inVehicle && (
            <>
              <span className="text-[#60a5fa] font-bold">ALT {hud.altitudeMeters}m</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{hud.timeOfDayLabel}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#f5b82e]">
            {hud.collectiblesFound}/{hud.collectiblesTotal}
          </span>
        </div>

        {/* On touch/tablet mode, render Speedometer right below clock so it never collides with Gas/Brake pedals */}
        {hud.isTouchDevice && hud.inVehicle && (
          <div className="mt-1 flex flex-col items-end">
            <div className="flex items-baseline gap-1.5">
              <span
                className={`font-display text-4xl sm:text-5xl font-bold leading-none hud-num-stroke tabular-nums ${
                  hud.isBoosting ? 'text-[#f5b82e]' : 'text-[#fff8ef]'
                }`}
              >
                {hud.speedMph}
              </span>
              <span className="font-display text-[11px] tracking-widest uppercase text-white/85 hud-text-shadow">
                MPH
              </span>
            </div>
            <span className="text-[11px] font-display uppercase tracking-widest text-[#3ed6b5] hud-text-shadow">
              {hud.vehicleName}
            </span>
            {hud.isFlying && (
              <span className="text-[11px] font-display uppercase tracking-widest text-[#a78bfa] hud-text-shadow tabular-nums">
                ALT {hud.altitudeMeters}m
              </span>
            )}
          </div>
        )}
      </div>

      {/* Transient Event Toast (Top-center on tablet/desktop; below top strip on narrow phones) */}
      {hud.toast && (
        <div
          key={hud.toast.id}
          className={`fixed ${
            hud.isTouchDevice ? 'top-[170px] sm:top-[66px]' : 'top-[66px]'
          } left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-sm text-xs sm:text-sm font-medium hud-text-shadow whitespace-nowrap max-w-[82vw] truncate ${
            hud.toast.tone === 'cash'
              ? 'bg-[#0e2a22]/88 border border-[#3ed6b5]/60 text-[#9fffe0]'
              : hud.toast.tone === 'warn'
                ? 'bg-[#36161b]/90 border border-[#ff5757]/60 text-[#ffc9c9]'
                : hud.toast.tone === 'mission'
                  ? 'bg-[#10293a]/90 border border-[#22d3ee]/60 text-[#b8f4ff]'
                  : 'bg-[#0f172a]/82 border border-white/20 text-white'
          }`}
        >
          {hud.toast.text}
        </div>
      )}

      {/* DESKTOP BOTTOM-LEFT: Upgraded clickable Minimap + HP/Armor/Stamina Bars */}
      {!hud.isTouchDevice && (
        <div className="fixed bottom-4 left-4 flex flex-col gap-1.5">
          <Minimap
            playerX={hud.playerX}
            playerZ={hud.playerZ}
            playerYaw={hud.playerYaw}
            blips={hud.blips}
            wantedStars={hud.wantedStars}
            waypointX={hud.waypointX}
            waypointZ={hud.waypointZ}
            onOpenFullMap={onToggleMap}
          />
          <div className="grid grid-cols-3 gap-1 w-[172px]">
            <div className="h-2 bg-[#0f172a]/85 rounded-[1px] overflow-hidden" title="Health">
              <div className="h-full bg-[#ef4444] transition-transform duration-150 origin-left" style={{ width: `${hpPct}%` }} />
            </div>
            <div className="h-2 bg-[#0f172a]/85 rounded-[1px] overflow-hidden" title="Armor">
              <div className="h-full bg-[#38bdf8] transition-transform duration-150 origin-left" style={{ width: `${armorPct}%` }} />
            </div>
            <div className="h-2 bg-[#0f172a]/85 rounded-[1px] overflow-hidden" title="Stamina / Boost">
              <div className="h-full bg-[#f5b82e] transition-transform duration-150 origin-left" style={{ width: `${stamPct}%` }} />
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM-CENTER (Desktop): Simple Drive Car button + Weapon Loadout + Interact Prompt */}
      {!hud.isTouchDevice ? (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
          {hud.interactPrompt && (
            <div className="px-3.5 py-1.5 rounded-sm bg-[#0f172a]/88 border border-[#f5b82e]/70 text-xs sm:text-sm font-semibold tracking-wide text-[#fff7e6] whitespace-nowrap">
              {hud.interactPrompt}
            </div>
          )}

          <div className="flex items-center gap-1.5 pointer-events-auto">
            {!hud.inVehicle &&
              (['fists', 'pistol', 'smg', 'shotgun', 'rifle'] as WeaponId[])
                .filter((wid) => hud.ownedWeapons.includes(wid))
                .map((wid) => {
                  const spec = WEAPONS[wid];
                  const active = hud.weapon === wid;
                  return (
                    <button
                      key={wid}
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectWeapon(wid);
                      }}
                      className={`px-2.5 py-1.5 rounded-sm border text-[11px] font-display tracking-wider uppercase cursor-pointer whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-[#ff6b57] border-[#ffd8d1] text-[#111827] font-bold'
                          : 'bg-[#0f172a]/76 border-white/20 text-white/85 hover:text-white'
                      }`}
                    >
                      [{spec.key}] {spec.name}
                      {spec.ammoMax > 0 && active ? ` · ${hud.reloading ? 'RLD' : hud.ammo}` : ''}
                    </button>
                  );
                })}

            {hud.heroMode !== 'classic' && !hud.inVehicle && (
              <button
                type="button"
                tabIndex={-1}
                data-hero-power="true"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onHeroPower();
                }}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm border-2 font-display font-bold text-xs tracking-wider uppercase cursor-pointer whitespace-nowrap transition-transform active:scale-95 ${heroPowerStyle}`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {heroPowerText}
              </button>
            )}

            {(hud.isFlying || (hud.heroMode === 'superman' && !hud.inVehicle)) && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  onPointerDown={() => onTouchFlightInput({ ascend: true })}
                  onPointerUp={() => onTouchFlightInput({ ascend: false })}
                  onPointerCancel={() => onTouchFlightInput({ ascend: false })}
                  onPointerLeave={() => onTouchFlightInput({ ascend: false })}
                  className="px-3 py-1.5 rounded-sm border border-[#c4b5fd] bg-[#5b21b6]/90 text-white font-display font-bold text-xs uppercase tracking-wider cursor-pointer active:scale-95"
                >
                  {hud.isFlying ? 'Up [Space]' : 'Fly Up [Space]'}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onPointerDown={() => onTouchFlightInput({ descend: true })}
                  onPointerUp={() => onTouchFlightInput({ descend: false })}
                  onPointerCancel={() => onTouchFlightInput({ descend: false })}
                  onPointerLeave={() => onTouchFlightInput({ descend: false })}
                  className="px-3 py-1.5 rounded-sm border border-white/30 bg-[#1e293b]/90 text-white font-display font-bold text-xs uppercase tracking-wider cursor-pointer active:scale-95"
                >
                  Down [C]
                </button>
              </>
            )}

            {/* Always-accessible simple 1-click Drive Car / Exit button */}
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onAction('vehicle');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm border font-display font-bold text-xs tracking-wider uppercase cursor-pointer whitespace-nowrap transition-transform active:scale-95 ${
                hud.inVehicle
                  ? 'bg-[#ff6b57] border-[#ffd8d1] text-[#111827]'
                  : 'bg-[#f5b82e] border-[#fff3bf] text-[#111827]'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              {hud.isFlying ? 'Exit Heli' : hud.inVehicle ? 'Exit Car' : 'Drive Car'}
            </button>
            {!hud.inVehicle && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onAction('workout');
                }}
                className="px-2.5 py-1.5 rounded-sm border border-white/25 bg-[#0f172a]/85 text-[#f8fafc] font-display font-bold text-xs tracking-wider uppercase cursor-pointer whitespace-nowrap hover:bg-[#1e293b] active:scale-95"
              >
                Flex [B]
              </button>
            )}
          </div>
        </div>
      ) : (
        hud.interactPrompt && (
          <div className="fixed top-20 sm:top-16 left-1/2 -translate-x-1/2 px-3 py-1 rounded-sm bg-[#0f172a]/88 border border-[#f5b82e]/70 text-xs font-semibold tracking-wide text-[#fff7e6] whitespace-nowrap max-w-[76vw] truncate">
            {hud.interactPrompt}
          </div>
        )
      )}

      {/* DESKTOP BOTTOM-RIGHT: Speedometer while driving */}
      {!hud.isTouchDevice && hud.inVehicle && (
        <div className="fixed bottom-4 right-4 flex flex-col items-end">
          <div className="flex items-baseline gap-1.5">
            <span
              className={`font-display text-5xl font-bold leading-none hud-num-stroke tabular-nums ${
                hud.isBoosting ? 'text-[#f5b82e]' : 'text-[#fff8ef]'
              }`}
            >
              {hud.speedMph}
            </span>
            <span className="font-display text-xs tracking-widest uppercase text-white/80 hud-text-shadow">
              MPH
            </span>
          </div>
          <span className="text-[11px] font-display uppercase tracking-widest text-[#3ed6b5] hud-text-shadow">
            {hud.vehicleName}
          </span>
          {hud.isFlying && (
            <span className="text-xs font-display uppercase tracking-widest text-[#c4b5fd] hud-text-shadow tabular-nums">
              ALT {hud.altitudeMeters}m
            </span>
          )}
        </div>
      )}

      {/* Multi-touch Analog Joystick & Driving Pedal Rig (Tablet & Mobile) */}
      {hud.isTouchDevice && (
        <TouchControls
          inVehicle={hud.inVehicle}
          isFlying={hud.isFlying}
          heroMode={hud.heroMode}
          isSuperFlying={hud.isSuperFlying}
          hasInteract={hasInteract}
          interactLabel={interactShortLabel}
          weapon={hud.weapon}
          ownedWeapons={hud.ownedWeapons}
          ammo={hud.ammo}
          ammoMax={hud.ammoMax}
          reloading={hud.reloading}
          onJoystickMove={onTouchMove}
          onDriveInput={onTouchDriveInput}
          onFlightInput={onTouchFlightInput}
          onSteer={onTouchSteer}
          onHeroPower={onHeroPower}
          onAction={onAction}
          onSelectWeapon={onSelectWeapon}
        />
      )}
    </div>
  );
}
