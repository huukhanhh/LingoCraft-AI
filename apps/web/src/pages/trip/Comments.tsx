import { useState } from 'react';
import { COMMENT_MAX_LENGTH, commentSchema, type TripComment } from '@trekmate/shared';
import { useSession } from '../../app/session';
import {
  ActionForm,
  Avatar,
  check,
  focusLater,
  Loading,
  Notice,
  useAction,
  useLoad,
  write,
} from '../../components/ui';
import { useTrip } from './trip-context';

function formatTime(iso: string) {
  const at = new Date(iso);
  const time = at.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
  const day = at.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
  return `${time}, ${day}`;
}

/** F-S2-07, DEC-21. Mục bình luận cuối trang Tổng quan, tải qua API. */
export function Comments() {
  const { owner, path } = useTrip();
  const uid = useSession().profile?.uid;
  const endpoint = path + '/comments';
  const { value, error, retry } = useLoad<TripComment[]>(endpoint);
  const rows = Array.isArray(value) ? value : undefined;
  const [text, setText] = useState('');
  const submit = useAction();
  const remove = useAction();
  const textError = submit.error?.details?.fields?.text;

  const drop = (row: TripComment) => {
    if (!confirm('Xoá bình luận này?')) return;
    void remove.run(async () => {
      await write(endpoint + '/' + row.id, undefined, 'DELETE');
      retry();
      focusLater('binh-luan');
    });
  };

  return (
    <section className="stack gap-4" aria-labelledby="binh-luan">
      <div className="row justify-between">
        <h2 id="binh-luan" tabIndex={-1} className="outline-none">
          Bình luận{rows ? ` (${rows.length})` : ''}
        </h2>
      </div>

      <ActionForm
        action={submit}
        onSave={async () => {
          const input = check(commentSchema, { text });
          await write<TripComment>(endpoint, input, 'POST');
          setText('');
          retry();
          focusLater('binh-luan');
        }}
      >
        <label>
          Nội dung bình luận
          <textarea
            name="text"
            rows={3}
            value={text}
            placeholder="Góp ý cho chuyến đi…"
            aria-invalid={!!textError}
            onChange={(e) => {
              setText(e.target.value);
              submit.clearField('text');
            }}
          />
          {textError && <small className="text-error">{textError}</small>}
        </label>
        <div className="row justify-between">
          <small className="tabular-nums">
            {text.trim().length}/{COMMENT_MAX_LENGTH} ký tự
          </small>
          <button disabled={submit.busy}>{submit.busy ? 'Đang gửi…' : 'Gửi bình luận'}</button>
        </div>
        {!textError && <Notice error={submit.error} />}
      </ActionForm>

      <Notice error={remove.error} />
      {error ? (
        <Notice error={error} retry={retry} />
      ) : !rows ? (
        <Loading>Đang tải bình luận…</Loading>
      ) : !rows.length ? (
        <p className="card">Chưa có bình luận nào.</p>
      ) : (
        <ul className="card list">
          {rows.map((row) => {
            const canDelete = owner || uid === row.authorId;
            return (
              <li key={row.id} className="flex items-start gap-3 py-3">
                <Avatar
                  name={row.authorName}
                  url={row.authorAvatarUrl}
                  className="size-9 text-sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <strong className="text-ink">{row.authorName}</strong>
                    <small>{formatTime(row.createdAt)}</small>
                  </div>
                  <p className="text-ink mt-1 whitespace-pre-wrap">{row.text}</p>
                </div>
                {canDelete && (
                  <button
                    type="button"
                    className="danger shrink-0"
                    disabled={remove.busy}
                    aria-label={'Xoá bình luận của ' + row.authorName}
                    onClick={() => void drop(row)}
                  >
                    Xoá
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
