import type { PastPlan, ReadyPlan } from '@trekmate/shared';
import { money, Notice, useLoad } from '../../components/ui';
import { interests, paces } from '../user/PreferenceFields';
import { useTrip } from './trip-context';

const time = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
const describe = ({ interests: liked, pace, budgetPerPerson, note }: PastPlan['options']) =>
  [
    paces[pace],
    ...liked.map((key) => interests[key]),
    budgetPerPerson && money(budgetPerPerson) + '/người',
    note && `“${note}”`,
  ]
    .filter(Boolean)
    .join(' · ');

/** Các lịch AI đã tạo cho chuyến này (DEC-16). */
export function PastPlans({
  open,
  expanded,
}: {
  open: (plan: ReadyPlan) => void;
  expanded?: boolean;
}) {
  const { path } = useTrip();
  const { value, error, retry } = useLoad<PastPlan[]>(path + '/ai-plans');
  if (error) return <Notice error={error} retry={retry} />;
  if (!value?.length) return null;
  return (
    <details className="card" open={expanded}>
      <summary className="cursor-pointer font-semibold">Lịch đã tạo ({value.length})</summary>
      <p className="mt-2">Xem lại và áp dụng không tốn lượt tạo.</p>
      <ul className="list">
        {value.map((plan) => (
          <li key={plan.requestId} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <strong>{time(plan.createdAt)}</strong> · {plan.preview.length} hoạt động
              {plan.status === 'applied' && <span className="tag ml-2">Đã áp dụng</span>}
              <small className="block break-words">{describe(plan.options)}</small>
            </div>
            <button
              type="button"
              className="secondary"
              aria-label={`Xem lịch tạo lúc ${time(plan.createdAt)}`}
              onClick={() => open(plan)}
            >
              Xem
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
