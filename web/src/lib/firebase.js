/**
 * Firebase for the Second Home website (project: second-home-autism).
 * This web config is public by design: access is controlled by the security
 * rules in ../../../backend/firestore.rules and storage.rules, not by this key.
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

export const app = initializeApp(firebaseConfig);
// Firestore and Storage live in ./firebase-data.js, loaded only when a form is sent.

// Analytics only where the browser supports it (not in private modes that block it).
isSupported()
  .then((ok) => ok && getAnalytics(app))
  .catch(() => {});
