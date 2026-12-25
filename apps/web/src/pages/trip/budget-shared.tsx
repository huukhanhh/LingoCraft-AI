import { Link, useLocation } from 'react-router';
import type { BudgetCategory } from '@trekmate/shared';

export const categoryLabels: Record<BudgetCategory, string> = {
  transport: 'Di chuyển',
  lodging: 'Lưu trú',
  food: 'Ăn uống',
  reserve: 'Dự phòng',
};
export function BudgetUnavailable({ refresh }: { refresh: () => Promise<void> }) {
  return (
    <div role="alert" className="notice">
      Không tải được ngân sách.
      <button type="button" className="secondary" onClick={() => void refresh()}>
        Thử lại
      </button>
    </div>
  );
}
const screens = [
  ['budget', 'Hạn mức'],
  ['expenses', 'Khoản chi'],
  ['settlement', 'Quyết toán'],
];
/** Chuyển giữa ba màn của tab Ngân sách. */
export function BudgetNav() {
  const current = useLocation().pathname.split('/')[4];
  return (
    <nav className="pills" aria-label="Các mục ngân sách">
      {screens.map(([to, label]) => (
        <Link
          key={to}
          to={'../' + to}
          className={current === to ? 'active' : ''}
          aria-current={current === to ? 'page' : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
