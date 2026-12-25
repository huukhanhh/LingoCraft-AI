import { useOutletContext } from 'react-router';
import { dayCount, vietnamDate, type Trip, type TripView } from '@trekmate/shared';

import { api, ApiError } from '../../lib/api-client';

export function lostTripAccess(error: unknown) {
  return (
    error instanceof ApiError &&
    (error.status === 404 || (error.status === 403 && error.code === 'not-trip-member'))
  );
}

// GET có thể mất quyền trước khi DELETE trả lời. Chỉ đánh dấu khi chính mình rời hoặc xoá.
export async function exitTrip(path: string, setPending: TripWorkspace['setExitPending']) {
  setPending?.(true);
  try {
    await api<void>(path, { method: 'DELETE' });
  } catch (error) {
    if (lostTripAccess(error)) return;
    if (error instanceof ApiError && error.status >= 400 && error.status < 500) setPending?.(false);
    throw error;
  }
}

export type TripWorkspace = {
  trip: TripView;
  owner: boolean;
  path: string;
  setExitPending?: (pending: boolean) => void;
  refresh: () => Promise<void>;
};
export const useTrip = () => useOutletContext<TripWorkspace>();

const DAY = 86_400_000;
type Range = Pick<Trip, 'startDate' | 'endDate'>;
/** Số ngày từ hôm nay (giờ Việt Nam) tới một ngày yyyy-mm-dd; âm nếu đã qua. */
const daysUntil = (value: string, today: string) => (Date.parse(value) - Date.parse(today)) / DAY;

export function countdown(trip: Range, today = vietnamDate()) {
  const left = daysUntil(trip.startDate, today);
  if (left > 1) return `Còn ${left} ngày`;
  if (left === 1) return 'Ngày mai khởi hành';
  return trip.endDate < today ? 'Đã kết thúc' : `Đang diễn ra · ngày ${1 - left}`;
}
/** Ngày trong chuyến nên mở sẵn: theo URL, rồi tới hôm nay nếu chuyến đang diễn ra. */
export function openingDay(trip: Range, asked: string | null, today = vietnamDate()) {
  const day = Number.parseInt(asked ?? '') || 1 - daysUntil(trip.startDate, today);
  return day >= 1 && day <= dayCount(trip) ? day : 1;
}
/** Ngày thứ n của chuyến: { weekday: 'Th 6', date: '15/01' } */
export function tripDay(trip: Range, day: number) {
  const at = new Date(Date.parse(trip.startDate) + (day - 1) * DAY);
  return {
    weekday: at.toLocaleDateString('vi-VN', { weekday: 'short', timeZone: 'UTC' }),
    date: at.toISOString().slice(5, 10).split('-').reverse().join('/'),
  };
}
