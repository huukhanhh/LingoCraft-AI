import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import type { MeResponse } from '@trekmate/shared';
import { api, ApiError, dropPrefetched, prefetch } from '../lib/api-client';
import { currentEmail } from '../lib/session';
import { remember, SessionContext, Workspace } from './session';
import { Loading, Notice } from '../components/ui';

type Gate =
  | { kind: 'loading' }
  | { kind: 'ok'; profile: MeResponse }
  | { kind: 'redirect'; to: string; state?: unknown }
  | { kind: 'error'; error: ApiError };

/** Dữ liệu màn đầu tiên cần, gọi cùng lúc với `/me` để khỏi chờ nối tiếp. API vẫn tự kiểm quyền. */
function warmUp(pathname: string) {
  const [, id] = /^\/app\/trips\/([\w-]+)(?:\/|$)/.exec(pathname) ?? [null];
  if (pathname === '/app/trips') prefetch('/trips');
  else if (id && id !== 'new') {
    prefetch('/trips/' + id);
    import('../pages/trip/TripPage').catch(() => {});
  }
}

/** US-AUTH-01. Lấy hồ sơ một lần khi vào vùng riêng, luôn kiểm quyền ở API. */
export function RequireActive() {
  const { pathname, search } = useLocation();
  const here = useRef(pathname + search);
  here.current = pathname + search;
  const [gate, setGate] = useState<Gate>({ kind: 'loading' });
  const version = useRef(0);
  const opened = useRef(false);
  const reload = useCallback(async () => {
    const ticket = ++version.current;
    const done = (next: Gate) => {
      if (ticket !== version.current) return;
      if (next.kind === 'ok') opened.current = true;
      else dropPrefetched();
      setGate(next);
    };
    try {
      const email = await currentEmail();
      if (ticket !== version.current) return;
      if (!email) {
        remember(here.current);
        return done({
          kind: 'redirect',
          to: '/auth/login?next=' + encodeURIComponent(here.current),
        });
      }
      const profile = api<MeResponse>('/me');
      if (!opened.current) warmUp(here.current.split('?')[0]!);
      const me = await profile;
      if (ticket !== version.current) return;
      if (me.status === 'pending') {
        remember(here.current);
        return done({
          kind: 'redirect',
          to: '/auth/verify-email',
          state: { email, resendReady: true },
        });
      }
      if (me.status !== 'active')
        return done({ kind: 'redirect', to: '/auth/account-status?reason=locked' });
      sessionStorage.removeItem('returnTo');
      done({ kind: 'ok', profile: me });
    } catch (error) {
      done({
        kind: 'error',
        error:
          error instanceof ApiError
            ? error
            : new ApiError('internal', 'Không tải được hồ sơ. Hãy thử lại.', 500),
      });
    }
  }, []);
  useEffect(() => {
    void reload();
    return () => {
      version.current++;
    };
  }, [reload]);
  // Đổi màn hoặc rời vùng riêng: bỏ câu trả lời chưa dùng, kẻo màn sau hay tài khoản sau nhận dữ liệu cũ
  useEffect(() => dropPrefetched, [pathname]);
  if (gate.kind === 'redirect') return <Navigate to={gate.to} state={gate.state} replace />;
  if (gate.kind === 'ok')
    return (
      <SessionContext.Provider value={{ profile: gate.profile, reload }}>
        <Workspace>
          <Outlet key={gate.profile.uid} />
        </Workspace>
      </SessionContext.Provider>
    );
  return (
    <main className="wrap">
      {gate.kind === 'error' ? <Notice error={gate.error} retry={reload} /> : <Loading />}
    </main>
  );
}
