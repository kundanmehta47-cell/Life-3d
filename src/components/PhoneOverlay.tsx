import { useState } from 'react';
import { Car, Coffee, MapPin, Radio, Shirt, Sun, X } from 'lucide-react';
import {
  CAFE_ITEMS,
  type CafeItem,
  CAR_PAINTS,
  MISSION_CATALOG,
  type MissionKind,
  OUTFIT_SWATCHES,
  RADIO_STATIONS,
  type RadioStationId,
  type TimePreset,
} from '../game/types';

type PhoneTab = 'jobs' | 'garage' | 'style' | 'cafe' | 'world';

interface PhoneOverlayProps {
  cash: number;
  selectedPaint: string;
  selectedOutfit: string;
  ownedPaints: string[];
  ownedOutfits: string[];
  timePreset: TimePreset;
  radioStation: RadioStationId;
  activeMissionTitle: string | null;
  onClose: () => void;
  onStartMission: (kind: MissionKind) => void;
  onCancelMission: () => void;
  onBuyPaint: (id: string) => void;
  onSummonCar: () => void;
  onBuyOutfit: (id: string) => void;
  onBuyCafeItem: (item: CafeItem) => void;
  onSetTime: (preset: TimePreset) => void;
  onSetRadio: (station: RadioStationId) => void;
}

const TABS: { id: PhoneTab; label: string; icon: typeof MapPin }[] = [
  { id: 'jobs', label: 'Jobs', icon: MapPin },
  { id: 'garage', label: 'Garage', icon: Car },
  { id: 'style', label: 'Style', icon: Shirt },
  { id: 'cafe', label: 'Café', icon: Coffee },
  { id: 'world', label: 'World', icon: Sun },
];

