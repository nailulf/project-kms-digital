import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
// Initialize Firestore using the specific configured database instance ID
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
// Initialize Authentication
export const auth = getAuth();
