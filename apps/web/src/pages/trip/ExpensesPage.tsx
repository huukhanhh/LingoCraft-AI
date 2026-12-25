import { useRef, useState } from 'react';
import {
  BUDGET_CATEGORIES as categories,
  expenseSchema,
  vietnamDate,
  type Expense,
  type ExpenseInput,
} from '@trekmate/shared';
import { useSession } from '../../app/session';
import { Icon } from '../../components/Icon';
import { Menu } from '../../components/Menu';
import {
  ActionForm,
  check,
  date,
  Field,
  focusLater,
  money,
  Notice,
  useAction,
  values,
  write,
} from '../../components/ui';
import { ApiError } from '../../lib/api-client';
import { BudgetNav, BudgetUnavailable, categoryLabels } from './budget-shared';
import { useTrip } from './trip-context';

function ExpenseForm({
  item,
  action,
  onSave,
  onCancel,
}: {
  item?: Expense;
  action: ReturnType<typeof useAction>;
  onSave: (input: ExpenseInput) => Promise<void>;
  onCancel: () => void;
}) {
  const { trip } = useTrip();
  const { profile } = useSession();
  return (
    <ActionForm
      inline
      action={action}
      className={item ? 'stack border-line mt-3 border-t pt-4' : 'card stack'}
      onSave={(data) =>
        onSave(
          check(expenseSchema, {
            ...values(data),
            amount: Number(data.get('amount')),
            sharerIds: data.getAll('sharerIds'),
          }),
        )
      }
    >
      <Field
        name="description"
        label="Nội dung"
        maxLength={120}
        required
        defaultValue={item?.description}
        error={action.error}
      />
      <div className="pair">
        <Field
          label="Số tiền (₫)"
          name="amount"
          required
          type="number"
          min={1}
          max={999999999999}
          defaultValue={item?.amount}
          error={action.error}
        />
        <Field
          label="Ngày chi"
          type="date"
          name="date"
          defaultValue={item?.date ?? vietnamDate()}
          required
          error={action.error}
        />
      </div>
      <div className="pair">
        <label>
          Hạng mục
          <select name="category" defaultValue={item?.category}>
            {categories.map((c) => (
              <option key={c} value={c}>
                {categoryLabels[c]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Người trả
          <select name="payerId" defaultValue={item?.payerId ?? profile?.uid}>
            {trip.members.map((m) => (
              <option key={m.uid} value={m.uid}>
                {m.displayName}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset>
        <legend>Người cùng chịu</legend>
        <div className="row">
          {trip.members.map((m) => (
            <label className="check" key={m.uid}>
              <input
                type="checkbox"
                name="sharerIds"
                value={m.uid}
                defaultChecked={!item || item.sharerIds.includes(m.uid)}
              />
              {m.displayName}
            </label>
          ))}
        </div>
      </fieldset>
      {action.error?.details?.fields?.sharerIds && (
        <p className="text-error">{action.error.details.fields.sharerIds}</p>
      )}
      <Notice error={action.error} />
      <div className="row">
        <button disabled={action.busy}>Lưu khoản chi</button>
        <button className="secondary" type="button" disabled={action.busy} onClick={onCancel}>
          Huỷ
        </button>
      </div>
    </ActionForm>
  );
}
export function ExpensesPage() {
  const { trip, owner, path, refresh } = useTrip();
  const { profile } = useSession();
  const action = useAction();
  const [editing, set] = useState<string>(); // id khoản chi, hoặc 'new'
  const [key, changeKey] = useState(() => crypto.randomUUID());
  const root = path + '/expenses';
  // Nội dung các lần gửi không rõ server đã nhận hay chưa (mất phản hồi)
  const unconfirmed = useRef<string[]>([]);
  async function add(input: ExpenseInput) {
    const body = JSON.stringify(input);
    try {
      const { id } = await write<{ id: string }>(root, input, 'POST', key);
      // Cùng khoá thì server trả khoản chi của lần gửi trước, nên lưu tiếp phần vừa sửa
      if (unconfirmed.current.some((sent) => sent !== body))
        await write(root + '/' + id, input, 'PATCH');
      unconfirmed.current = [];
    } catch (error) {
      // 4xx: server đã từ chối, chắc chắn chưa ghi. Còn lại thì chưa biết
      if (!(error instanceof ApiError && error.status >= 400 && error.status < 500))
        unconfirmed.current.push(body);
      throw error;
    }
  }
  function open(next?: string) {
    if (next === 'new' && editing === 'new') return;
    // Khoản chi có thể đã lưu dù mất phản hồi: tải lại, và lần thêm sau phải là khoản chi khác
    if (unconfirmed.current.length) void refresh();
    unconfirmed.current = [];
    changeKey(crypto.randomUUID());
    action.clear();
    set(next);
  }
  const save = (item?: Expense) => async (input: ExpenseInput) => {
    if (item) await write(root + '/' + item.id, input, 'PATCH');
    else await add(input);
    open();
    await refresh();
  };
  const remove = (row: Expense) =>
    action.run(async () => {
      if (!confirm(`Xoá khoản chi “${row.description}”, ${money(row.amount)}?`)) return;
      await write(root + '/' + row.id, undefined, 'DELETE');
      open();
      await refresh();
      focusLater('da-chi');
    });
  if (!trip.budget) return <BudgetUnavailable refresh={refresh} />;
  return (
    <>
      <BudgetNav />
      <div className="row justify-between">
        <h2 id="da-chi" tabIndex={-1} className="tabular-nums outline-none">
          Đã chi {money(trip.budget.spent)}
        </h2>
        <button onClick={() => open('new')}>Thêm khoản chi</button>
      </div>
      {editing === 'new' && (
        <ExpenseForm key={key} action={action} onSave={save()} onCancel={() => open()} />
      )}
      {!editing && <Notice error={action.error} />}
      {!trip.budget.expenses.length && editing !== 'new' && (
        <div className="card empty">
          <Icon name="wallet" className="text-brand mx-auto size-8" />
          <p>Chưa có khoản chi.</p>
        </div>
      )}
      {trip.budget.expenses.length > 0 && (
        <ul className="card list">
          {trip.budget.expenses.map((row) => (
            <li key={row.id} className="py-3">
              <div className="flex items-start gap-3">
                <div className="grid min-w-0 flex-1 grid-cols-[1fr_auto] gap-x-3">
                  <h3 className="text-base">{row.description}</h3>
                  <strong className="tabular-nums">{money(row.amount)}</strong>
                  <p className="col-span-2 text-sm">
                    {categoryLabels[row.category]} · {date(row.date)} ·{' '}
                    {trip.members.find((m) => m.uid === row.payerId)?.displayName} trả
                  </p>
                </div>
                {(owner || profile?.uid === row.createdBy) && (
                  <Menu label={'Thao tác với ' + row.description}>
                    <button type="button" disabled={action.busy} onClick={() => open(row.id)}>
                      <Icon name="edit" />
                      Sửa
                    </button>
                    <button type="button" className="text-error" onClick={() => remove(row)}>
                      <Icon name="trash" />
                      Xoá
                    </button>
                  </Menu>
                )}
              </div>
              {editing === row.id && (
                <ExpenseForm
                  item={row}
                  action={action}
                  onSave={save(row)}
                  onCancel={() => open()}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
