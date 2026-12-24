import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import {
  dayCount,
  itemSchema,
  type Activity,
  type Item,
  type PlanResponse,
  timesOverlap,
} from '@trekmate/shared';
import { ApiError, api } from '../../lib/api-client';
import { check, Field, Notice, values, money, write, useAction } from '../../components/ui';
import { PreferenceFields, preferences } from '../user/TripsPage';
import { useTrip } from './TripPage';

function Details({ item }: { item: Activity }) {
  return (
    <div className="stack gap-1">
      <div className="row">
        <h3>{item.title}</h3>
        {item.source === 'ai' && <span className="tag">Gợi ý AI</span>}
      </div>
      <p>
        {item.startTime || 'Chưa có giờ'}
        {item.durationMin ? ' · ' + item.durationMin + ' phút' : ''}
        {item.placeName ? ' · ' + item.placeName : ''}
      </p>
      <div className="row">
        {item.verified && item.location ? (
          'id' in item ? (
            <Link to={'../map?day=' + item.day + '&item=' + item.id}>Bản đồ →</Link>
          ) : (
            <a
              target="_blank"
              rel="noreferrer"
              href={
                'https://www.google.com/maps/search/?api=1&query=' +
                item.location.lat +
                ',' +
                item.location.lng +
                '&query_place_id=' +
                encodeURIComponent(item.placeId ?? '')
              }
            >
              Bản đồ ↗
            </a>
          )
        ) : (
          <small>Chưa có vị trí</small>
        )}
        {item.estimatedCost != null && <small>Ước tính {money(item.estimatedCost)}</small>}
      </div>
    </div>
  );
}
export function ItineraryPage() {
  const { trip, owner, path, refresh } = useTrip();
  const [search] = useSearchParams();
  const [selected, choose] = useState(Math.max(1, Number.parseInt(search.get('day') ?? '1') || 1));
  const day = Math.min(selected, dayCount(trip));
  const [editing, edit] = useState<Item | 'new'>();
  const item = editing === 'new' ? undefined : editing;
  const action = useAction();
  // Giá trị đang nhập, để cảnh báo trùng giờ theo đúng ngày sẽ lưu (AC05)
  const [draft, setDraft] = useState<Pick<Item, 'day' | 'startTime' | 'durationMin'>>({ day });
  const clash =
    editing &&
    trip.items.find((i) => i.day === draft.day && i.id !== item?.id && timesOverlap(i, draft));
  const open = (target: Item | 'new') => {
    action.clear();
    edit(target);
    setDraft(target === 'new' ? { day } : target);
  };
  const items = trip.items.filter((i) => i.day === day).sort((a, b) => a.order - b.order);
  const root = path + '/items';
  const changeOrder = (index: number, offset: number) =>
    action.run(async () => {
      const ids = items.map((i) => i.id);
      ids.splice(index + offset, 0, ...ids.splice(index, 1));
      await write(path + '/days/' + day + '/order', { itemIds: ids }, 'PUT');
      await refresh();
    });
  return (
    <>
      <div className="row justify-between">
        <div className="row">
          <button
            className="secondary"
            aria-label="Ngày trước"
            disabled={day <= 1}
            onClick={() => {
              choose(day - 1);
              edit(undefined);
            }}
          >
            ←
          </button>
          <h2>
            Ngày {day} / {dayCount(trip)}
          </h2>
          <button
            className="secondary"
            aria-label="Ngày sau"
            disabled={day >= dayCount(trip)}
            onClick={() => {
              choose(day + 1);
              edit(undefined);
            }}
          >
            →
          </button>
        </div>
        {owner && (
          <button
            onClick={() => {
              open('new');
            }}
          >
            ＋ Thêm hoạt động
          </button>
        )}
      </div>
      <Link to={'../map?day=' + day}>Xem bản đồ ngày {day}</Link>
      {owner && editing && (
        <form
          key={item?.id ?? 'new'}
          noValidate
          className="card stack"
          onChange={(e) => {
            action.clearField((e.target as unknown as HTMLInputElement).name);
            const now = values(e.currentTarget);
            setDraft({
              day: Number(now.day),
              startTime: now.startTime,
              durationMin: Number(now.durationMin) || null,
            });
          }}
          onSubmit={(e) => {
            e.preventDefault();
            const data = values(e.currentTarget);
            void action.run(async () => {
              const input = check(itemSchema, {
                ...data,
                day: Number(data.day),
                startTime: data.startTime || null,
                estimatedCost: data.estimatedCost ? Number(data.estimatedCost) : null,
                durationMin: data.durationMin ? Number(data.durationMin) : null,
              });
              await write(item ? root + '/' + item.id : root, input, item ? 'PATCH' : 'POST');
              choose(input.day);
              edit(undefined);
              await refresh();
            });
          }}
        >
          <Field
            label="Tên hoạt động"
            name="title"
            required
            maxLength={120}
            defaultValue={item?.title}
            error={action.error}
          />
          <Field
            label="Địa điểm"
            name="placeName"
            maxLength={200}
            defaultValue={item?.placeName}
            error={action.error}
          />
          <div className="pair">
            <Field
              label="Ngày thứ"
              name="day"
              type="number"
              defaultValue={day}
              min={1}
              max={dayCount(trip)}
              required
              error={action.error}
            />
            <Field
              label="Giờ bắt đầu"
              name="startTime"
              type="time"
              defaultValue={item?.startTime ?? ''}
            />
          </div>
          {clash && <p role="status">Trùng giờ với “{clash.title}”. Bạn vẫn có thể lưu.</p>}
          <div className="pair">
            <Field
              label="Thời lượng (phút)"
              name="durationMin"
              type="number"
              min={1}
              max={1440}
              defaultValue={item?.durationMin ?? ''}
              error={action.error}
            />
            <Field
              label="Chi phí ước tính (₫)"
              name="estimatedCost"
              type="number"
              min={0}
              defaultValue={item?.estimatedCost ?? ''}
              error={action.error}
            />
          </div>
          <div className="row">
            <button disabled={action.busy}>Lưu hoạt động</button>
            <button type="button" className="secondary" onClick={() => edit(undefined)}>
              Huỷ
            </button>
          </div>
        </form>
      )}
      <Notice error={action.error} />
      {!items.length && <p>Ngày này chưa có hoạt động.</p>}
      {items.map((i, n) => (
        <article className="card row justify-between" key={i.id}>
          <Details item={i} />
          {owner && (
            <div className="row">
              <button
                className="secondary"
                aria-label={'Đưa lên ' + i.title}
                disabled={n === 0 || action.busy}
                onClick={() => changeOrder(n, -1)}
              >
                ↑
              </button>
              <button
                className="secondary"
                aria-label={'Đưa xuống ' + i.title}
                disabled={n === items.length - 1 || action.busy}
                onClick={() => changeOrder(n, 1)}
              >
                ↓
              </button>
              <button
                className="bare"
                onClick={() => {
                  open(i);
                  window.scrollTo(0, 0);
                }}
              >
                Sửa
              </button>
              <button
                className="danger"
                onClick={() =>
                  action.run(async () => {
                    if (confirm('Xoá hoạt động này?')) {
                      await write(root + '/' + i.id, undefined, 'DELETE');
                      edit(undefined);
                      await refresh();
                    }
                  })
                }
              >
                Xoá
              </button>
            </div>
          )}
        </article>
      ))}
    </>
  );
}
export function AIPage() {
  const { trip, path, owner, refresh } = useTrip();
  const navigate = useNavigate();
  const [plan, set] = useState<Extract<PlanResponse, { preview: Activity[] }>>();
  const action = useAction();
  if (!owner) return <Navigate replace to=".." />;
  const root = path + '/ai-plans';
  async function generate(form: HTMLFormElement) {
    set(undefined);
    const data = values(form);
    let result = await write<PlanResponse>(
      root,
      {
        ...preferences(form),
        note: data.note,
        budgetPerPerson: data.budgetPerPerson ? Number(data.budgetPerPerson) : undefined,
      },
      'POST',
      crypto.randomUUID(),
    );
    for (let n = 0; n < 30 && result.status === 'running'; n++) {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      result = await api<PlanResponse>(root + '/' + result.requestId);
    }
    if (result.status === 'running')
      throw new ApiError('ai-timeout', 'Tạo lịch quá thời gian. Vui lòng thử lại.', 504);
    set(result);
  }
  async function apply() {
    if (!plan) return;
    const url = root + '/' + plan.requestId + '/apply';
    try {
      await write(url, {});
    } catch (e) {
      if (!(e instanceof ApiError && e.code === 'itinerary-exists')) throw e;
      if (!confirm(e.message)) return;
      await write(url, { mode: 'replace' });
    }
    await refresh();
    navigate('../itinerary');
  }
  return (
    <div className="narrow stack">
      <h2>{plan ? 'Xem trước lịch trình' : 'Tạo lịch trình AI'}</h2>
      <p>
        {trip.destination} · {dayCount(trip)} ngày · {trip.travelerCount} người. Đề xuất có thể cần
        xác minh.
      </p>
      <form
        hidden={!!plan}
        className="card stack"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          void action.run(() => generate(form));
        }}
      >
        <PreferenceFields />
        <Field name="budgetPerPerson" label="Ngân sách mỗi người (₫)" type="number" min={1} />
        <label>
          Ghi chú
          <textarea name="note" placeholder="Ví dụ: Ưu tiên món chay, ít đi bộ" maxLength={300} />
        </label>
        <button disabled={action.busy || dayCount(trip) > 7}>
          {action.busy ? 'Đang tạo lịch…' : action.error ? 'Thử lại' : 'Tạo gợi ý'}
        </button>
        {dayCount(trip) > 7 && <p>AI hỗ trợ tối đa 7 ngày.</p>}
      </form>
      {plan &&
        Array.from({ length: dayCount(trip) }, (_, i) => (
          <div className="card stack" key={i}>
            <h3>Ngày {i + 1}</h3>
            {plan.preview
              .filter((a) => a.day === i + 1)
              .map((a) => (
                <Details item={a} key={a.order} />
              ))}
          </div>
        ))}
      <Notice error={action.error} />
      <div className="row">
        {plan && (
          <>
            <button onClick={() => action.run(apply)} disabled={action.busy}>
              Áp dụng
            </button>
            <button className="secondary" onClick={() => set(undefined)}>
              Sửa yêu cầu
            </button>
          </>
        )}
        <Link to="../itinerary">Tự thêm hoạt động</Link>
      </div>
    </div>
  );
}
