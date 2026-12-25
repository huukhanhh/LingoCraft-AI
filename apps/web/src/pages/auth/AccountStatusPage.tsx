import { useEffect } from 'react';
import { clearActiveSessionMark } from '../../app/session';
import { Link, Navigate, useSearchParams } from 'react-router';
import { AuthLayout } from '../../components/AuthLayout';

const messages = {
  expired: {
    title: 'Phiên đăng nhập đã hết hạn',
    subtitle: 'Đăng nhập lại để quay về trang bạn đang xem.',
  },
  locked: {
    title: 'Tài khoản đã bị khoá',
    subtitle:
      'Vui lòng kiểm tra email thông báo hoặc liên hệ quản trị viên TrekMate để được hỗ trợ.',
  },
  ended: {
    title: 'Phiên đăng nhập đã kết thúc',
    subtitle:
      'Vui lòng đăng nhập lại để tiếp tục. Nếu bạn không đăng nhập lại được, tài khoản có thể đã bị khoá.',
  },
};

/** AUTH-05, AC01–02. */
export function AccountStatusPage() {
  const [params] = useSearchParams();
  const reason = params.get('reason');
  useEffect(() => {
    // Chỉ xoá khi đã hiện thông báo, tránh mất lý do nếu tải lại giữa lúc chuyển trang.
    if (reason === 'expired' || reason === 'locked' || reason === 'ended') clearActiveSessionMark();
  }, [reason]);
  if (reason !== 'expired' && reason !== 'locked' && reason !== 'ended')
    return <Navigate to="/auth/login" replace />;
  return (
    <AuthLayout {...messages[reason]}>
      <Link className="btn mt-6 min-h-12" to="/auth/login">
        Về trang đăng nhập
      </Link>
    </AuthLayout>
  );
}
