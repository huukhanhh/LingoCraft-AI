import { useState } from 'react';
import { Link } from 'react-router';
import { profileSchema } from '@trekmate/shared';
import { useSession } from '../../app/session';
import { Icon } from '../../components/Icon';
import {
  ActionForm,
  Avatar,
  check,
  Field,
  Notice,
  useAction,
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
      <ActionForm
        action={action}
        onEdit={() => done(false)}
        onSave={async (data) => {
          const { displayName, phone } = values(data);
          await write(
            '/me/profile',
            check(profileSchema, { displayName, phone, avatarUrl }),
            'PATCH',
          );
          await reload();
          done(true);
        }}
      >
        <div className="flex items-center gap-4">
          <Avatar
            name={profile?.displayName ?? ''}
            url={avatarUrl ?? profile?.avatarUrl}
            className="size-20 text-2xl"
          />
          <div className="stack gap-1">
            <label className="btn secondary flex-row has-[:focus-visible]:outline-brand self-start has-[:focus-visible]:outline-2">
              <Icon name="edit" />
              Chọn ảnh đại diện
              <input
                className="sr-only"
                type="file"
                accept="image/jpeg,image/webp,image/png"
                disabled={action.busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void action.run(async () => set(await thumbnail(file)));
                }}
              />
            </label>
            <small>JPG, PNG hoặc WebP, tối đa 2 MB</small>
          </div>
        </div>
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
      </ActionForm>
    </section>
  );
}
