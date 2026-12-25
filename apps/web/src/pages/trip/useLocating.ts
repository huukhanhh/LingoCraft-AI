import { useEffect, useRef, useState } from 'react';
import { needsLocation, type LocateResponse } from '@trekmate/shared';
import { write } from '../../components/ui';
import type { TripWorkspace } from './trip-context';

/**
 * Tìm vị trí dần: OpenStreetMap chỉ cho khoảng 1 địa điểm mỗi giây (DEC-15), nên gọi `step` nhiều lần
 * tới khi hết việc. `step` trả số địa điểm còn chờ. Không bớt được địa điểm nào thì dừng, lần mở sau thử lại.
 */
export function useLocating(waiting: boolean, step: () => Promise<number>) {
  const [stopped, stop] = useState(false);
  const run = useRef(step);
  run.current = step;
  useEffect(() => {
    if (!waiting) return;
    let active = true;
    stop(false);
    void (async () => {
      let left = Infinity;
      try {
        while (active) {
          const now = await run.current();
          if (!now || now >= left) break;
          left = now;
        }
      } catch {
        // Chưa có vị trí thì lịch vẫn dùng được, không cần báo lỗi.
      }
      if (active) stop(true);
    })();
    return () => {
      active = false;
    };
  }, [waiting]);
  return waiting && !stopped;
}

/** Tìm nốt vị trí cho lịch AI đã áp dụng. Trả số địa điểm đang tìm, 0 khi xong hoặc phải dừng. */
export function useItemLocating({ trip, owner, path, refresh }: TripWorkspace) {
  const waiting = owner ? trip.items.filter(needsLocation).length : 0;
  const busy = useLocating(waiting > 0, async () => {
    const { pending } = await write<LocateResponse>(path + '/items/locate', {});
    await refresh();
    return pending;
  });
  return busy ? waiting : 0;
}
