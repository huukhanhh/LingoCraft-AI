import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { it, expect, vi } from 'vitest';
import { AdminPage } from '../src/pages/user/AdminPage';
import { ProfilePage } from '../src/pages/user/ProfilePage';

const session = vi.hoisted(() => ({ profile: { role: 'user' } }));
vi.mock('../src/app/session', () => ({ useSession: () => session }));
it('TC-ADMIN-01-05: chặn giao diện quản trị trước khi tải danh sách', () => {
  session.profile.role = 'user';
  const send = vi.spyOn(globalThis, 'fetch');
  render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('403');
  expect(send).not.toHaveBeenCalled();
});
it('TC-ADMIN-01-02/03: yêu cầu lý do, phản hồi trạng thái và lỗi thông báo riêng', async () => {
  session.profile.role = 'admin';
  const row = {
    uid: 'user1',
    email: 'an@example.test',
    displayName: 'An',
    role: 'user',
    status: 'active',
  };
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json([row]))
    .mockResolvedValueOnce(Response.json({ status: 'locked', result: 'email-failed' }))
    .mockResolvedValueOnce(Response.json([{ ...row, status: 'locked' }]));
  render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByText('Khoá'));
  const confirm = screen.getByText('Xác nhận khoá');
  expect(confirm).toBeDisabled();
  fireEvent.change(screen.getByLabelText(/Lý do/), { target: { value: '          ' } });
  expect(confirm).toBeDisabled();
  const reason = 'Khoá theo yêu cầu của chủ tài khoản';
  fireEvent.change(screen.getByLabelText(/Lý do/), { target: { value: reason } });
  fireEvent.click(confirm);
  expect(await screen.findByText('Mở khoá')).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent('Chưa gửi được email');
  expect(send).toHaveBeenNthCalledWith(
    2,
    '/api/v1/admin/users/user1/lock',
    expect.objectContaining({ method: 'POST', body: JSON.stringify({ reason }) }),
  );
});

it('TC-ADMIN-02-04 (DEF-27): nhật ký ghi tên và email, tài khoản đã xoá thì còn mã', async () => {
  session.profile.role = 'admin';
  const row = {
    id: 'l1',
    actorUid: 'a1',
    targetUid: 'u1',
    action: 'lock',
    reason: 'Theo yêu cầu',
    result: 'ok',
    createdAt: '2027-01-01T00:00:00.000Z',
    actor: 'Quản trị (admin@example.test)',
  };
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json([row]));
  render(
    <MemoryRouter>
      <AdminPage audit />
    </MemoryRouter>,
  );
  expect(
    await screen.findByText('Quản trị viên Quản trị (admin@example.test) · Tài khoản u1'),
  ).toBeVisible();
});
it('TC-AUTH-06-06 (AC02, DEF-17, DEF-18): tên trống, số điện thoại sai → báo tiếng Việt tại trường', async () => {
  const send = vi.spyOn(globalThis, 'fetch').mockClear();
  render(
    <MemoryRouter>
      <ProfilePage />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Số điện thoại'), { target: { value: 'abc' } });
  fireEvent.click(screen.getByText('Lưu hồ sơ'));
  expect(await screen.findByText(/Tên hiển thị cần ít nhất 2 ký tự/)).toBeVisible();
  expect(screen.getByText(/Số điện thoại chỉ gồm chữ số/)).toBeVisible();
  expect(send).not.toHaveBeenCalled();
});
