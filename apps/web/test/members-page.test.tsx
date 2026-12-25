import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import type { TripView } from '@trekmate/shared';
import { MembersPage } from '../src/pages/trip/MembersPage';
import { TripPage } from '../src/pages/trip/TripPage';

let currentUid = 'u2';
let triggerTripEvent: (() => void) | undefined;

vi.mock('../src/lib/live-trip', () => ({
  LIVE_SOURCES: 4,
  watchTrip: (_id: string, handlers: { trip: () => void }) => {
    triggerTripEvent = handlers.trip;
    return () => {
      triggerTripEvent = undefined;
    };
  },
}));
vi.mock('../src/app/session', async (original) => ({
  ...(await original<typeof import('../src/app/session')>()),
  useSession: () => ({ profile: { uid: currentUid }, reload: async () => {} }),
}));

const trip: TripView = {
  id: 't1',
  name: 'Đà Nẵng 3N2Đ',
  destination: 'Đà Nẵng',
  startDate: '2028-08-01',
  endDate: '2028-08-03',
  travelerCount: 3,
  organizerId: 'u1',
  memberIds: ['u1', 'u2', 'u3'],
  members: [
    { uid: 'u1', displayName: 'An', role: 'organizer' },
    { uid: 'u2', displayName: 'Bình', role: 'member' },
    { uid: 'u3', displayName: 'Chi', role: 'member' },
  ],
  inviteLinks: [],
  pendingInvites: 0,
  tasks: [],
  items: [],
  budget: null,
};

