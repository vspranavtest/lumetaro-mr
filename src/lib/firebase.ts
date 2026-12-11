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
import {
  getFirestore,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
} from 'firebase/firestore';
import type { AdminTeacherRecord, SchoolProfile } from '../types/mr';
import {
  getLocalProfile,
  getLocalSalaries,
  saveLocalProfile,
  saveLocalSalaries,
} from './db';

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

export const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || '').trim().toLowerCase();

export function isAdminEmail(email?: string | null): boolean {
  if (!ADMIN_EMAIL || !email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function getFirebaseRuntimeInfo() {
  return {
    projectId: firebaseConfig.projectId || 'Not configured',
    authDomain: firebaseConfig.authDomain || 'Not configured',
    storageBucket: firebaseConfig.storageBucket || 'Not configured',
    appIdConfigured: Boolean(firebaseConfig.appId),
    adminEmailConfigured: Boolean(ADMIN_EMAIL),
  };
}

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
    ownerName: '',
    ownerDesignation: '',
    ownerPhotoDataUrl: '',
    profileCompleted: false,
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
  const localSalaries = await getLocalSalaries(uid);
  const cached = await getLocalProfile(uid);
  if (cached) {
    return {
      ...cached,
      teachers: (cached.teachers || []).map((t) => ({
        ...t,
        basicPay: localSalaries[t.id] || t.basicPay || '',
      })),
    };
  }

  const profileRef = doc(firestore, 'teachers', uid);
  const snap = await getDoc(profileRef);
  if (snap.exists()) {
    const parsed = snap.data() as SchoolProfile;
    const merged: SchoolProfile = {
      ...parsed,
      teachers: (parsed.teachers || []).map((t) => ({
        ...t,
        basicPay: localSalaries[t.id] || t.basicPay || '',
      })),
    };
    await saveLocalProfile(uid, merged);
    return merged;
  }

  const empty = createEmptyProfile();
  await saveLocalProfile(uid, empty);
  return empty;
}

/**
 * Writes `teachers/{uid}` to Firestore ONLY when the teacher explicitly clicks Save Teacher Details.
 * Basic salary (`basicPay`) is kept ONLY in local IndexedDB (and Drive MR files), never uploaded to Firestore.
 */
export async function saveTeacherProfileExplicit(
  uid: string,
  profile: SchoolProfile
): Promise<SchoolProfile> {
  const salaryMap: Record<string, string> = {};
  const cloudTeachers = (profile.teachers || []).map((t) => {
    if (t.basicPay) {
      salaryMap[t.id] = t.basicPay;
    }
    return { ...t, basicPay: '' };
  });

  await saveLocalSalaries(uid, salaryMap);

  const localUpdated: SchoolProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };
  await saveLocalProfile(uid, localUpdated);

  const cloudUpdated: SchoolProfile = {
    ...localUpdated,
    teachers: cloudTeachers,
  };
  const profileRef = doc(firestore, 'teachers', uid);
  await setDoc(profileRef, cloudUpdated, { merge: true });

  return localUpdated;
}

/**
 * Updates only the teacher's aggregate report counter when they explicitly save an MR to Google Drive.
 */
export async function syncProfileReportCount(
  uid: string,
  totalReports: number,
  periodLabel: string
): Promise<void> {
  const profileRef = doc(firestore, 'teachers', uid);
  await setDoc(
    profileRef,
    {
      reportsSavedCount: totalReports,
      lastReportPeriod: periodLabel,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );
}

/**
 * Admin-only query: fetches all teacher profiles from Firestore and measures latency.
 */
export async function fetchAllTeachersForAdmin(): Promise<{
  records: AdminTeacherRecord[];
  latencyMs: number;
}> {
  const start = performance.now();
  const snap = await getDocs(collection(firestore, 'teachers'));
  const latencyMs = Math.round(performance.now() - start);
  const records: AdminTeacherRecord[] = snap.docs.map((d) => ({
    uid: d.id,
    profile: d.data() as SchoolProfile,
  }));
  return { records, latencyMs };
}

const ADMIN_HIDDEN_LOCAL_KEY = 'lumetaro_admin_hidden_teachers';

/**
 * Loads admin-hidden teacher timestamps (`uid -> hiddenAt ISO`).
 * Never modifies the teacher's own document; falls back to localStorage if admin collection rule isn't published yet.
 */
export async function loadAdminHiddenTeachers(): Promise<Record<string, string>> {
  let localMap: Record<string, string> = {};
  try {
    const raw = localStorage.getItem(ADMIN_HIDDEN_LOCAL_KEY);
    if (raw) localMap = JSON.parse(raw) as Record<string, string>;
  } catch {
    // ignore
  }

  try {
    const prefRef = doc(firestore, 'admin', 'preferences');
    const snap = await getDoc(prefRef);
    if (snap.exists()) {
      const data = snap.data() as { hiddenTeachers?: Record<string, string> };
      const merged = { ...localMap, ...(data.hiddenTeachers || {}) };
      localStorage.setItem(ADMIN_HIDDEN_LOCAL_KEY, JSON.stringify(merged));
      return merged;
    }
  } catch {
    // fallback cleanly to localMap
  }
  return localMap;
}

export async function saveAdminHiddenTeachers(
  hiddenTeachers: Record<string, string>
): Promise<void> {
  localStorage.setItem(ADMIN_HIDDEN_LOCAL_KEY, JSON.stringify(hiddenTeachers));
  try {
    const prefRef = doc(firestore, 'admin', 'preferences');
    await setDoc(prefRef, { hiddenTeachers }, { merge: true });
  } catch {
    // still saved in localStorage
  }
}
