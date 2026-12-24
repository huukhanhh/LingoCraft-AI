import { Link, Navigate, useSearchParams } from 'react-router';
import { AuthLayout } from '../../components/AuthLayout';
import { destination } from '../../app/session';

/** AUTH-05, AC01–02. */
export function AccountStatusPage() {
  const [params] = useSearchParams();
  const reason = params.get('reason');
  // Mở thẳng URL, không biết lý do: không được báo nhầm là đã bị khoá
  if (reason !== 'expired' && reason !== 'locked') return <Navigate to="/auth/login" replace />;
  const expired = reason === 'expired';
  return (
    <AuthLayout
      title={expired ? 'Phiên đăng nhập đã hết hạn' : 'Tài khoản đã bị khoá'}
      subtitle={
        expired
          ? 'Đăng nhập lại để quay về trang bạn đang xem.'
          : 'Vui lòng kiểm tra email thông báo hoặc liên hệ quản trị viên TrekMate để được hỗ trợ.'
      }
    >
      <Link
        className="btn mt-6 min-h-12"
        to={expired ? '/auth/login?next=' + encodeURIComponent(destination()) : '/auth/login'}
      >
        Về trang đăng nhập
      </Link>
    </AuthLayout>
  );
}
