import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useParams } from 'react-router';
import type { TripView } from '@trekmate/shared';
import { dashboard, useSession } from '../../app/session';
import { Icon, type IconName } from '../../components/Icon';
import { dates, Loading, Notice, useScreenFocus } from '../../components/ui';
import { api, ApiError } from '../../lib/api-client';
import { countdown, tripGone, type TripWorkspace } from './trip-context';

export function TripPage() {
  const { tripId = '' } = useParams();
  return <WorkspacePage key={tripId} id={tripId} />;
}
const parents: Record<string, string> = {
  ai: 'itinerary',
  map: 'itinerary',
  places: 'itinerary',
  expenses: 'budget',
  settlement: 'budget',
};
const tabs: { to: string; label: string; icon: IconName }[] = [
  { to: '', label: 'Tổng quan', icon: 'home' },
  { to: 'itinerary', label: 'Lịch trình', icon: 'calendar' },
  { to: 'tasks', label: 'Công việc', icon: 'tasks' },
  { to: 'members', label: 'Thành viên', icon: 'users' },
  { to: 'budget', label: 'Ngân sách', icon: 'wallet' },
];
function WorkspacePage({ id }: { id: string }) {
  const { profile } = useSession();
  const [trip, set] = useState<TripView>();
  const [error, fail] = useState<ApiError>();
  const [deleteSent, setDeleteSent] = useState(false);
  const [message, announce] = useState('');
  const path = '/trips/' + encodeURIComponent(id);
  // /app/trips/:tripId/<màn>: tab sáng ở cả các màn con
  const { pathname } = useLocation();
  const screen = pathname.split('/')[4] ?? '';
  const tab = parents[screen] ?? screen;
  const content = useScreenFocus<HTMLDivElement>(pathname);
  const version = useRef(0);
  const shown = useRef(0);
  const refresh = useCallback(async () => {
    const ticket = ++version.current;
    try {
      const value = await api<TripView>(path);
      // Bỏ câu trả lời cũ hơn bản đang hiện. Không chờ yêu cầu mới nhất, vì listener gọi thêm liên tục.
      if (ticket > shown.current) {
        shown.current = ticket;
        set(value);
        fail(undefined);
      }
    } catch (e) {
      if (ticket > shown.current && e instanceof ApiError) {
        if (e.status === 403 || e.status === 404) {
          // Đã mất quyền xem: câu trả lời gửi trước, tới sau không được hiện lại chuyến.
          shown.current = ticket;
          set(undefined);
        }
        fail(e);
      }
    }
  }, [path]);
  useEffect(() => {
    void refresh();
    return () => {
      shown.current = version.current;
    };
  }, [refresh]);
  // Dữ liệu ban đầu qua API. Khi WebChannel không khả dụng, lấy lại bằng API đến khi listener kết nối.
  const ready = !!trip;
  useEffect(() => {
    if (!ready) return;
    const synced = new Set<string>();
    let timer: number;
    let stop: (() => void) | undefined;
    let active = true;
    let sources = Infinity;
    void import('../../lib/live-trip')
      .then(({ watchTrip, LIVE_SOURCES }) => {
        if (!active) return;
        sources = LIVE_SOURCES;
        stop = watchTrip(id, {
          trip() {
            synced.add('trip');
            clearTimeout(timer);
            timer = window.setTimeout(() => void refresh(), 120);
          },
          list(name, rows, changedBy) {
            if (
              name === 'tasks' &&
              synced.has(name) &&
              changedBy.some((uid) => uid !== profile?.uid)
            )
              announce('Một thành viên vừa cập nhật công việc.');
            synced.add(name);
            set((old) => old && { ...old, [name]: rows });
          },
          lost: (name) => synced.delete(name),
        });
      })
      // Tải SDK lỗi thì vẫn còn vòng lấy lại bằng API bên dưới
      .catch(() => {});
    const poll = setInterval(() => {
      if (synced.size < sources && navigator.onLine) void refresh();
    }, 3000);
    return () => {
      active = false;
      stop?.();
      clearInterval(poll);
      clearTimeout(timer);
    };
  }, [ready, id, profile?.uid, refresh]);
  if (!trip && deleteSent && tripGone(error)) return <Navigate to={dashboard} replace />;
  if (!trip)
    return error ? (
      <section className="stack">
        <Link to={dashboard}>← Chuyến đi của tôi</Link>
        {error.status === 403 ? (
          <h1>403 · Bạn không có quyền xem chuyến này</h1>
        ) : (
          <Notice error={error} retry={refresh} />
        )}
      </section>
    ) : (
      <Loading />
    );
  const owner = trip.organizerId === profile?.uid;
  return (
    <section className="trip">
      <div className="flex items-center justify-between gap-3">
        <Link to={dashboard}>← Chuyến đi của tôi</Link>
        <small className="tag">{owner ? 'Người tổ chức' : 'Thành viên'}</small>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl tablet:text-3xl">{trip.name}</h1>
          {/* Điện thoại: màn con chỉ giữ tên chuyến để nội dung lên cao */}
          <p className={'mt-1' + (screen ? ' max-tablet:hidden' : '')}>
            {trip.destination} · {dates(trip.startDate, trip.endDate)} · {trip.travelerCount} người
            · <strong className="text-brand">{countdown(trip)}</strong>
          </p>
        </div>
        {owner && !screen && (
          <Link className="btn" to="ai">
            ✦ Tạo lịch bằng AI
          </Link>
        )}
      </div>
      <nav className="tabs" aria-label="Các mục của chuyến">
        {tabs.map(({ to, label, icon }) => (
          <Link
            to={to}
            key={to}
            className={tab === to ? 'active' : ''}
            aria-current={tab === to ? 'page' : undefined}
          >
            <Icon name={icon} />
            {label}
          </Link>
        ))}
      </nav>
      <Notice error={error} retry={refresh} />
      {message && (
        <div
          role="status"
          className="bg-brand-soft rounded-control flex items-center justify-between gap-3 px-4"
        >
          {message}
          <button className="bare shrink-0" onClick={() => announce('')}>
            Đóng
          </button>
        </div>
      )}
      <div ref={content} tabIndex={-1} className="stack gap-5 outline-none">
        <Outlet
          context={
            {
              trip,
              owner,
              path,
              refresh,
              onDeleteSent: () => setDeleteSent(true),
            } satisfies TripWorkspace
          }
        />
      </div>
    </section>
  );
}
