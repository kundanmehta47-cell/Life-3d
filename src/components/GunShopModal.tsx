import { Crosshair, Shield, Heart, Package, X } from 'lucide-react';
import { WEAPONS, type WeaponId } from '../game/types';

interface GunShopModalProps {
  cash: number;
  ownedWeapons: WeaponId[];
  selectedWeapon: WeaponId;
  onClose: () => void;
  onBuyWeapon: (id: WeaponId) => void;
  onSelectWeapon: (id: WeaponId) => void;
  onBuyAmmo: () => void;
  onBuyArmor: () => void;
  onBuyMedkit: () => void;
}

const SHOP_WEAPONS: WeaponId[] = ['pistol', 'smg', 'shotgun', 'rifle'];

export function GunShopModal({
  cash,
  ownedWeapons,
  selectedWeapon,
  onClose,
  onBuyWeapon,
  onSelectWeapon,
  onBuyAmmo,
  onBuyArmor,
  onBuyMedkit,
}: GunShopModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#060c18]/82 p-3 sm:p-5 pointer-events-auto">
      <div className="w-full max-w-[640px] max-h-[90vh] flex flex-col bg-[#0f172a] border-2 border-[#ef4444]/65 rounded-md shadow-[0_24px_70px_rgba(0,0,0,0.72)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#1a0f14] border-b border-[#ef4444]/35">
          <div className="flex items-center gap-2.5">
            <Crosshair className="w-5 h-5 text-[#ef4444]" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider uppercase text-white leading-none">
                Vice Armory
              </h2>
              <p className="text-[11px] text-[#3ed6b5] tabular-nums mt-0.5">
                Balance: ${cash.toLocaleString()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Gun Shop"
            className="flex items-center gap-1 px-3 py-1.5 rounded-sm bg-[#ef4444] text-white font-display font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            <X className="w-4 h-4" />
            Close
          </button>
        </div>

        {/* Weapons Catalog */}
        <div className="p-4 overflow-y-auto space-y-4">
          <div>
            <div className="text-[11px] font-display uppercase tracking-widest text-[#fca5a5] mb-2">
              Firearms
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SHOP_WEAPONS.map((wid) => {
                const spec = WEAPONS[wid];
                const owned = ownedWeapons.includes(wid);
                const equipped = selectedWeapon === wid;
                const canAfford = cash >= spec.cost;
                return (
                  <div
                    key={wid}
                    className={`flex flex-col justify-between p-3 rounded-sm border ${
                      equipped
                        ? 'bg-[#2a1418] border-[#ef4444]'
                        : 'bg-[#162033] border-white/15'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-bold tracking-wide text-white text-base">
                          [{spec.key}] {spec.name}
                        </span>
                        <span className="text-xs font-semibold text-[#f5b82e] tabular-nums">
                          {owned ? 'OWNED' : `$${spec.cost}`}
                        </span>
                      </div>
                      <p className="text-xs text-white/65 mt-0.5">{spec.role}</p>
                      <div className="mt-2 grid grid-cols-3 gap-1 text-[10px] text-white/75 tabular-nums">
                        <span className="px-1.5 py-0.5 rounded-[2px] bg-[#0f172a]">
                          DMG {spec.pellets ? `${spec.damage}×${spec.pellets}` : spec.damage}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-[2px] bg-[#0f172a]">
                          MAG {spec.ammoMax}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-[2px] bg-[#0f172a]">
                          RNG {spec.range}m
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!owned && !canAfford}
                      onClick={() => (owned ? onSelectWeapon(wid) : onBuyWeapon(wid))}
                      className={`mt-3 w-full py-1.5 rounded-sm font-display font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        equipped
                          ? 'bg-[#3ed6b5] text-[#0c1624]'
                          : owned
                            ? 'bg-[#24344d] hover:bg-[#314768] text-white'
                            : 'bg-[#ef4444] hover:bg-[#f87171] text-white'
                      }`}
                    >
                      {equipped ? 'Equipped' : owned ? 'Equip' : `Buy $${spec.cost}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Supplies */}
          <div>
            <div className="text-[11px] font-display uppercase tracking-widest text-[#7dd3fc] mb-2">
              Ammo & Tactical Gear
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                disabled={cash < 120}
                onClick={onBuyAmmo}
                className="flex items-center justify-between p-3 rounded-sm bg-[#162033] hover:bg-[#1e2d48] border border-white/15 text-left cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#f5b82e]" />
                  <div>
                    <div className="text-xs font-bold text-white">Full Ammo</div>
                    <div className="text-[10px] text-white/60">Refill all guns</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#f5b82e] tabular-nums">$120</span>
              </button>

              <button
                type="button"
                disabled={cash < 220}
                onClick={onBuyArmor}
                className="flex items-center justify-between p-3 rounded-sm bg-[#162033] hover:bg-[#1e2d48] border border-white/15 text-left cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#38bdf8]" />
                  <div>
                    <div className="text-xs font-bold text-white">Kevlar Vest</div>
                    <div className="text-[10px] text-white/60">+100 Armor</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#38bdf8] tabular-nums">$220</span>
              </button>

              <button
                type="button"
                disabled={cash < 100}
                onClick={onBuyMedkit}
                className="flex items-center justify-between p-3 rounded-sm bg-[#162033] hover:bg-[#1e2d48] border border-white/15 text-left cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
              >
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-[#3ed6b5]" />
                  <div>
                    <div className="text-xs font-bold text-white">Medkit</div>
                    <div className="text-[10px] text-white/60">Full Health</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#3ed6b5] tabular-nums">$100</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
