import { API_BASE_PATH, isErrorCode, type ApiErrorBody, type ErrorCode } from '@trekmate/shared';

/** Lỗi từ API, đã chuẩn hoá theo api-spec.md §5. Màn hình đọc `code` để chọn cách hiện. */
export class ApiError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly status: number,
    readonly details: ApiErrorBody['error'] | null = null,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type TokenGetter = () => Promise<string | null>;
let getToken: TokenGetter = async () => null;

/** US-AUTH-01 gắn hàm lấy ID token của Firebase Auth vào đây. */
export function setTokenGetter(fn: TokenGetter): void {
  getToken = fn;
}

/** Gọi `/api/v1/<path>`. Ném ApiError khi lỗi; mất mạng → code `internal`, status 0. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  const token = await getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_PATH}${path}`, { ...init, headers });
  } catch {
    throw new ApiError('internal', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', 0);
  }

  const body: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  if (res.ok) return body as T;

  const err = (body as Partial<ApiErrorBody> | null)?.error;
  if (err && ['account-locked', 'session-expired', 'unauthenticated'].includes(err.code))
    window.dispatchEvent(new CustomEvent('session-error', { detail: err.code }));
  if (err && isErrorCode(err.code)) throw new ApiError(err.code, err.message, res.status, err);
  throw new ApiError('internal', 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.', res.status);
}
