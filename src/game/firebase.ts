import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  type LocalPresenceState,
  MULTIPLAYER_ROOM,
  sanitizeCloudSave,
  sanitizeDisplayName,
  sanitizeHeroMode,
  sanitizePresencePayload,
  sanitizeSlug,
} from './firebaseSanitize';
import type { HeroMode, SaveData, WeaponId } from './types';

const app = initializeApp(firebaseConfig);
/* CRITICAL: Always pass the explicit provisioned firestoreDatabaseId */
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface OnlinePlayerState {
  uid: string;
  displayName: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  heroMode: HeroMode;
  outfit: string;
  inVehicle: boolean;
  isSuperFlying: boolean;
  isWebSwinging: boolean;
  isEyeLaser: boolean;
  updatedAtMs: number;
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return null;
    }
    throw error;
  }
}

export async function signOutAccount(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (uid) {
    await clearMyPresence(uid);
  }
  await signOut(auth);
}

const cloudSaveExistsMap = new Map<string, boolean>();
const presenceExistsMap = new Map<string, boolean>();

export async function loadCloudSave(uid: string): Promise<Partial<SaveData> | null> {
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    cloudSaveExistsMap.set(uid, snap.exists());
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      cash: typeof d.cash === 'number' ? d.cash : undefined,
      bestCash: typeof d.bestCash === 'number' ? d.bestCash : undefined,
      ownedPaints: Array.isArray(d.ownedPaints) ? (d.ownedPaints as string[]) : undefined,
      ownedOutfits: Array.isArray(d.ownedOutfits) ? (d.ownedOutfits as string[]) : undefined,
      ownedWeapons: Array.isArray(d.ownedWeapons) ? (d.ownedWeapons as WeaponId[]) : undefined,
      selectedPaint: typeof d.selectedPaint === 'string' ? d.selectedPaint : undefined,
      selectedOutfit: typeof d.selectedOutfit === 'string' ? d.selectedOutfit : undefined,
      collectiblesFound: Array.isArray(d.collectiblesFound)
        ? (d.collectiblesFound as number[])
        : undefined,
      heroMode: sanitizeHeroMode(d.heroMode),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudSave(uid: string, displayName: string, save: SaveData): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return;

  const path = `players/${uid}`;
  const ref = doc(db, 'players', uid);
  const clean = sanitizeCloudSave(save, displayName);

  try {
    let exists = cloudSaveExistsMap.get(uid);
    if (exists === undefined) {
      const snap = await getDoc(ref);
      exists = snap.exists();
      cloudSaveExistsMap.set(uid, exists);
    }

    if (exists) {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      cloudSaveExistsMap.set(uid, true);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function publishMyPresence(uid: string, state: LocalPresenceState): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return;

  const path = `presence/${uid}`;
  const ref = doc(db, 'presence', uid);
  const clean = sanitizePresencePayload(state);

  try {
    let exists = presenceExistsMap.get(uid);
    if (exists === undefined) {
      const snap = await getDoc(ref);
      exists = snap.exists();
      presenceExistsMap.set(uid, exists);
    }

    if (exists) {
      await updateDoc(ref, {
        displayName: clean.displayName,
        active: true,
        x: clean.x,
        y: clean.y,
        z: clean.z,
        yaw: clean.yaw,
        heroMode: clean.heroMode,
        outfit: clean.outfit,
        inVehicle: clean.inVehicle,
        isSuperFlying: clean.isSuperFlying,
        isWebSwinging: clean.isWebSwinging,
        isEyeLaser: clean.isEyeLaser,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      presenceExistsMap.set(uid, true);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearMyPresence(uid: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || user.uid !== uid || !user.emailVerified) return;
  const path = `presence/${uid}`;
  try {
    await deleteDoc(doc(db, 'presence', uid));
    presenceExistsMap.set(uid, false);
  } catch (error) {
    console.warn('Could not clear presence doc:', error);
    void path;
  }
}

export function subscribeOnlinePlayers(
  myUid: string,
  onUpdate: (players: OnlinePlayerState[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const path = 'presence';
  const q = query(
    collection(db, 'presence'),
    where('room', '==', MULTIPLAYER_ROOM),
    where('active', '==', true),
    limit(16),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const others: OnlinePlayerState[] = [];
      for (const docSnap of snapshot.docs) {
        if (docSnap.id === myUid) continue;
        const d = docSnap.data();
        const ts = d.updatedAt?.toMillis?.() ?? now;
        // Skip stale ghost sessions older than 90 seconds
        if (now - ts > 90000) continue;
        others.push({
          uid: docSnap.id,
          displayName: sanitizeDisplayName(d.displayName, 32),
          x: typeof d.x === 'number' ? d.x : 0,
          y: typeof d.y === 'number' ? d.y : 0,
          z: typeof d.z === 'number' ? d.z : 0,
          yaw: typeof d.yaw === 'number' ? d.yaw : 0,
          heroMode: sanitizeHeroMode(d.heroMode),
          outfit: sanitizeSlug(d.outfit, 'cream', 32),
          inVehicle: Boolean(d.inVehicle),
          isSuperFlying: Boolean(d.isSuperFlying),
          isWebSwinging: Boolean(d.isWebSwinging),
          isEyeLaser: Boolean(d.isEyeLaser),
          updatedAtMs: ts,
        });
      }
      onUpdate(others);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    },
  );
}
