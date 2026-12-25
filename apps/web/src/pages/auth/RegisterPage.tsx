import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  PASSWORD_MIN,
  registerInputSchema,
  type RegisterInput,
  type RegisterResponse,
} from '@trekmate/shared';
import { api, ApiError } from '../../lib/api-client';
import { signInWithPassword } from '../../lib/session';
import { AuthLayout } from '../../components/AuthLayout';
import { GoogleButton } from '../../components/GoogleButton';
import { TextField } from '../../components/TextField';

type Field = keyof RegisterInput | 'confirm';
type Errors = Partial<Record<Field, string>>;

/** Đăng nhập lỗi thì AUTH-03 tự báo "cần đăng nhập", nên không chặn việc chuyển trang. */
async function signInQuietly(email: string, password: string) {
  await signInWithPassword(email, password).catch(() => undefined);
}

/** State truyền sang AUTH-03 (`/auth/verify-email`). */
export interface VerifyEmailState {
  email: string;
  /** US-AUTH-02-AC03: email chưa gửi được, AUTH-03 không được nói "đã gửi mã". */
  sendFailed?: boolean;
  /** Đến từ AUTH-01 (US-AUTH-01-AC03): mã có thể đã gửi lâu, nên không khoá nút Gửi lại. */
  resendReady?: boolean;
}

/**
 * AUTH-02 — Đăng ký tài khoản (US-AUTH-02). Chữ hiển thị theo 02-design-system/prototype/index.html.
 * Ô "Xác nhận mật khẩu" theo prototype-screens.md AUTH-02, chỉ kiểm ở client (API không nhận trường này).
 */
export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ displayName: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [emailTaken, setEmailTaken] = useState(false);
  const [alert, setAlert] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const set = (field: Field) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return; // AUTH-01-AC02 áp dụng tương tự: bấm lặp không gửi nhiều yêu cầu
    setAlert(null);
    setEmailTaken(false);

    const { confirm, ...input } = form;
    const parsed = registerInputSchema.safeParse(input);
    const next: Errors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as Field;
        next[key] ??= issue.message;
      }
    }
    if (confirm !== form.password) next.confirm = 'Mật khẩu xác nhận chưa khớp.';
    setErrors(next);
    if (!parsed.success || next.confirm) return;

    setSubmitting(true);
    try {
      await api<RegisterResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      // AC01 → AUTH-03. Đăng nhập ngay để AUTH-03 có ID token gọi /auth/otp/* (api-spec §4 #2)
      await signInQuietly(parsed.data.email, parsed.data.password);
      navigate('/auth/verify-email', { state: { email: parsed.data.email } as VerifyEmailState });
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      if (error.code === 'email-already-in-use') {
        // AC02: báo tại trường email, giữ dữ liệu đã nhập
        setErrors({ email: 'Email này đã có tài khoản.' });
        setEmailTaken(true);
      } else if (error.code === 'validation-failed' && error.details?.fields) {
        setErrors(error.details.fields as Errors);
      } else if (error.code === 'email-send-failed') {
        // AC03: tài khoản đã tạo, AUTH-03 cho gửi lại mã
        await signInQuietly(parsed.data.email, parsed.data.password);
        navigate('/auth/verify-email', {
          state: { email: parsed.data.email, sendFailed: true } as VerifyEmailState,
        });
      } else {
        setAlert(error.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const emailError = emailTaken ? (
    <>
      {errors.email} <Link to="/auth/login">Đăng nhập</Link>
    </>
  ) : (
    errors.email
  );

  return (
    <AuthLayout title="Tạo tài khoản">
      <div aria-live="polite">
        {alert && (
          <p role="alert" className="border-error text-error rounded-control mt-4 border p-3">
            {alert}
          </p>
        )}
      </div>

      <form noValidate onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <TextField
          id="r-displayName"
          label="Tên hiển thị"
          autoComplete="nickname"
          value={form.displayName}
          onChange={set('displayName')}
          error={errors.displayName}
        />
        <TextField
          id="r-email"
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set('email')}
          error={emailError}
        />
        <TextField
          id="r-password"
          label="Mật khẩu"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={set('password')}
          error={errors.password}
          hint={`Ít nhất ${PASSWORD_MIN} ký tự`}
        />
        <TextField
          id="r-confirm"
          label="Xác nhận mật khẩu"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={set('confirm')}
          error={errors.confirm}
        />
        <button type="submit" disabled={submitting} className="mt-2 min-h-12 w-full">
          {submitting ? 'Đang đăng ký…' : 'Đăng ký'}
        </button>
      </form>
      <GoogleButton onMessage={setAlert} />

      <p className="mt-5 text-center">
        Đã có tài khoản?{' '}
        <Link to="/auth/login" className="inline-flex min-h-11 items-center">
          Đăng nhập
        </Link>
      </p>
    </AuthLayout>
  );
}
