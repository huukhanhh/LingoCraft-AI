import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { HealthResponse } from '@trekmate/shared';
import { dashboard } from '../../app/session';
import { Icon, type IconName } from '../../components/Icon';
import { api } from '../../lib/api-client';
import { currentEmail } from '../../lib/session';

type ApiState = { kind: 'loading' } | { kind: 'ok'; version: string } | { kind: 'error' };

const features: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'sparkles',
    title: 'Lịch trình có AI gợi ý',
    text: 'Chọn sở thích và nhịp độ, nhận lịch từng ngày rồi sửa theo ý nhóm.',
  },
  {
    icon: 'tasks',
    title: 'Chia việc chuẩn bị',
    text: 'Ai đặt phòng, ai mua vé, hạn khi nào: cả nhóm thấy ngay khi có thay đổi.',
  },
  {
    icon: 'wallet',
    title: 'Chia tiền gọn gàng',
    text: 'Ghi khoản chi chung, TrekMate tính ai chuyển cho ai và tạo mã VietQR.',
  },
];
export function HomePage() {
  const [signedIn, setSignedIn] = useState(false);
  const [state, setState] = useState<ApiState>({ kind: 'loading' });
  useEffect(() => {
    let active = true;
    currentEmail()
      .then((email) => active && setSignedIn(!!email))
      .catch(() => {});
    api<HealthResponse>('/health')
      .then((h) => active && setState({ kind: 'ok', version: h.version }))
      .catch(() => active && setState({ kind: 'error' }));
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="wrap stack gap-10">
      <div className="welcome">
        <section className="stack items-start gap-6">
          <span className="brand">
            <img src="/favicon.svg" width="34" height="34" alt="" />
            TrekMate
          </span>
          <h1>
            Cùng lên lịch.
            <br />
            Cùng khám phá.
          </h1>
          <p className="max-w-md text-lg">
            Từ gợi ý lịch trình đến phân công việc, cả nhóm luôn biết mình sẽ đi đâu và cần chuẩn bị
            gì.
          </p>
          <div className="row">
            <Link className="btn" to={signedIn ? dashboard : '/auth/register'}>
              {signedIn ? 'Chuyến đi của tôi' : 'Bắt đầu ngay'} →
            </Link>
            {!signedIn && (
              <Link className="btn secondary" to="/auth/login">
                Đăng nhập
              </Link>
            )}
          </div>
        </section>
        <figure>
          <img
            src="/auth-hero-800.webp"
            srcSet="/auth-hero-800.webp 800w, /auth-hero-1400.webp 1400w"
            sizes="(min-width: 768px) 50vw, 100vw"
            alt="Đảo đá vôi trên vịnh Hạ Long"
            fetchPriority="high"
          />
          <figcaption>Vịnh Hạ Long, Quảng Ninh · Ảnh: Filipe Freitas / Unsplash</figcaption>
        </figure>
      </div>
      <ul className="cards">
        {features.map(({ icon, title, text }) => (
          <li key={icon} className="card stack gap-2">
            <Icon name={icon} className="text-brand size-7" />
            <h2 className="text-lg">{title}</h2>
            <p>{text}</p>
          </li>
        ))}
      </ul>
      <p className="text-sm" role="status" aria-live="polite">
        {state.kind === 'loading' && 'Đang kiểm tra API…'}
        {state.kind === 'ok' && <>API hoạt động · phiên bản {state.version}</>}
        {state.kind === 'error' && (
          <span className="text-error font-semibold">Không kết nối được API</span>
        )}
      </p>
    </main>
  );
}
