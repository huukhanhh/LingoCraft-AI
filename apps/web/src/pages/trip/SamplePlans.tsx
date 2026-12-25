import { useState } from 'react';
import type { PlanResponse, ReadyPlan, SamplePlan } from '@trekmate/shared';
import { Notice, useAction, useLoad, write } from '../../components/ui';
import { describe } from './PastPlans';
import { useTrip } from './trip-context';

/** Lịch mẫu của cùng điểm đến và số ngày (F-S2-04, DEC-22). Không có hoặc tải lỗi thì ẩn. */
export function SamplePlans({
  open,
  expanded,
}: {
  open: (plan: ReadyPlan) => void;
  expanded?: boolean;
}) {
  const { trip, path } = useTrip();
  const root = path + '/ai-plans/samples';
  const { value } = useLoad<SamplePlan[]>(root);
  const [opening, setOpening] = useState('');
  const action = useAction();
  if (!value?.length) return null;
  const use = ({ id }: SamplePlan) =>
    action.run(async () => {
      setOpening(id);
      const plan = await write<PlanResponse>(root + '/' + id, {});
      if (plan.status !== 'running') open(plan);
    });
  return (
    <details className="card" open={expanded}>
      <summary className="cursor-pointer font-semibold">
        Lịch mẫu cho {trip.destination} ({value.length})
      </summary>
      <p className="mt-2">AI đã tạo cho chuyến khác cùng số ngày. Dùng ngay, không tốn lượt tạo.</p>
      <Notice error={action.error} />
      <ul className="list">
        {value.map((sample) => (
          <li key={sample.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              {describe(sample)}
              <small className="block">{sample.activities} hoạt động</small>
            </div>
            <button
              type="button"
              className="secondary"
              disabled={action.busy}
              aria-label={`Xem lịch mẫu ${describe(sample)}`}
              onClick={() => use(sample)}
            >
              {action.busy && opening === sample.id ? 'Đang mở…' : 'Xem'}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
