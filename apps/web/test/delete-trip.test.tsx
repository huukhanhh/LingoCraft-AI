import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { TripView } from '@trekmate/shared';
import { DeleteTrip } from '../src/pages/trip/DeleteTrip';
import { OverviewPage } from '../src/pages/trip/OverviewPage';

vi.mock('../src/app/session', async (original) => ({
  ...(await original<typeof import('../src/app/session')>()),
  useSession: () => ({ profile: { uid: 'u1' }, reload: async () => {} }),
}));

const trip: TripView = {
  id: 't1',
  name: 'Phú Quốc 4N3Đ',
  destination: 'Phú Quốc',
  startDate: '2028-08-01',
  endDate: '2028-08-04',
  travelerCount: 4,
  organizerId: 'u1',
  memberIds: ['u1', 'u2'],
  members: [
    { uid: 'u1', displayName: 'An', role: 'organizer' },
    { uid: 'u2', displayName: 'Bình', role: 'member' },
  ],
  inviteLinks: [],
  pendingInvites: 0,
  tasks: [],
  items: [],
  budget: null,
};

function renderPage(page: React.ReactNode, owner = true) {
  const refresh = vi.fn(async () => {});
  render(
    <MemoryRouter initialEntries={['/app/trips/t1']}>
      <Routes>
        <Route
          path="/app/trips/:tripId"
          element={<Outlet context={{ trip, owner, path: '/trips/t1', refresh }} />}
        >
          <Route index element={page} />
        </Route>
        <Route path="/app/trips" element={<h1>Chuyến đi của tôi</h1>} />
      </Routes>
    </MemoryRouter>,
  );
  return refresh;
}

describe('Task 3: Xoá chuyến trên giao diện (DEC-23)', () => {
  it('TC-TRIP-DELETE-01-05: chỉ người tổ chức thấy nút Xoá chuyến ở trang Tổng quan', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json([]));
    renderPage(<OverviewPage />, false);
    expect(screen.queryByRole('button', { name: 'Xoá chuyến' })).toBeNull();

    renderPage(<OverviewPage />, true);
    expect(screen.getByRole('button', { name: 'Xoá chuyến' })).toBeVisible();
  });

  it('TC-TRIP-DELETE-01-06: hộp xác nhận cảnh báo đầy đủ và chỉ mở nút xoá khi gõ đúng tên chuyến', () => {
    renderPage(<DeleteTrip />, true);
    fireEvent.click(screen.getByRole('button', { name: 'Xoá chuyến' }));

    expect(
      screen.getByText(
        /xoá toàn bộ lịch trình, công việc, chi phí, bình luận.*không thể khôi phục/i,
      ),
    ).toBeVisible();

    const confirmBtn = screen.getByRole('button', { name: 'Xác nhận xoá' });
    const input = screen.getByLabelText(/Nhập tên chuyến/);
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: 'Phú Quốc' } });
    expect(confirmBtn).toBeDisabled();

    fireEvent.change(input, { target: { value: trip.name } });
    expect(confirmBtn).toBeEnabled();
  });

  it('TC-TRIP-DELETE-01-07: xác nhận xoá gọi DELETE /trips/:tripId và chuyển về Chuyến đi của tôi', async () => {
    const send = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    renderPage(<DeleteTrip />, true);

    fireEvent.click(screen.getByRole('button', { name: 'Xoá chuyến' }));
    fireEvent.change(screen.getByLabelText(/Nhập tên chuyến/), { target: { value: trip.name } });
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận xoá' }));

    expect(await screen.findByRole('heading', { name: 'Chuyến đi của tôi' })).toBeVisible();
    expect(send).toHaveBeenCalledWith(
      '/api/v1/trips/t1',
      expect.objectContaining({ method: 'DELETE' }),
    );
  });

  it('TC-TRIP-DELETE-01-08: mất mạng khi xoá báo lỗi, giữ hộp xác nhận và bấm lại được', async () => {
    const send = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    renderPage(<DeleteTrip />, true);

    fireEvent.click(screen.getByRole('button', { name: 'Xoá chuyến' }));
    const input = screen.getByLabelText(/Nhập tên chuyến/);
    fireEvent.change(input, { target: { value: trip.name } });
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận xoá' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/Không kết nối được máy chủ/);
    expect(input).toHaveValue(trip.name);
    const retryBtn = screen.getByRole('button', { name: 'Xác nhận xoá' });
    expect(retryBtn).toBeEnabled();

    fireEvent.click(retryBtn);
    expect(await screen.findByRole('heading', { name: 'Chuyến đi của tôi' })).toBeVisible();
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('TC-TRIP-DELETE-01-09: bấm Huỷ đóng hộp xác nhận và không gọi API', () => {
    const send = vi.spyOn(globalThis, 'fetch').mockClear();
    renderPage(<DeleteTrip />, true);

    fireEvent.click(screen.getByRole('button', { name: 'Xoá chuyến' }));
    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));

    expect(screen.queryByRole('button', { name: 'Xác nhận xoá' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Xoá chuyến' })).toBeVisible();
    expect(send).not.toHaveBeenCalled();
  });
});
