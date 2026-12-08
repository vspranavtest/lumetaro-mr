import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  setPersistence,
  browserLocalPersistence,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import type { SchoolProfile } from '../types/mr';
import { getLocalProfile, saveLocalProfile } from './db';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

const app = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const firestore = getFirestore(app);

// Persist auth locally across browser restarts
setPersistence(auth, browserLocalPersistence).catch(() => {
  // Ignore if unsupported in restricted environments
});

const googleProvider = new GoogleAuthProvider();
googleProvider.addScope('https://www.googleapis.com/auth/drive.file');
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

const DRIVE_TOKEN_KEY = 'lumetaro_drive_access_token';
const DRIVE_TOKEN_EXPIRY_KEY = 'lumetaro_drive_token_expiry';

export function storeDriveAccessToken(token: string): void {
  sessionStorage.setItem(DRIVE_TOKEN_KEY, token);
  sessionStorage.setItem(DRIVE_TOKEN_EXPIRY_KEY, String(Date.now() + 55 * 60 * 1000));
}

export function getStoredDriveAccessToken(): string | null {
  const token = sessionStorage.getItem(DRIVE_TOKEN_KEY);
  const expiry = Number(sessionStorage.getItem(DRIVE_TOKEN_EXPIRY_KEY) || '0');
  if (!token || Date.now() > expiry) {
    return null;
  }
  return token;
}

export async function signInWithGoogle(): Promise<{ user: User; accessToken: string | null }> {
  const result = await signInWithPopup(auth, googleProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const accessToken = credential?.accessToken ?? null;
  if (accessToken) {
    storeDriveAccessToken(accessToken);
  }
  return { user: result.user, accessToken };
}

/**
 * Silent/interactive re-auth helper when the Drive OAuth access token expires.
 */
export async function ensureDriveAccessToken(): Promise<string> {
  const existing = getStoredDriveAccessToken();
  if (existing) return existing;

  const reauthProvider = new GoogleAuthProvider();
  reauthProvider.addScope('https://www.googleapis.com/auth/drive.file');
  if (auth.currentUser?.email) {
    reauthProvider.setCustomParameters({ login_hint: auth.currentUser.email });
  }
  const result = await signInWithPopup(auth, reauthProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  const token = credential?.accessToken;
  if (!token) {
    throw new Error('Could not obtain Google Drive access token. Please sign in again.');
  }
  storeDriveAccessToken(token);
  return token;
}

export async function signOutUser(): Promise<void> {
  sessionStorage.removeItem(DRIVE_TOKEN_KEY);
  sessionStorage.removeItem(DRIVE_TOKEN_EXPIRY_KEY);
  await firebaseSignOut(auth);
}

export function createEmptyProfile(): SchoolProfile {
  return {
    schoolName: '',
    udiseCode: '',
    district: '',
    block: '',
    villagePanchayat: '',
    schoolType: 'Government Primary School',
    medium: 'Tamil',
    headmasterName: '',
    headmasterPhone: '',
    teachers: [],
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Reads `teachers/{uid}` from Firestore ONLY ONCE if local IndexedDB cache is empty.
 */
export async function loadTeacherProfileOnce(uid: string): Promise<SchoolProfile> {
  const cached = await getLocalProfile(uid);
  if (cached) {
    return cached;
  }

  const profileRef = doc(firestore, 'teachers', uid);
  const snap = await getDoc(profileRef);
  if (snap.exists()) {
    const parsed = snap.data() as SchoolProfile;
    await saveLocalProfile(uid, parsed);
    return parsed;
  }

  const empty = createEmptyProfile();
  await saveLocalProfile(uid, empty);
  return empty;
}

/**
 * Writes `teachers/{uid}` to Firestore ONLY when the teacher explicitly clicks Save Teacher Details.
 */
export async function saveTeacherProfileExplicit(
  uid: string,
  profile: SchoolProfile
): Promise<SchoolProfile> {
  const updated: SchoolProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  await saveLocalProfile(uid, updated);

  const profileRef = doc(firestore, 'teachers', uid);
  await setDoc(profileRef, updated);

  return updated;
}
