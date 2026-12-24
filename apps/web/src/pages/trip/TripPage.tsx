import { useEffect, useState, useCallback, useRef } from 'react';
import { Link, Outlet, useLocation, useParams, useOutletContext, useNavigate } from 'react-router';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { QRCodeSVG } from 'qrcode.react';
import { dayCount, type TripView } from '@trekmate/shared';
import { dashboard, useSession } from '../../app/session';
import { db } from '../../lib/firestore';
import { api, ApiError } from '../../lib/api-client';
import { dates, money, Loading, Notice, useAction, write } from '../../components/ui';
import { TripForm } from '../user/TripsPage';

type Workspace = { trip: TripView; owner: boolean; path: string; refresh: () => Promise<void> };
export const useTrip = () => useOutletContext<Workspace>();

export function TripPage() {
  const { tripId = '' } = useParams();
  return <WorkspacePage key={tripId} id={tripId} />;
}
const parents: Record<string, string> = {
  ai: 'itinerary',
  map: 'itinerary',
  expenses: 'budget',
  settlement: 'budget',
};
function WorkspacePage({ id }: { id: string }) {
  const { profile } = useSession();
  const [trip, set] = useState<TripView>();
  const [error, fail] = useState<ApiError>();
  const [message, announce] = useState('');
  const path = '/trips/' + encodeURIComponent(id);
  // /app/trips/:tripId/<màn>: tab sáng ở cả các màn con
  const screen = useLocation().pathname.split('/')[4] ?? '';
  const tab = parents[screen] ?? screen;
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
    const ref = doc(db, 'trips', id);
    const synced = new Set<string>();
    let timer: number;
    const schedule = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => void refresh(), 120);
    };
    const watch = (name: string) => () => synced.delete(name);
    const stops = [
      onSnapshot(
        ref,
        (snap) => {
          if (!snap.metadata.fromCache) {
            synced.add('trip');
            schedule();
          }
        },
        watch('trip'),
      ),
    ];
    for (const name of ['items', 'tasks', 'members'] as const) {
      stops.push(
        onSnapshot(
          collection(ref, name),
          (snap) => {
            if (snap.metadata.fromCache) return;
            if (
              name === 'tasks' &&
              synced.has(name) &&
              snap.docChanges().some((change) => change.doc.get('updatedBy') !== profile?.uid)
            )
              announce('Một thành viên vừa cập nhật công việc.');
            synced.add(name);
            set((old) => old && { ...old, [name]: snap.docs.map((d) => d.data()) });
          },
          watch(name),
        ),
      );
    }
    const poll = setInterval(() => {
      if (synced.size < 4 && navigator.onLine) void refresh();
    }, 3000);
    return () => {
      stops.forEach((stop) => stop());
      clearInterval(poll);
      clearTimeout(timer);
    };
  }, [ready, id, profile?.uid, refresh]);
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
    <section className="stack gap-6">
      <Link to={dashboard}>← Chuyến đi của tôi</Link>
      <div className="trip-title">
        <div>
          <small className="tag">{owner ? 'Người tổ chức' : 'Thành viên'}</small>
          <h1>{trip.name}</h1>
          <p>
            {trip.destination} · {dates(trip.startDate, trip.endDate)} · {trip.travelerCount} người
          </p>
        </div>
        {owner && (
          <Link className="btn" to="ai">
            ✦ Tạo lịch bằng AI
          </Link>
        )}
      </div>
      <nav className="tabs">
        {[
          ['', 'Tổng quan'],
          ['itinerary', 'Lịch trình'],
          ['tasks', 'Công việc'],
          ['members', 'Thành viên'],
          ['budget', 'Ngân sách'],
        ].map(([to = '', label]) => (
          <Link
            to={to}
            key={to}
            className={tab === to ? 'active' : ''}
            aria-current={tab === to ? 'page' : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>
      <Notice error={error} retry={refresh} />
      {message && (
        <div role="status" className="row justify-between bg-brand-soft rounded-control px-4">
          {message}
          <button className="bare" onClick={() => announce('')}>
            Đóng
          </button>
        </div>
      )}
      <Outlet context={{ trip, owner, path, refresh } satisfies Workspace} />
    </section>
  );
}
export function OverviewPage() {
  const { trip, owner, refresh } = useTrip();
  const [editing, edit] = useState(false);
  const remaining = trip.tasks.filter((t) => t.status !== 'done').length;
  return (
    <>
      <div className="cards">
        <Link className="card lift stack" to="itinerary">
          <span>Lịch trình</span>
          <h2>{trip.items.length ? dayCount(trip) + ' ngày' : 'Chưa có lịch trình'}</h2>
          <p>{trip.items.length ? trip.items.length + ' hoạt động' : 'Mở lịch trình'} →</p>
        </Link>
        <Link className="card lift stack" to="tasks">
          <span>Công việc</span>
          <h2>{remaining} việc còn lại</h2>
          <p>
            {trip.tasks.length - remaining}/{trip.tasks.length} đã xong →
          </p>
        </Link>
        <Link className="card lift stack" to="members">
          <span>Thành viên</span>
          <h2>{trip.members.length} người</h2>
          <p>{owner ? 'Mời bạn đồng hành →' : 'Xem nhóm →'}</p>
        </Link>
      </div>
      <section className="card row justify-between">
        <Link to="budget">Đã chi / Hạn mức →</Link>
        <p>
          {trip.budget
            ? money(trip.budget.spent) +
              ' / ' +
              (trip.budget.total ? money(trip.budget.total) : 'Chưa đặt hạn mức')
            : 'Không tải được ngân sách'}
        </p>
      </section>
      {owner && (
        <>
          <div className="row">
            <Link className="btn secondary" to="itinerary">
              Tự thêm hoạt động
            </Link>
            <button className="bare" onClick={() => edit(!editing)}>
              {editing ? 'Huỷ' : 'Sửa thông tin chuyến'}
            </button>
          </div>
          {editing && (
            <TripForm
              trip={trip}
              done={async () => {
                await refresh();
                edit(false);
              }}
            />
          )}
        </>
      )}
    </>
  );
}
const expiry = (iso: string) => {
  const at = new Date(iso);
  const time = at.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return time + ', ' + at.toLocaleDateString('vi-VN');
};
export function MembersPage() {
  const { trip, owner, path, refresh } = useTrip();
  const action = useAction();
  const [copied, copy] = useState('');
  const navigate = useNavigate();
  return (
    <>
      <div className="row justify-between">
        <h2>Thành viên ({trip.members.length}/20)</h2>
        {owner && (
          <button
            disabled={action.busy}
            onClick={() =>
              action.run(async () => {
                await write(path + '/invites');
                await refresh();
              })
            }
          >
            Tạo link mời
          </button>
        )}
      </div>
      <div className="card stack">
        {trip.members.map((m) => (
          <div key={m.uid} className="row">
            {m.avatarUrl ? (
              <img alt="" className="avatar object-cover" src={m.avatarUrl} />
            ) : (
              <span className="avatar">{m.displayName.slice(0, 1)}</span>
            )}
            <strong>{m.displayName}</strong>
            <small className="tag">{m.role === 'organizer' ? 'Người tổ chức' : 'Thành viên'}</small>
          </div>
        ))}
      </div>
      <h3>{trip.pendingInvites} lời mời đang chờ</h3>
      <Notice error={action.error} />
      {owner &&
        trip.inviteLinks.map((invite) => {
          const url = window.location.origin + '/invite/' + invite.code;
          return (
            <div key={invite.code} className="card row gap-6">
              <QRCodeSVG value={url} title="Quét để tham gia chuyến đi" size={144} marginSize={3} />
              <div className="stack min-w-0 flex-1 basis-60">
                <label>
                  Link mời
                  <input readOnly value={url} onFocus={(e) => e.target.select()} />
                </label>
                <small>Hiệu lực đến {expiry(invite.expiresAt)}</small>
                <div className="row">
                  <button
                    onClick={() =>
                      action.run(async () => {
                        await navigator.clipboard.writeText(url);
                        copy(invite.code);
                      })
                    }
                  >
                    {copied === invite.code ? 'Đã sao chép' : 'Sao chép'}
                  </button>
                  <button
                    className="danger"
                    disabled={action.busy}
                    onClick={() =>
                      action.run(async () => {
                        if (confirm('Thu hồi lời mời này?')) {
                          await write(path + '/invites/' + invite.code, undefined, 'DELETE');
                          await refresh();
                        }
                      })
                    }
                  >
                    Thu hồi
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      <div>
        <button className="bare" onClick={() => navigate('..')}>
          ← Tổng quan
        </button>
      </div>
    </>
  );
}
