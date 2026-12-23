import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { it, expect, vi } from 'vitest';
import { AdminPage } from '../src/pages/user/AccountPage';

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
