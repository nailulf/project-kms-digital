import { 
  doc, 
  getDocFromServer, 
  setDoc, 
  getDoc, 
  collection, 
  getDocs, 
  deleteDoc, 
  onSnapshot 
} from 'firebase/firestore';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  User as FirebaseUser 
} from 'firebase/auth';
import { db, auth } from './firebase';
import { BabyInfo, GameStats, GrowthRecord, VaccineItem, MilestoneItem, MilkIntake, MPASIRecipe } from './types';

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
  }
}

// Global Exception Mapping Handler conforming to standard blueprint
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error Captured:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// CRITICAL CONSTRAINT: Test Firestore connection at startup
export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn("Firestore Client offline warning: Mohon periksa koneksi internet Anda.");
    }
  }
}

// Run connection test
testConnection();

// --- Authentication Operations ---
const googleProvider = new GoogleAuthProvider();

export async function loginWithGoogle(): Promise<FirebaseUser | null> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (err: any) {
    if (
      err?.code === 'auth/popup-closed-by-user' || 
      err?.code === 'auth/cancelled-popup-request' ||
      err?.message?.includes('popup-closed-by-user') ||
      err?.message?.includes('cancelled-popup-request')
    ) {
      console.warn("Proses login ditutup atau dibatalkan oleh pengguna.");
      return null;
    }
    console.error("Auth Fail", err);
    throw err;
  }
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

// --- Data Synchronizer Commands ---

// Saves User root document (baby & gameStats)
export async function saveUserData(userId: string, data: { baby: BabyInfo; gameStats: GameStats }): Promise<void> {
  const path = `users/${userId}`;
  try {
    await setDoc(doc(db, 'users', userId), {
      userId,
      baby: data.baby,
      gameStats: data.gameStats,
      updatedAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Saves a growth record
export async function saveGrowthRecord(userId: string, record: GrowthRecord): Promise<void> {
  const path = `users/${userId}/growthRecords/${record.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'growthRecords', record.id), {
      ...record,
      createdAt: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Deletes a growth record
export async function deleteGrowthRecord(userId: string, recordId: string): Promise<void> {
  const path = `users/${userId}/growthRecords/${recordId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'growthRecords', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Saves custom recipes
export async function saveRecipeRecord(userId: string, recipe: MPASIRecipe): Promise<void> {
  const path = `users/${userId}/recipes/${recipe.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'recipes', recipe.id), recipe);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Saves single vaccine status
export async function saveVaccineRecord(userId: string, item: VaccineItem): Promise<void> {
  const path = `users/${userId}/vaccines/${item.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'vaccines', item.id), item);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Saves single milestone item
export async function saveMilestoneRecord(userId: string, item: MilestoneItem): Promise<void> {
  const path = `users/${userId}/milestones/${item.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'milestones', item.id), item);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Saves milk intake log
export async function saveMilkIntakeRecord(userId: string, log: MilkIntake): Promise<void> {
  const path = `users/${userId}/milkIntakes/${log.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'milkIntakes', log.id), log);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Deletes milk intake log
export async function deleteMilkIntakeRecord(userId: string, logId: string): Promise<void> {
  const path = `users/${userId}/milkIntakes/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'milkIntakes', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
