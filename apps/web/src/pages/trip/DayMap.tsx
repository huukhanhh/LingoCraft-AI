import { useEffect, useMemo, useRef, useState } from 'react';
import type { Item } from '@trekmate/shared';
import { located } from '../../lib/route';

let loaded: Promise<void> | undefined;
const rejected = 'maps-key-rejected';
// US-PLAN-03-AC03: script vẫn tải được khi khoá bị từ chối, Google chỉ báo qua hàm này
window.gm_authFailure = () => {
  loaded = Promise.reject();
  loaded.catch(() => {});
  window.dispatchEvent(new Event(rejected));
};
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
/** Bản đồ các điểm đã xác minh trong một ngày. Lỗi Maps thì chỉ báo chữ, danh sách vẫn ở ngoài (US-PLAN-03-AC03). */
export function DayMap({
  rows,
  selected,
  select,
  className = 'h-80',
}: {
  rows: Item[];
  selected: string;
  select: (id: string) => void;
  className?: string;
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
    const stop = () => fail(true);
    window.addEventListener(rejected, stop);
    return () => window.removeEventListener(rejected, stop);
  }, []);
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
  if (!points.length) return <p className="notice-soft">Chưa có vị trí đã xác minh trong ngày.</p>;
  return failed ? (
    <p role="status" className="notice-soft">
      Bản đồ tạm thời không khả dụng. Bạn vẫn có thể xem danh sách địa điểm.
    </p>
  ) : (
    <div className={'rounded-card border-line overflow-hidden border ' + className} ref={root} />
  );
}
