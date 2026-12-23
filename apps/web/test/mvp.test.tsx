import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { it, vi, expect } from 'vitest';
import { AuthPage } from '../src/pages/auth/AuthPage';
import { TripForm, TripsPage } from '../src/pages/user/TripsPage';
import { destination, remember } from '../src/app/session';
import { ApiError } from '../src/lib/api-client';

vi.mock('../src/app/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/app/session')>()),
  useSession: () => ({ profile: null }),
}));
it('TC-AUTH-02: xác nhận mật khẩu tại chỗ trước khi gọi API', async () => {
  const send = vi.spyOn(globalThis, 'fetch');
  render(
    <MemoryRouter>
      <AuthPage mode="register" />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Tên hiển thị'), { target: { value: 'Bình' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'binh@example.test' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'a'.repeat(9) } });
  fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), {
    target: { value: 'b'.repeat(9) },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('không khớp');
  expect(send).not.toHaveBeenCalled();
});
it('TC-TRIP-01-04: phân biệt không tải được và danh sách rỗng', async () => {
  vi.spyOn(globalThis, 'fetch')
    .mockRejectedValueOnce(new ApiError('internal', 'Mất mạng', 0))
    .mockResolvedValueOnce(Response.json([]));
  render(
    <MemoryRouter>
      <TripsPage />
    </MemoryRouter>,
  );
  expect(await screen.findByRole('alert')).toBeVisible();
  expect(screen.queryByText('Bạn chưa có chuyến nào')).toBeNull();
  fireEvent.click(screen.getByText('Thử lại'));
  expect(await screen.findByText('Bạn chưa có chuyến nào')).toBeVisible();
});
it('TC-TRIP-02-04: từ chối ngày sai mà vẫn giữ dữ liệu', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    Response.json(
      {
        error: {
          code: 'validation-failed',
          message: 'Ngày sai',
          fields: { endDate: 'Kiểm tra ngày về' },
        },
      },
      { status: 400 },
    ),
  );
  render(
    <MemoryRouter>
      <TripForm />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Tên chuyến đi'), { target: { value: 'Mùa hè' } });
  fireEvent.change(screen.getByLabelText('Điểm đến'), { target: { value: 'Huế' } });
  fireEvent.change(screen.getByLabelText('Ngày đi'), { target: { value: '2028-04-02' } });
  fireEvent.change(screen.getByLabelText('Ngày về'), { target: { value: '2028-04-01' } });
  fireEvent.click(screen.getByText('Tạo chuyến'));
  expect(await screen.findByText('Kiểm tra ngày về')).toBeVisible();
  expect(screen.getByLabelText('Tên chuyến đi')).toHaveValue('Mùa hè');
});
it('TC-COLLAB-01-03: chỉ quay lại đường dẫn nội bộ hợp lệ', () => {
  remember('/invite/viet-nam');
  expect(destination()).toBe('/invite/viet-nam');
  sessionStorage.setItem('returnTo', '//example.org');
  expect(destination()).toBe('/app/trips');
  sessionStorage.clear();
});
