import { useCallback, useEffect, useRef, useState } from 'react';
import { type HeroMode, WEAPONS, type WeaponId } from '../game/types';

interface TouchControlsProps {
  inVehicle: boolean;
  isFlying?: boolean;
  heroMode?: HeroMode;
  isSuperFlying?: boolean;
  hasInteract: boolean;
  interactLabel: string | null;
  weapon: WeaponId;
  ownedWeapons: WeaponId[];
  ammo: number;
  ammoMax: number;
  reloading: boolean;
  onJoystickMove: (x: number, y: number) => void;
  onDriveInput: (state: { gas?: boolean; brake?: boolean; handbrake?: boolean; boost?: boolean }) => void;
  onFlightInput?: (state: { ascend?: boolean; descend?: boolean }) => void;
  onSteer: (steer: number) => void;
  onHeroPower?: () => void;
  onAction: (action: 'interact' | 'vehicle' | 'fire' | 'jump' | 'horn') => void;
  onSelectWeapon: (w: WeaponId) => void;
}

export function TouchControls({
  inVehicle,
  isFlying = false,
  heroMode = 'classic',
  isSuperFlying: _isSuperFlying = false,
  hasInteract,
  interactLabel,
  weapon,
  ownedWeapons,
  ammo,
  ammoMax,
  reloading,
  onJoystickMove,
  onDriveInput,
  onFlightInput,
  onSteer,
  onHeroPower,
  onAction,
  onSelectWeapon,
}: TouchControlsProps) {
  // On-foot analog joystick state
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0, active: false });

  // Driving steering slider state
  const steerBaseRef = useRef<HTMLDivElement | null>(null);
  const steerPointerId = useRef<number | null>(null);
  const [steerVal, setSteerVal] = useState({ v: 0, active: false });

  // Active pedal visual highlights
  const [gasHeld, setGasHeld] = useState(false);
  const [brakeHeld, setBrakeHeld] = useState(false);
  const [driftHeld, setDriftHeld] = useState(false);
  const [boostHeld, setBoostHeld] = useState(false);

  // Reset all held touch controls when switching vehicle mode or losing window focus
  useEffect(() => {
    const resetAll = () => {
      joyPointerId.current = null;
      steerPointerId.current = null;
      setJoyKnob({ x: 0, y: 0, active: false });
      setSteerVal({ v: 0, active: false });
      setGasHeld(false);
      setBrakeHeld(false);
      setDriftHeld(false);
      setBoostHeld(false);
      onJoystickMove(0, 0);
      onSteer(0);
      onDriveInput({ gas: false, brake: false, handbrake: false, boost: false });
      onFlightInput?.({ ascend: false, descend: false });
    };
    resetAll();
    window.addEventListener('blur', resetAll);
    return () => {
      window.removeEventListener('blur', resetAll);
      resetAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inVehicle]);

  const updateJoystick = useCallback(
    (clientX: number, clientY: number) => {
      const el = joyBaseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const maxR = rect.width * 0.36;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(dist, maxR);
      const ang = Math.atan2(dy, dx);
      const px = Math.cos(ang) * clamped;
      const py = Math.sin(ang) * clamped;
      const nx = px / maxR;
      const ny = py / maxR;
      // Subtle deadzone for crisp idle stability
      const dead = Math.hypot(nx, ny) < 0.08 ? 0 : 1;
      setJoyKnob({ x: px, y: py, active: true });
      onJoystickMove(nx * dead, ny * dead);
    },
    [onJoystickMove],
  );

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== null) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setJoyKnob({ x: 0, y: 0, active: false });
    onJoystickMove(0, 0);
  };

  const updateSteer = useCallback(
    (clientX: number) => {
      const el = steerBaseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const half = rect.width * 0.38;
      const raw = (clientX - cx) / Math.max(1, half);
      const clamped = Math.max(-1, Math.min(1, raw));
      const v = Math.abs(clamped) < 0.06 ? 0 : clamped;
      setSteerVal({ v, active: true });
      onSteer(v);
    },
    [onSteer],
  );

  const handleSteerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerId.current !== null) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    steerPointerId.current = e.pointerId;
    updateSteer(e.clientX);
  };

  const handleSteerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateSteer(e.clientX);
  };

  const handleSteerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (steerPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    steerPointerId.current = null;
    setSteerVal({ v: 0, active: false });
    onSteer(0);
  };

  const isNearCar = Boolean(interactLabel?.includes('Drive'));

  if (inVehicle) {
    return (
      <>
        {/* LEFT THUMB: Wide ergonomic steering wheel slider */}
        <div
          className="fixed bottom-5 left-3 sm:bottom-8 sm:left-7 z-20 flex flex-col items-start gap-2 pointer-events-auto"
          style={{ touchAction: 'none' }}
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAction('horn');
              }}
              aria-label="Car Horn"
              className="min-h-[44px] px-3.5 rounded-md bg-[#111a2b]/82 border border-white/25 text-white/90 font-display text-xs tracking-wider uppercase active:bg-[#23324f]"
            >
              Horn
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAction('vehicle');
              }}
              aria-label="Exit Vehicle"
              className="min-h-[44px] px-3.5 rounded-md bg-[#ff6b57]/92 border border-[#ffd8d1]/70 text-[#111827] font-display font-bold text-xs tracking-wider uppercase active:scale-95"
            >
              {isFlying ? 'Exit Heli' : 'Exit Car'}
            </button>
          </div>

          <div
            ref={steerBaseRef}
            onPointerDown={handleSteerDown}
            onPointerMove={handleSteerMove}
            onPointerUp={handleSteerUp}
            onPointerCancel={handleSteerUp}
            aria-label="Steering Slider"
            role="slider"
            aria-valuemin={-100}
            aria-valuemax={100}
            aria-valuenow={Math.round(steerVal.v * 100)}
            className={`relative w-[164px] sm:w-[236px] h-[68px] sm:h-[84px] rounded-full border-2 flex items-center justify-between px-3 sm:px-4 transition-colors select-none ${
              steerVal.active
                ? 'bg-[#0e1726]/86 border-[#3ed6b5]'
                : 'bg-[#0e1726]/68 border-white/30'
            }`}
          >
            <span className="text-white/55 text-lg sm:text-xl font-bold pointer-events-none">◀</span>
            <span className="text-[10px] sm:text-[11px] font-display tracking-[0.2em] uppercase text-white/50 pointer-events-none">
              Steer
            </span>
            <span className="text-white/55 text-lg sm:text-xl font-bold pointer-events-none">▶</span>

            {/* Tactile steering thumb wheel puck (percentage-scaled for both phone & tablet widths) */}
            <div
              className="absolute top-1/2 w-[50px] h-[50px] sm:w-[64px] sm:h-[64px] rounded-full border-2 border-[#fff4e6]/85 bg-[#1b2b44] shadow-[0_6px_18px_rgba(0,0,0,0.55)] flex items-center justify-center pointer-events-none"
              style={{
                left: `${50 + steerVal.v * 33}%`,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border-2 border-[#3ed6b5]/90" />
            </div>
          </div>
        </div>

        {/* RIGHT THUMB: Automotive Gas / Brake / Drift / Boost Pedals */}
        <div
          className="fixed bottom-5 right-3 sm:bottom-8 sm:right-7 z-20 flex flex-col items-end gap-2 pointer-events-auto"
          style={{ touchAction: 'none' }}
        >
          {isFlying && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onFlightInput?.({ descend: true });
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onFlightInput?.({ descend: false });
                }}
                onPointerCancel={() => onFlightInput?.({ descend: false })}
                onPointerLeave={() => onFlightInput?.({ descend: false })}
                aria-label="Descend Helicopter"
                className="min-h-[46px] px-4 rounded-md border bg-[#1e293b]/88 border-white/30 text-white font-display font-bold text-xs tracking-wider uppercase active:scale-95"
              >
                Down
              </button>
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onFlightInput?.({ ascend: true });
                }}
                onPointerUp={(e) => {
                  e.stopPropagation();
                  onFlightInput?.({ ascend: false });
                }}
                onPointerCancel={() => onFlightInput?.({ ascend: false })}
                onPointerLeave={() => onFlightInput?.({ ascend: false })}
                aria-label="Ascend Helicopter"
                className="min-h-[46px] px-4 rounded-md border bg-[#5b21b6]/90 border-[#c4b5fd] text-white font-display font-bold text-xs tracking-wider uppercase active:scale-95"
              >
                Up
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setDriftHeld(true);
                onDriveInput({ handbrake: true });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setDriftHeld(false);
                onDriveInput({ handbrake: false });
              }}
              onPointerCancel={() => {
                setDriftHeld(false);
                onDriveInput({ handbrake: false });
              }}
              onPointerLeave={() => {
                setDriftHeld(false);
                onDriveInput({ handbrake: false });
              }}
              aria-label="Handbrake Drift"
              className={`min-h-[46px] px-4 rounded-md border font-display font-bold text-xs tracking-wider uppercase transition-transform active:scale-95 ${
                driftHeld
                  ? 'bg-[#f5b82e] border-[#fff0b3] text-[#111827]'
                  : 'bg-[#111a2b]/82 border-white/25 text-white/90'
              }`}
            >
              Drift
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setBoostHeld(true);
                onDriveInput({ boost: true });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setBoostHeld(false);
                onDriveInput({ boost: false });
              }}
              onPointerCancel={() => {
                setBoostHeld(false);
                onDriveInput({ boost: false });
              }}
              onPointerLeave={() => {
                setBoostHeld(false);
                onDriveInput({ boost: false });
              }}
              aria-label="Nitro Boost"
              className={`min-h-[46px] px-4 rounded-md border font-display font-bold text-xs tracking-wider uppercase transition-transform active:scale-95 ${
                boostHeld
                  ? 'bg-[#ff6b57] border-[#ffd8d1] text-[#111827]'
                  : 'bg-[#111a2b]/82 border-[#ff6b57]/55 text-[#ff9f8f]'
              }`}
            >
              Nitro
            </button>
          </div>

          <div className="flex items-end gap-3">
            {/* Brake / Reverse Pedal */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setBrakeHeld(true);
                onDriveInput({ brake: true });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setBrakeHeld(false);
                onDriveInput({ brake: false });
              }}
              onPointerCancel={() => {
                setBrakeHeld(false);
                onDriveInput({ brake: false });
              }}
              onPointerLeave={() => {
                setBrakeHeld(false);
                onDriveInput({ brake: false });
              }}
              aria-label="Brake and Reverse Pedal"
              className={`w-[58px] sm:w-[76px] h-[72px] sm:h-[88px] rounded-lg border-2 flex flex-col items-center justify-center gap-1 font-display font-bold text-[11px] sm:text-xs tracking-wider uppercase select-none transition-transform ${
                brakeHeld
                  ? 'bg-[#dc2626] border-[#fecaca] text-white scale-95'
                  : 'bg-[#141d2e]/84 border-[#ef4444]/65 text-[#fca5a5]'
              }`}
            >
              <span className="w-8 h-1 rounded-full bg-current opacity-60" />
              <span>Brake</span>
              <span className="w-8 h-1 rounded-full bg-current opacity-60" />
            </button>

            {/* Gas Accelerator Pedal */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                setGasHeld(true);
                onDriveInput({ gas: true });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                setGasHeld(false);
                onDriveInput({ gas: false });
              }}
              onPointerCancel={() => {
                setGasHeld(false);
                onDriveInput({ gas: false });
              }}
              onPointerLeave={() => {
                setGasHeld(false);
                onDriveInput({ gas: false });
              }}
              aria-label="Gas Accelerator Pedal"
              className={`w-[68px] sm:w-[86px] h-[104px] sm:h-[126px] rounded-lg border-2 flex flex-col items-center justify-center gap-1.5 font-display font-bold text-xs sm:text-sm tracking-wider uppercase select-none transition-transform ${
                gasHeld
                  ? 'bg-[#16a34a] border-[#bbf7d0] text-white scale-95'
                  : 'bg-[#102420]/88 border-[#3ed6b5]/75 text-[#86efac]'
              }`}
            >
              <span className="w-9 h-1 rounded-full bg-current opacity-65" />
              <span className="w-9 h-1 rounded-full bg-current opacity-65" />
              <span>Gas</span>
              <span className="w-9 h-1 rounded-full bg-current opacity-65" />
            </button>
          </div>
        </div>
      </>
    );
  }

  // ON-FOOT LAYOUT
  const stickMag = Math.hypot(joyKnob.x, joyKnob.y);
  const autoSprint = stickMag > 34;

  return (
    <>
      {/* LEFT THUMB: Smooth 360° Analog Joystick */}
      <div
        className="fixed bottom-6 left-5 sm:bottom-8 sm:left-7 z-20 pointer-events-auto"
        style={{ touchAction: 'none' }}
      >
        <div
          ref={joyBaseRef}
          onPointerDown={handleJoyDown}
          onPointerMove={handleJoyMove}
          onPointerUp={handleJoyUp}
          onPointerCancel={handleJoyUp}
          aria-label="Movement Joystick"
          role="application"
          className={`relative w-[124px] h-[124px] sm:w-[144px] sm:h-[144px] rounded-full border-2 flex items-center justify-center transition-colors select-none ${
            autoSprint
              ? 'bg-[#0e1726]/82 border-[#f5b82e]'
              : joyKnob.active
                ? 'bg-[#0e1726]/80 border-[#3ed6b5]'
                : 'bg-[#0e1726]/62 border-white/30'
          }`}
        >
          {/* Directional subtle ticks */}
          <span className="absolute top-2.5 text-[10px] text-white/45 pointer-events-none">▲</span>
          <span className="absolute bottom-2.5 text-[10px] text-white/45 pointer-events-none">▼</span>
          <span className="absolute left-3 text-[10px] text-white/45 pointer-events-none">◀</span>
          <span className="absolute right-3 text-[10px] text-white/45 pointer-events-none">▶</span>

          {/* Inner ring guide */}
          <div className="w-[62px] h-[62px] sm:w-[70px] sm:h-[70px] rounded-full border border-white/15 pointer-events-none" />

          {/* Smooth analog thumb puck */}
          <div
            className={`absolute w-[52px] h-[52px] sm:w-[58px] sm:h-[58px] rounded-full border-2 shadow-[0_6px_18px_rgba(0,0,0,0.55)] pointer-events-none ${
              autoSprint
                ? 'bg-[#f5b82e] border-[#fff5cc]'
                : joyKnob.active
                  ? 'bg-[#3ed6b5] border-[#e6fff8]'
                  : 'bg-[#1c2b45] border-white/75'
            }`}
            style={{
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
            }}
          />
        </div>
        {autoSprint && (
          <div className="text-center text-[10px] font-display tracking-widest uppercase text-[#f5b82e] hud-text-shadow mt-1 pointer-events-none">
            Sprint
          </div>
        )}
      </div>

      {/* RIGHT THUMB: Weapon quick-toggle + Action buttons */}
      <div
        className="fixed bottom-6 right-5 sm:bottom-8 sm:right-7 z-20 flex flex-col items-end gap-2.5 pointer-events-auto"
        style={{ touchAction: 'none' }}
      >
        {/* Compact weapon pills */}
        <div className="flex items-center flex-wrap justify-end gap-1 max-w-[230px]">
          {(['fists', 'pistol', 'smg', 'shotgun', 'rifle'] as WeaponId[])
            .filter((wid) => ownedWeapons.includes(wid))
            .map((wid) => {
              const spec = WEAPONS[wid];
              const active = weapon === wid;
              const shortLabel =
                spec.id === 'fists'
                  ? 'Fist'
                  : spec.id === 'pistol'
                    ? '9mm'
                    : spec.id === 'smg'
                      ? 'SMG'
                      : spec.id === 'shotgun'
                        ? 'Shot'
                        : 'Rifle';
              return (
                <button
                  key={wid}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onSelectWeapon(wid);
                  }}
                  className={`min-h-[34px] px-2 rounded-md border text-[10px] font-display uppercase tracking-wider tabular-nums ${
                    active
                      ? 'bg-[#ff6b57] border-[#ffd8d1] text-[#111827] font-bold'
                      : 'bg-[#0f172a]/76 border-white/25 text-white/85'
                  }`}
                >
                  {shortLabel}
                  {active && ammoMax > 0 ? ` ${reloading ? '·' : ammo}` : ''}
                </button>
              );
            })}
        </div>

        {/* Superman Flight Controls when on foot */}
        {heroMode === 'superman' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onFlightInput?.({ descend: true });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onFlightInput?.({ descend: false });
              }}
              onPointerCancel={() => onFlightInput?.({ descend: false })}
              onPointerLeave={() => onFlightInput?.({ descend: false })}
              aria-label="Fly Down"
              className="min-h-[42px] px-3.5 rounded-lg border border-white/30 bg-[#1e293b]/88 text-white font-display font-bold text-xs tracking-wider uppercase active:scale-95"
            >
              Down
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onFlightInput?.({ ascend: true });
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                onFlightInput?.({ ascend: false });
              }}
              onPointerCancel={() => onFlightInput?.({ ascend: false })}
              onPointerLeave={() => onFlightInput?.({ ascend: false })}
              aria-label="Fly Up"
              className="min-h-[42px] px-3.5 rounded-lg border border-[#93c5fd] bg-[#1d4ed8]/90 text-white font-display font-bold text-xs tracking-wider uppercase active:scale-95"
            >
              Up
            </button>
          </div>
        )}

        {/* Always-visible one-tap Drive Car button + Hero Power button + optional Hotspot Interact button */}
        <div className="flex items-center gap-2">
          {heroMode !== 'classic' && onHeroPower && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onHeroPower();
              }}
              aria-label="Hero Power"
              className={`min-h-[46px] px-3.5 rounded-lg border-2 font-display font-bold text-xs tracking-wider uppercase shadow-[0_6px_18px_rgba(0,0,0,0.45)] active:scale-95 ${
                heroMode === 'spiderman'
                  ? 'bg-[#dc2626] border-[#fecaca] text-white'
                  : heroMode === 'hulk'
                    ? 'bg-[#16a34a] border-[#bbf7d0] text-[#052e16]'
                    : 'bg-[#2563eb] border-[#fca5a5] text-white'
              }`}
            >
              {heroMode === 'spiderman' ? 'Web' : heroMode === 'hulk' ? 'Smash' : 'Laser'}
            </button>
          )}
          {hasInteract && !isNearCar && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onAction('interact');
              }}
              className="min-h-[44px] px-3.5 rounded-lg bg-[#3ed6b5] border-2 border-[#d1fae5] text-[#0c1624] font-display font-bold text-xs tracking-wider uppercase shadow-[0_6px_18px_rgba(0,0,0,0.45)] active:scale-95"
            >
              Use
            </button>
          )}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onAction('vehicle');
            }}
            aria-label="Drive Car"
            className="min-h-[46px] px-4 rounded-lg bg-[#f5b82e] border-2 border-[#fff3bf] text-[#111827] font-display font-bold text-xs sm:text-sm tracking-wider uppercase shadow-[0_6px_18px_rgba(0,0,0,0.45)] active:scale-95"
          >
            Drive Car
          </button>
        </div>

        {/* Primary Action & Jump Thumb Row */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onAction('jump');
            }}
            aria-label="Jump"
            className="w-[58px] h-[58px] sm:w-[64px] sm:h-[64px] rounded-full bg-[#131d30]/82 border-2 border-white/35 text-white font-display font-bold text-xs tracking-wider uppercase active:bg-[#243658] active:scale-95"
          >
            Jump
          </button>
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onAction('fire');
            }}
            aria-label="Attack or Action"
            className="w-[70px] h-[70px] sm:w-[78px] sm:h-[78px] rounded-full bg-[#ff6b57]/92 border-2 border-[#ffe1d8] text-[#111827] font-display font-bold text-sm tracking-wider uppercase shadow-[0_8px_22px_rgba(0,0,0,0.45)] active:scale-95"
          >
            {weapon === 'fists' ? 'Punch' : 'Fire'}
          </button>
        </div>
      </div>
    </>
  );
}
