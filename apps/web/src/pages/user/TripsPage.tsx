import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useRef, useState } from 'react';
import {
  PACES,
  TRAVEL_INTERESTS,
  tripSchema,
  vietnamDate,
  type Invitation,
  type Preferences,
  type Trip,
} from '@trekmate/shared';
import { dashboard, useSession } from '../../app/session';
import { ApiError } from '../../lib/api-client';
import {
  check,
  Field,
  Loading,
  Notice,
  dates,
  useAction,
  useLoad,
  values,
  write,
} from '../../components/ui';
const interests = {
  phuot: 'Phượt',
  nghi_duong: 'Nghỉ dưỡng',
  am_thuc: 'Ẩm thực',
  van_hoa: 'Văn hoá',
};
const paces = { thu_tha: 'Thư thả', vua_phai: 'Vừa phải', day_dac: 'Dày đặc' };
export function PreferenceFields() {
  const { profile } = useSession();
  return (
    <>
      <fieldset>
        <legend>Sở thích du lịch</legend>
        <div className="row">
          {TRAVEL_INTERESTS.map((key) => (
            <label key={key} className="check">
              <input
                name="interests"
                type="checkbox"
                value={key}
                defaultChecked={profile?.interests?.includes(key)}
              />
              {interests[key]}
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Nhịp độ
        <select name="pace" defaultValue={profile?.pace ?? 'vua_phai'}>
          {PACES.map((key) => (
            <option key={key} value={key}>
              {paces[key]}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
export function preferences(form: HTMLFormElement): Preferences {
  const data = new FormData(form);
  return {
    interests: TRAVEL_INTERESTS.filter((v) => data.getAll('interests').includes(v)),
    pace: PACES.find((v) => v === data.get('pace')) ?? 'vua_phai',
  };
}
export function PreferencesPage() {
  const { profile, reload } = useSession();
  const action = useAction();
  const navigate = useNavigate();
  return (
    <section className="narrow stack">
      <Link to={dashboard}>← Chuyến đi của tôi</Link>
      <h1>Sở thích của bạn</h1>
      <div className="row">
        <Link to="/app/profile">Sửa hồ sơ</Link>
        {profile?.role === 'admin' && <Link to="/admin">Quản trị</Link>}
      </div>
      <p>
        {profile?.displayName} · {profile?.email}
      </p>
      <form
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          const input = preferences(e.currentTarget);
          void action.run(async () => {
            await write('/me/preferences', input, 'PUT');
            await reload();
            navigate(dashboard);
          });
        }}
      >
        <PreferenceFields />
        <Notice error={action.error} />
        <div className="row">
          <button disabled={action.busy}>Lưu sở thích</button>
          <Link to={dashboard}>Bỏ qua</Link>
        </div>
      </form>
    </section>
  );
}
export function TripsPage() {
  const { profile } = useSession();
  const { value, error, retry } = useLoad<Trip[]>('/trips');
  const today = vietnamDate();
  return (
    <section className="stack gap-7">
      <div className="postcard">
        <small>XIN CHÀO, {profile?.displayName}</small>
        <h1>Chuyến đi của tôi</h1>
        <Link className="btn sunny" to={dashboard + '/new'}>
          ＋ Tạo chuyến
        </Link>
      </div>
      {error ? (
        <Notice error={error} retry={retry} />
      ) : !value ? (
        <Loading />
      ) : !value.length ? (
        <div className="card empty">
          <h2>Bạn chưa có chuyến nào</h2>
          <p>Chọn điểm đến đầu tiên hoặc mở lời mời từ bạn bè.</p>
          <Link to="/app/preferences">Chọn sở thích du lịch →</Link>
        </div>
      ) : (
        [false, true].map((past) => {
          const trips = value.filter((t) => t.endDate < today === past);
          return (
            trips.length > 0 && (
              <div key={String(past)} className="stack">
                <h2>{past ? 'Đã qua' : 'Sắp diễn ra'}</h2>
                <div className="cards">
                  {trips.map((t) => (
                    <Link key={t.id} to={dashboard + '/' + t.id} className="card stack lift">
                      <div className="row justify-between">
                        <span>{t.destination}</span>
                        <small className="tag">
                          {profile?.uid === t.organizerId ? 'Người tổ chức' : 'Thành viên'}
                        </small>
                      </div>
                      <h3>{t.name}</h3>
                      <p>{dates(t.startDate, t.endDate)}</p>
                      <span>{t.memberIds.length} thành viên →</span>
                    </Link>
                  ))}
                </div>
              </div>
            )
          );
        })
      )}
    </section>
  );
}

export function TripForm({ trip, done }: { trip?: Trip; done?: () => Promise<void> }) {
  const navigate = useNavigate();
  const action = useAction();
  const [key] = useState(() => crypto.randomUUID());
  // Nội dung các lần gửi không rõ server đã nhận hay chưa (mất phản hồi)
  const unconfirmed = useRef<string[]>([]);
  return (
    <form
      noValidate
      className="stack card"
      onChange={(e) => {
        const { name } = e.target as unknown as HTMLInputElement;
        action.clearField(name);
        // Lỗi "ngày về trước ngày đi" nằm ở ô Ngày về nhưng có thể sửa bằng ô Ngày đi
        if (name === 'startDate') action.clearField('endDate');
      }}
      onSubmit={(e) => {
        e.preventDefault();
        const data = values(e.currentTarget);
        void action.run(async () => {
          const input = check(tripSchema, {
            ...data,
            travelerCount: Number(data.travelerCount),
          });
          if (trip) {
            await write('/trips/' + trip.id, input, 'PATCH');
            await done?.();
          } else {
            let created: string;
            const body = JSON.stringify(input);
            try {
              const { id } = await write<{ id: string }>('/trips', input, 'POST', key);
              // Cùng khoá thì server trả chuyến của lần gửi trước (AC05), nên lưu tiếp phần vừa sửa
              if (unconfirmed.current.some((sent) => sent !== body))
                await write('/trips/' + id, input, 'PATCH');
              created = id;
            } catch (error) {
              // 4xx: server đã từ chối, chắc chắn chưa ghi. Còn lại thì chưa biết
              if (!(error instanceof ApiError && error.status >= 400 && error.status < 500))
                unconfirmed.current.push(body);
              throw error;
            }
            navigate(dashboard + '/' + created, { replace: true });
          }
        });
      }}
    >
      <Field
        label="Tên chuyến đi"
        name="name"
        maxLength={80}
        required
        placeholder="Ví dụ: Mùa hè cùng hội bạn"
        defaultValue={trip?.name}
        error={action.error}
      />
      <Field
        label="Điểm đến"
        name="destination"
        required
        maxLength={120}
        placeholder="Thành phố, tỉnh…"
        defaultValue={trip?.destination}
        error={action.error}
      />
      <div className="pair">
        <Field
          label="Ngày đi"
          name="startDate"
          type="date"
          required
          defaultValue={trip?.startDate}
          error={action.error}
        />
        <Field
          label="Ngày về"
          name="endDate"
          type="date"
          required
          defaultValue={trip?.endDate}
          error={action.error}
        />
      </div>
      <Field
        label="Số người"
        type="number"
        name="travelerCount"
        required
        min={1}
        max={20}
        defaultValue={trip?.travelerCount ?? 2}
        error={action.error}
      />
      <Notice error={action.error} />
      <button disabled={action.busy}>{trip ? 'Lưu thay đổi' : 'Tạo chuyến'}</button>
    </form>
  );
}
export function NewTripPage() {
  return (
    <div className="narrow stack">
      <Link to={dashboard}>← Chuyến đi của tôi</Link>
      <h1>Tạo chuyến đi mới</h1>
      <TripForm />
    </div>
  );
}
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
