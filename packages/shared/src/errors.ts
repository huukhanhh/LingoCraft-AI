/**
 * Mã lỗi dùng chung — nguồn: 04-architecture/api-spec.md §5.
 * API trả { error: { code, message, ...extra } }; FE đọc `code` để chọn cách xử lý.
 */
export const ERROR_HTTP_STATUS = {
  unauthenticated: 401,
  'session-expired': 401,
  'account-locked': 403,
  'account-pending': 403,
  forbidden: 403,
  'not-trip-member': 403,
  'not-trip-organizer': 403,
  'validation-failed': 400,
  'not-found': 404,
  'email-already-in-use': 409,
  'otp-invalid': 400,
  'otp-expired': 400,
  'otp-attempts-exceeded': 429,
  'otp-resend-too-soon': 429,
  'email-send-failed': 502,
  'ai-limit-reached': 429,
  'ai-in-progress': 409,
  'ai-invalid-output': 502,
  'ai-timeout': 504,
  'ai-unavailable': 503,
  'itinerary-exists': 409,
  'invite-not-found': 404,
  'invite-expired': 410,
  'invite-revoked': 410,
  'trip-full': 409,
  'budget-ratio-invalid': 400,
  'settlement-stale': 409,
  'cannot-lock-self': 400,
  'user-not-found': 404,
  internal: 500,
} as const satisfies Record<string, number>;

export type ErrorCode = keyof typeof ERROR_HTTP_STATUS;

export const ERROR_CODES = Object.keys(ERROR_HTTP_STATUS) as ErrorCode[];

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && Object.hasOwn(ERROR_HTTP_STATUS, value);
}

/** Thân response lỗi của mọi endpoint. `fields` chỉ có với `validation-failed`. */
export interface ApiErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    fields?: Record<string, string>;
    attemptsLeft?: number;
    retryAfterSec?: number;
    resetAt?: string;
  };
}
