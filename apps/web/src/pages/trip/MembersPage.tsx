import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Avatar, focusLater, Notice, useAction, write } from '../../components/ui';
import { useTrip } from './trip-context';

const expiry = (iso: string) => {
  const at = new Date(iso);
  const time = at.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  return time + ', ' + at.toLocaleDateString('vi-VN');
};
export function MembersPage() {
  const { trip, owner, path, refresh } = useTrip();
  const action = useAction();
  const [copied, copy] = useState('');
  const shareUrl = trip.shareCode && window.location.origin + '/share/' + trip.shareCode;
  return (
    <>
      <div className="row justify-between">
        <h2>Thành viên ({trip.members.length}/20)</h2>
        {owner && (
          <button
            disabled={action.busy}
            onClick={() =>
              action.run(async () => {
                await write(path + '/invites');
                await refresh();
              })
            }
          >
            Tạo link mời
          </button>
        )}
      </div>
      <ul className="card list">
        {trip.members.map((m) => (
          <li key={m.uid} className="flex items-center gap-3 py-3">
            <Avatar name={m.displayName} url={m.avatarUrl} />
            <strong className="min-w-0 flex-1">{m.displayName}</strong>
            <small className="tag">{m.role === 'organizer' ? 'Người tổ chức' : 'Thành viên'}</small>
          </li>
        ))}
      </ul>
      <h3>{trip.pendingInvites} lời mời đang chờ</h3>
      <Notice error={action.error} />
      {owner &&
        trip.inviteLinks.map((invite) => {
          const url = window.location.origin + '/invite/' + invite.code;
          return (
            <div key={invite.code} className="card row gap-6">
              <QRCodeSVG value={url} title="Quét để tham gia chuyến đi" size={144} marginSize={3} />
              <div className="stack min-w-0 flex-1 basis-60">
                <label>
                  Link mời
                  <input readOnly value={url} onFocus={(e) => e.target.select()} />
                </label>
                <small>Hiệu lực đến {expiry(invite.expiresAt)}</small>
                <div className="row">
                  <button
                    onClick={() =>
                      action.run(async () => {
                        await navigator.clipboard.writeText(url);
                        copy(invite.code);
                      })
                    }
                  >
                    {copied === invite.code ? 'Đã sao chép' : 'Sao chép'}
                  </button>
                  <button
                    className="danger"
                    disabled={action.busy}
                    onClick={() =>
                      action.run(async () => {
                        if (
                          confirm(
                            'Thu hồi link mời này? Người chưa tham gia sẽ không dùng được link nữa.',
                          )
                        ) {
                          await write(path + '/invites/' + invite.code, undefined, 'DELETE');
                          await refresh();
                        }
                      })
                    }
                  >
                    Thu hồi
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      {(owner || shareUrl) && <h3>Link chỉ để xem</h3>}
      {(owner || shareUrl) && (
        <div className="card stack">
          <p>
            Ai có link đều xem được tên chuyến, ngày đi và lịch trình, không cần đăng nhập. Thành
            viên, công việc và chi phí không hiện.
          </p>
          {shareUrl && (
            <label>
              Link chia sẻ
              <input id="link-xem" readOnly value={shareUrl} onFocus={(e) => e.target.select()} />
            </label>
          )}
          <div className="row">
            {shareUrl ? (
              <button
                onClick={() =>
                  action.run(async () => {
                    await navigator.clipboard.writeText(shareUrl);
                    copy(shareUrl);
                  })
                }
              >
                {copied === shareUrl ? 'Đã sao chép' : 'Sao chép link'}
              </button>
            ) : (
              <button
                id="tao-link-xem"
                disabled={action.busy}
                onClick={() =>
                  action.run(async () => {
                    await write(path + '/share');
                    await refresh();
                    focusLater('link-xem');
                  })
                }
              >
                Tạo link chia sẻ
              </button>
            )}
            {owner && shareUrl && (
              <button
                className="danger"
                disabled={action.busy}
                onClick={() =>
                  action.run(async () => {
                    if (!confirm('Tắt link chia sẻ? Người đang giữ link sẽ không xem được nữa.'))
                      return;
                    await write(path + '/share', undefined, 'DELETE');
                    await refresh();
                    focusLater('tao-link-xem');
                  })
                }
              >
                Tắt link
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
