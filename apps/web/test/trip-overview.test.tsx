import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { expect, it, vi } from 'vitest';
import type { TripView } from '@trekmate/shared';
import { QRPage, SettlementPage } from '../src/pages/trip/BudgetPage';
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
