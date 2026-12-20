import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { CustomizationModal } from './components/CustomizationModal';
import { FootwearModal } from './components/FootwearModal';
import { GameHUD } from './components/GameHUD';
import { PauseModal } from './components/PauseModal';
import { SmartphoneModal } from './components/SmartphoneModal';
import { TitleScreen } from './components/TitleScreen';
import { DEFAULT_CHARACTER, FOOTWEAR_CATALOG, INITIAL_THREADS } from './game/catalog';
import { GameEngine } from './game/engine';
import type {
  CharacterConfig,
  FootwearItem,
  HudSnapshot,
  PhoneMessage,
  PhoneThread,
  SavedPhoto,
} from './game/types';
import {
  loadCloudSave,
  loadPhoneMessagesFromCloud,
  saveCloudProgress,
  savePhoneMessageToCloud,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
} from './lib/firebase';

const STORAGE_KEY = 'divyanshu-dd-world-v1';

interface SavedState {
  character: CharacterConfig;
  ownedShoeIds: string[];
  coins: number;
  photos: SavedPhoto[];
}

function loadSaved(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedState>;
      return {
        character: { ...DEFAULT_CHARACTER, ...(parsed.character ?? {}) },
        ownedShoeIds:
          Array.isArray(parsed.ownedShoeIds) && parsed.ownedShoeIds.length
            ? parsed.ownedShoeIds
            : ['dd-aero-pulse'],
        coins: typeof parsed.coins === 'number' ? parsed.coins : 25000,
        photos: Array.isArray(parsed.photos) ? parsed.photos : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    character: { ...DEFAULT_CHARACTER },
    ownedShoeIds: ['dd-aero-pulse'],
    coins: 25000,
    photos: [],
  };
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  playerX: 0,
  playerZ: -9.5,
  playerYaw: Math.PI,
  locationName: 'DD Footwear Plaza',
  isDriving: false,
  isSitting: false,
  activeCarId: null,
  activeCarName: null,
  speedKmh: 0,
  gear: '—',
  gameTimeHours: 10.5,
  timePreset: 'morning',
  weather: 'clear',
  autoTimeCycle: false,
  coins: 25000,
  ownedShoeIds: ['dd-aero-pulse'],
  nearbyPrompt: null,
  nearbyCar: null,
  waypoint: null,
  waypointDistance: 0,
  cars: [],
  toast: null,
  npcDialog: null,
  fpsMode: 'chase',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const initialSave = useRef<SavedState>(loadSaved());
  const [hud, setHud] = useState<HudSnapshot>({
    ...INITIAL_HUD,
    coins: initialSave.current.coins,
    ownedShoeIds: initialSave.current.ownedShoeIds,
  });
  const [character, setCharacter] = useState<CharacterConfig>(initialSave.current.character);
  const [photos, setPhotos] = useState<SavedPhoto[]>(initialSave.current.photos);
  const [threads, setThreads] = useState<PhoneThread[]>(INITIAL_THREADS);
  const [muted, setMuted] = useState(false);

  const [phoneOpen, setPhoneOpen] = useState(false);
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [inspectShoeId, setInspectShoeId] = useState<string | null>(null);
  const modalOpenRef = useRef(false);

  // Firebase Auth & Cloud Sync state
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSyncText, setCloudSyncText] = useState('Sign in to save progress across devices');
  const cloudDocExistsRef = useRef(false);
  const lastSavedFingerprintRef = useRef('');

  useEffect(() => {
    modalOpenRef.current = phoneOpen || customizeOpen || inspectShoeId !== null;
  }, [phoneOpen, customizeOpen, inspectShoeId]);

  // Subscribe to Firebase Auth readiness and hydrate cloud save once signed in
  useEffect(() => {
    const unsub = subscribeAuth(async (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (!user) {
        cloudDocExistsRef.current = false;
        setCloudSyncText('Sign in to save progress across devices');
        return;
      }
      setCloudSyncText('Checking cloud save...');
      try {
        const saved = await loadCloudSave(user);
        if (saved) {
          cloudDocExistsRef.current = true;
          lastSavedFingerprintRef.current = JSON.stringify({
            c: saved.character,
            o: saved.ownedShoeIds,
            n: saved.coins,
          });
          setCharacter(saved.character);
          engineRef.current?.applyCloudProgress(saved.character, saved.ownedShoeIds, saved.coins);

          const cloudMsgs = await loadPhoneMessagesFromCloud(user);
          if (cloudMsgs.length > 0) {
            setThreads((prev) =>
              prev.map((t) => {
                const extra = cloudMsgs
                  .filter((m) => m.contactId === t.contactId)
                  .map(({ id, sender, text, time }) => ({ id, sender, text, time }));
                if (extra.length === 0) return t;
                const existingIds = new Set(t.messages.map((m) => m.id));
                const merged = [...t.messages, ...extra.filter((m) => !existingIds.has(m.id))];
                return { ...t, messages: merged };
              }),
            );
          }
          setCloudSyncText('Synced with Firebase');
          engineRef.current?.showToast('Cloud save loaded!');
        } else {
          cloudDocExistsRef.current = false;
          setCloudSyncText('Ready to sync progress');
        }
      } catch {
        setCloudSyncText('Cloud sync unavailable');
      }
    });
    return unsub;
  }, []);

  // Debounced Cloud Save (1.5s, skips no-op writes, never runs on game ticks)
  useEffect(() => {
    if (!authReady || !cloudUser) return;
    const fp = JSON.stringify({ c: character, o: hud.ownedShoeIds, n: hud.coins });
    if (fp === lastSavedFingerprintRef.current) return;

    const timer = window.setTimeout(async () => {
      try {
        await saveCloudProgress(
          cloudUser,
          { character, ownedShoeIds: hud.ownedShoeIds, coins: hud.coins },
          cloudDocExistsRef.current,
        );
        cloudDocExistsRef.current = true;
        lastSavedFingerprintRef.current = fp;
        setCloudSyncText('Synced just now');
      } catch {
        setCloudSyncText('Save failed — check connection');
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [authReady, cloudUser, character, hud.ownedShoeIds, hud.coins]);

  // Persist user progress in localStorage
  useEffect(() => {
    try {
      const payload: SavedState = {
        character,
        ownedShoeIds: hud.ownedShoeIds,
        coins: hud.coins,
        photos: photos.slice(0, 10),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [character, hud.ownedShoeIds, hud.coins, photos]);

  // Mount isolated 3D WebGL GameEngine once
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new GameEngine(
      el,
      (snapshot) => setHud(snapshot),
      (shoeId) => setInspectShoeId(shoeId),
      initialSave.current.character,
      initialSave.current.ownedShoeIds,
      initialSave.current.coins,
    );
    engineRef.current = engine;

    const onEsc = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (modalOpenRef.current) {
          setPhoneOpen(false);
          setCustomizeOpen(false);
          setInspectShoeId(null);
        } else if (engineRef.current) {
          setHud((prev) => {
            if (prev.phase === 'playing') {
              engineRef.current?.setPhase('paused');
            } else if (prev.phase === 'paused') {
              engineRef.current?.setPhase('playing');
            }
            return prev;
          });
        }
      }
    };
    window.addEventListener('keydown', onEsc);

    return () => {
      window.removeEventListener('keydown', onEsc);
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCharacterChange = (next: CharacterConfig) => {
    setCharacter(next);
    engineRef.current?.applyCharacterConfig(next);
  };

  const handleBuyShoe = (item: FootwearItem) => {
    if (hud.coins < item.price) return;
    const newCoins = hud.coins - item.price;
    engineRef.current?.grantOwnership(item.id, newCoins);
    const nextCfg = { ...character, equippedShoeId: item.id };
    setCharacter(nextCfg);
    engineRef.current?.applyCharacterConfig(nextCfg);
    engineRef.current?.showToast(`Purchased & wearing ${item.name}!`);
    setInspectShoeId(null);
  };

  const handleEquipShoe = (shoeId: string) => {
    const nextCfg = { ...character, equippedShoeId: shoeId };
    setCharacter(nextCfg);
    engineRef.current?.applyCharacterConfig(nextCfg);
    const shoe = FOOTWEAR_CATALOG.find((s) => s.id === shoeId);
    if (shoe) engineRef.current?.showToast(`Now wearing ${shoe.name}`);
    setInspectShoeId(null);
  };

  const handleCapturePhoto = () => {
    const engine = engineRef.current;
    if (!engine) return;
    const dataUrl = engine.capturePhoto();
    const now = new Date();
    const photo: SavedPhoto = {
      id: `p-${Date.now()}`,
      dataUrl,
      location: engine.getCurrentLocation(),
      timestamp: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    };
    setPhotos((prev) => [photo, ...prev].slice(0, 10));
    engine.showToast('Photo saved to phone gallery!');
  };

  const handleSendReply = (contactId: string, text: string) => {
    const now = new Date();
    const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const myMsg: PhoneMessage = { id: `me-${Date.now()}`, sender: 'me', text, time };
    const theirMsg: PhoneMessage = {
      id: `th-${Date.now() + 1}`,
      sender: 'them',
      text:
        contactId === 'rajesh'
          ? 'Sounds great Divyanshu! See you inside the showroom.'
          : contactId === 'ananya'
            ? 'Yay! Can’t wait to hear what you think of the pair!'
            : 'Take care and enjoy your drive, beta!',
      time,
    };

    setThreads((prev) =>
      prev.map((t) => {
        if (t.contactId !== contactId) return t;
        return {
          ...t,
          unread: 0,
          messages: [...t.messages, myMsg, theirMsg],
        };
      }),
    );

    if (cloudUser && cloudDocExistsRef.current) {
      void savePhoneMessageToCloud(cloudUser, contactId, myMsg).catch(() => {});
      void savePhoneMessageToCloud(cloudUser, contactId, theirMsg).catch(() => {});
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const user = await signInWithGoogle();
      engineRef.current?.showToast(`Signed in as ${user.displayName || 'Player'}`);
    } catch {
      setCloudSyncText('Sign-in cancelled');
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutUser();
    engineRef.current?.showToast('Signed out of cloud save');
  };

  const handleManualCloudSave = async () => {
    if (!cloudUser) return;
    setCloudSyncText('Saving...');
    try {
      await saveCloudProgress(
        cloudUser,
        { character, ownedShoeIds: hud.ownedShoeIds, coins: hud.coins },
        cloudDocExistsRef.current,
      );
      cloudDocExistsRef.current = true;
      lastSavedFingerprintRef.current = JSON.stringify({
        c: character,
        o: hud.ownedShoeIds,
        n: hud.coins,
      });
      setCloudSyncText('Synced just now');
      engineRef.current?.showToast('Progress saved to Firebase!');
    } catch {
      setCloudSyncText('Save failed');
    }
  };

  const handleMarkThreadRead = (contactId: string) => {
    setThreads((prev) => prev.map((t) => (t.contactId === contactId ? { ...t, unread: 0 } : t)));
  };

  const unreadMessages = threads.reduce((acc, t) => acc + t.unread, 0);
  const inspectedShoe = inspectShoeId
    ? FOOTWEAR_CATALOG.find((s) => s.id === inspectShoeId) ?? null
    : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#161822]">
      {/* Isolated WebGL Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleScreen onStart={() => engineRef.current?.startGame()} />
      )}

      {/* Active Gameplay Mobile HUD */}
      {hud.phase === 'playing' && !phoneOpen && !customizeOpen && !inspectShoeId && (
        <GameHUD
          hud={hud}
          muted={muted}
          unreadMessages={unreadMessages}
          onJoystickMove={(x, y) => {
            if (engineRef.current) {
              engineRef.current.touchInput.moveX = x;
              engineRef.current.touchInput.moveY = y;
            }
          }}
          onRunToggle={(running) => {
            if (engineRef.current) engineRef.current.touchInput.run = running;
          }}
          onJump={() => engineRef.current?.triggerJump()}
          onInteract={() => engineRef.current?.triggerInteract()}
          onToggleCar={() => engineRef.current?.toggleVehicle()}
          onDriveInput={(patch) => {
            if (engineRef.current) Object.assign(engineRef.current.touchInput, patch);
          }}
          onHorn={() => engineRef.current?.horn()}
          onRotateCamera={(dx, dy) => engineRef.current?.rotateCamera(dx, dy)}
          onOpenPhone={() => {
            engineRef.current?.unlockAudio();
            setPhoneOpen(true);
          }}
          onOpenCustomize={() => {
            engineRef.current?.unlockAudio();
            setCustomizeOpen(true);
          }}
          onCycleWeather={() => engineRef.current?.cycleWeather()}
          onCycleTime={() => engineRef.current?.cycleTimePreset()}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            engineRef.current?.setMuted(next);
          }}
          onPause={() => engineRef.current?.setPhase('paused')}
          onToggleCameraMode={() => engineRef.current?.toggleCameraMode()}
        />
      )}

      {/* Smartphone Overlay */}
      {phoneOpen && (
        <SmartphoneModal
          hud={hud}
          threads={threads}
          photos={photos}
          onClose={() => setPhoneOpen(false)}
          onCapturePhoto={handleCapturePhoto}
          onDeletePhoto={(id) => setPhotos((prev) => prev.filter((p) => p.id !== id))}
          onSetWaypoint={(x, z, label) => {
            engineRef.current?.setWaypoint(x, z, label);
            setPhoneOpen(false);
          }}
          onClearWaypoint={() => engineRef.current?.clearWaypoint()}
          onSendReply={handleSendReply}
          onMarkThreadRead={handleMarkThreadRead}
          onPlayRing={() => {
            engineRef.current?.playPhoneRing();
          }}
        />
      )}

      {/* Character Customization Modal */}
      {customizeOpen && (
        <CustomizationModal
          config={character}
          ownedShoeIds={hud.ownedShoeIds}
          onChange={handleCharacterChange}
          onClose={() => setCustomizeOpen(false)}
        />
      )}

      {/* Showroom Footwear Inspector */}
      {inspectedShoe && (
        <FootwearModal
          item={inspectedShoe}
          owned={hud.ownedShoeIds.includes(inspectedShoe.id)}
          equipped={character.equippedShoeId === inspectedShoe.id}
          coins={hud.coins}
          onBuy={handleBuyShoe}
          onEquip={handleEquipShoe}
          onClose={() => setInspectShoeId(null)}
        />
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <PauseModal
          timePreset={hud.timePreset}
          weather={hud.weather}
          autoTimeCycle={hud.autoTimeCycle}
          muted={muted}
          cloudUserName={cloudUser ? cloudUser.displayName || 'Player' : null}
          cloudSyncText={cloudSyncText}
          onGoogleSignIn={handleGoogleSignIn}
          onGoogleSignOut={handleGoogleSignOut}
          onManualCloudSave={handleManualCloudSave}
          onResume={() => engineRef.current?.setPhase('playing')}
          onSetTime={(tp) => engineRef.current?.setTimePreset(tp)}
          onSetWeather={(w) => engineRef.current?.setWeather(w)}
          onToggleAutoTime={(en) => engineRef.current?.setAutoTimeCycle(en)}
          onToggleMute={() => {
            const next = !muted;
            setMuted(next);
            engineRef.current?.setMuted(next);
          }}
          onRespawn={() => engineRef.current?.respawnAtShowroom()}
          onTitle={() => {
            setPhoneOpen(false);
            setCustomizeOpen(false);
            setInspectShoeId(null);
            engineRef.current?.setPhase('title');
          }}
        />
      )}
    </div>
  );
}
