import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getAI, getGenerativeModel, GoogleAIBackend } from "firebase/ai";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);

// Several parts of the app sign in anonymously when nobody is signed in. If
// each called signInAnonymously on its own, a fresh page load could create
// several anonymous accounts at once; the last one wins and anything saved
// under the others seems to disappear. Share one sign-in instead.
let signingIn: Promise<unknown> | null = null;
export function ensureAnonymousSignIn(): Promise<unknown> {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  signingIn ??= signInAnonymously(auth).finally(() => {
    signingIn = null;
  });
  return signingIn;
}

const ai = getAI(app, { backend: new GoogleAIBackend() });
export const analyticsModel = getGenerativeModel(ai, {
  model: "gemini-2.5-flash",
});
