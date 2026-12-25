import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { it, vi, expect } from 'vitest';
import { RegisterPage } from '../src/pages/auth/RegisterPage';
import { TripForm } from '../src/pages/user/TripForm';
import { TripsPage } from '../src/pages/user/TripsPage';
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
      <RegisterPage />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Tên hiển thị'), { target: { value: 'Bình' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'binh@example.test' } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'a'.repeat(9) } });
  fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), {
    target: { value: 'b'.repeat(9) },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }));
  expect(await screen.findByText(/chưa khớp/)).toBeVisible();
  // Trang có gọi /health để đánh thức API; không được gửi đăng ký
  expect(send).not.toHaveBeenCalledWith('/api/v1/auth/register', expect.anything());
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
function tripForm() {
  render(
    <MemoryRouter initialEntries={['/new']}>
      <Routes>
        <Route path="/new" element={<TripForm />} />
        <Route path="/app/trips/:tripId" element={<p>Tổng quan chuyến</p>} />
      </Routes>
    </MemoryRouter>,
  );
  type('Tên chuyến đi', 'Mùa hè');
  type('Điểm đến', 'Huế');
  type('Ngày đi', '2028-04-01');
  type('Ngày về', '2028-04-03');
}
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp('^' + label)), { target: { value } });
const create = () => fireEvent.click(screen.getByText('Tạo chuyến'));

it('TC-TRIP-02-04: server từ chối → lỗi tại trường, vẫn giữ dữ liệu', async () => {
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
  tripForm();
  create();
  expect(await screen.findByText('Kiểm tra ngày về')).toBeVisible();
  expect(screen.getByLabelText('Tên chuyến đi')).toHaveValue('Mùa hè');
});
it.each([
  ['0', 'Cần ít nhất 1 người.'],
  ['21', 'Tối đa 20 người.'],
  ['2.5', 'Số người phải là số nguyên.'],
])('TC-TRIP-02-05 (AC03): %s người → báo tiếng Việt tại trường, không gọi API', async (n, text) => {
  const send = vi.spyOn(globalThis, 'fetch').mockClear();
  tripForm();
  type('Số người', n);
  create();
  expect(await screen.findByText(text)).toBeVisible();
  expect(send).not.toHaveBeenCalled();
});
it('TC-TRIP-02-06 (AC02): ngày đảo ngược báo tại ngày về, sửa ngày thì lỗi tự mất', async () => {
  tripForm();
  type('Ngày về', '2028-03-01');
  create();
  expect(await screen.findByText('Ngày về không được trước ngày đi.')).toBeVisible();
  type('Ngày về', '2028-04-05');
  expect(screen.queryByText('Ngày về không được trước ngày đi.')).toBeNull();
  expect(screen.queryByRole('alert')).toBeNull();
});
it('TC-TRIP-02-10 (AC02): sửa ngày đi cũng xoá lỗi ở ngày về', async () => {
  tripForm();
  type('Ngày về', '2028-03-01');
  create();
  expect(await screen.findByText('Ngày về không được trước ngày đi.')).toBeVisible();
  type('Ngày đi', '2028-02-01');
  expect(screen.queryByText('Ngày về không được trước ngày đi.')).toBeNull();
});
it('TC-TRIP-02-07 (AC04, AC05): mất phản hồi, sửa tên rồi gửi lại → lưu tên mới, cùng khoá', async () => {
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockClear()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(Response.json({ id: 't1' }, { status: 201 }))
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  tripForm();
  create();
  await screen.findByRole('alert');
  type('Tên chuyến đi', 'Mùa thu');
  create();
  expect(await screen.findByText('Tổng quan chuyến')).toBeVisible();
  const key = (i: number) => new Headers(send.mock.calls[i]?.[1]?.headers).get('Idempotency-Key');
  expect(key(0)).toBe(key(1));
  expect(send.mock.calls[2]?.[0]).toBe('/api/v1/trips/t1');
  expect(send.mock.calls[2]?.[1]?.method).toBe('PATCH');
  expect(JSON.parse(String(send.mock.calls[2]?.[1]?.body))).toMatchObject({ name: 'Mùa thu' });
});
it('TC-TRIP-02-08: gửi lại không sửa gì → không gọi thêm PATCH', async () => {
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockClear()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(Response.json({ id: 't1' }, { status: 201 }));
  tripForm();
  create();
  await screen.findByRole('alert');
  create();
  expect(await screen.findByText('Tổng quan chuyến')).toBeVisible();
  expect(send).toHaveBeenCalledTimes(2);
});
it('TC-COLLAB-01-03: chỉ quay lại đường dẫn nội bộ hợp lệ', () => {
  remember('/invite/viet-nam');
  expect(destination(null)).toBe('/invite/viet-nam');
  for (const bad of ['//example.org', JSON.stringify({ path: '//example.org', at: Date.now() })]) {
    sessionStorage.setItem('returnTo', bad);
    expect(destination('an@example.test')).toBe('/app/trips');
  }
  sessionStorage.clear();
});
it('TC-AUTH-01-19 (DEF-37): trang đang xem khi hết phiên chỉ mở lại cho đúng tài khoản, trong 30 phút', () => {
  const now = vi.spyOn(Date, 'now');
  const page = '/app/trips/t1/settlement';
  remember(page); // mở khi chưa đăng nhập
  expect(destination('an@example.test')).toBe('/app/trips');
  remember(page, 'an@example.test');
  expect(destination('an@example.test')).toBe(page);
  expect(destination('binh@example.test')).toBe('/app/trips');
  now.mockReturnValue(Date.now() + 31 * 60_000);
  expect(destination('an@example.test')).toBe('/app/trips');
  now.mockRestore();
  sessionStorage.clear();
});
