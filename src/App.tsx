import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { FullMapModal } from './components/FullMapModal';
import { GameHud } from './components/GameHud';
import { GunShopModal } from './components/GunShopModal';
import { PhoneOverlay } from './components/PhoneOverlay';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { SuncoastEngine } from './game/engine';
import {
  clearMyPresence,
  loadCloudSave,
  publishMyPresence,
  saveCloudSave,
  signInWithGoogle,
  signOutAccount,
  subscribeAuth,
  subscribeOnlinePlayers,
} from './game/firebase';
import { type GamePhase, type HudSnapshot, type SaveData } from './game/types';

class AppErrorBoundary extends Component<{ children: ReactNode }, { errorMsg: string | null }> {
  state = { errorMsg: null };
  static getDerivedStateFromError(error: Error) {
    return { errorMsg: error.message || 'Something went wrong.' };
  }
  render() {
    if (this.state.errorMsg) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#0f172a] text-white p-6 gap-4 text-center">
          <h1 className="font-display text-2xl uppercase tracking-wider text-[#ff6b57]">Suncoast Vice</h1>
          <p className="text-sm text-white/80 max-w-md">{this.state.errorMsg}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-[#3ed6b5] text-[#0f172a] font-display uppercase font-bold tracking-wider rounded-sm cursor-pointer"
          >
            Reload Game
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function SuncoastApp() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SuncoastEngine | null>(null);
  const userRef = useRef<User | null>(null);
  const pendingSaveRef = useRef<SaveData | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const lastPresenceRef = useRef<{
    x: number;
    y: number;
    z: number;
    yaw: number;
    flags: string;
    sentAt: number;
  } | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const flushCloudSave = useCallback((immediate = false) => {
    const activeUser = userRef.current;
    const nextSave = pendingSaveRef.current;
    if (!activeUser || !activeUser.emailVerified || !nextSave) return;

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    const doSave = () => {
      const u = userRef.current;
      const data = pendingSaveRef.current;
      if (!u || !u.emailVerified || !data) return;
      pendingSaveRef.current = null;
      void saveCloudSave(u.uid, u.displayName || 'Suncoast Player', data).catch((err) => {
        console.warn('Cloud save failed:', err);
      });
    };

    if (immediate) doSave();
    else saveTimerRef.current = window.setTimeout(doSave, 2500);
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const params = new URLSearchParams(window.location.search);
    const autoStart = params.get('autostart') === '1';

    const engine = new SuncoastEngine(
      el,
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onPhaseChange: (nextPhase) => setPhase(nextPhase),
        onSaveChange: (saveData) => {
          pendingSaveRef.current = saveData;
          flushCloudSave(false);
        },
      },
      autoStart,
    );
    engineRef.current = engine;

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [flushCloudSave]);

  // Auth listener & initial cloud save sync
  useEffect(() => {
    return subscribeAuth((nextUser) => {
      userRef.current = nextUser;
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        engineRef.current?.setRemotePlayers([]);
        lastPresenceRef.current = null;
        return;
      }

      void loadCloudSave(nextUser.uid)
        .then((cloud) => {
          if (!engineRef.current) return;
          if (cloud) {
            engineRef.current.applyCloudSaveData(cloud);
          } else {
            pendingSaveRef.current = engineRef.current.getSaveSnapshot();
            flushCloudSave(true);
          }
        })
        .catch((err) => {
          console.warn('Could not load cloud save:', err);
        });
    });
  }, [flushCloudSave]);

  // Live multiplayer presence subscription & throttled publisher (only when signed in + playing)
  const uid = user?.uid ?? null;
  const displayName = user?.displayName || 'Suncoast Player';
  useEffect(() => {
    if (!authReady || !uid || phase !== 'playing') {
      engineRef.current?.setRemotePlayers([]);
      return;
    }

    const unsubscribe = subscribeOnlinePlayers(
      uid,
      (players) => {
        engineRef.current?.setRemotePlayers(players);
      },
      (err) => {
        console.warn('Presence listener error:', err);
      },
    );

    const publishTick = () => {
      const engine = engineRef.current;
      const activeUser = userRef.current;
      if (!engine || !activeUser || !activeUser.emailVerified) return;

      const snap = engine.getPresenceSnapshot(displayName);
      const flags = `${snap.heroMode}|${snap.outfit}|${snap.inVehicle ? 1 : 0}|${snap.isSuperFlying ? 1 : 0}|${snap.isWebSwinging ? 1 : 0}|${snap.isEyeLaser ? 1 : 0}`;
      const now = Date.now();
      const prev = lastPresenceRef.current;
      const moved =
        !prev ||
        Math.hypot(snap.x - prev.x, snap.y - prev.y, snap.z - prev.z) >= 0.7 ||
        Math.abs(snap.yaw - prev.yaw) >= 0.14 ||
        flags !== prev.flags ||
        now - prev.sentAt >= 15000;

      if (!moved) return;

      lastPresenceRef.current = {
        x: snap.x,
        y: snap.y,
        z: snap.z,
        yaw: snap.yaw,
        flags,
        sentAt: now,
      };
      void publishMyPresence(activeUser.uid, snap).catch((err) => {
        console.warn('Presence write failed:', err);
      });
    };

    publishTick();
    const intervalId = window.setInterval(publishTick, 2000);
    const onPageHide = () => {
      void clearMyPresence(uid);
    };
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('pagehide', onPageHide);
      unsubscribe();
      void clearMyPresence(uid);
    };
  }, [authReady, uid, displayName, phase]);

