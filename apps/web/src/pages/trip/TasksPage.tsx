import { useState } from 'react';
import { TASK_STATUSES, taskSchema, type Task } from '@trekmate/shared';
import { useSession } from '../../app/session';
import { check, date, Field, Notice, useAction, values, write } from '../../components/ui';
import { useTrip } from './TripPage';
const labels = { todo: 'Cần làm', in_progress: 'Đang làm', done: 'Hoàn thành' };
export function TasksPage() {
  const { trip, owner, path, refresh } = useTrip();
  const uid = useSession().profile?.uid;
  const [edit, show] = useState<Task | 'new'>();
  const task = edit === 'new' ? undefined : edit;
  const action = useAction();
  // US-COLLAB-03-AC03: mất mạng có thể làm nhiều việc cùng chưa lưu
  const [unsaved, mark] = useState<readonly string[]>([]);
  const [filter, choose] = useState<Task['status']>('todo');
  const count = trip.tasks.filter((t) => t.status === 'done').length;
  const root = path + '/tasks';
  return (
    <>
      <div className="row justify-between">
        <h2>
          Tiến độ · {count}/{trip.tasks.length}
        </h2>
        <button
          onClick={() => {
            action.clear();
            show('new');
          }}
        >
          ＋ Tạo việc
        </button>
      </div>
      <progress aria-label="Tiến độ công việc" value={count} max={trip.tasks.length || 1} />
      {edit && (
        <form
          className="card stack"
          key={task?.id ?? 'new'}
          noValidate
          onChange={(e) => action.clearField((e.target as unknown as HTMLInputElement).name)}
          onSubmit={(e) => {
            e.preventDefault();
            const data = values(e.currentTarget);
            void action.run(async () => {
              await write(
                task ? root + '/' + task.id : root,
                check(taskSchema, {
                  ...data,
                  dueDate: data.dueDate || null,
                  assigneeId: data.assigneeId || null,
                }),
                task ? 'PATCH' : 'POST',
              );
              if (!task) choose('todo'); // việc mới nằm ở Cần làm, mobile phải thấy ngay
              show(undefined);
              await refresh();
            });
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
          <div className="row">
            <button disabled={action.busy}>Lưu công việc</button>
            <button type="button" className="secondary" onClick={() => show(undefined)}>
              Huỷ
            </button>
          </div>
        </form>
      )}
      <Notice error={action.error} />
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
            {labels[status]} ({trip.tasks.filter((t) => t.status === status).length})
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
            {!trip.tasks.some((t) => t.status === status) && <p>Chưa có việc</p>}
            {trip.tasks
              .filter((t) => t.status === status)
              .map((t) => {
                const remove = owner || uid === t.createdBy;
                const canEdit = remove || uid === t.assigneeId;
                return (
                  <article className="card stack" key={t.id}>
                    <h3>{t.title}</h3>
                    {t.description && <p>{t.description}</p>}
                    <p>
                      {trip.members.find((m) => m.uid === t.assigneeId)?.displayName ?? 'Chưa giao'}{' '}
                      · {t.dueDate ? 'Hạn ' + date(t.dueDate) : 'Chưa có hạn'}
                    </p>
                    {unsaved.includes(t.id) && <strong className="text-error">Chưa lưu</strong>}
                    {canEdit && (
                      <>
                        <select
                          aria-label={'Trạng thái ' + t.title}
                          disabled={action.busy}
                          value={status}
                          onChange={(e) => {
                            const next = e.target.value;
                            void action.run(async () => {
                              mark((ids) => [...ids.filter((id) => id !== t.id), t.id]);
                              await write(root + '/' + t.id, { status: next }, 'PATCH');
                              mark((ids) => ids.filter((id) => id !== t.id));
                              await refresh();
                            });
                          }}
                        >
                          {TASK_STATUSES.map((v) => (
                            <option key={v} value={v}>
                              {labels[v]}
                            </option>
                          ))}
                        </select>
                        <div className="row">
                          <button
                            className="bare"
                            onClick={() => {
                              action.clear();
                              show(t);
                              window.scrollTo(0, 0);
                            }}
                          >
                            Sửa
                          </button>
                          {remove && (
                            <button
                              className="danger"
                              onClick={() =>
                                action.run(async () => {
                                  if (confirm('Xoá việc này?')) {
                                    await write(root + '/' + t.id, undefined, 'DELETE');
                                    await refresh();
                                  }
                                })
                              }
                            >
                              Xoá
                            </button>
                          )}
                        </div>
                      </>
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
