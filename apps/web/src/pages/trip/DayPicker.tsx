import { useEffect, useRef } from 'react';
import { dayCount, type Trip } from '@trekmate/shared';
import { tripDay } from './trip-context';

/** Dải chọn ngày, dùng chung cho lịch trình và bản đồ. Chuyến dài thì cuộn ngang. */
export function DayPicker({
  trip,
  day,
  choose,
}: {
  trip: Pick<Trip, 'startDate' | 'endDate'>;
  day: number;
  choose: (day: number) => void;
}) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = strip.current;
    const button = box?.children[day - 1] as HTMLElement | undefined;
    // Chỉ cuộn dải ngày; scrollIntoView sẽ kéo cả trang
    if (box && button)
      box.scrollLeft = button.offsetLeft - (box.clientWidth - button.offsetWidth) / 2;
  }, [day]);
  return (
    <div ref={strip} role="group" aria-label="Chọn ngày" className="days">
      {Array.from({ length: dayCount(trip) }, (_, i) => {
        const { weekday, date } = tripDay(trip, i + 1);
        return (
          <button
            key={i}
            type="button"
            aria-pressed={day === i + 1}
            className={day === i + 1 ? '' : 'secondary'}
            onClick={() => choose(i + 1)}
          >
            <span>Ngày {i + 1}</span>
            <span className="text-xs font-normal">
              {weekday}, {date}
            </span>
          </button>
        );
      })}
    </div>
  );
}
