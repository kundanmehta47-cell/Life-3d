import { LogIn, LogOut, Users } from 'lucide-react';
import { HERO_MODES, type HeroMode, type PoliceMode } from '../game/types';

interface TitleScreenProps {
  bestCash: number;
  collectiblesFound: number;
  collectiblesTotal: number;
  heroMode: HeroMode;
  policeMode: PoliceMode;
  playerName: string | null;
  authBusy: boolean;
  onSelectHero: (mode: HeroMode) => void;
  onSelectPoliceMode: (mode: PoliceMode) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onStart: () => void;
}

export function TitleScreen({
  bestCash,
  collectiblesFound,
  collectiblesTotal,
  heroMode,
  policeMode,
  playerName,
  authBusy,
  onSelectHero,
  onSelectPoliceMode,
  onSignIn,
  onSignOut,
  onStart,
}: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between pointer-events-none px-6 py-8 sm:py-10">
      {/* Subtle vertical contrast scrim over sky & bottom edge (zero backdrop-filter) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,24,42,0.54) 0%, rgba(14,24,42,0.06) 40%, rgba(14,24,42,0.12) 64%, rgba(14,24,42,0.78) 100%)',
        }}
      />

      {/* Top-right Google Sign-In / Online Status button */}
      <div className="fixed top-4 right-4 z-30 flex items-center gap-2 pointer-events-auto">
        {playerName ? (
          <>
            <div className="h-9 px-3 flex items-center gap-2 rounded-sm bg-[#0f172a]/90 border border-[#10b981]/80 text-xs font-display tracking-wider uppercase text-white">
              <Users className="w-3.5 h-3.5 text-[#10b981]" />
              <span className="max-w-[140px] truncate">{playerName}</span>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="h-9 px-3 flex items-center gap-1.5 rounded-sm bg-[#0f172a]/85 border border-white/25 hover:border-white/50 text-xs font-display tracking-wider uppercase text-white/90 cursor-pointer disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            data-signin="true"
            onClick={onSignIn}
            disabled={authBusy}
            className="h-9 px-3.5 flex items-center gap-2 rounded-sm bg-[#0f172a]/90 border border-[#3ed6b5]/80 hover:bg-[#16253c] text-xs font-display font-bold tracking-wider uppercase text-white shadow-[0_6px_18px_rgba(0,0,0,0.45)] cursor-pointer disabled:opacity-60"
          >
            <LogIn className="w-3.5 h-3.5 text-[#3ed6b5]" />
            <span>{authBusy ? 'Signing In...' : 'Sign In for Online'}</span>
          </button>
        )}
      </div>

      {/* Upper calm sky region: bespoke inline SVG emblem lockup */}
      <div className="relative z-10 flex flex-col items-center mt-2 sm:mt-4">
        <svg
          viewBox="0 0 560 154"
          className="w-[min(86vw,520px)] h-auto drop-shadow-[0_10px_24px_rgba(8,14,26,0.45)]"
          role="img"
          aria-label="Suncoast Vice"
        >
          <defs>
            <linearGradient id="sunDisc" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffe18c" />
              <stop offset="55%" stopColor="#ff8b5a" />
              <stop offset="100%" stopColor="#f04f75" />
            </linearGradient>
          </defs>
          {/* Coastal horizon sun disc motif */}
          <circle cx="280" cy="64" r="50" fill="url(#sunDisc)" opacity="0.92" />
          {/* Horizontal Art Deco sun-stripe cutouts */}
          <rect x="220" y="70" width="120" height="4" fill="#13233b" opacity="0.55" />
          <rect x="220" y="81" width="120" height="5" fill="#13233b" opacity="0.65" />
          <rect x="220" y="94" width="120" height="6" fill="#13233b" opacity="0.72" />
          {/* Minimal left/right palm horizon silhouette wings */}
          <line x1="78" y1="106" x2="216" y2="106" stroke="#fff4e6" strokeWidth="2" opacity="0.75" />
          <line x1="344" y1="106" x2="482" y2="106" stroke="#fff4e6" strokeWidth="2" opacity="0.75" />
          {/* Display wordmark */}
          <text
            x="280"
            y="84"
            textAnchor="middle"
            fill="#fff8ef"
            stroke="#101c30"
            strokeWidth="8"
            paintOrder="stroke fill"
            style={{
              fontFamily: 'Oswald, sans-serif',
              fontSize: '74px',
              fontWeight: 700,
              letterSpacing: '0.06em',
            }}
          >
            SUNCOAST
          </text>
          <text
            x="280"
            y="138"
            textAnchor="middle"
            fill="#3ed6b5"
            stroke="#0e182a"
            strokeWidth="6"
            paintOrder="stroke fill"
            style={{
              fontFamily: 'Oswald, sans-serif',
              fontSize: '42px',
              fontWeight: 600,
              letterSpacing: '0.32em',
            }}
          >
            VICE
          </text>
        </svg>
      </div>

      {/* Lower safe margin: Hero Mode selector + single primary CTA + quiet unboxed record + flat control hint */}
      <div className="relative z-10 flex flex-col items-center gap-3.5 mb-1">
        <div
          className="pointer-events-auto grid grid-cols-2 sm:grid-cols-4 gap-2 w-full max-w-[680px]"
          role="radiogroup"
          aria-label="Choose Hero Mode"
        >
          {HERO_MODES.map((hero) => {
            const active = heroMode === hero.id;
            return (
              <button
                key={hero.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-hero={hero.id}
                onClick={() => onSelectHero(hero.id)}
                className="flex flex-col items-start px-3 py-2 rounded-sm border-2 text-left transition-transform duration-150 cursor-pointer active:scale-[0.98]"
                style={{
                  backgroundColor: active ? 'rgba(18, 28, 46, 0.94)' : 'rgba(12, 20, 34, 0.8)',
                  borderColor: active ? hero.accent : 'rgba(255, 255, 255, 0.2)',
                  boxShadow: active ? `0 0 18px ${hero.accent}45, 0 8px 18px rgba(0,0,0,0.45)` : '0 4px 12px rgba(0,0,0,0.35)',
                }}
              >
                <span className="flex items-center gap-1.5 w-full">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: hero.accent }}
                    aria-hidden="true"
                  />
                  <span className="font-display uppercase tracking-[0.08em] text-sm font-bold text-white leading-none">
                    {hero.name}
                  </span>
                </span>
                <span className="mt-1 text-[10px] leading-tight text-white/75 tracking-wide">
                  {hero.tagline}
                </span>
              </button>
            );
          })}
        </div>

        <div
          className="pointer-events-auto grid grid-cols-2 gap-2 w-full max-w-[380px]"
          role="radiogroup"
          aria-label="Choose Game Mode"
        >
          {(
            [
              { id: 'normal', label: 'Normal Game', sub: 'Police & Wanted Active', accent: '#f5b82e' },
              { id: 'none', label: 'No Police', sub: 'Peaceful Free Roam', accent: '#3ed6b5' },
            ] as const
          ).map((opt) => {
            const active = policeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-police-mode={opt.id}
                onClick={() => onSelectPoliceMode(opt.id)}
                className="flex flex-col items-center px-3 py-2 rounded-sm border-2 text-center transition-transform duration-150 cursor-pointer active:scale-[0.98]"
                style={{
                  backgroundColor: active ? 'rgba(18, 28, 46, 0.94)' : 'rgba(12, 20, 34, 0.8)',
                  borderColor: active ? opt.accent : 'rgba(255, 255, 255, 0.2)',
                  boxShadow: active ? `0 0 16px ${opt.accent}40, 0 6px 14px rgba(0,0,0,0.4)` : '0 4px 10px rgba(0,0,0,0.32)',
                }}
              >
                <span className="font-display uppercase tracking-[0.09em] text-sm font-bold text-white leading-none">
                  {opt.label}
                </span>
                <span className="mt-1 text-[10px] leading-tight text-white/75 tracking-wide">
                  {opt.sub}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="pointer-events-auto font-display tracking-[0.14em] uppercase text-xl font-bold px-12 py-3.5 bg-[#ff6b57] hover:bg-[#ff7f6d] active:scale-[0.98] text-[#111827] shadow-[0_10px_28px_rgba(14,24,42,0.55)] border border-[#ffe1d8]/60 rounded-sm transition-transform duration-150 cursor-pointer whitespace-nowrap"
        >
          Play Free Roam
        </button>

        <div className="flex items-center gap-3 text-xs tracking-wide text-[#f6efe4]/90 hud-text-shadow tabular-nums">
          <span>Best Cash ${bestCash.toLocaleString()}</span>
          <span aria-hidden="true">·</span>
          <span>
            Briefcases {collectiblesFound}/{collectiblesTotal}
          </span>
        </div>

        <p className="text-[12px] tracking-[0.06em] text-white/85 hud-text-shadow text-center">
          WASD Move · Q Hero Power · Space Jump / Fly Up · C Fly Down · F Drive · E Interact · Tab Phone · Esc Pause
        </p>
      </div>
    </div>
  );
}
