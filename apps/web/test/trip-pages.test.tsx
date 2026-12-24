import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { expect, it, vi } from 'vitest';
import type { TripView } from '@trekmate/shared';
import { QRPage, SettlementPage } from '../src/pages/trip/BudgetPage';
import { ItineraryPage } from '../src/pages/trip/ItineraryPage';
import { TasksPage } from '../src/pages/trip/TasksPage';
import { MembersPage, OverviewPage } from '../src/pages/trip/TripPage';
import { InvitePage } from '../src/pages/user/TripsPage';

vi.mock('../src/lib/firestore', () => ({ db: {} }));
vi.mock('../src/app/session', async (original) => ({
  ...(await original<typeof import('../src/app/session')>()),
  useSession: () => ({ profile: { uid: 'u1' }, reload: async () => {} }),
}));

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
it('TC-PLAN-02-11 (AC05, DEF-09): cảnh báo trùng giờ theo ngày sẽ lưu, không theo ngày đang xem', () => {
  const item = { order: 0, verified: false, source: 'manual' as const };
  renderTrip(<ItineraryPage />, {
    items: [
      { ...item, id: 'i1', day: 1, title: 'Ăn sáng', startTime: '08:00' },
      { ...item, id: 'i2', day: 2, title: 'Tắm biển', startTime: '07:00', durationMin: 30 },
    ],
  });
  fireEvent.click(screen.getByRole('button', { name: /Thêm hoạt động/ }));
  const type = (label: string, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  type('Giờ bắt đầu', '08:00');
  expect(screen.getByRole('status')).toHaveTextContent('Trùng giờ với “Ăn sáng”');
  type('Ngày thứ', '2');
  expect(screen.queryByRole('status')).toBeNull();
  type('Giờ bắt đầu', '07:15');
  expect(screen.getByRole('status')).toHaveTextContent('Trùng giờ với “Tắm biển”');
});
it('TC-COLLAB-03-08 (AC03, DEF-11, DEF-13): mất mạng, hai việc đều giữ nhãn Chưa lưu; hạn dạng dd/mm/yyyy', async () => {
  vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
  const task = { status: 'todo' as const, createdBy: 'u1', updatedBy: 'u1' };
  renderTrip(<TasksPage />, {
    tasks: [
      { ...task, id: 'k1', title: 'Thuê xe', dueDate: '2028-03-27' },
      { ...task, id: 'k2', title: 'Đặt phòng' },
    ],
  });
  expect(screen.getByText(/27\/03\/2028/)).toBeVisible();
  for (const [n, title] of ['Thuê xe', 'Đặt phòng'].entries()) {
    fireEvent.change(screen.getByLabelText('Trạng thái ' + title), { target: { value: 'done' } });
    await waitFor(() => {
      expect(screen.getAllByText('Chưa lưu')).toHaveLength(n + 1);
      expect(screen.getByLabelText('Trạng thái ' + title)).toBeEnabled();
    });
  }
});
it('TC-COLLAB-01-09 (AC05, DEF-14): lời mời đã thu hồi → có đường về, không mời Thử lại', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json(
      { error: { code: 'invite-revoked', message: 'Lời mời đã bị thu hồi.' } },
      { status: 410 },
    ),
  );
  renderTrip(<InvitePage />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Lời mời đã bị thu hồi.');
  expect(screen.getByRole('link', { name: /Chuyến đi của tôi/ })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
});
it('TC-COLLAB-01-10 (AC01, DEF-15): link mời ghi rõ còn hiệu lực đến khi nào', () => {
  renderTrip(<MembersPage />, {
    inviteLinks: [{ code: 'abc', expiresAt: new Date(2027, 11, 31, 14, 54).toISOString() }],
  });
  expect(screen.getByText('Hiệu lực đến 14:54, 31/12/2027')).toBeVisible();
});
