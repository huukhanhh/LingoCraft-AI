import { useState } from 'react';
import { useNavigate } from 'react-router';
import { dashboard } from '../../app/session';
import { ActionForm, Field, Notice, useAction, write } from '../../components/ui';
import { tripGone, useTrip } from './trip-context';

const normalizeName = (name: string) => name.normalize('NFC').replace(/\s+/gu, ' ').trim();

/** Task 3, DEC-23. Xoá chuyến: chỉ người tổ chức thấy, gõ đúng tên chuyến để xác nhận. */
export function DeleteTrip() {
  const { trip, owner, path, onDeleteSent } = useTrip();
  const navigate = useNavigate();
  const action = useAction();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');

  if (!owner) return null;

  const matched = normalizeName(typed) === normalizeName(trip.name);

  function close() {
    setOpen(false);
    setTyped('');
    action.clear();
  }

  return (
    <div className="stack gap-3">
      {!open ? (
        <div>
          <button
            type="button"
            className="danger"
            aria-expanded={false}
            onClick={() => {
              action.clear();
              setTyped('');
              setOpen(true);
            }}
          >
            Xoá chuyến
          </button>
        </div>
      ) : (
        <ActionForm
          inline
          action={action}
          className="card stack border-error/40"
          onSave={async () => {
            if (!matched) return;
            onDeleteSent?.();
            try {
              await write(path, undefined, 'DELETE');
            } catch (error) {
              // Có thể lần xoá trước đã thành công nhưng mất kết nối lúc nhận phản hồi.
              if (!tripGone(error)) throw error;
            }
            navigate(dashboard, { replace: true });
          }}
        >
          <h3 className="text-error">Xoá chuyến đi này?</h3>
          <p>
            Thao tác này sẽ xoá toàn bộ lịch trình, công việc, chi phí, bình luận, lời mời và không
            thể khôi phục.
          </p>
          <Field
            label={`Nhập tên chuyến “${trip.name}” để xác nhận`}
            name="confirmName"
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          <Notice error={action.error} />
          <div className="row">
            <button className="bg-error hover:bg-error/90" disabled={!matched || action.busy}>
              {action.busy ? 'Đang xoá…' : 'Xác nhận xoá'}
            </button>
            <button type="button" className="secondary" disabled={action.busy} onClick={close}>
              Huỷ
            </button>
          </div>
        </ActionForm>
      )}
    </div>
  );
}
