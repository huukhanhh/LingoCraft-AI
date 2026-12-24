import { useCallback, useEffect, useState, type ComponentType } from 'react';
import { reloadWhenReachable } from '../lib/reload';
import { Loading } from './ui';

/**
 * Tải trang khi cần (chia nhỏ bundle), thay cho `React.lazy`.
 * `React.lazy` nhớ luôn lần tải lỗi: mất mạng một lần là trắng cả web, có mạng lại vẫn trắng
 * (US-SYSTEM-01-AC03, DEF-01). Ở đây lỗi chỉ nằm trong vùng trang, có Thử lại, và tự tải lại khi có mạng.
 */
export function lazyPage<P extends object>(load: () => Promise<ComponentType<P>>) {
  let Page: ComponentType<P> | undefined;

  return function LazyPage(props: P) {
    const [state, setState] = useState<'loading' | 'ready' | 'error'>(Page ? 'ready' : 'loading');

    const run = useCallback(async (retrying: boolean) => {
      setState('loading');
      try {
        Page ??= await load();
        setState('ready');
      } catch {
        setState('error');
        // Đã có mạng mà vẫn lỗi: thường là file của bản deploy cũ không còn, chỉ hết khi tải lại web.
        // URL giữ nguyên nên người dùng vẫn về đúng trang.
        if (retrying && navigator.onLine) void reloadWhenReachable();
      }
    }, []);

    useEffect(() => {
      if (Page) return;
      void run(false);
      const retry = () => {
        if (!Page) void run(true);
      };
      window.addEventListener('online', retry);
      return () => window.removeEventListener('online', retry);
    }, [run]);

    if (state === 'ready' && Page) return <Page {...props} />;
    if (state !== 'error') return <Loading />;
    return (
      <div role="alert" className="notice">
        Chưa tải được trang này. Kiểm tra mạng rồi thử lại.
        <button type="button" className="secondary" onClick={() => void run(true)}>
          Thử lại
        </button>
      </div>
    );
  };
}
