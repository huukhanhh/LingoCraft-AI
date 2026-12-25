import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { dayCount, itemSchema, timesOverlap, type Item } from '@trekmate/shared';
import { Icon } from '../../components/Icon';
import { Menu } from '../../components/Menu';
import {
  ActionForm,
  check,
  Field,
  focusLater,
  money,
  Notice,
  useAction,
  useWide,
  values,
  write,
} from '../../components/ui';
import { ActivityDetails } from './ActivityDetails';
import { DayMap } from './DayMap';
import { DayPicker } from './DayPicker';
import { Locating, OsmSource } from './Locating';
import { openingDay, useTrip } from './trip-context';
import { useItemLocating } from './useLocating';

type Slot = Pick<Item, 'day' | 'startTime' | 'durationMin'>;
const cardId = (item: Item) => 'hoat-dong-' + item.id;

function ItemForm({
  item,
  day,
  action,
  onSaved,
  onCancel,
}: {
  item?: Item;
  day: number;
  action: ReturnType<typeof useAction>;
  onSaved: (day: number) => Promise<void>;
  onCancel: () => void;
}) {
  const { trip, path } = useTrip();
  // Giá trị đang nhập, để cảnh báo trùng giờ theo đúng ngày sẽ lưu (AC05)
  const [draft, setDraft] = useState<Slot>(item ?? { day });
  const clash = trip.items.find(
    (i) => i.day === draft.day && i.id !== item?.id && timesOverlap(i, draft),
  );
  return (
    <ActionForm
      inline
      action={action}
      className={item ? 'stack border-line mt-4 border-t pt-4' : 'card stack'}
      onEdit={(data) => {
        const now = values(data);
        setDraft({
          day: Number(now.day),
          startTime: now.startTime,
          durationMin: Number(now.durationMin) || null,
        });
      }}
      onSave={async (form) => {
        const data = values(form);
        const input = check(itemSchema, {
          ...data,
          day: Number(data.day),
          startTime: data.startTime || null,
          estimatedCost: data.estimatedCost ? Number(data.estimatedCost) : null,
          durationMin: data.durationMin ? Number(data.durationMin) : null,
        });
        const root = path + '/items';
        await write(item ? root + '/' + item.id : root, input, item ? 'PATCH' : 'POST');
        await onSaved(input.day);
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
      {clash && (
        <p role="status" className="text-warning">
          Trùng giờ với “{clash.title}”. Bạn vẫn có thể lưu.
        </p>
      )}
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
      <Notice error={action.error} />
      <div className="row">
        <button disabled={action.busy}>Lưu hoạt động</button>
        <button type="button" className="secondary" onClick={onCancel}>
          Huỷ
        </button>
      </div>
    </ActionForm>
  );
}
/** Cột phải trên máy tính. Điện thoại không vẽ, để khỏi tải bản đồ khi chưa cần. */
function DayAside({ items }: { items: Item[] }) {
  const [selected, select] = useState('');
  const priced = items.filter((i) => i.estimatedCost != null);
  const missing = items.length - priced.length;
  return (
    <aside className="stack desktop:sticky desktop:top-20 desktop:self-start">
      <DayMap rows={items} selected={selected} select={select} className="h-[26rem]" />
      <div className="card stack gap-1">
        <small>Chi phí ước tính trong ngày</small>
        <strong className="text-xl tabular-nums">
          {money(priced.reduce((sum, i) => sum + i.estimatedCost!, 0))}
        </strong>
        <small>
          {missing > 0 && missing + ' hoạt động chưa có giá. '}
          Chưa tính vào khoản đã chi.
        </small>
      </div>
    </aside>
  );
}
export function ItineraryPage() {
  const workspace = useTrip();
  const { trip, owner, path, refresh } = workspace;
  const locating = useItemLocating(workspace);
  const [search] = useSearchParams();
  const [selected, choose] = useState(() => openingDay(trip, search.get('day')));
  const day = Math.min(selected, dayCount(trip));
  const [editing, edit] = useState<string>(); // id hoạt động, hoặc 'new'
  const action = useAction();
  const items = useMemo(
    () => trip.items.filter((i) => i.day === day).sort((a, b) => a.order - b.order),
    [trip.items, day],
  );
  const wide = useWide();
  const open = (target?: string) => {
    action.clear();
    edit(target);
  };
  const saved = async (at: number) => {
    choose(at);
    edit(undefined);
    await refresh();
  };
  const move = (index: number, offset: number) =>
    action.run(async () => {
      const ids = items.map((i) => i.id);
      ids.splice(index + offset, 0, ...ids.splice(index, 1));
      await write(path + '/days/' + day + '/order', { itemIds: ids }, 'PUT');
      await refresh();
      focusLater(cardId(items[index]!));
    });
  const remove = (item: Item) =>
    action.run(async () => {
      if (!confirm(`Xoá hoạt động “${item.title}”?`)) return;
      await write(path + '/items/' + item.id, undefined, 'DELETE');
      edit(undefined);
      await refresh();
      focusLater('ngay');
    });
  return (
    <>
      <DayPicker
        trip={trip}
        day={day}
        choose={(next) => {
          choose(next);
          open();
        }}
      />
      <div className="row justify-between">
        <h2 id="ngay" tabIndex={-1} className="outline-none">
          Ngày {day} / {dayCount(trip)}
        </h2>
        <div className="mr-auto flex flex-wrap gap-x-5">
          <Link className="inline-flex min-h-11 items-center" to={'../map?day=' + day}>
            Xem bản đồ ngày {day}
          </Link>
          {owner && (
            <Link className="inline-flex min-h-11 items-center" to={'../places?day=' + day}>
              Tìm địa điểm
            </Link>
          )}
        </div>
        {owner && (
          <div className="flex gap-2 max-tablet:w-full max-tablet:text-sm">
            <Link className="btn secondary max-tablet:flex-1 max-tablet:px-2" to="../ai">
              ✦ Tạo lịch bằng AI
            </Link>
            <button className="max-tablet:flex-1 max-tablet:px-2" onClick={() => open('new')}>
              ＋ Thêm hoạt động
            </button>
          </div>
        )}
      </div>
      <div className={wide && items.length ? 'grid grid-cols-[3fr_2fr] gap-6' : ''}>
        <div className="stack">
          {owner && editing === 'new' && (
            <ItemForm day={day} action={action} onSaved={saved} onCancel={() => open()} />
          )}
          <Locating count={locating} />
          {!editing && <Notice error={action.error} />}
          {!items.length && editing !== 'new' && (
            <div className="card empty">
              <Icon name="calendar" className="text-brand mx-auto size-8" />
              <p>Ngày này chưa có hoạt động.</p>
            </div>
          )}
          <ol className="timeline">
            {items.map((i, n) => (
              <li key={i.id}>
                <article className="card" id={cardId(i)} tabIndex={-1}>
                  <div className="flex items-start gap-2">
                    <ActivityDetails item={i} locating={locating > 0} />
                    {owner && (
                      <Menu label={'Thao tác với ' + i.title}>
                        <button
                          type="button"
                          disabled={n === 0 || action.busy}
                          onClick={() => move(n, -1)}
                        >
                          <Icon name="up" />
                          Đưa lên
                        </button>
                        <button
                          type="button"
                          disabled={n === items.length - 1 || action.busy}
                          onClick={() => move(n, 1)}
                        >
                          <Icon name="down" />
                          Đưa xuống
                        </button>
                        <button type="button" onClick={() => open(i.id)}>
                          <Icon name="edit" />
                          Sửa
                        </button>
                        <button type="button" className="text-error" onClick={() => remove(i)}>
                          <Icon name="trash" />
                          Xoá
                        </button>
                      </Menu>
                    )}
                  </div>
                  {owner && editing === i.id && (
                    <ItemForm
                      item={i}
                      day={day}
                      action={action}
                      onSaved={saved}
                      onCancel={() => open()}
                    />
                  )}
                </article>
              </li>
            ))}
          </ol>
          {items.some((i) => i.verified) && <OsmSource />}
        </div>
        {wide && items.length > 0 && <DayAside items={items} />}
      </div>
    </>
  );
}
