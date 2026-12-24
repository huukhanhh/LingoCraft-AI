import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { expect, it, vi } from 'vitest';
import type { TripView } from '@trekmate/shared';
import { QRPage, SettlementPage } from '../src/pages/trip/BudgetPage';
import { ItineraryPage } from '../src/pages/trip/ItineraryPage';
import { TasksPage } from '../src/pages/trip/TasksPage';
import { OverviewPage } from '../src/pages/trip/TripPage';

vi.mock('../src/lib/firestore', () => ({ db: {} }));

const trip: TripView = {
  id: 't1',
  name: 'Hè',
  destination: 'Huế',
  startDate: '2028-04-01',
  endDate: '2028-04-04',
  travelerCount: 4,
  organizerId: 'u1',
  memberIds: ['u1'],
  members: [],
  inviteLinks: [],
  pendingInvites: 0,
  tasks: [],
  items: [],
  budget: null,
};
function renderTrip(page: React.ReactNode, value: Partial<TripView> = {}) {
  const refresh = vi.fn(async () => {});
  render(
    <MemoryRouter>
      <Routes>
        <Route
          element={
            <Outlet
              context={{ trip: { ...trip, ...value }, owner: true, path: '/trips/t1', refresh }}
            />
          }
        >
          <Route index element={page} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  return refresh;
}

it('TC-TRIP-03-05 (AC02, DEF-08): chưa có hoạt động → nói rõ chưa có lịch trình', () => {
  renderTrip(<OverviewPage />);
  expect(screen.getByText('Chưa có lịch trình')).toBeVisible();
  expect(screen.queryByText('4 ngày')).toBeNull();
});
it('TC-TRIP-03-06 (AC01, AC03): có lịch → "4 ngày"; ngân sách lỗi chỉ báo ở vùng ngân sách', () => {
  renderTrip(<OverviewPage />, {
    items: [{ id: 'i1', day: 1, title: 'Đại Nội', order: 0, verified: true, source: 'manual' }],
  });
  expect(screen.getByText('4 ngày')).toBeVisible();
  expect(screen.getByText('Không tải được ngân sách')).toBeVisible();
});
it.each([
  ['Quyết toán', <SettlementPage key="s" />],
  ['VietQR', <QRPage key="q" />],
])('TC-TRIP-03-07 (AC03, DEF-03): %s khi ngân sách tải lỗi → báo lỗi, tải lại được', (_, page) => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ payee: null, amount: 0 }));
  const refresh = renderTrip(page);
  expect(screen.getByRole('alert')).toHaveTextContent('Không tải được ngân sách.');
  expect(screen.queryByText(/Chưa có khoản chi/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(refresh).toHaveBeenCalledOnce();
});

it('TC-PLAN-02-09 (AC04): tên trống, thời lượng sai → báo tiếng Việt tại trường, không gọi API', async () => {
  const send = vi.spyOn(globalThis, 'fetch').mockClear();
  renderTrip(<ItineraryPage />);
  fireEvent.click(screen.getByRole('button', { name: /Thêm hoạt động/ }));
  fireEvent.change(screen.getByLabelText('Thời lượng (phút)'), { target: { value: '0' } });
  fireEvent.click(screen.getByRole('button', { name: 'Lưu hoạt động' }));
  expect(await screen.findByText('Không được bỏ trống.')).toBeVisible();
  expect(screen.getByText('Thời lượng phải lớn hơn 0.')).toBeVisible();
  expect(send).not.toHaveBeenCalled();
});
it('TC-COLLAB-04-07 (AC02): tên công việc trống → báo tại trường, không gọi API', async () => {
  const send = vi.spyOn(globalThis, 'fetch').mockClear();
  renderTrip(<TasksPage />);
  fireEvent.click(screen.getByRole('button', { name: /Tạo việc/ }));
  fireEvent.click(screen.getByRole('button', { name: 'Lưu công việc' }));
  expect(await screen.findByText('Không được bỏ trống.')).toBeVisible();
  expect(send).not.toHaveBeenCalled();
});
it('TC-COLLAB-03-07 (AC06): bộ chọn trạng thái trên mobile chỉ mở một nhóm', () => {
  renderTrip(<TasksPage />, {
    tasks: [{ id: 'k1', title: 'Thuê xe', status: 'done', createdBy: 'u1', updatedBy: 'u1' }],
  });
  const section = (name: string) => screen.getByRole('heading', { name }).closest('section');
  expect(section('Hoàn thành')).toHaveClass('max-tablet:hidden');
  fireEvent.click(screen.getByRole('button', { name: 'Hoàn thành (1)' }));
  expect(section('Hoàn thành')).not.toHaveClass('max-tablet:hidden');
  expect(section('Cần làm')).toHaveClass('max-tablet:hidden');
});
