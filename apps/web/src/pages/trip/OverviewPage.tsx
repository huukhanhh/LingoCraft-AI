import { useState } from 'react';
import { Link } from 'react-router';
import { dayCount } from '@trekmate/shared';
import { BudgetLevel } from '../../components/BudgetLevel';
import { Icon, type IconName } from '../../components/Icon';
import { Avatar, date, money } from '../../components/ui';
import { TripForm } from '../user/TripForm';
import { Comments } from './Comments';
import { DeleteTrip } from './DeleteTrip';
import { openingDay, tripDay, useTrip } from './trip-context';

const PREVIEW = 4;
function CardTitle({ icon, children }: { icon: IconName; children: string }) {
  return (
    <span className="text-ink-muted flex items-center gap-2 text-sm">
      <Icon name={icon} className="text-brand size-5" />
      {children}
    </span>
  );
}
export function OverviewPage() {
  const { trip, owner, refresh } = useTrip();
  const [editing, edit] = useState(false);
  const open = trip.tasks.filter((t) => t.status !== 'done');
  const next = open
    .filter((t) => t.dueDate)
    .sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))
    .slice(0, 3);
  const day = openingDay(trip, null);
  const items = trip.items.filter((i) => i.day === day).sort((a, b) => a.order - b.order);
  const { budget } = trip;
  return (
    <>
      <div className="grid gap-4 tablet:grid-cols-2">
        <Link className="card lift stack" to="itinerary">
          <CardTitle icon="calendar">Lịch trình</CardTitle>
          <h2>{trip.items.length ? dayCount(trip) + ' ngày' : 'Chưa có lịch trình'}</h2>
          {items.length > 0 && (
            <ul className="text-ink stack gap-2 font-normal">
              <li className="text-ink-muted text-sm">
                Ngày {day} · {tripDay(trip, day).date}
              </li>
              {items.slice(0, PREVIEW).map((i) => (
                <li key={i.id} className="flex gap-3">
                  <span className="text-brand w-14 shrink-0 font-semibold whitespace-nowrap tabular-nums">
                    {i.startTime ?? '–'}
                  </span>
                  <span className="min-w-0">{i.title}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-auto">
            {trip.items.length ? trip.items.length + ' hoạt động' : 'Mở lịch trình'} →
          </p>
        </Link>
        <Link className="card lift stack" to="budget">
          <CardTitle icon="wallet">Ngân sách</CardTitle>
          {!budget ? (
            <p>Không tải được ngân sách</p>
          ) : budget.total ? (
            <>
              <h2 className="tabular-nums">
                {budget.spent > budget.total ? 'Vượt ' : 'Còn '}
                {money(Math.abs(budget.total - budget.spent))}
              </h2>
              <BudgetLevel title="Đã chi / Hạn mức" spent={budget.spent} total={budget.total} />
            </>
          ) : (
            <>
              <h2 className="tabular-nums">Đã chi {money(budget.spent)}</h2>
              <p>Chưa đặt hạn mức</p>
            </>
          )}
          <p className="mt-auto">Xem ngân sách →</p>
        </Link>
        <Link className="card lift stack" to="tasks">
          <CardTitle icon="tasks">Công việc</CardTitle>
          <h2>{open.length} việc còn lại</h2>
          {trip.tasks.length > 0 && (
            <progress
              aria-label="Tiến độ công việc"
              value={trip.tasks.length - open.length}
              max={trip.tasks.length}
            />
          )}
          {next.length > 0 && (
            <ul className="text-ink stack gap-2 font-normal">
              {next.map((t) => (
                <li key={t.id} className="flex justify-between gap-3">
                  <span className="min-w-0">{t.title}</span>
                  <span className="text-ink-muted shrink-0 text-sm">Hạn {date(t.dueDate!)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-auto">
            {trip.tasks.length - open.length}/{trip.tasks.length} đã xong →
          </p>
        </Link>
        <Link className="card lift stack" to="members">
          <CardTitle icon="users">Thành viên</CardTitle>
          <h2>{trip.members.length} người</h2>
          <span className="flex -space-x-2">
            {trip.members.slice(0, 6).map((m) => (
              <Avatar
                key={m.uid}
                name={m.displayName}
                url={m.avatarUrl}
                className="ring-surface ring-2"
              />
            ))}
          </span>
          <p className="mt-auto">{owner ? 'Mời bạn đồng hành →' : 'Xem nhóm →'}</p>
        </Link>
      </div>
      {owner && (
        <>
          <div className="row">
            <Link className="btn secondary" to="itinerary">
              Tự thêm hoạt động
            </Link>
            <button className="bare" aria-expanded={editing} onClick={() => edit(!editing)}>
              {editing ? 'Huỷ' : 'Sửa thông tin chuyến'}
            </button>
          </div>
          {editing && (
            <TripForm
              inline
              trip={trip}
              done={async () => {
                await refresh();
                edit(false);
              }}
            />
          )}
          <DeleteTrip />
        </>
      )}
      <Comments />
    </>
  );
}
