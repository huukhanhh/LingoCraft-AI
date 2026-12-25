import { Link, useNavigate } from 'react-router';
import { dashboard, useSession } from '../../app/session';
import { ActionForm, Avatar, Notice, useAction, write } from '../../components/ui';
import { PreferenceFields, preferences } from './PreferenceFields';

export function PreferencesPage() {
  const { profile, reload } = useSession();
  const action = useAction();
  const navigate = useNavigate();
  return (
    <section className="narrow stack">
      <Link to={dashboard}>← Chuyến đi của tôi</Link>
      <h1>Sở thích của bạn</h1>
      <div className="card flex flex-wrap items-center gap-4">
        <Avatar name={profile?.displayName ?? ''} url={profile?.avatarUrl} />
        <div className="min-w-0 flex-1 basis-52">
          <strong>{profile?.displayName}</strong>
          <p className="text-sm">{profile?.email}</p>
        </div>
        <Link className="btn secondary" to="/app/profile">
          Sửa hồ sơ
        </Link>
      </div>
      <ActionForm
        action={action}
        onSave={async (data) => {
          await write('/me/preferences', preferences(data), 'PUT');
          await reload();
          navigate(dashboard);
        }}
      >
        <PreferenceFields />
        <Notice error={action.error} />
        <div className="row">
          <button disabled={action.busy}>Lưu sở thích</button>
          <Link to={dashboard}>Bỏ qua</Link>
        </div>
      </ActionForm>
    </section>
  );
}
