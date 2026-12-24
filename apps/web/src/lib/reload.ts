/**
 * Tải lại cả web khi server trả lời được. Chưa tới được server thì giữ nguyên trang,
 * tránh rơi vào trang "không có mạng" của trình duyệt. Tách file riêng để test thay được.
 */
export async function reloadWhenReachable(): Promise<void> {
  try {
    const res = await fetch('/favicon.svg', { cache: 'no-store' });
    if (res.ok) window.location.reload();
  } catch {
    /* chưa có mạng thật: người dùng bấm Thử lại sau */
  }
}
