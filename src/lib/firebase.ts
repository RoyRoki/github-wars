import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getAuth, GithubAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User, Auth } from 'firebase/auth';
import { getDatabase, ref, set, get, onValue, push, serverTimestamp, Database } from 'firebase/database';

const isClient = typeof window !== 'undefined';

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'gitwar-fdfa1';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'dummy_key',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || `${projectId}.firebaseapp.com`,
  projectId: projectId,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || `${projectId}.appspot.com`,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '123456789',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:123456789:web:abc',
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || `https://${projectId}-default-rtdb.firebaseio.com`,
};

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let database: Database | undefined;
let githubProvider: GithubAuthProvider | undefined;

if (isClient) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
    auth = getAuth(app);
    database = getDatabase(app);
    githubProvider = new GithubAuthProvider();
    githubProvider.addScope('read:user');
    githubProvider.addScope('user:email');
    githubProvider.addScope('repo');
  } catch {
    console.warn('Firebase initialization skipped during SSR');
  }
}

export { app, auth, database, githubProvider, ref, set, get, onValue, push, serverTimestamp };
export { signInWithPopup, signOut, onAuthStateChanged };
export type { User };