  const handleSignIn = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      console.warn('Google Sign-In failed:', err);
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      flushCloudSave(true);
      await signOutAccount();
    } catch (err) {
      console.warn('Sign-out failed:', err);
    } finally {
      setAuthBusy(false);
    }
  }, [flushCloudSave]);

  const playerName = user ? user.displayName || 'Player' : null;

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#1b2c44]">
      {/* Isolated WebGL canvas host — React state updates never recreate the renderer */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {phase === 'title' && (
        <TitleScreen
          bestCash={hud?.bestCash ?? 500}
          collectiblesFound={hud?.collectiblesFound ?? 0}
          collectiblesTotal={hud?.collectiblesTotal ?? 24}
          heroMode={hud?.heroMode ?? 'classic'}
          policeMode={hud?.policeMode ?? 'normal'}
          playerName={playerName}
          authBusy={authBusy}
          onSelectHero={(m) => engineRef.current?.setHeroMode(m)}
          onSelectPoliceMode={(m) => engineRef.current?.setPoliceMode(m)}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onStart={() => engineRef.current?.startGame()}
        />
      )}

      {phase === 'playing' && hud && (
        <>
          <GameHud
            hud={hud}
            playerName={playerName}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onTogglePhone={() => engineRef.current?.togglePhone()}
            onToggleMap={() => engineRef.current?.toggleMap()}
            onOpenGunShop={() => engineRef.current?.toggleGunShop(true)}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onCycleRadio={() => engineRef.current?.cycleRadio()}
            onCycleHero={() => engineRef.current?.cycleHeroMode()}
            onHeroPower={() => engineRef.current?.triggerHeroPower()}
            onToggleTouchControls={() => engineRef.current?.toggleTouchControls()}
            onPause={() => engineRef.current?.pauseGame()}
            onSelectWeapon={(w) => engineRef.current?.selectWeapon(w)}
            onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
            onTouchSteer={(s) => engineRef.current?.setTouchSteer(s)}
            onTouchDriveInput={(state) => engineRef.current?.setTouchDriveInput(state)}
            onTouchFlightInput={(state) => engineRef.current?.setTouchFlightInput(state)}
            onAction={(a) => engineRef.current?.triggerAction(a)}
          />
          {hud.gunShopOpen && (
            <GunShopModal
              cash={hud.cash}
              ownedWeapons={hud.ownedWeapons}
              selectedWeapon={hud.weapon}
              onClose={() => engineRef.current?.toggleGunShop(false)}
              onBuyWeapon={(id) => engineRef.current?.buyWeapon(id)}
              onSelectWeapon={(id) => engineRef.current?.selectWeapon(id)}
              onBuyAmmo={() => engineRef.current?.buyFullAmmo()}
              onBuyArmor={() => engineRef.current?.buyShopArmor()}
              onBuyMedkit={() => engineRef.current?.buyShopMedkit()}
            />
          )}
          {hud.mapOpen && (
            <FullMapModal
              playerX={hud.playerX}
              playerZ={hud.playerZ}
              playerYaw={hud.playerYaw}
              blips={hud.blips}
              waypointX={hud.waypointX}
              waypointZ={hud.waypointZ}
              onClose={() => engineRef.current?.toggleMap(false)}
              onSetWaypoint={(x, z) => engineRef.current?.setWaypoint(x, z)}
              onClearWaypoint={() => engineRef.current?.clearWaypoint()}
              onFastTravel={(x, z, label) => engineRef.current?.fastTravelTo(x, z, label)}
            />
          )}
          {hud.phoneOpen && (
            <PhoneOverlay
              cash={hud.cash}
              selectedPaint={hud.selectedPaint}
              selectedOutfit={hud.selectedOutfit}
              ownedPaints={hud.ownedPaints}
              ownedOutfits={hud.ownedOutfits}
              timePreset={hud.timePreset}
              radioStation={hud.radioStation}
              activeMissionTitle={hud.activeMission?.title ?? null}
              onClose={() => engineRef.current?.togglePhone(false)}
              onStartMission={(k) => engineRef.current?.startMission(k)}
              onCancelMission={() => engineRef.current?.cancelMission()}
              onBuyPaint={(id) => engineRef.current?.purchasePaint(id)}
              onSummonCar={() => engineRef.current?.summonPersonalCar()}
              onBuyOutfit={(id) => engineRef.current?.purchaseOutfit(id)}
              onBuyCafeItem={(item) => engineRef.current?.buyCafeItem(item)}
              onSetTime={(preset) => engineRef.current?.setTimePreset(preset)}
              onSetRadio={(station) => engineRef.current?.setRadioStation(station)}
            />
          )}
        </>
      )}

      {(phase === 'paused' || phase === 'gameover') && hud && (
        <StatusModal
          mode={phase}
          hud={hud}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={() => engineRef.current?.restartGame()}
          onTitle={() => engineRef.current?.returnToTitle()}
        />
      )}
    </main>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <SuncoastApp />
    </AppErrorBoundary>
  );
}
