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
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CharacterConfig, PhoneMessage } from '../game/types';

// Initialize Firebase using the provisioned database ID (never default)
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Structured Firestore Error Handling (required by skill)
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

// Startup connectivity test (required by skill)
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

// --- Blueprint-synced sanitization constants ---
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const ID_RE = /^[a-zA-Z0-9_-]+$/;
const HAIR_STYLES = new Set<CharacterConfig['hairStyle']>(['ponytail', 'long', 'bun']);
const OUTFIT_STYLES = new Set<CharacterConfig['outfitStyle']>(['kurti', 'fusion', 'street']);

function sanitizeHex(value: string, fallback: string): string {
  return typeof value === 'string' && value.length >= 4 && value.length <= 16 && HEX_COLOR_RE.test(value)
    ? value
    : fallback;
}

function sanitizeId(value: string, fallback: string, maxLen = 48): string {
  return typeof value === 'string' && value.length >= 1 && value.length <= maxLen && ID_RE.test(value)
    ? value
    : fallback;
}

export function sanitizeCharacterConfig(cfg: CharacterConfig): CharacterConfig {
  return {
    skinColor: sanitizeHex(cfg.skinColor, '#d99e76'),
    hairStyle: HAIR_STYLES.has(cfg.hairStyle) ? cfg.hairStyle : 'ponytail',
    hairColor: sanitizeHex(cfg.hairColor, '#1f1614'),
    outfitStyle: OUTFIT_STYLES.has(cfg.outfitStyle) ? cfg.outfitStyle : 'kurti',
    topColor: sanitizeHex(cfg.topColor, '#c92a54'),
    bottomColor: sanitizeHex(cfg.bottomColor, '#f4efe6'),
    dupattaColor: sanitizeHex(cfg.dupattaColor, '#eab308'),
    equippedShoeId: sanitizeId(cfg.equippedShoeId, 'dd-aero-pulse', 48),
  };
}

export function sanitizeOwnedShoes(list: string[]): string[] {
  const unique = Array.from(
    new Set(
      list
        .filter((id) => typeof id === 'string' && id.length >= 2 && id.length <= 48 && ID_RE.test(id)),
    ),
  ).slice(0, 20);
  return unique.length > 0 ? unique : ['dd-aero-pulse'];
}

export interface CloudPlayerSave {
  ownerId: string;
  displayName: string;
  coins: number;
  ownedShoeIds: string[];
  character: CharacterConfig;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function loadCloudSave(user: User): Promise<CloudPlayerSave | null> {
  const path = `players/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', user.uid));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<CloudPlayerSave>;
    if (!data.character || typeof data.coins !== 'number' || !Array.isArray(data.ownedShoeIds)) {
      return null;
    }
    return {
      ownerId: user.uid,
      displayName: typeof data.displayName === 'string' ? data.displayName.slice(0, 60) : 'Divyanshu',
      coins: Math.max(0, Math.min(10000000, Math.round(data.coins))),
      ownedShoeIds: sanitizeOwnedShoes(data.ownedShoeIds),
      character: sanitizeCharacterConfig(data.character),
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudProgress(
  user: User,
  payload: {
    coins: number;
    ownedShoeIds: string[];
    character: CharacterConfig;
  },
  existsAlready: boolean,
): Promise<void> {
  const path = `players/${user.uid}`;
  const cleanName = (user.displayName || 'Divyanshu Player').trim().slice(0, 60) || 'Divyanshu Player';
  const cleanCoins = Math.max(0, Math.min(10000000, Math.round(payload.coins)));
  const cleanShoes = sanitizeOwnedShoes(payload.ownedShoeIds);
  const cleanChar = sanitizeCharacterConfig(payload.character);

  try {
    if (existsAlready) {
      await updateDoc(doc(db, 'players', user.uid), {
        displayName: cleanName,
        coins: cleanCoins,
        ownedShoeIds: cleanShoes,
        character: cleanChar,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'players', user.uid), {
        ownerId: user.uid,
        displayName: cleanName,
        coins: cleanCoins,
        ownedShoeIds: cleanShoes,
        character: cleanChar,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function savePhoneMessageToCloud(
  user: User,
  contactId: string,
  msg: PhoneMessage,
): Promise<void> {
  const safeId = sanitizeId(msg.id, `msg-${Date.now()}`, 64);
  const path = `players/${user.uid}/messages/${safeId}`;
  const safeContact = sanitizeId(contactId, 'rajesh', 32);
  const safeText = msg.text.trim().slice(0, 280);
  if (!safeText) return;

  try {
    await setDoc(doc(db, 'players', user.uid, 'messages', safeId), {
      ownerId: user.uid,
      contactId: safeContact,
      sender: msg.sender === 'me' ? 'me' : 'them',
      text: safeText,
      time: (msg.time || '12:00').slice(0, 10),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadPhoneMessagesFromCloud(
  user: User,
): Promise<Array<PhoneMessage & { contactId: string }>> {
  const path = `players/${user.uid}/messages`;
  try {
    const q = query(
      collection(db, 'players', user.uid, 'messages'),
      where('ownerId', '==', user.uid),
      orderBy('createdAt', 'asc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        contactId: String(data.contactId ?? 'rajesh'),
        sender: data.sender === 'me' ? 'me' : 'them',
        text: String(data.text ?? ''),
        time: String(data.time ?? '12:00'),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
