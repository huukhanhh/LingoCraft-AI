import { Link, Navigate, useNavigate, useParams } from 'react-router';
import type { Invitation } from '@trekmate/shared';
import { dashboard } from '../../app/session';
import { Icon } from '../../components/Icon';
import { dates, Loading, Notice, useAction, useLoad, write } from '../../components/ui';

export function InvitePage() {
  const { token } = useParams();
  const path = '/invites/' + encodeURIComponent(token ?? '');
  const { value, error, retry } = useLoad<Invitation>(path);
  const action = useAction();
  const navigate = useNavigate();
  if (error) {
    // Lời mời sai, hết hạn hoặc đã thu hồi: thử lại không giúp gì
    const gone = error.status === 404 || error.status === 410;
    return (
      <div className="narrow stack">
        <Notice error={error} retry={gone ? undefined : retry} />
        <Link to={dashboard}>← Chuyến đi của tôi</Link>
      </div>
    );
  }
  if (!value) return <Loading />;
  if (value.joinedTripId) return <Navigate replace to={dashboard + '/' + value.joinedTripId} />;
  return (
    <div className="narrow card stack">
      <Icon name="users" className="text-brand size-8" />
      <p>{value.invitedBy} mời bạn tham gia</p>
      <h1>{value.name}</h1>
      <p>{dates(value.startDate, value.endDate)}</p>
      <Notice error={action.error} />
      <button
        disabled={action.busy}
        onClick={() =>
          action.run(async () => {
            const { tripId } = await write<{ tripId: string }>(path + '/accept');
            navigate(dashboard + '/' + tripId, { replace: true });
          })
        }
      >
        Tham gia
      </button>
    </div>
  );
}
