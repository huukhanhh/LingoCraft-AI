import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import {
  allocate,
  BUDGET_CATEGORIES as categories,
  budgetSchema,
  type Summary,
} from '@trekmate/shared';
import { BudgetLevel } from '../../components/BudgetLevel';
import { ActionForm, check, Field, money, Notice, useAction, write } from '../../components/ui';
import { BudgetNav, BudgetUnavailable, categoryLabels } from './budget-shared';
import { useTrip } from './trip-context';

export function BudgetPage({ setup = false }: { setup?: boolean }) {
  const { trip, owner, refresh } = useTrip();
  const b = trip.budget;
  if (!b) return <BudgetUnavailable refresh={refresh} />;
  if (setup) return owner ? <BudgetForm budget={b} /> : <Navigate to="../budget" replace />;
  const amounts = allocate(b);
  let previous = 0;
  const colors = [
    'var(--color-brand)',
    'var(--color-accent)',
    'var(--color-ink-muted)',
    'var(--color-line)',
  ];
  const chart = categories
    .map((key, i) => {
      const begin = previous;
      previous += b.ratios[key];
      return colors[i] + ' ' + begin + '% ' + previous + '%';
    })
    .join(',');
  return (
    <>
      <BudgetNav />
      <div className="row justify-between">
        <h2>Ngân sách nhóm</h2>
        {owner && b.total > 0 && (
          <Link className="btn secondary" to="setup">
            Sửa hạn mức
          </Link>
        )}
      </div>
      {b.total > 0 ? (
        <>
          <section className="card grid gap-6 tablet:grid-cols-[auto_1fr] tablet:items-center">
            <div className="stack gap-1 tablet:pr-6">
              <span className="text-ink-muted text-sm">
                {b.spent > b.total ? 'Đã vượt' : 'Còn lại'}
              </span>
              <strong className="text-3xl tracking-tight tabular-nums">
                {money(Math.abs(b.total - b.spent))}
              </strong>
              <small>≈ {money(Math.round(b.total / trip.travelerCount))}/người cho cả chuyến</small>
            </div>
            <BudgetLevel title="Cả chuyến" spent={b.spent} total={b.total} />
          </section>
          <section className="card grid gap-8 tablet:grid-cols-[auto_1fr] tablet:items-center">
            <div className="flex flex-wrap items-center justify-center gap-6 tablet:flex-col">
              <div
                aria-hidden
                className="grid size-40 place-items-center rounded-full"
                style={{ background: 'conic-gradient(' + chart + ')' }}
              >
                <strong className="bg-surface grid size-28 place-items-center rounded-full">
                  Phân bổ
                </strong>
              </div>
              <ul className="stack gap-1 text-sm">
                {categories.map((c, i) => (
                  <li key={c} className="flex items-center gap-2">
                    <span
                      aria-hidden
                      className="size-3 rounded-full"
                      style={{ background: colors[i] }}
                    />
                    {categoryLabels[c]} · {b.ratios[c]}%
                  </li>
                ))}
              </ul>
            </div>
            <div className="stack gap-5">
              {categories.map((c) => (
                <BudgetLevel
                  key={c}
                  title={categoryLabels[c]}
                  total={amounts[c]}
                  spent={b.expenses
                    .filter((e) => e.category === c)
                    .reduce((n, e) => n + e.amount, 0)}
                />
              ))}
            </div>
          </section>
        </>
      ) : (
        <div className="card empty">
          <p>Chưa đặt hạn mức. Đã chi {money(b.spent)}.</p>
          {owner && (
            <div>
              <Link className="btn" to="setup">
                Đặt hạn mức
              </Link>
            </div>
          )}
        </div>
      )}
    </>
  );
}
function BudgetForm({ budget }: { budget: Summary }) {
  const { trip, path, refresh } = useTrip(),
    action = useAction(),
    navigate = useNavigate();
  const [total, setTotal] = useState(budget.total);
  const [ratios, set] = useState(budget.ratios);
  const sum = Object.values(ratios).reduce((n, v) => n + v, 0);
  return (
    <ActionForm
      action={action}
      className="card stack narrow"
      onSave={async () => {
        await write(path + '/budget', check(budgetSchema, { total, ratios }), 'PUT');
        await refresh();
        navigate('../budget');
      }}
    >
      <h2>Đặt hạn mức</h2>
      <Field
        type="number"
        name="total"
        label="Tổng ngân sách nhóm (₫)"
        min={1}
        max={999999999999}
        required
        defaultValue={budget.total || ''}
        onChange={(e) => setTotal(Number(e.target.value))}
        error={action.error}
      />
      {total > 0 && <p>≈ {money(Math.round(total / trip.travelerCount))}/người</p>}
      <div className="pair">
        {categories.map((k) => (
          <Field
            key={k}
            name={'ratios.' + k}
            error={action.error}
            label={categoryLabels[k] + ' (%)'}
            type="number"
            required
            min={0}
            max={100}
            defaultValue={ratios[k]}
            onChange={(e) => set({ ...ratios, [k]: Number(e.target.value) })}
          />
        ))}
      </div>
      <span className={sum === 100 ? 'text-success' : 'text-error'}>
        Tổng {sum}% {sum !== 100 && '· Cần đủ 100%'}
      </span>
      <Notice error={action.error} />
      <div className="row">
        <button disabled={sum !== 100 || action.busy}>Lưu hạn mức</button>
        <Link className="btn secondary" to="../budget">
          Huỷ
        </Link>
      </div>
    </ActionForm>
  );
}
