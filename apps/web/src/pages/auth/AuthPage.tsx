import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { ApiError } from '../../lib/api-client';
import { destination, useSession } from '../../app/session';
import { Field, Notice, useAction, values, write } from '../../components/ui';

export function AuthPage({ mode }: { mode: 'login' | 'register' | 'verify' }) {
  const { profile, reload } = useSession();
  const action = useAction();
  const [show, toggle] = useState(false);
  const [seconds, count] = useState(0);
  const [message, say] = useState('');
  const navigate = useNavigate();
  const register = mode === 'register';
  const verify = mode === 'verify';
  useEffect(() => {
    count(profile?.retryAfterSec ?? 0);
  }, [profile]);
  useEffect(() => {
    if (seconds > 0) {
      const timer = setTimeout(() => count((s) => s - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [seconds]);
  if (profile?.status === 'active') return <Navigate replace to={destination()} />;
  if (profile?.status === 'pending' && !verify) return <Navigate replace to="/auth/verify-email" />;
  if (verify && profile === null) return <Navigate replace to="/auth/login" />;
  async function submit(form: HTMLFormElement) {
    if (!auth) throw new ApiError('internal', 'Chưa cấu hình Firebase cho ứng dụng.', 500);
    const { email = '', password = '', confirmPassword, displayName, code } = values(form);
    if (verify) {
      await write('/auth/otp/verify', { code });
      await auth.currentUser?.getIdToken(true);
      await reload();
      return;
    }
    if (register) {
      if (password !== confirmPassword)
        throw new ApiError('validation-failed', 'Mật khẩu xác nhận không khớp.', 400);
      sessionStorage.removeItem('otpDelivery');
      try {
        await write('/auth/register', { email, password, displayName });
      } catch (e) {
        if (!(e instanceof ApiError && e.code === 'email-send-failed')) throw e;
        sessionStorage.setItem('otpDelivery', e.message);
      }
    }
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (e) {
      const code = (e as { code?: string }).code;
      if (code === 'auth/user-disabled') {
        navigate('/auth/account-status?reason=locked');
        return;
      }
      if (code === 'auth/network-request-failed')
        throw new ApiError('internal', 'Không kết nối được. Vui lòng thử lại.', 0);
      throw new ApiError('unauthenticated', 'Email hoặc mật khẩu không đúng.', 401);
    }
  }
  const title = verify ? 'Xác minh email' : register ? 'Tạo tài khoản' : 'Đăng nhập';
  return (
    <main className="wrap auth-layout">
      <section className="postcard">
        <h2>Cùng đi xa hơn.</h2>
        <p>Lịch trình, điểm đến và công việc của cả nhóm trong một chuyến đi.</p>
      </section>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          void action.run(() => submit(form));
        }}
      >
        <h1>{title}</h1>
        {verify ? (
          <>
            <p>Nhập mã gồm 6 chữ số cho {profile?.email}. Mã có hiệu lực 10 phút.</p>
            <Field
              label="Mã xác minh"
              name="code"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              autoComplete="one-time-code"
            />
            <p role="status">{message || sessionStorage.getItem('otpDelivery')}</p>
          </>
        ) : (
          <>
            {register && (
              <Field
                label="Tên hiển thị"
                name="displayName"
                minLength={2}
                maxLength={50}
                required
                error={action.error}
              />
            )}
            <Field
              label="Email"
              type="email"
              name="email"
              required
              autoComplete="email"
              error={action.error}
            />
            <Field
              label="Mật khẩu"
              type={show ? 'text' : 'password'}
              name="password"
              autoComplete={register ? 'new-password' : 'current-password'}
              required
              minLength={register ? 8 : 1}
              placeholder={register ? 'Ít nhất 8 ký tự' : ''}
              error={action.error}
            />
            {register && (
              <Field
                label="Xác nhận mật khẩu"
                name="confirmPassword"
                type={show ? 'text' : 'password'}
                required
                autoComplete="new-password"
              />
            )}
            <label className="check">
              <input type="checkbox" checked={show} onChange={(e) => toggle(e.target.checked)} />
              Hiện mật khẩu
            </label>
          </>
        )}
        <Notice error={action.error} />
        <button disabled={action.busy || profile === undefined}>
          {action.busy ? 'Đang xử lý…' : verify ? 'Xác thực' : register ? 'Đăng ký' : title}
        </button>
        {verify ? (
          <button
            type="button"
            className="secondary"
            disabled={seconds > 0 || action.busy}
            onClick={() =>
              action.run(async () => {
                try {
                  await write('/auth/otp/resend');
                  sessionStorage.removeItem('otpDelivery');
                  say('Đã gửi mã mới.');
                  count(60);
                } catch (e) {
                  if (e instanceof ApiError) count(e.details?.retryAfterSec ?? 60);
                  throw e;
                }
              })
            }
          >
            Gửi lại mã {seconds > 0 ? '(' + seconds + 's)' : ''}
          </button>
        ) : (
          <Link className="center" to={register ? '/auth/login' : '/auth/register'}>
            {register ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký'}
          </Link>
        )}
        {mode === 'login' && (
          <Link className="center" to="/auth/forgot-password">
            Quên mật khẩu?
          </Link>
        )}
      </form>
    </main>
  );
}
export function StatusPage() {
  const [query] = useSearchParams();
  const locked = query.get('reason') === 'locked';
  return (
    <main className="wrap stack">
      <h1>{locked ? 'Tài khoản đã bị khoá' : 'Phiên đăng nhập đã hết hạn'}</h1>
      <p>
        {locked
          ? 'Vui lòng liên hệ quản trị viên TrekMate để được hỗ trợ.'
          : 'Đăng nhập lại để tiếp tục chuyến đi.'}
      </p>
      <Link to="/auth/login">Về đăng nhập</Link>
    </main>
  );
}
