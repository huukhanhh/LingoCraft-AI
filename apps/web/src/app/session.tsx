import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  useState,
  useEffect,
  createContext,
  useContext,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router';
import type { Profile } from '@trekmate/shared';
import { auth } from '../lib/firebase';
import { api, ApiError } from '../lib/api-client';
import { Loading, Notice } from '../components/ui';

export const dashboard = '/app/trips';
export function remember(path: string) {
  if (/^\/(app|invite)\/[a-zA-Z0-9_/-]+$/.test(path)) sessionStorage.setItem('returnTo', path);
}
export function destination() {
  const path = sessionStorage.getItem('returnTo');
  return path && /^\/(app|invite)\/[a-zA-Z0-9_/-]+$/.test(path) ? path : dashboard;
}
type Session = {
  profile: Profile | null | undefined;
  reload: () => Promise<void>;
  error?: ApiError;
};
const Context = createContext<Session>({ profile: undefined, reload: async () => {} });
export const useSession = () => useContext(Context);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [profile, set] = useState<Profile | null>();
  const [error, fail] = useState<ApiError>();
  const [offline, setOffline] = useState(!navigator.onLine);
  const version = useRef(0);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const reload = useCallback(async () => {
    const ticket = ++version.current;
    fail(undefined);
    const user = auth?.currentUser;
    if (!user) {
      set(null);
      return;
    }
    try {
      const data = await api<Profile>('/me');
      if (data.status === 'active' && (await user.getIdTokenResult()).claims.status !== 'active')
        await user.getIdToken(true);
      if (ticket === version.current) set(data);
    } catch (e) {
      if (ticket === version.current)
        fail(e instanceof ApiError ? e : new ApiError('internal', 'Không tải được hồ sơ.', 500));
    }
  }, []);
  useEffect(() => {
    if (!auth) {
      set(null);
      return;
    }
    return onAuthStateChanged(auth, () => {
      void reload();
    });
  }, [reload]);
  useEffect(() => {
    function connection() {
      setOffline(!navigator.onLine);
    }
    function stop(event: Event) {
      const locked = (event as CustomEvent).detail === 'account-locked';
      if (!locked) remember(window.location.pathname);
      version.current++;
      set(null);
      fail(undefined);
      if (auth) void signOut(auth);
      navigate('/auth/account-status?reason=' + (locked ? 'locked' : 'expired'), { replace: true });
    }
    window.addEventListener('session-error', stop);
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    return () => {
      window.removeEventListener('session-error', stop);
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
    };
  }, [navigate]);
  return (
    <Context.Provider value={{ profile, reload, error }}>
      {offline && (
        <div className="notice" role="alert">
          Mất kết nối mạng. Dữ liệu đang nhập vẫn được giữ lại.
        </div>
      )}
      <header>
        <div className="wrap flex items-center justify-between gap-3">
          <Link to={profile?.status === 'active' ? dashboard : '/'} className="brand">
            <img src="/favicon.svg" width="34" height="34" alt="" />
            TrekMate
          </Link>
          {profile ? (
            <nav>
              {profile.status === 'active' && <Link to="/app/preferences">Sở thích</Link>}
              <button
                className="bare"
                onClick={async () => {
                  sessionStorage.removeItem('returnTo');
                  if (auth) await signOut(auth);
                  navigate('/auth/login', { replace: true });
                }}
              >
                Đăng xuất
              </button>
            </nav>
          ) : (
            pathname !== '/auth/login' && (
              <Link className="btn secondary" to="/auth/login">
                Đăng nhập
              </Link>
            )
          )}
        </div>
      </header>
      {error ? (
        <main className="wrap">
          <Notice error={error} retry={reload} />
        </main>
      ) : (
        children
      )}
    </Context.Provider>
  );
}
export function Protected() {
  const { profile } = useSession();
  const { pathname } = useLocation();
  useEffect(() => {
    if (profile?.status === 'active') sessionStorage.removeItem('returnTo');
    else if (profile !== undefined) remember(pathname);
  }, [profile, pathname]);
  if (profile === undefined) return <Loading />;
  if (!profile) return <Navigate replace to="/auth/login" />;
  if (profile.status !== 'active') return <Navigate replace to="/auth/verify-email" />;
  return (
    <main className="wrap">
      <Outlet key={profile.uid} />
    </main>
  );
}
