import { useState } from 'react';
import { Link } from 'react-router';
import { Banks } from 'vietnam-qr-pay';
import { payeeSchema } from '@trekmate/shared';
import { useSession } from '../../app/session';
import {
  ActionForm,
  check,
  Field,
  money,
  Notice,
  useAction,
  values,
  write,
} from '../../components/ui';
import { BudgetNav, BudgetUnavailable } from './budget-shared';
import { useTrip } from './trip-context';

/** Nói rõ nhận hay trả, không bắt người đọc suy ra từ dấu trừ. */
function Balance({ diff }: { diff: number }) {
  if (!diff) return <span className="text-ink-muted shrink-0">Đã cân bằng</span>;
  return (
    <span className={'shrink-0 text-right ' + (diff > 0 ? 'text-success' : 'text-error')}>
      <span className="block text-sm">{diff > 0 ? 'Nhận lại' : 'Cần trả'}</span>
      <strong className="tabular-nums">{money(Math.abs(diff))}</strong>
    </span>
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
  const name = (id: string) => trip.members.find((m) => m.uid === id)?.displayName || 'Thành viên';
  // US-TRIP-03-AC03: tải lỗi khác với chưa có khoản chi
  if (!trip.budget) return <BudgetUnavailable refresh={refresh} />;
  return (
    <>
      <BudgetNav />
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
      {!trip.budget.expenses.length && (
        <div className="card empty">
          <p>Chưa có khoản chi để tính.</p>
        </div>
      )}
      {result?.status === 'stale' && (
        <p className="notice">Khoản chi đã thay đổi. Cần tính lại quyết toán.</p>
      )}
      {result && (
        <>
          <ul className="card list">
            {result.balances.map((b) => (
              <li key={b.uid} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <strong>{name(b.uid)}</strong>
                  <p className="text-sm">
                    Đã trả {money(b.paid)} · Phần phải chịu {money(b.owed)}
                  </p>
                </div>
                <Balance diff={b.diff} />
              </li>
            ))}
          </ul>
          {result.transfers.length > 0 && <h3>Ai chuyển cho ai</h3>}
          {result.transfers.map((t, i) => (
            <div className="card row justify-between" key={i}>
              <div>
                <p>
                  <strong className="text-ink">{name(t.fromUid)}</strong> chuyển cho{' '}
                  <strong className="text-ink">{name(t.toUid)}</strong>
                </p>
                <strong className="text-xl tabular-nums">{money(t.amount)}</strong>
              </div>
              {result.status === 'valid' && (owner || uid === t.toUid || uid === t.fromUid) && (
                <Link
                  className="btn secondary"
                  to={i + '/qr?version=' + encodeURIComponent(result.computedAt)}
                >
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
        <ActionForm
          action={form}
          className="stack mt-4"
          onEdit={() => save(false)}
          onSave={async (data) => {
            await write(path + '/payees/me', check(payeeSchema, values(data)), 'PUT');
            save(true);
            await refresh();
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
        </ActionForm>
      </details>
    </>
  );
}
