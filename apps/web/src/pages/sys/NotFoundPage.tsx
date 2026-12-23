import { Link } from 'react-router';

/** SYS-01, trạng thái 404 (US-SYSTEM-01 làm đủ 403 / mất mạng). Chữ hiển thị theo prototype-screens.md. */
export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-brand text-5xl font-bold">404</p>
      <h1 className="text-xl font-semibold">Không tìm thấy trang</h1>
      <p className="text-ink-muted">Đường dẫn có thể đã sai hoặc trang đã bị xoá.</p>
      <Link
        to="/app/trips"
        className="bg-brand hover:bg-brand-hover rounded-control inline-flex min-h-11 items-center px-5 font-semibold text-white"
      >
        Về chuyến đi của tôi
      </Link>
    </main>
  );
}
