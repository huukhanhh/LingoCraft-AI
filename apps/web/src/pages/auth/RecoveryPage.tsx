import { useState } from 'react';
import { Link } from 'react-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import { loginInputSchema } from '@trekmate/shared';
import { auth } from '../../lib/firebase';
import { ApiError } from '../../lib/api-client';
import { AuthLayout } from '../../components/AuthLayout';
import { TextField } from '../../components/TextField';
import { check, Notice, useAction, values } from '../../components/ui';

const emailInput = loginInputSchema.pick({ email: true });

export function RecoveryPage() {
  const action = useAction();
  const [sent, done] = useState(false);
  const emailError = action.error?.details?.fields?.email;
  async function request(email: string) {
    if (!auth) throw new ApiError('internal', 'Cần cấu hình Firebase cho ứng dụng.', 500);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code === 'auth/invalid-email')
        throw new ApiError('validation-failed', 'Email chưa đúng định dạng.', 400);
      if (code !== 'auth/user-not-found' && code !== 'auth/user-disabled')
        throw new ApiError('internal', 'Chưa thể gửi hướng dẫn. Vui lòng thử lại sau.', 503);
    }
    done(true);
  }
  return (
    <AuthLayout title="Khôi phục mật khẩu">
      <div className="mt-6 flex flex-col gap-4">
        {sent ? (
          <p role="status">
            Nếu email này đã đăng ký, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu. Hãy kiểm tra cả
            thư rác.
          </p>
        ) : (
          <form
            noValidate
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const { email = '' } = values(new FormData(e.currentTarget));
              void action.run(() => request(check(emailInput, { email }).email));
            }}
          >
            <TextField
              id="f-email"
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              error={emailError}
              onChange={() => action.clearField('email')}
            />
            {!emailError && <Notice error={action.error} />}
            <button disabled={action.busy} className="min-h-12">
              Gửi hướng dẫn
            </button>
          </form>
        )}
        <Link to="/auth/login" className="inline-flex min-h-11 items-center self-start">
          ← Về đăng nhập
        </Link>
      </div>
    </AuthLayout>
  );
}
