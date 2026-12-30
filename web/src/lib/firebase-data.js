// Firestore + Storage. Imported on demand by ./submit.js so pages without forms stay light.
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { app } from './firebase';

export { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
export { ref, uploadBytes } from 'firebase/storage';

export const db = getFirestore(app);
export const storage = getStorage(app);
