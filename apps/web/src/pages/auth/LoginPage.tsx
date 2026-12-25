import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { loginInputSchema, type LoginInput, type MeResponse } from '@trekmate/shared';
import { api, ApiError } from '../../lib/api-client';
import { destination } from '../../app/session';
import { currentEmail, login } from '../../lib/session';
import { AuthLayout } from '../../components/AuthLayout';
import { GoogleButton } from '../../components/GoogleButton';
import { TextField } from '../../components/TextField';
import type { VerifyEmailState } from './RegisterPage';

type Errors = Partial<Record<keyof LoginInput, string>>;

/** Chữ chung cho sai email hoặc mật khẩu, không nói trường nào sai (AC02, prototype AUTH-01). */
const INVALID = 'Email hoặc mật khẩu không đúng.';

/** AUTH-01 — Đăng nhập (US-AUTH-01). Chữ hiển thị theo 02-design-system/prototype/index.html. */
export function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<Errors>({});
  const location = useLocation();
  const [alert, setAlert] = useState<string | null>(location.state?.alert ?? null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    // Lỗi đã chép vào màn hình: xoá khỏi lịch sử để tải lại trang không hiện lại
    if (location.state?.alert) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return; // AUTH-01-AC02: bấm lặp không gửi nhiều yêu cầu
    setAlert(null);
    const parsed = loginInputSchema.safeParse(form);
    if (!parsed.success) {
      // AUTH-01-AC01: lỗi tại trường, không gửi yêu cầu
      const next: Errors = {};
      for (const issue of parsed.error.issues) {
        next[issue.path[0] as keyof LoginInput] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const result = await login(parsed.data.email, parsed.data.password);
      if (result === 'locked') {
        navigate('/auth/account-status?reason=locked', { replace: true }); // AC04
        return;
      }
      if (result !== 'ok') {
        setAlert(
          result === 'invalid'
            ? INVALID
            : result === 'too-many'
              ? 'Bạn đã thử quá nhiều lần. Hãy đợi vài phút rồi thử lại.'
              : 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.',
        );
        return;
      }

      const me = await api<MeResponse>('/me');
      if (me.status === 'pending') {
        // AC03: chưa xác minh → AUTH-03, không vào USER-01
        navigate('/auth/verify-email', {
          replace: true,
          state: { email: parsed.data.email, resendReady: true } as VerifyEmailState,
        });
        return;
      }
      navigate(destination(await currentEmail()), { replace: true }); // AC01
    } catch (error) {
      if (error instanceof ApiError && error.code === 'account-locked') {
        // SessionEvents đã xử lý đăng xuất và chuyển đến AUTH-05 cho mọi trang.
        return;
      }
      setAlert(
        error instanceof ApiError
          ? error.message
          : 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  const set = (field: keyof LoginInput) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  return (
    <AuthLayout title="Đăng nhập" subtitle="Lập lịch trình và chia việc cho cả nhóm ở một nơi.">
      <div aria-live="polite">
        {alert && (
          <p role="alert" className="border-error text-error rounded-control mt-4 border p-3">
            {alert}
          </p>
        )}
      </div>

      <form noValidate onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <TextField
          id="l-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set('email')}
          error={errors.email}
        />
        <TextField
          id="l-password"
          label="Mật khẩu"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={set('password')}
          error={errors.password}
        />
        <Link
          to="/auth/forgot-password"
          className="-my-2 inline-flex min-h-11 items-center self-end text-sm"
        >
          Quên mật khẩu?
        </Link>
        <button type="submit" disabled={submitting} className="min-h-12 w-full">
          {submitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
        </button>
      </form>
      <GoogleButton onMessage={setAlert} />

      <p className="mt-5 text-center">
        Chưa có tài khoản?{' '}
        <Link to="/auth/register" className="inline-flex min-h-11 items-center">
          Đăng ký
        </Link>
      </p>
    </AuthLayout>
  );
}
