import { Link } from 'react-router';
import { stayBudget } from '@trekmate/shared';
import { money } from '../../components/ui';
import { useTrip } from './trip-context';

const amount = (value: number) => (value === 0 ? 'Dưới 1.000 ₫' : money(value));

export function StayBudget() {
  const { trip } = useTrip();
  const result = stayBudget(trip);
  if (!result) return null;

  return (
    <section className="notice-soft grid gap-3" aria-labelledby="stay-budget-title">
      <h3 id="stay-budget-title">Ngân sách lưu trú mỗi đêm</h3>
      {result.status === 'unset' ? (
        <p>
          Đặt hạn mức lưu trú trong <Link to="../budget">Ngân sách</Link> để xem gợi ý mỗi đêm.
        </p>
      ) : result.status === 'spent' ? (
        <p>Nhóm đã dùng hết hạn mức lưu trú.</p>
      ) : (
        <>
          <dl className="flex flex-wrap gap-x-6 gap-y-3 tablet:gap-x-12">
            <div>
              <dt className="text-sm">Cả nhóm</dt>
              <dd className="text-brand text-lg font-bold tabular-nums whitespace-nowrap">
                {amount(result.group)}
              </dd>
            </div>
            <div>
              <dt className="text-sm">Mỗi người</dt>
              <dd className="text-brand text-lg font-bold tabular-nums whitespace-nowrap">
                {amount(result.person)}
              </dd>
            </div>
          </dl>
          <p className="text-sm">
            Gợi ý tính từ ngân sách lưu trú còn lại cho {result.nights} đêm, không phải giá phòng.
          </p>
        </>
      )}
    </section>
  );
}
