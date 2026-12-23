import { useState, useRef, useEffect, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { dayCount, type Item } from '@trekmate/shared';
import { useTrip } from './TripPage';
import { Notice, useAction, write } from '../../components/ui';
import { located, suggest } from '../../lib/route';
let loaded: Promise<void> | undefined;
function maps() {
  const key = import.meta.env.VITE_MAPS_BROWSER_KEY;
  if (!key) return Promise.reject();
  return (loaded ??= new Promise<void>((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = 'https://maps.googleapis.com/maps/api/js?language=vi&key=' + encodeURIComponent(key);
    tag.onload = () => resolve();
    tag.onerror = () => reject();
    document.head.append(tag);
  }));
}
function Plot({
  rows,
  selected,
  select,
}: {
  rows: Item[];
  selected: string;
  select: (id: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [failed, fail] = useState(false);
  const signature = JSON.stringify(
    rows.filter(located).map(({ id, location, title }) => ({ id, location, title })),
  );
  const points = useMemo(
    () =>
      JSON.parse(signature) as { id: string; location: google.maps.LatLngLiteral; title: string }[],
    [signature],
  );
  const pins = useRef<google.maps.Marker[]>([]);
  const selection = useRef(selected);
  useEffect(() => {
    selection.current = selected;
    pins.current.forEach((m, n) =>
      m.setOpacity(!selected || points[n]?.id === selected ? 1 : 0.55),
    );
  }, [selected, points]);
  useEffect(() => {
    let active = true;
    const markers: google.maps.Marker[] = [];
    let line: google.maps.Polyline | undefined;
    const first = points[0];
    if (!first) return;
    maps()
      .then(() => {
        if (!active || !root.current) return;
        const map = new google.maps.Map(root.current, {
          center: first.location,
          zoom: 14,
          mapTypeControl: false,
        });
        const bounds = new google.maps.LatLngBounds();
        points.forEach((item, i) => {
          bounds.extend(item.location);
          const marker = new google.maps.Marker({
            map,
            position: item.location,
            label: String(i + 1),
            title: item.title,
            opacity: !selection.current || selection.current === item.id ? 1 : 0.55,
          });
          marker.addListener('click', () => select(item.id));
          markers.push(marker);
        });
        pins.current = markers;
        line = new google.maps.Polyline({
          map,
          path: points.map((p) => p.location),
          geodesic: true,
        });
        if (points.length > 1) map.fitBounds(bounds, 40);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
      markers.forEach((m) => m.setMap(null));
      line?.setMap(null);
    };
  }, [points, select]);
  if (!points.length) return <p>Chưa có vị trí đã xác minh trong ngày.</p>;
  return failed ? (
    <p role="status">Bản đồ tạm thời không khả dụng. Bạn vẫn có thể xem danh sách địa điểm.</p>
  ) : (
    <div className="h-80 rounded-card" ref={root} />
  );
}
export function MapPage() {
  const { trip, owner, path, refresh } = useTrip();
  const [search] = useSearchParams();
  const [day, choose] = useState(
    Math.min(dayCount(trip), Math.max(1, Number.parseInt(search.get('day') ?? '1') || 1)),
  );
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
  const visible = proposal?.rows ?? rows;
  return (
    <>
      <div className="row justify-between">
        <Link to="../itinerary">← Lịch trình</Link>
        <div className="row">
          <button
            disabled={day === 1}
            className="secondary"
            onClick={() => {
              choose(day - 1);
              select('');
              set(false);
            }}
          >
            ←
          </button>
          <h2>Ngày {day}</h2>
          <button
            disabled={day >= dayCount(trip)}
            className="secondary"
            onClick={() => {
              choose(day + 1);
              select('');
              set(false);
            }}
          >
            →
          </button>
        </div>
      </div>
      <div className="flex gap-2 sm:hidden">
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
      <div className={list ? 'hidden sm:block' : ''}>
        <Plot rows={visible} selected={selected} select={select} />
      </div>
      <p>
        Khoảng cách ước tính theo đường chim bay giữa các điểm đã xác minh. Đường đi thực tế có thể
        khác.
      </p>
      <div className="row">
        {owner && !preview && <button onClick={() => set(true)}>Đề xuất tuyến</button>}
        {preview && !proposal && <p>Cần ít nhất 3 điểm đã xác minh.</p>}
        {proposal && (
          <strong>
            {proposal.before.toFixed(1)} km → {proposal.after.toFixed(1)} km
          </strong>
        )}
        {proposal && owner && (
          <button
            disabled={action.busy}
            onClick={() =>
              action.run(async () => {
                await write(
                  path + '/days/' + day + '/order',
                  { itemIds: proposal.rows.map((i) => i.id) },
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
            Huỷ
          </button>
        )}
      </div>
      <Notice error={action.error} />
      <div className={list ? 'flex flex-col gap-2' : 'hidden sm:flex sm:flex-col gap-2'}>
        {visible.map((i) => (
          <button
            key={i.id}
            className={selected === i.id ? '' : 'secondary'}
            onClick={() => select(i.id)}
          >
            {located(i) ? visible.filter(located).indexOf(i) + 1 + '. ' : 'Chưa có vị trí · '}
            {i.placeName || i.title}
          </button>
        ))}
      </div>
    </>
  );
}
