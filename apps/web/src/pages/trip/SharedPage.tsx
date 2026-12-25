import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { dayCount, type SharedTrip } from '@trekmate/shared';
import { Icon } from '../../components/Icon';
import { dates, Loading, Notice, useLoad } from '../../components/ui';
import { ActivityDetails } from './ActivityDetails';
import { DayMap } from './DayMap';
import { DayPicker } from './DayPicker';
import { OsmSource } from './Locating';
import { openingDay } from './trip-context';

function Itinerary({ trip }: { trip: SharedTrip }) {
  const [day, choose] = useState(() => openingDay(trip, null));
  const [selected, select] = useState('');
  const items = useMemo(
    () => trip.items.filter((i) => i.day === day).sort((a, b) => a.order - b.order),
    [trip.items, day],
  );
  return (
    <>
      <div>
        <h1 className="text-2xl tablet:text-3xl">{trip.name}</h1>
        <p className="mt-1">
          {trip.destination} · {dates(trip.startDate, trip.endDate)}
        </p>
      </div>
      <DayPicker trip={trip} day={day} choose={choose} />
      <h2>
        Ngày {day} / {dayCount(trip)}
      </h2>
      {items.length ? (
        <div className="grid gap-6 desktop:grid-cols-[3fr_2fr]">
          <div className="stack">
            <ol className="timeline">
              {items.map(({ id, ...item }) => (
                <li key={id}>
                  <article className="card">
                    {/* Bỏ `id` để nút Bản đồ mở trang ngoài, không dẫn vào màn cần đăng nhập */}
                    <ActivityDetails item={item} />
                  </article>
                </li>
              ))}
            </ol>
            {items.some((i) => i.verified) && <OsmSource />}
          </div>
          <div className="desktop:sticky desktop:top-6 desktop:self-start">
            <DayMap rows={items} selected={selected} select={select} />
          </div>
        </div>
      ) : (
        <div className="card empty">
          <Icon name="calendar" className="text-brand mx-auto size-8" />
          <p>Ngày này chưa có hoạt động.</p>
        </div>
      )}
    </>
  );
}

/** FR-34, DEC-17. Trang công khai của link chỉ để xem. */
export function SharedPage() {
  const { code } = useParams();
  const { value, error, retry } = useLoad<SharedTrip>('/shared/' + encodeURIComponent(code ?? ''));
  return (
    <>
      {/* Link chỉ dành cho người được gửi, không để máy tìm kiếm lưu lại */}
      <meta name="robots" content="noindex" />
      <header>
        <div className="wrap flex items-center justify-between gap-2">
          <Link className="brand" to="/">
            <img src="/favicon.svg" width="34" height="34" alt="" />
            TrekMate
          </Link>
          <small className="tag">Chỉ để xem</small>
        </div>
      </header>
      <main className="wrap stack gap-5">
        {value ? (
          <Itinerary trip={value} />
        ) : error ? (
          <Notice error={error} retry={error.status === 404 ? undefined : retry} />
        ) : (
          <Loading />
        )}
        {(value || error) && (
          <p>
            <Link to="/">Lên lịch chuyến của bạn với TrekMate →</Link>
          </p>
        )}
      </main>
    </>
  );
}
