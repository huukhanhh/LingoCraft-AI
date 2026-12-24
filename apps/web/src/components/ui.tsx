import { useEffect, useRef, useState, type ReactNode, type InputHTMLAttributes } from 'react';
import { ApiError, api } from '../lib/api-client';
/** 2026-12-27 → 27/12/2026 */
export const date = (value: string) => value.split('-').reverse().join('/');
export const dates = (start: string, end: string) => [start, end].map(date).join(' – ');
export const money = (value: number) => value.toLocaleString('vi-VN') + ' ₫';
export function write<T = void>(path: string, data?: unknown, method = 'POST', key?: string) {
  return api<T>(path, {
    method,
    body: JSON.stringify(data),
    headers: key ? { 'Idempotency-Key': key } : undefined,
  });
}
interface Schema<T> {
  safeParse(
    input: unknown,
  ):
    | { success: true; data: T }
    | { success: false; error: { issues: { path: PropertyKey[]; message: string }[] } };
}
/** Kiểm input bằng schema dùng chung với API, lỗi có cùng dạng với lỗi API trả về để hiện dưới trường. */
export function check<T>(schema: Schema<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) fields[issue.path.join('.') || '_'] ??= issue.message;
  const message = 'Kiểm tra lại các trường được đánh dấu.';
  throw new ApiError('validation-failed', message, 400, {
    code: 'validation-failed',
    message,
    fields,
  });
}
export function useAction() {
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const [error, setError] = useState<ApiError>();
  async function run(fn: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await fn();
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e
          : new ApiError('internal', 'Không thể hoàn tất. Vui lòng thử lại.', 500),
      );
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  /** Người dùng sửa một trường thì chỉ xoá lỗi của trường đó. */
  function clearField(name: string) {
    setError((e) => {
      const fields = e?.details?.fields;
      if (!e?.details || !fields?.[name]) return e;
      const rest = Object.fromEntries(Object.entries(fields).filter(([key]) => key !== name));
      return Object.keys(rest).length
        ? new ApiError(e.code, e.message, e.status, { ...e.details, fields: rest })
        : undefined;
    });
  }
  return { busy, error, run, clear: () => setError(undefined), clearField };
}
export function useLoad<T>(path: string) {
  const [state, set] = useState<{ path: string; value?: T; error?: ApiError }>({ path });
  const [n, reload] = useState(0);
  useEffect(() => {
    let current = true;
    api<T>(path)
      .then((value) => {
        if (current) set({ path, value });
      })
      .catch((e) => {
        if (current) set({ path, error: e });
      });
    return () => {
      current = false;
    };
  }, [path, n]);
  return {
    ...(state.path === path ? state : {}),
    retry: () => {
      set({ path });
      reload((v) => v + 1);
    },
  };
}
export function Notice({ error, retry }: { error?: ApiError; retry?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className="notice">
      {error.message}
      {retry && (
        <button className="secondary" onClick={retry} type="button">
          Thử lại
        </button>
      )}
    </div>
  );
}
export function Field({
  label,
  error,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: ApiError }) {
  const text = error?.details?.fields?.[props.name ?? ''];
  return (
    <label>
      {label}
      <input {...props} aria-invalid={!!text} />
      {text && <small className="text-error">{text}</small>}
    </label>
  );
}
export function Loading({ children = 'Đang tải…' }: { children?: ReactNode }) {
  return (
    <p role="status" className="muted py-6">
      {children}
    </p>
  );
}
export function values(form: HTMLFormElement) {
  return Object.fromEntries(new FormData(form)) as Record<string, string>;
}
