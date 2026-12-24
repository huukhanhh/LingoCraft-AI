import { useRef, useState, type ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { QRCodeSVG } from 'qrcode.react';
import { Banks, QRPay } from 'vietnam-qr-pay';
import {
  BUDGET_CATEGORIES,
  allocate,
  budgetSchema,
  expenseSchema,
  payeeSchema,
  vietnamDate,
  type Expense,
  type ExpenseInput,
  type Payee,
  type Summary,
} from '@trekmate/shared';
import { useSession } from '../../app/session';
import { ApiError } from '../../lib/api-client';
import {
  check,
  date,
  Field,
  Loading,
  Notice,
  money,
  useAction,
  useLoad,
  values,
  write,
} from '../../components/ui';
import { useTrip } from './TripPage';

const labels = { transport: 'Di chuyển', lodging: 'Lưu trú', food: 'Ăn uống', reserve: 'Dự phòng' };
const categories = BUDGET_CATEGORIES;
function Level({ title, total, spent }: { title: string; total: number; spent: number }) {
  const percent = total ? (spent * 100) / total : 0;
  const over = spent > total;
  const alert =
    over || percent > 90 ? 'text-error' : percent >= 80 ? 'text-warning' : 'text-success';
  return (
    <div className="stack gap-1">
      <div className="row justify-between">
        <strong>{title}</strong>
        <span className={alert}>
          {percent >= 80 && !over ? 'Sắp hết · ' : ''}
          {total ? percent.toFixed(1) + '%' : 'Chưa phân bổ'}
          {over ? ' · Vượt ' + money(spent - total) : ''}
        </span>
      </div>
      <small>
        {money(spent)} / {money(total)}
      </small>
      <progress
        className={alert}
        aria-label={title}
        value={Math.min(total, spent)}
        max={total || 1}
      />
    </div>
  );
}
function BudgetUnavailable({ refresh }: { refresh: () => Promise<void> }) {
  return (
    <div role="alert" className="notice">
      Không tải được ngân sách.
      <button type="button" className="secondary" onClick={() => void refresh()}>
        Thử lại
      </button>
    </div>
  );
}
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
      <div className="row justify-between">
        <h2>Ngân sách nhóm</h2>
        <div className="row">
          <Link className="btn" to="../expenses">
            Khoản chi
          </Link>
          <Link className="btn secondary" to="../settlement">
            Quyết toán
          </Link>
          {owner && <Link to="setup">{b.total ? 'Sửa hạn mức' : 'Đặt hạn mức'}</Link>}
        </div>
      </div>
      {b.total > 0 ? (
        <>
          <section className="card stack">
            <Level title="Cả chuyến" spent={b.spent} total={b.total} />
            <p>
              Còn lại {money(b.total - b.spent)} · Hạn mức ≈{' '}
              {money(Math.round(b.total / trip.travelerCount))}/người
            </p>
          </section>
          <section className="card row gap-8">
            <div className="stack items-center mx-auto">
              <div
                aria-hidden
                className="grid place-items-center size-44 rounded-full"
                style={{ background: 'conic-gradient(' + chart + ')' }}
              >
                <strong className="grid place-items-center size-32 bg-surface rounded-full">
                  Phân bổ
                </strong>
              </div>
              {categories.map((c, i) => (
                <span key={c}>
                  <span style={{ color: colors[i] }}>●</span> {labels[c]} · {b.ratios[c]}%
                </span>
              ))}
            </div>
            <div className="stack flex-1 basis-72">
              {categories.map((c) => (
                <Level
                  key={c}
                  title={labels[c]}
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
        <p>Chưa đặt hạn mức. Đã chi {money(b.spent)}.</p>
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
    <form
      noValidate
      className="card stack narrow"
      onChange={(e) => action.clearField((e.target as unknown as HTMLInputElement).name)}
      onSubmit={(e) => {
        e.preventDefault();
        void action.run(async () => {
          await write(path + '/budget', check(budgetSchema, { total, ratios }), 'PUT');
          await refresh();
          navigate('../budget');
        });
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
            label={labels[k] + ' (%)'}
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
    </form>
  );
}
export function ExpensesPage() {
  const { trip, owner, path, refresh } = useTrip();
  const { profile } = useSession();
  const action = useAction();
  const [editing, set] = useState<Expense | 'new'>();
  const item = editing === 'new' ? undefined : editing;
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
  function open(next?: Expense | 'new') {
    if (next === 'new' && editing === 'new') return;
    // Khoản chi có thể đã lưu dù mất phản hồi: tải lại, và lần thêm sau phải là khoản chi khác
    if (unconfirmed.current.length) void refresh();
    unconfirmed.current = [];
    changeKey(crypto.randomUUID());
    action.clear();
    set(next);
  }
  if (!trip.budget) return <BudgetUnavailable refresh={refresh} />;
  return (
    <>
      <div className="row justify-between">
        <h2>Đã chi {money(trip.budget.spent)}</h2>
        <button onClick={() => open('new')}>Thêm khoản chi</button>
        <Link to="../settlement">Quyết toán →</Link>
      </div>
      {editing && (
        <form
          noValidate
          className="card narrow stack"
          key={item?.id ?? key}
          onChange={(e) => action.clearField((e.target as unknown as HTMLInputElement).name)}
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            void action.run(async () => {
              const input = check(expenseSchema, {
                ...Object.fromEntries(data),
                amount: Number(data.get('amount')),
                sharerIds: data.getAll('sharerIds'),
              });
              if (item) await write(root + '/' + item.id, input, 'PATCH');
              else await add(input);
              open();
              await refresh();
            });
          }}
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
                    {labels[c]}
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
          <div className="row">
            <button disabled={action.busy}>Lưu khoản chi</button>
            <button
              className="secondary"
              type="button"
              disabled={action.busy}
              onClick={() => open()}
            >
              Huỷ
            </button>
          </div>
        </form>
      )}
      <Notice error={action.error} />
      {!trip.budget.expenses.length && <p>Chưa có khoản chi.</p>}
      {trip.budget.expenses.map((row) => (
        <article className="card row justify-between" key={row.id}>
          <div>
            <h3>
              {row.description} · {money(row.amount)}
            </h3>
            <p>
              {labels[row.category]} · {date(row.date)} ·{' '}
              {trip.members.find((m) => m.uid === row.payerId)?.displayName} trả
            </p>
          </div>
          {(owner || profile?.uid === row.createdBy) && (
            <div className="row">
              <button className="bare" disabled={action.busy} onClick={() => open(row)}>
                Sửa
              </button>
              <button
                className="danger"
                onClick={() =>
                  action.run(async () => {
                    if (confirm('Xoá khoản chi?')) {
                      await write(root + '/' + row.id, undefined, 'DELETE');
                      open();
                      await refresh();
                    }
                  })
                }
              >
                Xoá
              </button>
            </div>
          )}
        </article>
      ))}
    </>
  );
}
export function SettlementPage() {
  const { trip, path, owner, refresh } = useTrip();
  const uid = useSession().profile?.uid;
  const action = useAction();
  const form = useAction();
  const [saved, save] = useState(false);
  const result = trip.budget?.settlement;
  const bank = trip.budget?.payee;
  const name = (id: string) => trip.members.find((m) => m.uid === id)?.displayName;
  // US-TRIP-03-AC03: tải lỗi khác với chưa có khoản chi
  if (!trip.budget) return <BudgetUnavailable refresh={refresh} />;
  return (
    <>
      <div className="row justify-between">
        <h2>Quyết toán nhóm</h2>
        <button
          disabled={action.busy || !trip.budget.expenses.length}
          onClick={() =>
            action.run(async () => {
              await write(path + '/settlements');
              await refresh();
            })
          }
        >
          Tính quyết toán
        </button>
      </div>
      {!trip.budget.expenses.length && <p>Chưa có khoản chi để tính.</p>}
      {result?.status === 'stale' && (
        <p className="notice">Khoản chi đã thay đổi. Cần tính lại quyết toán.</p>
      )}
      {result && (
        <>
          <div className="card stack">
            {result.balances.map((b) => (
              <div className="row justify-between" key={b.uid}>
                <strong>{name(b.uid)}</strong>
                <p>
                  Đã trả {money(b.paid)} · Chịu {money(b.owed)}
                </p>
                <strong>{money(b.diff)}</strong>
              </div>
            ))}
          </div>
          {result.transfers.map((t, i) => (
            <div className="card row justify-between" key={i}>
              <strong>
                {name(t.fromUid)} → {name(t.toUid)} · {money(t.amount)}
              </strong>
              {result.status === 'valid' && (owner || uid === t.toUid || uid === t.fromUid) && (
                <Link to={i + '/qr?version=' + encodeURIComponent(result.computedAt)}>
                  Xem VietQR
                </Link>
              )}
            </div>
          ))}
        </>
      )}
      <Notice error={action.error} />
      <details className="card">
        <summary className="cursor-pointer font-semibold">Thông tin nhận tiền của tôi</summary>
        <form
          noValidate
          className="stack mt-4"
          onChange={(e) => {
            save(false);
            form.clearField((e.target as unknown as HTMLInputElement).name);
          }}
          onSubmit={(e) => {
            e.preventDefault();
            const data = values(e.currentTarget);
            void form.run(async () => {
              await write(path + '/payees/me', check(payeeSchema, data), 'PUT');
              save(true);
              await refresh();
            });
          }}
        >
          <p>Chỉ lưu cho chuyến này. Người chuyển và người tổ chức có thể xem khi quyết toán.</p>
          <label>
            Ngân hàng
            <select name="bankBin" required defaultValue={bank?.bankBin ?? ''}>
              <option value="">Chọn ngân hàng</option>
              {Banks.filter((b) => b.bin).map((b) => (
                <option key={b.key} value={b.bin}>
                  {b.shortName}
                </option>
              ))}
            </select>
            {form.error?.details?.fields?.bankBin && (
              <small className="text-error">{form.error.details.fields.bankBin}</small>
            )}
          </label>
          <Field
            label="Số tài khoản"
            name="accountNo"
            inputMode="numeric"
            required
            defaultValue={bank?.accountNo}
            error={form.error}
          />
          <Field
            label="Tên chủ tài khoản"
            name="accountName"
            minLength={2}
            maxLength={60}
            required
            defaultValue={bank?.accountName}
            error={form.error}
          />
          <Notice error={form.error} />
          <button disabled={form.busy}>Lưu thông tin nhận tiền</button>
          {saved && <p role="status">Đã lưu.</p>}
        </form>
      </details>
    </>
  );
}
function QRFrame({ children }: { children: ReactNode }) {
  return (
    <div className="narrow card stack">
      <h2>Thông tin chuyển khoản</h2>
      {children}
      <div>
        <Link to="../settlement">← Quyết toán</Link>
      </div>
    </div>
  );
}
export function QRPage() {
  const { index } = useParams();
  const { trip, path, refresh } = useTrip();
  const version = new URLSearchParams(location.search).get('version');
  const { value, error, retry } = useLoad<{ payee: Payee | null; amount: number }>(
    path + '/settlements/' + index + '/qr?version=' + encodeURIComponent(version ?? ''),
  );
  const [copy, set] = useState('');
  const action = useAction();
  if (!trip.budget) return <BudgetUnavailable refresh={refresh} />;
  const latest = trip.budget.settlement;
  if (!latest || latest.status !== 'valid' || latest.computedAt !== version)
    return (
      <QRFrame>
        <p>Cần tính lại quyết toán.</p>
      </QRFrame>
    );
  if (error)
    return (
      <QRFrame>
        <Notice error={error} retry={retry} />
      </QRFrame>
    );
  if (!value) return <Loading />;
  const { amount, payee } = value;
  if (!payee)
    return (
      <QRFrame>
        <p>Người nhận cần bổ sung thông tin ngân hàng.</p>
      </QRFrame>
    );
  const purpose = 'TrekMate';
  const bank = Banks.find((b) => b.bin === payee.bankBin);
  let qr = '';
  try {
    if (bank)
      qr = QRPay.initVietQR({
        bankBin: payee.bankBin,
        bankNumber: payee.accountNo,
        amount: String(amount),
        purpose,
      }).build();
  } catch {
    /* BUD-06: vẫn hiển thị thông tin dạng chữ */
  }
  return (
    <QRFrame>
      <p>Đối chiếu tên và số tài khoản trong ứng dụng ngân hàng trước khi xác nhận.</p>
      {qr && <QRCodeSVG value={qr} size={224} marginSize={4} className="mx-auto" title="VietQR" />}
      {Object.entries({
        'Ngân hàng': bank?.shortName ?? payee.bankBin,
        'Số tài khoản': payee.accountNo,
        'Chủ tài khoản': payee.accountName,
        'Số tiền': String(amount),
        'Nội dung': purpose,
      }).map(([title, text]) => (
        <div key={title} className="row justify-between">
          <span>{title}</span>
          <strong>{title === 'Số tiền' ? money(amount) : text}</strong>
          <button
            className="secondary"
            onClick={() =>
              action.run(async () => {
                await navigator.clipboard.writeText(text);
                set(title);
              })
            }
          >
            {copy === title ? 'Đã sao chép' : 'Sao chép'}
          </button>
        </div>
      ))}
      <Notice error={action.error} />
    </QRFrame>
  );
}
