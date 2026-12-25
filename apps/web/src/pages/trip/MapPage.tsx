import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { decimal, Notice, useAction, write } from '../../components/ui';
import { located, suggest } from '../../lib/route';
import { DayMap } from './DayMap';
import { DayPicker } from './DayPicker';
import { Locating } from './Locating';
import { openingDay, useTrip } from './trip-context';
import { useItemLocating } from './useLocating';

export function MapPage() {
  const workspace = useTrip();
  const { trip, owner, path, refresh } = workspace;
  const locating = useItemLocating(workspace);
  const [search] = useSearchParams();
  const [day, choose] = useState(() => openingDay(trip, search.get('day')));
  const [selected, select] = useState(search.get('item') ?? '');
  const [list, showList] = useState(false);
  const [preview, set] = useState(false);
  const action = useAction(),
    navigate = useNavigate();
  const rows = useMemo(
    () => trip.items.filter((i) => i.day === day).sort((a, b) => a.order - b.order),
    [trip.items, day],
  );
  const proposal = useMemo(() => (preview ? suggest(rows) : undefined), [rows, preview]);
  // Rút ngắn dưới 0,05 km thì hai số hiện ra giống nhau, không đáng đổi thứ tự
  const better = proposal && proposal.before - proposal.after >= 0.05 ? proposal : undefined;
  const visible = better?.rows ?? rows;
  const times = better?.rows.flatMap((i) => i.startTime ?? []) ?? [];
  const reversed = times.some((time, i) => time < (times[i - 1] ?? ''));
  return (
    <>
      <div className="row justify-between">
        <h2>Bản đồ ngày {day}</h2>
        <Link to={'../itinerary?day=' + day}>← Lịch trình</Link>
      </div>
      <DayPicker
        trip={trip}
        day={day}
        choose={(next) => {
          choose(next);
          select('');
          set(false);
        }}
      />
      <Locating count={locating} />
      <div className="grid grid-cols-2 gap-2 tablet:hidden">
        <button
          aria-pressed={!list}
          className={list ? 'secondary' : ''}
          onClick={() => showList(false)}
        >
          Bản đồ
        </button>
        <button
          aria-pressed={list}
          className={list ? '' : 'secondary'}
          onClick={() => showList(true)}
        >
          Danh sách
        </button>
      </div>
      <div className="grid gap-5 tablet:grid-cols-[2fr_3fr]">
        <ol className={'stack gap-2' + (list ? '' : ' max-tablet:hidden')}>
          {!visible.length && <li className="text-ink-muted">Ngày này chưa có hoạt động.</li>}
          {visible.map((i) => (
            <li key={i.id}>
              <button
                aria-pressed={selected === i.id}
                className={
                  'w-full justify-start text-left' + (selected === i.id ? '' : ' secondary')
                }
                onClick={() => select(i.id)}
              >
                <span className="min-w-0 flex-1">
                  {located(i) ? visible.filter(located).indexOf(i) + 1 + '. ' : 'Chưa có vị trí · '}
                  {i.placeName || i.title}
                </span>
                {i.startTime && <span className="text-sm tabular-nums">{i.startTime}</span>}
              </button>
            </li>
          ))}
        </ol>
        <div className={'tablet:order-last' + (list ? ' max-tablet:hidden' : '')}>
          <DayMap
            rows={visible}
            selected={selected}
            select={select}
            className="h-[55dvh] min-h-80"
          />
        </div>
      </div>
      <p>
        Khoảng cách ước tính theo đường chim bay giữa các điểm đã xác minh. Đường đi thực tế có thể
        khác.
      </p>
      <div className="row">
        {owner && !preview && <button onClick={() => set(true)}>Đề xuất tuyến</button>}
        {preview && !proposal && <p>Cần ít nhất 3 điểm đã xác minh.</p>}
        {proposal && !better && <p role="status">Thứ tự hiện tại đã hợp lý.</p>}
        {better && (
          <strong>
            {decimal(better.before)} km → {decimal(better.after)} km
          </strong>
        )}
        {better && owner && (
          <button
            disabled={action.busy}
            onClick={() =>
              action.run(async () => {
                await write(
                  path + '/days/' + day + '/order',
                  { itemIds: better.rows.map((i) => i.id) },
                  'PUT',
                );
                await refresh();
                navigate('../itinerary?day=' + day);
              })
            }
          >
            Áp dụng
          </button>
        )}
        {preview && (
          <button className="secondary" onClick={() => set(false)}>
            {better ? 'Huỷ' : 'Đóng'}
          </button>
        )}
      </div>
      {reversed && (
        <p role="status" className="text-warning">
          Giờ của các hoạt động không đổi nên sẽ không còn theo thứ tự. Hãy kiểm tra lại giờ sau khi
          áp dụng.
        </p>
      )}
      <Notice error={action.error} />
    </>
  );
}
