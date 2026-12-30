/**
 * Firebase for the Second Home website (project: second-home-autism).
 * This web config is public by design: access is controlled by the security
 * rules in ../../../backend/firestore.rules, not by this key.
 *
 * VITE_FIREBASE_EMULATORS=1 (used by the end-to-end tests in /e2e) points everything at the local
 * Firebase emulators with a demo project, so tests never touch live data.
 */
import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';

const firebaseConfig = {
  apiKey: 'AIzaSyD3Nat_E7HmrjvmPRBmCjjOR0r8JzoNjVI',
  authDomain: 'second-home-autism.firebaseapp.com',
  projectId: 'second-home-autism',
  storageBucket: 'second-home-autism.firebasestorage.app',
  messagingSenderId: '965155221586',
  appId: '1:965155221586:web:2b9f6512ce69e7e5332f8b',
  measurementId: 'G-7G5F4Q4X7Z',
};

export const useEmulators = import.meta.env.VITE_FIREBASE_EMULATORS === '1';

export const app = initializeApp(useEmulators ? { ...firebaseConfig, projectId: 'demo-second-home' } : firebaseConfig);
// Firestore and Auth live in ./firebase-data.js, loaded after the page paints.

// Analytics only where the browser supports it (not in private modes that block it), and never in tests.
if (!useEmulators) {
  isSupported()
    .then((ok) => ok && getAnalytics(app))
    .catch(() => {});
}
