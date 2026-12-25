import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import type { MeResponse } from '@trekmate/shared';
import { api, ApiError, dropPrefetched, prefetch } from '../lib/api-client';
import { currentEmail } from '../lib/session';
import {
  markActiveSession,
  clearActiveSessionMark,
  forget,
  remember,
  SessionContext,
  setOwner,
  Workspace,
} from './session';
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
    if (!opened.current)
      setGate((previous) => (previous.kind === 'error' ? { kind: 'loading' } : previous));
    const done = (next: Gate) => {
      if (ticket !== version.current) return;
      if (next.kind === 'ok') opened.current = true;
      else dropPrefetched();
      setGate(next);
    };
    try {
      const email = await currentEmail();
      if (ticket !== version.current) return;
      setOwner(email);
      if (!email) {
        remember(here.current);
        const to = clearActiveSessionMark() ? '/auth/account-status?reason=ended' : '/auth/login';
        return done({ kind: 'redirect', to });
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
      markActiveSession();
      forget();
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
      {gate.kind === 'error' ? <Notice error={gate.error} retry={reload} /> : <SessionLoading />}
    </main>
  );
}

/** DEF-39. Chờ cả bước khôi phục Firebase lẫn /me, không huỷ request khi mạng chậm. */
function SessionLoading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="stack py-6">
      <div className={slow ? 'notice-soft row justify-between' : 'sr-only'}>
        <p role="status">{slow ? 'Kết nối đang chậm. Bạn chờ thêm hoặc thử lại.' : 'Đang tải…'}</p>
        {slow && (
          <button type="button" className="secondary" onClick={() => window.location.reload()}>
            Thử lại
          </button>
        )}
      </div>
      <div aria-hidden="true">
        <Loading />
      </div>
    </div>
  );
}
