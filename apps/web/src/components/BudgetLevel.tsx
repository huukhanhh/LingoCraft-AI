import { decimal, money } from './ui';

/** Mức đã chi so với hạn mức. Màu theo BR-02: dưới 80% xanh, 80–90% vàng, trên 90% đỏ. */
export function BudgetLevel({
  title,
  total,
  spent,
}: {
  title: string;
  total: number;
  spent: number;
}) {
  const percent = total ? (spent * 100) / total : 0;
  const over = spent > total;
  const alert =
    over || percent > 90 ? 'text-error' : percent >= 80 ? 'text-warning' : 'text-success';
  return (
    <div className="stack gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <strong>{title}</strong>
        <span className={'text-right text-sm font-semibold ' + alert}>
          {percent >= 80 && !over ? 'Sắp hết · ' : ''}
          {total ? decimal(percent) + '%' : 'Chưa phân bổ'}
          {over ? ' · Vượt ' + money(spent - total) : ''}
        </span>
      </div>
      <progress
        className={alert}
        aria-label={title}
        value={Math.min(total, spent)}
        max={total || 1}
      />
      <small className="tabular-nums">
        {money(spent)} / {money(total)}
      </small>
    </div>
  );
}
