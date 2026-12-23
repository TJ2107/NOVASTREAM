import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { initializeFirestore, setLogLevel } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

// Suppress benign warn-level WebChannel 'Listen' stream rotation notices emitted behind proxies/iframes
// while keeping real Firestore errors visible.
setLogLevel('error');

const app = initializeApp(firebaseConfig);

// Initialize Firestore with forced long-polling and a 15s hanging-GET rotation timeout
// to prevent proxy/iframe idle timeouts from dropping the WebChannel 'Listen' stream.
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  experimentalLongPollingOptions: {
    timeoutSeconds: 15
  }
}, firebaseConfig.firestoreDatabaseId);

export const auth = getAuth(app);