function renderMembers({ owner, uid }: { owner: boolean; uid: string }, value = trip) {
  currentUid = uid;
  const refresh = vi.fn(async () => {});
  render(
    <MemoryRouter initialEntries={['/app/trips/t1/members']}>
      <Routes>
        <Route path="/app/trips" element={<h1>Chuyến đi của tôi</h1>} />
        <Route
          path="/app/trips/t1"
          element={<Outlet context={{ trip: value, owner, path: '/trips/t1', refresh }} />}
        >
          <Route path="members" element={<MembersPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  return refresh;
}

describe('Task 4: Rời chuyến và mời thành viên ra trên giao diện (DEC-24)', () => {
  it('TC-TRIP-LEAVE-01-07: thành viên thường thấy nút Rời chuyến; người tổ chức thấy nút Mời ra cạnh từng người khác', () => {
    renderMembers({ owner: false, uid: 'u2' });
    expect(screen.getByRole('button', { name: 'Rời chuyến' })).toBeVisible();
    expect(screen.queryByRole('button', { name: /^Mời ra/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tạo link mời' })).toBeNull();

    cleanup();

    renderMembers({ owner: true, uid: 'u1' });
    expect(screen.queryByRole('button', { name: 'Rời chuyến' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Mời ra: Bình' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Mời ra: Chi' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Mời ra: An' })).toBeNull();
  });

  it('TC-TRIP-LEAVE-01-08: bấm Rời chuyến hỏi lại trước; xác nhận thì gọi DELETE và về Chuyến đi của tôi', async () => {
    const send = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);

    renderMembers({ owner: false, uid: 'u2' });
    const leaveBtn = screen.getByRole('button', { name: 'Rời chuyến' });

    fireEvent.click(leaveBtn);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();

    fireEvent.click(leaveBtn);
    expect(await screen.findByRole('heading', { name: 'Chuyến đi của tôi' })).toBeVisible();
    expect(send).toHaveBeenCalledWith(
      '/api/v1/trips/t1/members/u2',
      expect.objectContaining({ method: 'DELETE' }),
    );
    ask.mockRestore();
  });

  it('TC-TRIP-LEAVE-01-09: người tổ chức bấm Mời ra hỏi lại trước; xác nhận thì gọi DELETE và tải lại chuyến', async () => {
    const send = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);

    const refresh = renderMembers({ owner: true, uid: 'u1' });
    const kickBtn = screen.getByRole('button', { name: 'Mời ra: Bình' });

    fireEvent.click(kickBtn);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(send).not.toHaveBeenCalled();

    fireEvent.click(kickBtn);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(send).toHaveBeenCalledWith(
      '/api/v1/trips/t1/members/u2',
      expect.objectContaining({ method: 'DELETE' }),
    );
    ask.mockRestore();
  });

  it('TC-TRIP-LEAVE-01-10: còn khoản chi chung thì hiện đúng lời báo và ở lại trang', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      Response.json(
        {
          error: {
            code: 'validation-failed',
            message: 'Còn khoản chi chung, hãy xử lý trước',
          },
        },
        { status: 400 },
      ),
    );
    const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(true);

    renderMembers({ owner: false, uid: 'u2' });
    fireEvent.click(screen.getByRole('button', { name: 'Rời chuyến' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Còn khoản chi chung, hãy xử lý trước',
    );
    expect(screen.queryByRole('heading', { name: 'Chuyến đi của tôi' })).toBeNull();
    ask.mockRestore();
  });

  it('TC-TRIP-LEAVE-01-11: mất mạng khi mời ra báo lỗi và bấm thử lại được', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    const ask = vi.spyOn(window, 'confirm').mockReturnValue(true);

    const refresh = renderMembers({ owner: true, uid: 'u1' });
    const kickBtn = screen.getByRole('button', { name: 'Mời ra: Chi' });

    fireEvent.click(kickBtn);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Không kết nối được máy chủ/);
    expect(refresh).not.toHaveBeenCalled();

    fireEvent.click(kickBtn);
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    ask.mockRestore();
  });

  it('TC-TRIP-LEAVE-01-12: tab đang mở chuyến mất quyền sau khi rời hoặc bị mời ra lập tức chuyển sang 403', async () => {
    currentUid = 'u2';
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json(trip))
      .mockResolvedValueOnce(
        Response.json(
          { error: { code: 'not-trip-member', message: 'Bạn không thuộc chuyến này.' } },
          { status: 403 },
        ),
      );

    render(
      <MemoryRouter initialEntries={['/app/trips/t1/members']}>
        <Routes>
          <Route path="/app/trips" element={<h1>Chuyến đi của tôi</h1>} />
          <Route path="/app/trips/:tripId" element={<TripPage />}>
            <Route path="members" element={<MembersPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Đà Nẵng 3N2Đ' })).toBeVisible();
    await waitFor(() => expect(triggerTripEvent).toBeTypeOf('function'));

    // Khi tab đang mở làm mới sau sự kiện thay đổi chuyến và server trả 403, màn hình chuyến đóng ngay
    triggerTripEvent?.();

    expect(
      await screen.findByRole('heading', { name: '403 · Bạn không có quyền xem chuyến này' }),
    ).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Đà Nẵng 3N2Đ' })).toBeNull();
  });
});

it('TC-TRIP-LEAVE-01-13: tên dài được xuống dòng, tên truy cập bắt đầu bằng chữ Mời ra', () => {
  const displayName = 'Trần Thị Thanh Bình';
  renderMembers(
    { owner: true, uid: 'u1' },
    { ...trip, members: trip.members.map((m) => (m.uid === 'u2' ? { ...m, displayName } : m)) },
  );
  const name = screen.getByText(displayName);
  expect(name).not.toHaveClass('truncate');
  expect(name).toHaveClass('wrap-anywhere');
  expect(screen.getByRole('button', { name: 'Mời ra: ' + displayName })).toHaveTextContent(
    'Mời ra',
  );
});

it('TC-TRIP-LEAVE-01-14: mời ra xong thông báo và đưa focus về tiêu đề', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  renderMembers({ owner: true, uid: 'u1' });
  fireEvent.click(screen.getByRole('button', { name: 'Mời ra: Bình' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Đã mời Bình ra khỏi chuyến.');
  await waitFor(() => expect(screen.getByRole('heading', { name: /Thành viên/ })).toHaveFocus());
});

it.each([
  [403, 'not-trip-member'],
  [404, 'not-found'],
] as const)('TC-TRIP-LEAVE-01-15: tự rời nhận %i %s → về danh sách', async (status, code) => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
    Response.json({ error: { code, message: 'Không còn chuyến' } }, { status }),
  );
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  renderMembers({ owner: false, uid: 'u2' });
  fireEvent.click(screen.getByRole('button', { name: 'Rời chuyến' }));
  expect(await screen.findByRole('heading', { name: 'Chuyến đi của tôi' })).toBeVisible();
});

it('TC-TRIP-LEAVE-01-16: tự rời, GET mất quyền trước khi DELETE trả lời → về danh sách', async () => {
  currentUid = 'u2';
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  let finish!: (response: Response) => void;
  const pending = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json(trip))
    .mockReturnValueOnce(pending)
    .mockResolvedValueOnce(
      Response.json({ error: { code: 'not-trip-member', message: 'Đã rời' } }, { status: 403 }),
    );
  render(
    <MemoryRouter initialEntries={['/app/trips/t1/members']}>
      <Routes>
        <Route path="/app/trips" element={<h1>Chuyến đi của tôi</h1>} />
        <Route path="/app/trips/:tripId" element={<TripPage />}>
          <Route path="members" element={<MembersPage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Rời chuyến' }));
  await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(triggerTripEvent).toBeTypeOf('function'));
  triggerTripEvent?.();
  expect(await screen.findByRole('heading', { name: 'Chuyến đi của tôi' })).toBeVisible();
  finish(new Response(null, { status: 204 }));
});
