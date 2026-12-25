import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { COMMENT_MAX_LENGTH, type TripComment, type TripView } from '@trekmate/shared';
import { Comments } from '../src/pages/trip/Comments';
import { OverviewPage } from '../src/pages/trip/OverviewPage';

let currentUid = 'u2';

vi.mock('../src/app/session', async (original) => ({
  ...(await original<typeof import('../src/app/session')>()),
  useSession: () => ({ profile: { uid: currentUid }, reload: async () => {} }),
}));

const trip: TripView = {
  id: 't1',
  name: 'Hội An 3N2Đ',
  destination: 'Hội An',
  startDate: '2028-07-01',
  endDate: '2028-07-03',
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

const sampleComments: TripComment[] = [
  {
    id: 'c2',
    authorId: 'u2',
    authorName: 'Bình',
    text: 'Mình mang theo loa nhé',
    createdAt: '2026-12-25T08:30:00.000Z',
  },
  {
    id: 'c1',
    authorId: 'u3',
    authorName: 'Chi',
    text: 'Nhớ đặt bàn ăn tối sớm',
    createdAt: '2026-12-25T07:15:00.000Z',
  },
];

function renderInTrip(page: React.ReactNode, { owner = false, uid = 'u2' } = {}) {
  currentUid = uid;
  const refresh = vi.fn(async () => {});
  render(
    <MemoryRouter>
      <Routes>
        <Route element={<Outlet context={{ trip, owner, path: '/trips/t1', refresh }} />}>
          <Route index element={page} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  return refresh;
}

describe('F-S2-07: Bình luận trong chuyến trên giao diện (DEC-21)', () => {
  it('TC-COMMENT-01-07: cuối trang Tổng quan hiện mục Bình luận gồm tên, giờ và nội dung mới nhất trước', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(sampleComments));
    renderInTrip(<OverviewPage />, { owner: false, uid: 'u2' });

    expect(await screen.findByRole('heading', { name: 'Bình luận (2)' })).toBeVisible();
    const listItems = screen.getAllByRole('listitem');
    expect(listItems[0]).toHaveTextContent('Bình');
    expect(listItems[0]).toHaveTextContent('15:30, 25/12/2026');
    expect(listItems[0]).toHaveTextContent('Mình mang theo loa nhé');
    expect(listItems[1]).toHaveTextContent('Chi');
    expect(listItems[1]).toHaveTextContent('14:15, 25/12/2026');
    expect(listItems[1]).toHaveTextContent('Nhớ đặt bàn ăn tối sớm');
  });

  it('TC-COMMENT-01-08: bình luận rỗng hoặc quá 500 ký tự báo lỗi dưới ô nhập và giữ nguyên chữ đã gõ', async () => {
    const send = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json([]));
    renderInTrip(<Comments />);
    await screen.findByText('Chưa có bình luận nào.');

    const input = screen.getByLabelText('Nội dung bình luận');
    fireEvent.click(screen.getByRole('button', { name: 'Gửi bình luận' }));
    expect(await screen.findByText('Nhập nội dung bình luận.')).toBeVisible();
    expect(input).toHaveAttribute('aria-invalid', 'true');

    const tooLong = 'x'.repeat(COMMENT_MAX_LENGTH + 1);
    fireEvent.change(input, { target: { value: tooLong } });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi bình luận' }));
    expect(await screen.findByText(`Bình luận tối đa ${COMMENT_MAX_LENGTH} ký tự.`)).toBeVisible();
    expect(input).toHaveValue(tooLong);
    // Chỉ có đúng 1 lượt GET tải danh sách ban đầu, không có POST nào
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('TC-COMMENT-01-09: gửi bình luận hợp lệ tải lại danh sách; lỗi mạng giữ nguyên chữ đã gõ', async () => {
    const created: TripComment = {
      id: 'c3',
      authorId: 'u2',
      authorName: 'Bình',
      text: 'Đổi giờ xuất phát sang 7h nhé',
      createdAt: '2026-12-25T09:00:00.000Z',
    };
    const send = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json([]))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(Response.json(created, { status: 201 }))
      .mockResolvedValueOnce(Response.json([created]));

    renderInTrip(<Comments />);
    await screen.findByText('Chưa có bình luận nào.');

    const input = screen.getByLabelText('Nội dung bình luận');
    fireEvent.change(input, { target: { value: created.text } });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi bình luận' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Không kết nối được máy chủ/);
    expect(input).toHaveValue(created.text);

    fireEvent.click(screen.getByRole('button', { name: 'Gửi bình luận' }));
    expect(await screen.findByText(created.text)).toBeVisible();
    expect(input).toHaveValue('');
    await waitFor(() => expect(screen.getByRole('heading', { name: /^Bình luận/ })).toHaveFocus());
    expect(send).toHaveBeenCalledWith(
      '/api/v1/trips/t1/comments',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ text: created.text }),
      }),
    );
  });

  it('TC-COMMENT-01-10: thành viên chỉ thấy nút Xoá bình luận của mình; người tổ chức thấy nút Xoá mọi bình luận', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(sampleComments));
    renderInTrip(<Comments />, { owner: false, uid: 'u2' });
    await screen.findByText('Mình mang theo loa nhé');
    expect(screen.getByRole('button', { name: 'Xoá bình luận của Bình' })).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Xoá bình luận của Chi' })).toBeNull();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json(sampleComments));
    renderInTrip(<Comments />, { owner: true, uid: 'u1' });
    await screen.findAllByText('Nhớ đặt bàn ăn tối sớm');
    expect(screen.getByRole('button', { name: 'Xoá bình luận của Chi' })).toBeVisible();
  });

  it('TC-COMMENT-01-11: bấm Xoá hỏi xác nhận trước khi gọi DELETE và tải lại danh sách', async () => {
    const send = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json(sampleComments))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(Response.json([sampleComments[1]]));
    const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);

    renderInTrip(<Comments />, { owner: false, uid: 'u2' });
    const delBtn = await screen.findByRole('button', { name: 'Xoá bình luận của Bình' });

    fireEvent.click(delBtn);
    expect(ask).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledTimes(1);

    fireEvent.click(delBtn);
    await waitFor(() => expect(screen.queryByText('Mình mang theo loa nhé')).toBeNull());
    expect(send).toHaveBeenCalledWith(
      '/api/v1/trips/t1/comments/c2',
      expect.objectContaining({ method: 'DELETE' }),
    );
    ask.mockRestore();
  });

  it('TC-COMMENT-01-12: tải danh sách bình luận lỗi hiện thông báo và nút Thử lại', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(Response.json([]));
    renderInTrip(<Comments />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Không kết nối được máy chủ/);
    expect(screen.queryByText('Chưa có bình luận nào.')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(await screen.findByText('Chưa có bình luận nào.')).toBeVisible();
  });
});
