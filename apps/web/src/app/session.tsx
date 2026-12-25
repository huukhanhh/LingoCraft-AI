import { useEffect, createContext, useContext, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { MeResponse } from '@trekmate/shared';
import { signOut } from '../lib/session';
import { safeNextPath } from '../lib/next-path';
import { Avatar, useScreenFocus } from '../components/ui';

export const dashboard = '/app/trips';

// DEF-36. Chỉ dùng để chọn thông báo khi SDK không khôi phục được phiên.
// Không lưu danh tính, không dùng cờ này để cấp quyền.
const ACTIVE_MARK = 'trekmate.hadActiveSession';

export function markActiveSession() {
  try {
    localStorage.setItem(ACTIVE_MARK, '1');
  } catch {
    // Trình duyệt chặn lưu trữ vẫn có thể dùng phiên hiện tại.
  }
}

export function hadActiveSession(): boolean {
  try {
    return localStorage.getItem(ACTIVE_MARK) === '1';
  } catch {
    return false;
  }
}

export function clearActiveSessionMark() {
  try {
    localStorage.removeItem(ACTIVE_MARK);
  } catch {
    // Khi trình duyệt chặn lưu trữ, vẫn cho phép đăng xuất.
  }
}

/** Quá chừng này thì người dùng đã sang việc khác, đăng nhập xong nên vào danh sách chuyến. */
const RETURN_MS = 30 * 60_000;
const isInvite = (path: string) => path.startsWith('/invite/');

/**
 * Nhớ trang để quay lại sau khi đăng nhập. Chỉ nhớ lời mời, hoặc trang đang xem khi phiên của
 * `email` hết hạn. Mở trang khác lúc chưa đăng nhập thì đăng nhập xong vào danh sách chuyến.
 */
export function remember(path: string, email?: string | null) {
  if (isInvite(path) || email)
    sessionStorage.setItem('returnTo', JSON.stringify({ path, email, at: Date.now() }));
}
export const forget = () => sessionStorage.removeItem('returnTo');

/** Trang mở ra sau khi `email` đăng nhập. Tài khoản khác không được đưa vào trang của người trước. */
export function destination(email: string | null) {
  try {
    const saved = JSON.parse(sessionStorage.getItem('returnTo') ?? '{}');
    const usable = isInvite(saved.path) || (!!email && saved.email === email);
    if (usable && Date.now() - saved.at < RETURN_MS) return safeNextPath(saved.path);
  } catch {
    // Dữ liệu cũ hoặc hỏng: coi như chưa nhớ gì
  }
  return dashboard;
}

/** Email của phiên đang mở, để phiên hết hạn thì vẫn biết trang vừa xem là của ai. */
let owner: string | null = null;
export const setOwner = (email: string | null) => {
  owner = email;
};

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
      const inside = /^\/(app|admin)(\/|$)/.test(pathname);
      // Vừa bấm Đăng xuất: màn đang mở gọi API không còn phiên, không phải là hết hạn
      if (!locked && inside && !owner) return;
      if (locked) forget();
      else remember(pathname + search, inside ? owner : null);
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
                clearActiveSessionMark();
                forget();
                setOwner(null);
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
