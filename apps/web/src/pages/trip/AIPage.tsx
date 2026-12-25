import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { dayCount, needsLocation, type PlanResponse, type ReadyPlan } from '@trekmate/shared';
import {
  ActionForm,
  Field,
  focusLater,
  Notice,
  useAction,
  values,
  write,
} from '../../components/ui';
import { api, ApiError } from '../../lib/api-client';
import { PreferenceFields, preferences } from '../user/PreferenceFields';
import { ActivityDetails } from './ActivityDetails';
import { Locating, OsmSource } from './Locating';
import { PastPlans } from './PastPlans';
import { SamplePlans } from './SamplePlans';
import { tripDay, useTrip } from './trip-context';
import { useLocating } from './useLocating';

export function AIPage() {
  const { trip, path, owner, refresh } = useTrip();
  const navigate = useNavigate();
  const [plan, set] = useState<ReadyPlan>();
  const action = useAction();
  const root = path + '/ai-plans';
  const spent = action.error?.code === 'ai-limit-reached';
  const waiting = plan?.preview.filter(needsLocation).length ?? 0;
  const locating = useLocating(waiting > 0, async () => {
    const next = await write<PlanResponse>(root + '/' + plan!.requestId + '/locate', {});
    if (next.status === 'running') return 0;
    // Người dùng có thể đã bấm "Sửa yêu cầu" trong lúc chờ
    set((now) => (now?.requestId === next.requestId ? next : now));
    return next.preview.filter(needsLocation).length;
  });
  if (!owner) return <Navigate replace to=".." />;
  async function generate(form: FormData) {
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
    open(result);
  }
  function open(ready: ReadyPlan) {
    action.clear();
    set(ready);
    window.scrollTo(0, 0);
    focusLater('xem-truoc');
  }
  async function apply() {
    if (!plan) return;
    const url = root + '/' + plan.requestId + '/apply';
    try {
      if (plan.status === 'applied') {
        if (trip.items.length && !confirm('Thay thế toàn bộ lịch trình hiện tại?')) return;
        await write(url, { mode: 'again' });
      } else await write(url, {});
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
      <h2 id="xem-truoc" tabIndex={-1} className="outline-none">
        {plan ? 'Xem trước lịch trình' : 'Tạo lịch trình AI'}
      </h2>
      <p>
        {trip.destination} · {dayCount(trip)} ngày · {trip.travelerCount} người. Đề xuất có thể cần
        xác minh.
      </p>
      {!plan && !spent && (
        <>
          <PastPlans open={open} />
          <SamplePlans open={open} />
        </>
      )}
      {/* Ẩn chứ không gỡ, để "Sửa yêu cầu" còn nguyên những gì đã nhập */}
      <div hidden={!!plan}>
        <ActionForm action={action} onSave={generate}>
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
        </ActionForm>
      </div>
      <Locating count={locating ? waiting : 0} />
      {plan &&
        Array.from({ length: dayCount(trip) }, (_, i) => (
          <section className="stack" key={i}>
            <h3>
              Ngày {i + 1} · {tripDay(trip, i + 1).weekday}, {tripDay(trip, i + 1).date}
            </h3>
            <ol className="timeline">
              {plan.preview
                .filter((a) => a.day === i + 1)
                .map((a) => (
                  <li key={a.order}>
                    <article className="card">
                      <ActivityDetails item={a} locating={locating} />
                    </article>
                  </li>
                ))}
            </ol>
          </section>
        ))}
      {plan && <OsmSource />}
      <Notice error={action.error} />
      {/* Hết lượt thì lịch cũ là lối đi tiếp, nên hiện ngay dưới lời báo */}
      {!plan && spent && (
        <>
          <PastPlans open={open} expanded />
          <SamplePlans open={open} expanded />
        </>
      )}
      <div className={'row' + (plan ? ' actions' : '')}>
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
        {!plan && <Link to="../itinerary">Tự thêm hoạt động</Link>}
      </div>
    </div>
  );
}
