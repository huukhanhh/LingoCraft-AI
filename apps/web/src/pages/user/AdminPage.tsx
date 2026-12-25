import { useState } from 'react';
import { Link } from 'react-router';
import type { AdminEntry, Audit } from '@trekmate/shared';
import { useSession } from '../../app/session';
import {
  ActionForm,
  Field,
  focusLater,
  Loading,
  Notice,
  useAction,
  useLoad,
  values,
  write,
} from '../../components/ui';

export function AdminPage({ audit = false }: { audit?: boolean }) {
  const { profile } = useSession();
  if (profile?.role !== 'admin')
    return (
      <p className="notice" role="alert">
        403 · Bạn không có quyền quản trị.
      </p>
    );
  return (
    <section className="stack">
      <h1>Quản trị tài khoản</h1>
      <nav className="pills" aria-label="Các mục quản trị">
        <Link to="/admin/users" className={audit ? '' : 'active'}>
          Tài khoản
        </Link>
        <Link to="/admin/audit" className={audit ? 'active' : ''}>
          Nhật ký quản trị
        </Link>
      </nav>
      {audit ? <AuditLog /> : <Accounts />}
    </section>
  );
}
function AuditLog() {
  const { value, error, retry } = useLoad<Audit[]>('/admin/audit');
  if (error) return <Notice error={error} retry={retry} />;
  if (!value) return <Loading />;
  return (
    <>
      <h2>100 thao tác gần nhất</h2>
      {!value.length && <p>Chưa có thao tác.</p>}
      {value.map((r) => (
        <article key={r.id} className="card stack">
          <strong>
            {new Date(r.createdAt).toLocaleString('vi-VN')} ·{' '}
            {r.action === 'lock' ? 'Khoá' : 'Mở khoá'}
          </strong>
          <p>
            Quản trị viên {r.actor ?? r.actorUid} · Tài khoản {r.target ?? r.targetUid}
          </p>
          <p>{r.reason}</p>
          <small>{r.result === 'ok' ? 'Đã gửi thông báo' : 'Chưa gửi được email'}</small>
        </article>
      ))}
    </>
  );
}
function Accounts() {
  const [q, search] = useState('');
  const { value, error, retry } = useLoad<AdminEntry[]>('/admin/users?q=' + encodeURIComponent(q));
  const [chosen, choose] = useState<AdminEntry>();
  const [reason, edit] = useState('');
  const [notice, show] = useState('');
  const action = useAction();
  return (
    <>
      <form
        className="flex max-w-xl items-end gap-3 [&>label]:flex-1"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(values(new FormData(e.currentTarget)).q?.trim() ?? '');
          choose(undefined);
          show('');
        }}
      >
        <Field label="Tìm theo đầu email hoặc tên" name="q" maxLength={100} />
        <button disabled={action.busy}>Tìm</button>
      </form>
      {notice && (
        <p role="status" id="ket-qua" tabIndex={-1} className="outline-none">
          {notice}
        </p>
      )}
      <Notice error={error} retry={retry} />
      {!value && !error && <Loading />}
      {value?.length === 0 && <p>Không tìm thấy tài khoản.</p>}
      {value?.map((u) => {
        const lock = u.status === 'active';
        const label = lock ? 'Khoá' : 'Mở khoá';
        return (
          <article key={u.uid} className="card stack">
            <div className="row justify-between">
              <div className="min-w-0 flex-1 basis-56">
                <strong>{u.displayName}</strong>
                <p className="text-sm">{u.email}</p>
              </div>
              <span className={u.status === 'locked' ? 'tag text-error' : 'tag'}>
                {u.role === 'admin'
                  ? 'Quản trị viên'
                  : u.status === 'pending'
                    ? 'Chờ xác minh'
                    : lock
                      ? 'Đang hoạt động'
                      : 'Đã khoá'}
              </span>
              {u.role === 'user' && u.status !== 'pending' && chosen?.uid !== u.uid && (
                <button
                  className="secondary"
                  disabled={action.busy}
                  onClick={() => {
                    choose(u);
                    action.clear();
                    edit('');
                    show('');
                  }}
                >
                  {label}
                </button>
              )}
            </div>
            {chosen?.uid === u.uid && (
              <ActionForm
                inline
                action={action}
                className="stack border-line border-t pt-4"
                onSave={async () => {
                  const result = await write<Pick<Audit, 'result'>>(
                    '/admin/users/' + u.uid + (lock ? '/lock' : '/unlock'),
                    { reason },
                  );
                  choose(undefined);
                  show(
                    'Đã cập nhật tài khoản.' +
                      (result.result === 'email-failed'
                        ? ' Chưa gửi được email.'
                        : ' Đã gửi thông báo.'),
                  );
                  retry();
                  focusLater('ket-qua');
                }}
              >
                <Field
                  label="Lý do (ít nhất 10 ký tự)"
                  name="reason"
                  minLength={10}
                  maxLength={500}
                  required
                  value={reason}
                  onChange={(e) => edit(e.target.value)}
                  error={action.error}
                />
                <Notice error={action.error} />
                <div className="row">
                  <button disabled={action.busy || reason.trim().length < 10}>
                    Xác nhận {label.toLowerCase()}
                  </button>
                  <button
                    type="button"
                    className="secondary"
                    disabled={action.busy}
                    onClick={() => choose(undefined)}
                  >
                    Huỷ
                  </button>
                </div>
              </ActionForm>
            )}
          </article>
        );
      })}
    </>
  );
}
