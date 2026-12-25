import 'leaflet/dist/leaflet.css';
import type { Marker } from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Item, LatLng } from '@trekmate/shared';
import { located } from '../../lib/route';

/** Quy định: https://operations.osmfoundation.org/policies/tiles/. Đúng địa chỉ này và luôn ghi nguồn. */
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const SOURCE =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const fade = (id: string, selected: string) => (!selected || id === selected ? 1 : 0.55);

/** Bản đồ các điểm đã xác minh trong một ngày. Lỗi bản đồ thì chỉ báo chữ, danh sách vẫn ở ngoài (US-PLAN-03-AC03). */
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
    () => JSON.parse(signature) as { id: string; location: LatLng; title: string }[],
    [signature],
  );
  const pins = useRef(new Map<string, Marker>());
  const selection = useRef(selected);
  useEffect(() => {
    selection.current = selected;
    pins.current.forEach((pin, id) => pin.setOpacity(fade(id, selected)));
  }, [selected]);
  useEffect(() => {
    if (!points.length) return;
    let active = true;
    let remove = () => {};
    void import('leaflet')
      .then(({ default: L }) => {
        if (!active || !root.current) return;
        // Cuộn trang ngang qua bản đồ thì không được phóng to bản đồ
        const map = L.map(root.current, { scrollWheelZoom: false });
        remove = () => map.remove();
        map.attributionControl.setPrefix(false);
        let shown = false;
        L.tileLayer(TILES, { maxZoom: 19, attribution: SOURCE })
          .on('tileload', () => (shown = true))
          .on('tileerror', () => {
            if (!shown && active) fail(true);
          })
          .addTo(map);
        const path = points.map((p) => p.location);
        map.fitBounds(L.latLngBounds(path), { padding: [40, 40], maxZoom: 14, animate: false });
        L.polyline(path, { className: 'map-line', interactive: false }).addTo(map);
        points.forEach(({ id, location, title }, i) => {
          const label = `${i + 1}. ${title}`;
          const pin = L.marker(location, {
            title: label,
            opacity: fade(id, selection.current),
            // Vùng chạm 44 px, vòng tròn bên trong 32 px
            icon: L.divIcon({
              className: 'map-pin',
              html: `<span>${i + 1}</span>`,
              iconSize: [44, 44],
            }),
          })
            .on('click', () => select(id))
            .addTo(map);
          const element = pin.getElement();
          element?.setAttribute('aria-label', label);
          // Leaflet cho ghim role="button" nhưng không nghe Enter và Space
          element?.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            event.preventDefault();
            select(id);
          });
          pins.current.set(id, pin);
        });
      })
      .catch(() => {
        if (active) fail(true);
      });
    const current = pins.current;
    return () => {
      active = false;
      current.clear();
      remove();
    };
  }, [points, select]);
  if (!points.length) return <p className="notice-soft">Chưa có vị trí đã xác minh trong ngày.</p>;
  return failed ? (
    <p role="status" className="notice-soft">
      Bản đồ tạm thời không khả dụng. Bạn vẫn có thể xem danh sách địa điểm.
    </p>
  ) : (
    // `isolate`: các lớp của Leaflet có z-index tới 1000, không được đè lên menu và thanh dưới đáy
    <div
      className={'rounded-card border-line isolate overflow-hidden border ' + className}
      ref={root}
    />
  );
}
