import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { useNavigationType } from 'react-router';
import { ApiError, api } from '../lib/api-client';
/** 2026-12-27 → 27/12/2026 */
export const date = (value: string) => value.split('-').reverse().join('/');
export const dates = (start: string, end: string) => [start, end].map(date).join(' – ');
export const money = (value: number) => value.toLocaleString('vi-VN') + ' ₫';
/** Số thập phân kiểu Việt Nam, một chữ số sau dấu phẩy: 112,5 */
export const decimal = (value: number) =>
  value.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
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
/** Khung xám giữ chỗ khi tải, để trang không nhảy lúc có dữ liệu. Trình đọc màn hình nghe chữ. */
export function Loading({ children = 'Đang tải…' }: { children?: ReactNode }) {
  return (
    <div role="status" className="stack animate-pulse">
      <span className="sr-only">{children}</span>
      <span className="bg-line rounded-control h-8 w-1/2 max-w-xs" />
      <span className="bg-line rounded-card h-28" />
      <span className="bg-line rounded-card h-28" />
    </div>
  );
}
export function Avatar({
  name,
  url,
  className = '',
}: {
  name: string;
  url?: string;
  className?: string;
}) {
  return url ? (
    <img alt="" className={'avatar object-cover ' + className} src={url} />
  ) : (
    <span aria-hidden className={'avatar ' + className}>
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}
/** Giá trị các ô của form. Ô có nhiều giá trị thì đọc bằng `data.getAll`. */
export const values = (data: FormData) => Object.fromEntries(data) as Record<string, string>;
/**
 * Form lưu qua API: chặn gửi lặp (`useAction`), sửa ô nào thì xoá lỗi của ô đó.
 * `inline`: form mở ngay trong trang. Con trỏ vào ô đầu tiên, đóng form thì về nút đã mở.
 */
export function ActionForm({
  action,
  onSave,
  onEdit,
  inline,
  className = 'card stack',
  children,
}: {
  action: ReturnType<typeof useAction>;
  onSave: (data: FormData) => Promise<void>;
  onEdit?: (data: FormData, name: string) => void;
  inline?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const form = useRef<HTMLFormElement>(null);
  const opener = useRef<HTMLElement>(undefined);
  useEffect(() => {
    if (!inline) return;
    opener.current ??= document.activeElement as HTMLElement;
    form.current?.querySelector<HTMLElement>('input, select, textarea')?.focus();
    return () => {
      if (document.activeElement === document.body && opener.current?.isConnected)
        opener.current.focus();
    };
  }, [inline]);
  return (
    <form
      ref={form}
      noValidate
      className={className}
      onChange={(e) => {
        const { name } = e.target as unknown as HTMLInputElement;
        action.clearField(name);
        onEdit?.(new FormData(e.currentTarget), name);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        void action.run(() => onSave(data));
      }}
    >
      {children}
    </form>
  );
}
/** Đưa con trỏ về một thẻ sau khi danh sách đã vẽ lại, để người dùng bàn phím không phải Tab từ đầu trang. */
export function focusLater(...ids: string[]) {
  requestAnimationFrame(() => {
    // Thẻ đang ẩn (vd danh sách trạng thái khác trên điện thoại) không nhận focus, thử id kế tiếp
    for (const id of ids) {
      const target = document.getElementById(id);
      target?.focus({ preventScroll: true });
      if (target && document.activeElement === target) return;
    }
  });
}
/** Đổi màn: cuộn lên đầu và đưa con trỏ vào vùng nội dung. Bấm Back thì giữ vị trí cuộn của trình duyệt. */
export function useScreenFocus<T extends HTMLElement>(screen: string) {
  const target = useRef<T>(null);
  const last = useRef(screen);
  const back = useNavigationType() === 'POP';
  useEffect(() => {
    if (last.current === screen) return;
    last.current = screen;
    if (!back) window.scrollTo(0, 0);
    target.current?.focus({ preventScroll: true });
  }, [screen, back]);
  return target;
}
const wide = () => window.matchMedia?.('(min-width: 1024px)');
/** Từ breakpoint desktop trở lên. Đổi theo khi xoay máy hoặc kéo cửa sổ. */
export const useWide = () =>
  useSyncExternalStore(
    (changed) => {
      const query = wide();
      query?.addEventListener('change', changed);
      return () => query?.removeEventListener('change', changed);
    },
    () => !!wide()?.matches,
  );
