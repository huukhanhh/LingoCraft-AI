import { Link } from 'react-router';
import { vietnamDate, type Trip } from '@trekmate/shared';
import { dashboard, useSession } from '../../app/session';
import { Icon } from '../../components/Icon';
import { dates, Loading, Notice, useLoad } from '../../components/ui';
import { countdown } from '../trip/trip-context';

function TripCard({ trip, organizer }: { trip: Trip; organizer: boolean }) {
  const [, month, day] = trip.startDate.split('-');
  return (
    <Link to={dashboard + '/' + trip.id} className="card lift flex gap-4">
      <span
        aria-hidden
        className="bg-brand-soft text-brand rounded-control flex h-16 w-14 shrink-0 flex-col items-center justify-center leading-none"
      >
        <span className="text-2xl font-bold">{day}</span>
        <span className="mt-1 text-xs">Th {Number(month)}</span>
      </span>
      <span className="stack min-w-0 flex-1 gap-1">
        <h3>{trip.name}</h3>
        <p className="flex items-center gap-1">
          <Icon name="pin" className="size-4" />
          {trip.destination}
        </p>
        <p className="text-sm">{dates(trip.startDate, trip.endDate)}</p>
        <span className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <span className="tag">{countdown(trip)}</span>
          <span className="text-ink-muted font-normal">
            {trip.memberIds.length} thành viên · {organizer ? 'Người tổ chức' : 'Thành viên'}
          </span>
        </span>
      </span>
    </Link>
  );
}
export function TripsPage() {
  const { profile } = useSession();
  const { value, error, retry } = useLoad<Trip[]>('/trips');
  const today = vietnamDate();
  return (
    <section className="stack gap-7">
      <div className="postcard">
        <p>Xin chào, {profile?.displayName}</p>
        <h1>Chuyến đi của tôi</h1>
        <Link className="btn sunny" to={dashboard + '/new'}>
          ＋ Tạo chuyến
        </Link>
      </div>
      {error ? (
        <Notice error={error} retry={retry} />
      ) : !value ? (
        <Loading />
      ) : !value.length ? (
        <div className="card empty">
          <h2>Bạn chưa có chuyến nào</h2>
          <p>Chọn điểm đến đầu tiên hoặc mở lời mời từ bạn bè.</p>
          <Link to="/app/preferences">Chọn sở thích du lịch →</Link>
        </div>
      ) : (
        [false, true].map((past) => {
          const trips = value.filter((t) => t.endDate < today === past);
          return (
            trips.length > 0 && (
              <div key={String(past)} className="stack">
                <h2>{past ? 'Đã qua' : 'Sắp diễn ra'}</h2>
                <div className="cards">
                  {trips.map((t) => (
                    <TripCard key={t.id} trip={t} organizer={profile?.uid === t.organizerId} />
                  ))}
                </div>
              </div>
            )
          );
        })
      )}
    </section>
  );
}
