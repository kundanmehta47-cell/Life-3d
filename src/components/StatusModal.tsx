import { type HudSnapshot } from '../game/types';

interface StatusModalProps {
  mode: 'paused' | 'gameover';
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function StatusModal({ mode, hud, onResume, onRestart, onTitle }: StatusModalProps) {
  const isPaused = mode === 'paused';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#0a111f]/72 pointer-events-auto px-4">
      <div className="w-full max-w-sm rounded-sm border border-white/20 bg-[#111b2e] p-6 text-[#f6f1e9] shadow-[0_24px_60px_rgba(4,8,16,0.75)]">
        <h2
          className={`font-display text-4xl font-bold tracking-[0.1em] uppercase text-center ${
            isPaused ? 'text-[#fff8ef]' : 'text-[#ff5757]'
          }`}
        >
          {isPaused ? 'Paused' : 'Wasted'}
        </h2>
        <p className="text-xs text-white/60 text-center mt-1">
          {isPaused ? 'Suncoast Vice is holding position' : 'You went down in Suncoast Vice'}
        </p>

        {/* 3 tabular stat readouts */}
        <div className="grid grid-cols-3 gap-3 my-6 py-3 border-y border-white/10 text-center tabular-nums">
          <div>
            <div className="font-display text-xl font-bold text-[#3ed6b5]">
              ${hud.cash.toLocaleString()}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-white/55">Cash</div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-[#f5b82e]">
              {hud.stats.missionsCompleted}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-white/55">Jobs</div>
          </div>
          <div>
            <div className="font-display text-xl font-bold text-[#fff8ef]">
              {hud.stats.takedowns}
            </div>
            <div className="text-[10px] uppercase tracking-wider text-white/55">KOs</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          {isPaused ? (
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 rounded-sm bg-[#ff6b57] hover:bg-[#ff7f6d] text-[#111827] font-display font-bold uppercase tracking-wider text-base cursor-pointer"
            >
              Resume
            </button>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full py-2.5 rounded-sm bg-[#ff6b57] hover:bg-[#ff7f6d] text-[#111827] font-display font-bold uppercase tracking-wider text-base cursor-pointer"
            >
              Respawn & Try Again
            </button>
          )}
          {isPaused && (
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2 rounded-sm bg-[#1b2942] hover:bg-[#243757] text-white/90 font-medium text-sm border border-white/15 cursor-pointer"
            >
              Restart
            </button>
          )}
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2 rounded-sm bg-transparent hover:bg-white/10 text-white/75 text-sm border border-white/15 cursor-pointer"
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}
