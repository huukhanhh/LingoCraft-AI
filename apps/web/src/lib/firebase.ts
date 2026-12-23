import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { ApiError, setTokenGetter } from './api-client';
const config = import.meta.env.VITE_FIREBASE_CONFIG;
const demo = import.meta.env.DEV && !config;
const app =
  config || demo
    ? initializeApp(
        config
          ? JSON.parse(config)
          : { apiKey: 'demo-key', projectId: 'demo-trekmate', authDomain: 'localhost' },
      )
    : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
if (demo && auth && db) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
setTokenGetter(async () => {
  if (!auth?.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken();
  } catch (e) {
    const code = (e as { code?: string }).code;
    if (code === 'auth/network-request-failed')
      throw new ApiError('internal', 'Không thể kết nối. Hãy thử lại.', 0);
    const error = new ApiError(
      code === 'auth/user-disabled' ? 'account-locked' : 'session-expired',
      'Phiên không còn hiệu lực.',
      401,
    );
    window.dispatchEvent(new CustomEvent('session-error', { detail: error.code }));
    throw error;
  }
});
