import { useEffect, useState } from 'react';
import type { HealthResponse } from '@trekmate/shared';
import { api } from '../../lib/api-client';

type ApiState = { kind: 'loading' } | { kind: 'ok'; version: string } | { kind: 'error' };

import { Link } from 'react-router';
import { useSession, dashboard } from '../../app/session';
export function HomePage() {
  const { profile } = useSession();
  const [state, setState] = useState<ApiState>({ kind: 'loading' });

  useEffect(() => {
    let active = true;
    api<HealthResponse>('/health')
      .then((h) => active && setState({ kind: 'ok', version: h.version }))
      .catch(() => active && setState({ kind: 'error' }));
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="wrap welcome">
      <section className="stack">
        <small className="eyebrow">TREKMATE &nbsp; / &nbsp; DU LỊCH NHÓM</small>
        <h1>
          Cùng lên lịch.
          <br />
          <em>Cùng khám phá.</em>
        </h1>
        <p>
          Từ gợi ý lịch trình đến phân công việc, cả nhóm luôn biết mình sẽ đi đâu và cần chuẩn bị
          gì.
        </p>
        <div className="row">
          <Link className="btn" to={profile ? dashboard : '/auth/register'}>
            {profile ? 'Chuyến đi của tôi' : 'Bắt đầu ngay'} &nbsp; →
          </Link>
        </div>
        <p className="mt-4 text-sm" role="status" aria-live="polite">
          {state.kind === 'loading' && <span className="text-ink-muted">Đang kiểm tra API…</span>}
          {state.kind === 'ok' && (
            <span className="text-success font-semibold">
              API hoạt động · phiên bản {state.version}
            </span>
          )}
          {state.kind === 'error' && (
            <span className="text-error font-semibold">Không kết nối được API</span>
          )}
        </p>
      </section>
      <figure>
        <img
          src="/bay.svg"
          alt="Thuyền buồm giữa những đảo đá vôi trên vịnh Hạ Long lúc hoàng hôn"
        />
        <figcaption>Vịnh Hạ Long · Quảng Ninh</figcaption>
      </figure>
    </main>
  );
}
