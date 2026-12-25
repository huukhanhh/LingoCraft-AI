import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { destination } from '../../app/session';
import { AuthLayout } from '../../components/AuthLayout';
import { GOOGLE_MESSAGE } from '../../components/GoogleButton';
import { currentEmail, finishGoogle, type GoogleResult } from '../../lib/session';

/** Nơi Google trả người dùng về sau khi chọn tài khoản (FR-33). Lỗi thì về đăng nhập kèm lý do. */
export function GooglePage() {
  const navigate = useNavigate();
  const started = useRef(false);
  useEffect(() => {
    // Kết quả của Google chỉ đọc được một lần, StrictMode chạy effect hai lần
    if (started.current) return;
    started.current = true;
    async function finish() {
      const result = await finishGoogle().catch((): GoogleResult => 'failed');
      if (result === 'ok') navigate(destination(await currentEmail()), { replace: true });
      else if (result === 'locked')
        navigate('/auth/account-status?reason=locked', { replace: true });
      else {
        const alert = result === 'cancelled' ? null : GOOGLE_MESSAGE[result];
        navigate('/auth/login', { replace: true, state: { alert } });
      }
    }
    void finish();
  }, [navigate]);
  return (
    <AuthLayout title="Đang đăng nhập…" subtitle="Bạn chờ một chút, TrekMate đang mở chuyến đi.">
      <p role="status" className="sr-only">
        Đang đăng nhập
      </p>
    </AuthLayout>
  );
}
