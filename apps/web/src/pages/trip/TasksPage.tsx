import { useState } from 'react';
import { TASK_STATUSES, taskSchema, vietnamDate, type Task } from '@trekmate/shared';
import { useSession } from '../../app/session';
import { Icon } from '../../components/Icon';
import { Menu } from '../../components/Menu';
import {
  ActionForm,
  Avatar,
  check,
  date,
  Field,
  focusLater,
  Notice,
  useAction,
  values,
  write,
} from '../../components/ui';
import { useTrip } from './trip-context';

const labels = { todo: 'Cần làm', in_progress: 'Đang làm', done: 'Hoàn thành' };
const cardId = (task: Task) => 'viec-' + task.id;

function TaskForm({
  task,
  action,
  onSaved,
  onCancel,
}: {
  task?: Task;
  action: ReturnType<typeof useAction>;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}) {
  const { trip, path } = useTrip();
  return (
    <ActionForm
      inline
      action={action}
      className={task ? 'stack border-line border-t pt-4' : 'card stack'}
      onSave={async (form) => {
        const data = values(form);
        const root = path + '/tasks';
        await write(
          task ? root + '/' + task.id : root,
          check(taskSchema, {
            ...data,
            dueDate: data.dueDate || null,
            assigneeId: data.assigneeId || null,
          }),
          task ? 'PATCH' : 'POST',
        );
        await onSaved();
      }}
    >
      <Field
        name="title"
        label="Tên công việc"
        required
        maxLength={120}
        defaultValue={task?.title}
        error={action.error}
      />
      <label>
        Mô tả
        <textarea name="description" maxLength={1000} defaultValue={task?.description} />
      </label>
      <div className="pair">
        <label>
          Người phụ trách
          <select name="assigneeId" defaultValue={task?.assigneeId ?? ''}>
            <option value="">Chưa giao</option>
            {trip.members.map((m) => (
              <option key={m.uid} value={m.uid}>
                {m.displayName}
              </option>
            ))}
          </select>
        </label>
        <Field
          name="dueDate"
          label="Hạn hoàn thành"
          type="date"
          defaultValue={task?.dueDate ?? ''}
          error={action.error}
        />
      </div>
      <Notice error={action.error} />
      <div className="row">
        <button disabled={action.busy}>Lưu công việc</button>
        <button type="button" className="secondary" onClick={onCancel}>
          Huỷ
        </button>
      </div>
    </ActionForm>
  );
}
export function TasksPage() {
  const { trip, owner, path, refresh } = useTrip();
  const uid = useSession().profile?.uid;
  const [edit, show] = useState<'new' | Pick<Task, 'id' | 'status'>>();
  // Đang sửa thì giữ thẻ ở cột lúc mở form. Người khác đổi trạng thái mà thẻ nhảy cột thì mất chữ đang gõ.
  const column = (t: Task) =>
    typeof edit === 'object' && edit.id === t.id ? edit.status : t.status;
  const action = useAction();
  // US-COLLAB-03-AC03: mất mạng có thể làm nhiều việc cùng chưa lưu
  const [unsaved, mark] = useState<readonly string[]>([]);
  const [filter, choose] = useState<Task['status']>('todo');
  const count = trip.tasks.filter((t) => t.status === 'done').length;
  const root = path + '/tasks';
  const today = vietnamDate();
  const open = (target?: typeof edit) => {
    action.clear();
    show(target);
  };
  const move = (task: Task, status: string) =>
    action.run(async () => {
      mark((ids) => [...ids.filter((id) => id !== task.id), task.id]);
      await write(root + '/' + task.id, { status }, 'PATCH');
      mark((ids) => ids.filter((id) => id !== task.id));
      await refresh();
      focusLater(cardId(task), 'tien-do');
    });
  const drop = (task: Task) =>
    action.run(async () => {
      if (!confirm(`Xoá việc “${task.title}”?`)) return;
      await write(root + '/' + task.id, undefined, 'DELETE');
      show(undefined);
      await refresh();
      focusLater('tien-do');
    });
  return (
    <>
      <div className="row justify-between">
        <h2 id="tien-do" tabIndex={-1} className="outline-none">
          Tiến độ · {count}/{trip.tasks.length}
        </h2>
        <button onClick={() => open('new')}>＋ Tạo việc</button>
      </div>
      <progress aria-label="Tiến độ công việc" value={count} max={trip.tasks.length || 1} />
      {edit === 'new' && (
        <TaskForm
          action={action}
          onCancel={() => open()}
          onSaved={async () => {
            choose('todo'); // việc mới nằm ở Cần làm, mobile phải thấy ngay
            show(undefined);
            await refresh();
          }}
        />
      )}
      {!edit && <Notice error={action.error} />}
      {/* US-COLLAB-03-AC06: mobile chỉ hiện một danh sách theo trạng thái đang chọn */}
      <div
        role="group"
        aria-label="Lọc theo trạng thái"
        className="grid grid-cols-3 gap-2 tablet:hidden"
      >
        {TASK_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={filter === status}
            className={(filter === status ? '' : 'secondary ') + 'px-1 text-sm'}
            onClick={() => choose(status)}
          >
            {labels[status]} ({trip.tasks.filter((t) => column(t) === status).length})
          </button>
        ))}
      </div>
      <div className="board">
        {TASK_STATUSES.map((status) => (
          <section
            key={status}
            className={'stack' + (filter === status ? '' : ' max-tablet:hidden')}
          >
            <h3>{labels[status]}</h3>
            {!trip.tasks.some((t) => column(t) === status) && <p>Chưa có việc</p>}
            {trip.tasks
              .filter((t) => column(t) === status)
              .map((t) => {
                const remove = owner || uid === t.createdBy;
                const canEdit = remove || uid === t.assigneeId;
                const assignee = trip.members.find((m) => m.uid === t.assigneeId);
                const late = t.status !== 'done' && !!t.dueDate && t.dueDate < today;
                return (
                  <article key={t.id} id={cardId(t)} tabIndex={-1} className="card stack gap-3 p-4">
                    <div className="flex items-start gap-2">
                      <h3 className="min-w-0 flex-1 text-base">{t.title}</h3>
                      {canEdit && (
                        <Menu label={'Thao tác với ' + t.title}>
                          <button
                            type="button"
                            onClick={() => open({ id: t.id, status: t.status })}
                          >
                            <Icon name="edit" />
                            Sửa
                          </button>
                          {remove && (
                            <button type="button" className="text-error" onClick={() => drop(t)}>
                              <Icon name="trash" />
                              Xoá
                            </button>
                          )}
                        </Menu>
                      )}
                    </div>
                    {t.description && <p>{t.description}</p>}
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      {assignee && (
                        <Avatar
                          name={assignee.displayName}
                          url={assignee.avatarUrl}
                          className="size-7 p-0 text-xs"
                        />
                      )}
                      {assignee?.displayName ?? 'Chưa giao'}
                      <span className={late ? 'text-error font-semibold' : ''}>
                        · {late ? 'Quá hạn ' : t.dueDate ? 'Hạn ' : 'Chưa có hạn'}
                        {t.dueDate && date(t.dueDate)}
                      </span>
                    </p>
                    {unsaved.includes(t.id) && <strong className="text-error">Chưa lưu</strong>}
                    {canEdit && (
                      <select
                        aria-label={'Trạng thái ' + t.title}
                        disabled={action.busy}
                        value={t.status}
                        onChange={(e) => void move(t, e.target.value)}
                      >
                        {TASK_STATUSES.map((v) => (
                          <option key={v} value={v}>
                            {labels[v]}
                          </option>
                        ))}
                      </select>
                    )}
                    {typeof edit === 'object' && edit.id === t.id && (
                      <TaskForm
                        task={t}
                        action={action}
                        onCancel={() => open()}
                        onSaved={async () => {
                          show(undefined);
                          await refresh();
                          focusLater(cardId(t), 'tien-do');
                        }}
                      />
                    )}
                  </article>
                );
              })}
          </section>
        ))}
      </div>
    </>
  );
}
