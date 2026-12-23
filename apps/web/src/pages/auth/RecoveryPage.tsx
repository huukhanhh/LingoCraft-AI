import { useState } from 'react';
import { Link } from 'react-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../lib/firebase';
import { ApiError } from '../../lib/api-client';
import { Field, Notice, useAction, values } from '../../components/ui';

export function RecoveryPage() {
  const action = useAction();
  const [sent, done] = useState(false);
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
    <main className="wrap">
      <section className="narrow stack">
        <h1>Khôi phục mật khẩu</h1>
        {sent ? (
          <p role="status">
            Nếu email này đã đăng ký, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu. Hãy kiểm tra cả
            thư rác.
          </p>
        ) : (
          <form
            className="card stack"
            onSubmit={(e) => {
              e.preventDefault();
              const { email = '' } = values(e.currentTarget);
              void action.run(() => request(email));
            }}
          >
            <Field
              label="Email"
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
            />
            <Notice error={action.error} />
            <button disabled={action.busy}>Gửi hướng dẫn</button>
          </form>
        )}
        <Link to="/auth/login">← Về đăng nhập</Link>
      </section>
    </main>
  );
}
