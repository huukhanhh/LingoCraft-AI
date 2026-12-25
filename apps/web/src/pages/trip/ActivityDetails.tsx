import { Link } from 'react-router';
import { needsLocation, type Activity } from '@trekmate/shared';
import { Icon } from '../../components/Icon';
import { money } from '../../components/ui';

/** Nội dung một hoạt động, dùng cho lịch đã lưu (có `id`) và bản xem trước của AI. */
export function ActivityDetails({ item, locating }: { item: Activity; locating?: boolean }) {
  const cost =
    item.estimatedCost == null
      ? undefined
      : item.estimatedCost === 0
        ? 'Ước tính miễn phí'
        : 'Ước tính ' + money(item.estimatedCost);
  return (
    <div className="stack min-w-0 flex-1 gap-1">
      <p className="text-sm">
        <strong className="text-brand text-base tabular-nums">
          {item.startTime || 'Chưa có giờ'}
        </strong>
        {item.durationMin ? ' · ' + item.durationMin + ' phút' : ''}
        {cost && ' · ' + cost}
      </p>
      <h3>{item.title}</h3>
      {item.placeName && <p>{item.placeName}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        {item.verified && item.location ? (
          'id' in item ? (
            <Link
              className="inline-flex min-h-11 items-center gap-1"
              to={'../map?day=' + item.day + '&item=' + item.id}
            >
              <Icon name="pin" className="size-4" />
              Bản đồ →
            </Link>
          ) : (
            <a
              className="inline-flex min-h-11 items-center gap-1"
              target="_blank"
              rel="noreferrer"
              href={
                'https://www.google.com/maps/search/?api=1&query=' +
                item.location.lat +
                ',' +
                item.location.lng
              }
            >
              <Icon name="pin" className="size-4" />
              Bản đồ ↗
            </a>
          )
        ) : (
          <small className="text-sm">
            {locating && needsLocation(item) ? 'Đang tìm vị trí…' : 'Chưa có vị trí'}
          </small>
        )}
        {item.source === 'ai' && <span className="tag">Gợi ý AI</span>}
      </div>
    </div>
  );
}
