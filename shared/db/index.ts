
import Dexie, { Table } from 'dexie';
import { ScanResult, UserProfile, GamificationState } from '../../types';

// We define the type intersection for the DB instance to ensure TS recognizes Dexie methods and our tables
export type NutriqsDatabase = Dexie & {
  scans: Table<ScanResult, number>;
  userMeta: Table<UserProfile, string>; // Keyed by 'profile'
  gameState: Table<GamificationState, string>; // Keyed by 'game'
};

const db = new Dexie('NutriqsDB') as NutriqsDatabase;

// Version 1: Initial Schema
// Version 2: Update to support Out-of-line keys
// Version 3: Alignment with Engineering Master Plan Phase 1
// 'scans': Changed 'timestamp' to 'createdAt' to match specs. Added 'syncedAt' for offline queue.
// Version 4: Added 'syncStatus' index for SyncManager queries
db.version(4).stores({
  scans: '++id, userId, createdAt, status, pHash, syncedAt, mealType, syncStatus', 
  userMeta: '', // Out-of-line key 'me'
  gameState: '' // Out-of-line key 'me'
});

export { db };

export const initDB = async () => {
  if (!db.isOpen()) {
    await db.open();
  }
};