export function PhoneOverlay({
  cash,
  selectedPaint,
  selectedOutfit,
  ownedPaints,
  ownedOutfits,
  timePreset,
  radioStation,
  activeMissionTitle,
  onClose,
  onStartMission,
  onCancelMission,
  onBuyPaint,
  onSummonCar,
  onBuyOutfit,
  onBuyCafeItem,
  onSetTime,
  onSetRadio,
}: PhoneOverlayProps) {
  const [tab, setTab] = useState<PhoneTab>('jobs');

  return (
    <aside
      className="fixed right-4 bottom-20 sm:right-5 sm:bottom-20 z-30 w-[min(92vw,310px)] rounded-xl border border-white/20 bg-[#101828]/95 text-[#f6f1e9] shadow-[0_18px_48px_rgba(4,8,16,0.72)] pointer-events-auto overflow-hidden"
      aria-label="In-game Smartphone"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div>
          <h2 className="font-display text-base tracking-wider uppercase leading-none">Vice Phone</h2>
          <p className="text-[11px] text-[#3ed6b5] tabular-nums mt-0.5">${cash.toLocaleString()}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close phone"
          className="p-1.5 rounded-md text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* App Content */}
      <div className="p-3.5 max-h-[340px] overflow-y-auto space-y-2">
        {tab === 'jobs' && (
          <>
            {activeMissionTitle && (
              <div className="flex items-center justify-between py-2 px-3 rounded-md bg-[#16283d] border border-[#22d3ee]/40 text-xs">
                <span className="text-[#22d3ee] font-medium truncate">Active: {activeMissionTitle}</span>
                <button
                  type="button"
                  onClick={onCancelMission}
                  className="text-white/70 hover:text-white underline ml-2 cursor-pointer whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            )}
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-white/50 px-0.5">
              <span>{MISSION_CATALOG.length} Available Jobs</span>
              <span>Land · Sea · Air · Combat</span>
            </div>
            {MISSION_CATALOG.map((m) => (
              <button
                key={m.kind}
                type="button"
                onClick={() => onStartMission(m.kind)}
                className="w-full text-left px-3 py-2 rounded-md bg-[#1a2438] hover:bg-[#23314c] border border-white/10 transition-colors cursor-pointer"
              >
                <div className="flex justify-between items-center gap-2 text-sm font-semibold">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: m.accent }}
                    />
                    <span className="truncate">{m.title}</span>
                  </span>
                  <span
                    className="tabular-nums shrink-0 text-xs font-bold"
                    style={{ color: m.accent }}
                  >
                    ${m.reward.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <p className="text-[11px] text-white/65 leading-snug">{m.description}</p>
                  <span className="text-[9px] uppercase tracking-wider text-white/45 shrink-0">
                    {m.category}
                  </span>
                </div>
              </button>
            ))}
          </>
        )}

        {tab === 'garage' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={onSummonCar}
              className="w-full py-2.5 px-3 rounded-md bg-[#ff6b57] hover:bg-[#ff7f6d] text-[#111827] font-semibold text-sm cursor-pointer transition-colors"
            >
              Deliver Apex GT Nearby
            </button>
            <p className="text-[11px] uppercase tracking-wider text-white/55">Paint Finishes</p>
            <div className="grid grid-cols-2 gap-2">
              {CAR_PAINTS.map((p) => {
                const owned = ownedPaints.includes(p.id);
                const active = selectedPaint === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onBuyPaint(p.id)}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-md border text-left text-xs cursor-pointer transition-colors ${
                      active
                        ? 'border-[#3ed6b5] bg-[#1b2e3d]'
                        : 'border-white/10 bg-[#182133] hover:bg-[#202d44]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-sm shrink-0 border border-white/30"
                      style={{ backgroundColor: p.css }}
                    />
                    <span className="truncate">
                      <span className="block font-medium">{p.name}</span>
                      <span className="text-[10px] text-white/60 tabular-nums">
                        {active ? 'Active' : owned ? 'Owned' : `$${p.cost}`}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'style' && (
          <div className="space-y-2.5">
            <p className="text-[11px] uppercase tracking-wider text-white/55">Wardrobe Jackets</p>
            <div className="grid grid-cols-1 gap-2">
              {OUTFIT_SWATCHES.map((o) => {
                const owned = ownedOutfits.includes(o.id);
                const active = selectedOutfit === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onBuyOutfit(o.id)}
                    className={`flex items-center justify-between px-3 py-2 rounded-md border text-xs cursor-pointer transition-colors ${
                      active
                        ? 'border-[#3ed6b5] bg-[#1b2e3d]'
                        : 'border-white/10 bg-[#182133] hover:bg-[#202d44]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className="w-4 h-4 rounded-sm border border-white/30"
                        style={{ backgroundColor: o.css }}
                      />
                      <span className="font-medium">{o.name}</span>
                    </span>
                    <span className="text-[11px] text-white/65 tabular-nums">
                      {active ? 'Wearing' : owned ? 'Owned' : `$${o.cost}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'cafe' && (
          <div className="space-y-2">
            {CAFE_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onBuyCafeItem(item)}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-md bg-[#182133] hover:bg-[#222f47] border border-white/10 text-left cursor-pointer"
              >
                <div>
                  <div className="text-sm font-medium">{item.name}</div>
                  <div className="text-[11px] text-white/60">{item.effect}</div>
                </div>
                <span className="text-xs font-semibold text-[#f5b82e] tabular-nums ml-2">
                  ${item.cost}
                </span>
              </button>
            ))}
          </div>
        )}

        {tab === 'world' && (
          <div className="space-y-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/55 mb-2">Time of Day</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['morning', 'golden', 'sunset', 'night'] as TimePreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onSetTime(preset)}
                    className={`py-2 px-2.5 rounded-md text-xs font-medium capitalize border cursor-pointer ${
                      timePreset === preset
                        ? 'border-[#ff6b57] bg-[#2a2335] text-white'
                        : 'border-white/10 bg-[#182133] text-white/75 hover:bg-[#222f47]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-white/55 mb-2 flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5" />
                Radio Station
              </p>
              <div className="space-y-1.5">
                {RADIO_STATIONS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onSetRadio(s.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-md border text-xs cursor-pointer ${
                      radioStation === s.id
                        ? 'border-[#3ed6b5] bg-[#1a2f3c] text-white'
                        : 'border-white/10 bg-[#182133] text-white/75 hover:bg-[#222f47]'
                    }`}
                  >
                    <span className="font-medium">{s.name}</span>
                    <span className="text-[10px] text-white/55">{s.vibe}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom tab bar */}
      <nav className="grid grid-cols-5 border-t border-white/10 bg-[#0d1422]">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium cursor-pointer transition-colors ${
                active ? 'text-[#3ed6b5]' : 'text-white/55 hover:text-white/85'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
