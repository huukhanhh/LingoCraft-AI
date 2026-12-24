import { useState } from 'react';
import { Link } from 'react-router';
import { profileSchema, type AdminEntry, type Audit } from '@trekmate/shared';
import { useSession } from '../../app/session';
import {
  check,
  Notice,
  Field,
  Loading,
  useAction,
  useLoad,
  values,
  write,
} from '../../components/ui';
import { ApiError } from '../../lib/api-client';

async function thumbnail(file: File) {
  const error = new ApiError(
    'validation-failed',
    'Chọn ảnh JPG, PNG hoặc WebP hợp lệ, tối đa 2 MB.',
    400,
  );
  if (file.size > 2 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))
    throw error;
  const bitmap = await createImageBitmap(file).catch(() => {
    throw error;
  });
  try {
    const scale = Math.min(1, 192 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw error;
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const url = canvas.toDataURL('image/jpeg', 0.8);
    if (url.length > 80000) throw error;
    return url;
  } finally {
    bitmap.close();
  }
}
export function ProfilePage() {
  const { profile, reload } = useSession();
  const action = useAction();
  const [avatarUrl, set] = useState<string>();
  const [saved, done] = useState(false);
  return (
    <section className="narrow stack">
      <Link to="/app/preferences">← Sở thích của bạn</Link>
      <h1>Hồ sơ cá nhân</h1>
      <form
        noValidate
        className="card stack"
        onChange={(e) => {
          done(false);
          action.clearField((e.target as unknown as HTMLInputElement).name);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          const { displayName, phone } = values(e.currentTarget);
          void action.run(async () => {
            await write(
              '/me/profile',
              check(profileSchema, { displayName, phone, avatarUrl }),
              'PATCH',
            );
            await reload();
            done(true);
          });
        }}
      >
        {(avatarUrl || profile?.avatarUrl) && (
          <img
            alt="Ảnh đại diện"
            width="96"
            height="96"
            className="size-24 rounded-full object-cover"
            src={avatarUrl ?? profile?.avatarUrl}
          />
        )}
        <Field
          label="Ảnh đại diện (JPG, PNG, WebP, tối đa 2 MB)"
          type="file"
          accept="image/jpeg,image/webp,image/png"
          disabled={action.busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void action.run(async () => set(await thumbnail(file)));
          }}
        />
        <Field label="Email" type="email" value={profile?.email ?? ''} readOnly />
        <Field
          label="Tên hiển thị"
          name="displayName"
          defaultValue={profile?.displayName ?? ''}
          required
          minLength={2}
          maxLength={50}
          error={action.error}
        />
        <Field
          label="Số điện thoại"
          name="phone"
          defaultValue={profile?.phone}
          type="tel"
          maxLength={22}
          error={action.error}
        />
        <Notice error={action.error} />
        {saved && <p role="status">Đã lưu hồ sơ.</p>}
        <button disabled={action.busy}>Lưu hồ sơ</button>
      </form>
    </section>
  );
}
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
      <div className="row">
        <Link to="/admin/users">Tài khoản</Link>
        <Link to="/admin/audit">Nhật ký quản trị</Link>
      </div>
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
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          search(values(e.currentTarget).q?.trim() ?? '');
          choose(undefined);
          show('');
        }}
      >
        <Field label="Tìm theo đầu email hoặc tên" name="q" maxLength={100} />
        <button disabled={action.busy}>Tìm</button>
      </form>
      {notice && <p role="status">{notice}</p>}
      <Notice error={error} retry={retry} />
      {!value && !error && <Loading />}
      {value?.length === 0 && <p>Không tìm thấy tài khoản.</p>}
      {value?.map((u) => {
        const lock = u.status === 'active';
        const label = lock ? 'Khoá' : 'Mở khoá';
        return (
          <article key={u.uid} className="card stack">
            <div className="row justify-between">
              <strong>
                {u.displayName} · {u.email}
              </strong>
              <span>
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
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  void action.run(async () => {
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
                  });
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
              </form>
            )}
          </article>
        );
      })}
    </>
  );
}
