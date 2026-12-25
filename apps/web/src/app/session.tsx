import { useEffect, createContext, useContext, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { MeResponse } from '@trekmate/shared';
import { signOut } from '../lib/session';
import { safeNextPath } from '../lib/next-path';
import { Avatar, useScreenFocus } from '../components/ui';

export const dashboard = '/app/trips';
export function remember(path: string) {
  if (/^\/(app|invite|admin)(\/|$)/.test(path))
    sessionStorage.setItem('returnTo', safeNextPath(path));
}
export function destination() {
  return safeNextPath(sessionStorage.getItem('returnTo'));
}

export const SessionContext = createContext<{
  profile: MeResponse | null;
  reload: () => Promise<void>;
}>({ profile: null, reload: async () => {} });
export const useSession = () => useContext(SessionContext);

// US-AUTH-05, SYS-01. Giữ nguyên form khi mất mạng. Mọi màn đều nhận lỗi phiên từ API.
export function SessionEvents() {
  const [offline, setOffline] = useState(!navigator.onLine);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  useEffect(() => {
    function connection() {
      setOffline(!navigator.onLine);
    }
    function stop(event: Event) {
      const locked = (event as CustomEvent).detail === 'account-locked';
      if (locked) sessionStorage.removeItem('returnTo');
      else remember(pathname + search);
      void signOut().catch(() => undefined);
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
  }, [navigate, pathname, search]);
  return offline ? (
    <div role="alert" className="notice sticky top-0 z-50 rounded-none shadow-md">
      Mất kết nối mạng. Dữ liệu đang nhập vẫn được giữ lại.
    </div>
  ) : null;
}

export function Workspace({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { profile } = useSession();
  // Trong một chuyến, TripPage tự đưa con trỏ vào nội dung của từng mục
  const screen = useLocation().pathname.split('/').slice(0, 4).join('/');
  const main = useScreenFocus<HTMLElement>(screen);
  return (
    <>
      <a className="skip" href="#noi-dung">
        Bỏ qua tới nội dung
      </a>
      <header>
        <div className="wrap flex flex-wrap items-center justify-between gap-x-2">
          <Link className="brand" to={dashboard}>
            <img src="/favicon.svg" width="34" height="34" alt="" />
            TrekMate
          </Link>
          <nav className="ml-auto flex-nowrap whitespace-nowrap" aria-label="Tài khoản">
            {profile?.role === 'admin' && <Link to="/admin">Quản trị</Link>}
            <Link to="/app/preferences">Sở thích</Link>
            <button
              className="bare"
              onClick={async () => {
                sessionStorage.removeItem('returnTo');
                await signOut();
                navigate('/auth/login', { replace: true });
              }}
            >
              Đăng xuất
            </button>
            <Link to="/app/profile" aria-label="Hồ sơ cá nhân" className="max-tablet:hidden">
              <Avatar name={profile?.displayName ?? ''} url={profile?.avatarUrl} />
            </Link>
          </nav>
        </div>
      </header>
      <main id="noi-dung" ref={main} tabIndex={-1} className="wrap outline-none">
        {children}
      </main>
    </>
  );
}
