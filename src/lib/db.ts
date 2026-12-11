import Dexie, { type Table } from 'dexie';
import type { MonthlyReturnData, SchoolProfile } from '../types/mr';

export interface CachedProfileRecord {
  uid: string;
  profile: SchoolProfile;
  cachedAt: string;
}

export interface LocalDraftRecord {
  key: string; // e.g. 'active_draft'
  data: MonthlyReturnData;
  updatedAt: string;
}

export interface LocalSalaryRecord {
  uid: string;
  salaries: Record<string, string>; // teacherId -> basicPay (never sent to Firestore)
  updatedAt: string;
}

class LumetaroDB extends Dexie {
  profiles!: Table<CachedProfileRecord, string>;
  drafts!: Table<LocalDraftRecord, string>;
  salaries!: Table<LocalSalaryRecord, string>;

  constructor() {
    super('LumetaroLocalDB');
    this.version(2).stores({
      profiles: 'uid, cachedAt',
      drafts: 'key, updatedAt',
      salaries: 'uid, updatedAt',
    });
  }
}

export const db = new LumetaroDB();

export async function getLocalProfile(uid: string): Promise<SchoolProfile | null> {
  const record = await db.profiles.get(uid);
  return record ? record.profile : null;
}

export async function saveLocalProfile(uid: string, profile: SchoolProfile): Promise<void> {
  await db.profiles.put({
    uid,
    profile,
    cachedAt: new Date().toISOString(),
  });
}

export async function getLocalSalaries(uid: string): Promise<Record<string, string>> {
  const record = await db.salaries.get(uid);
  return record ? record.salaries : {};
}

export async function saveLocalSalaries(
  uid: string,
  salaries: Record<string, string>
): Promise<void> {
  await db.salaries.put({
    uid,
    salaries,
    updatedAt: new Date().toISOString(),
  });
}

export async function getLocalDraft(key = 'active_draft'): Promise<MonthlyReturnData | null> {
  const record = await db.drafts.get(key);
  return record ? record.data : null;
}

export async function saveLocalDraft(data: MonthlyReturnData, key = 'active_draft'): Promise<void> {
  await db.drafts.put({
    key,
    data: { ...data, updatedAt: new Date().toISOString() },
    updatedAt: new Date().toISOString(),
  });
}

export async function clearLocalDraft(key = 'active_draft'): Promise<void> {
  await db.drafts.delete(key);
}
