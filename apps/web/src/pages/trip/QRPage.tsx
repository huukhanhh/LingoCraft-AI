import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { QRCodeSVG } from 'qrcode.react';
import { Banks, QRPay } from 'vietnam-qr-pay';
import type { Payee } from '@trekmate/shared';
import { Icon } from '../../components/Icon';
import { Loading, money, Notice, useAction, useLoad } from '../../components/ui';
import { BudgetUnavailable } from './budget-shared';
import { useTrip } from './trip-context';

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
        <div
          key={title}
          className="border-line grid grid-cols-[1fr_auto] items-center gap-x-3 border-b pb-3"
        >
          <span className="text-ink-muted text-sm">{title}</span>
          <strong className="col-start-1 tabular-nums">
            {title === 'Số tiền' ? money(amount) : text}
          </strong>
          <button
            className="secondary col-start-2 row-span-2 row-start-1"
            aria-label={(copy === title ? 'Đã chép ' : 'Sao chép ') + title.toLowerCase()}
            onClick={() =>
              action.run(async () => {
                await navigator.clipboard.writeText(text);
                set(title);
              })
            }
          >
            <Icon name={copy === title ? 'check' : 'copy'} />
            {copy === title ? 'Đã chép' : 'Sao chép'}
          </button>
        </div>
      ))}
      <Notice error={action.error} />
    </QRFrame>
  );
}
