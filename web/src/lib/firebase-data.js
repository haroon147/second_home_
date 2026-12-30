/**
 * Firestore and Auth — loaded on demand so the first page paints quickly.
 * Everything (including uploaded files) is stored in Firestore.
 * Import this with `await import('./firebase-data')`.
 */
import { app, useEmulators } from './firebase';
import {
  getFirestore, connectFirestoreEmulator, collection, doc, getDoc, getDocs, onSnapshot, query, where, orderBy, limit,
  serverTimestamp, setDoc, writeBatch, arrayUnion,
} from 'firebase/firestore';
import {
  getAuth, connectAuthEmulator, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signOut, sendPasswordResetEmail, updateProfile,
} from 'firebase/auth';

export const db = getFirestore(app);
export const auth = getAuth(app);

if (useEmulators) {
  connectFirestoreEmulator(db, '127.0.0.1', 8181);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
}

export {
  collection, doc, getDoc, getDocs, onSnapshot, query, where, orderBy, limit, serverTimestamp, setDoc, writeBatch, arrayUnion,
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, updateProfile,
};
