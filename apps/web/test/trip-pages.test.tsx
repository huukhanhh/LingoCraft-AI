import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { expect, it, vi } from 'vitest';
import { BudgetPage } from '../src/pages/trip/BudgetPage';
import { ExpensesPage } from '../src/pages/trip/ExpensesPage';
import { QRPage } from '../src/pages/trip/QRPage';
import { SettlementPage } from '../src/pages/trip/SettlementPage';
import { defaultRatios, type Expense, type Item, type Task, type TripView } from '@trekmate/shared';
import { AIPage } from '../src/pages/trip/AIPage';
import { MapPage } from '../src/pages/trip/MapPage';
import { PlacesPage } from '../src/pages/trip/PlacesPage';
import { ItineraryPage } from '../src/pages/trip/ItineraryPage';
import { TasksPage } from '../src/pages/trip/TasksPage';
import { MembersPage } from '../src/pages/trip/MembersPage';
import { OverviewPage } from '../src/pages/trip/OverviewPage';
import { TripPage } from '../src/pages/trip/TripPage';
import { SharedPage } from '../src/pages/trip/SharedPage';
import { InvitePage } from '../src/pages/user/InvitePage';

vi.mock('../src/lib/firestore', () => ({ db: {} }));
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn(),
  onSnapshot: () => () => {},
}));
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
it('TC-TRIP-02-11 (AC02, DEF-35): lưu ngày chuyến xong, form chỉ đóng khi thông tin mới đã tải', async () => {
  const send = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(trip));
  let loaded = () => {};
  const refresh = renderTrip(<OverviewPage />);
  refresh.mockReturnValue(new Promise<void>((resolve) => (loaded = resolve)));
  fireEvent.click(screen.getByRole('button', { name: 'Sửa thông tin chuyến' }));
  fireEvent.change(screen.getByLabelText('Ngày về'), { target: { value: '2028-04-05' } });
  fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
  await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
  expect(send).toHaveBeenLastCalledWith(
    '/api/v1/trips/t1',
    expect.objectContaining({ method: 'PATCH' }),
  );
  expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeDisabled();
  loaded();
  await waitFor(() => expect(screen.queryByLabelText('Ngày về')).toBeNull());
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
it('TC-COLLAB-03-09: đang sửa việc mà người khác đổi trạng thái → thẻ ở yên, chữ đang gõ còn', () => {
  const page = (status: Task['status']) => {
    const task = { id: 'k1', title: 'Đặt vé', status, createdBy: 'u1', updatedBy: 'u2' };
    const context = { trip: { ...trip, tasks: [task] }, owner: true, path: '', refresh: vi.fn() };
    return (
      <MemoryRouter>
        <Routes>
          <Route element={<Outlet context={context} />}>
            <Route index element={<TasksPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
  };
  const column = () => screen.getByRole('heading', { name: 'Đặt vé' }).closest('section');
  const { rerender } = render(page('todo'));
  fireEvent.click(screen.getByRole('button', { name: 'Thao tác với Đặt vé' }));
  fireEvent.click(screen.getByRole('button', { name: 'Sửa' }));
  fireEvent.change(screen.getByLabelText('Mô tả'), { target: { value: 'Ghế cạnh cửa sổ' } });
  rerender(page('done'));
  expect(screen.getByLabelText('Mô tả')).toHaveValue('Ghế cạnh cửa sổ');
  expect(column()?.querySelector('h3')).toHaveTextContent('Cần làm');
  expect(screen.getByLabelText('Trạng thái Đặt vé')).toHaveValue('done');
  fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
  expect(column()?.querySelector('h3')).toHaveTextContent('Hoàn thành');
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
  expect(screen.getByText(/Trùng giờ với “Ăn sáng”/)).toHaveRole('status');
  type('Ngày thứ', '2');
  expect(screen.queryByText(/Trùng giờ với/)).toBeNull();
  type('Giờ bắt đầu', '07:15');
  expect(screen.getByText(/Trùng giờ với “Tắm biển”/)).toHaveRole('status');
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
it('TC-SHARE-01-03 (FR-34): người tổ chức tạo link rồi tải lại chuyến', async () => {
  const calls: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      calls.push(init.method + ' ' + url);
      return Response.json({ code: 'abc' }, { status: 201 });
    }),
  );
  const refresh = renderTrip(<MembersPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Tạo link chia sẻ' }));
  await waitFor(() => expect(refresh).toHaveBeenCalled());
  expect(calls).toEqual(['POST /api/v1/trips/t1/share']);
});
it('TC-SHARE-01-04 (FR-34): đang chia sẻ thì hiện link; Tắt link hỏi lại trước', () => {
  const ask = vi.fn(() => false);
  vi.stubGlobal('confirm', ask);
  vi.stubGlobal('fetch', vi.fn());
  renderTrip(<MembersPage />, { shareCode: 'abc' });
  expect(screen.getByLabelText('Link chia sẻ')).toHaveValue(window.location.origin + '/share/abc');
  fireEvent.click(screen.getByRole('button', { name: 'Tắt link' }));
  expect(ask).toHaveBeenCalledOnce();
  expect(fetch).not.toHaveBeenCalled();
});
it('TC-SHARE-01-05 (FR-34): trang công khai chỉ có lịch, đổi ngày được, không có nút sửa', async () => {
  const item = { order: 0, verified: false, source: 'manual' as const };
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      Response.json({
        name: 'Hè',
        destination: 'Huế',
        startDate: '2028-04-01',
        endDate: '2028-04-02',
        items: [
          { ...item, id: 'a', day: 1, title: 'Đại Nội' },
          { ...item, id: 'b', day: 2, title: 'Chợ Đông Ba' },
        ],
      }),
    ),
  );
  renderTrip(<SharedPage />);
  expect(await screen.findByText('Đại Nội')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: /Ngày 2/ }));
  expect(screen.getByText('Chợ Đông Ba')).toBeVisible();
  expect(screen.queryByText('Đại Nội')).toBeNull();
  expect(screen.queryByRole('button', { name: /Thao tác|Thêm|Sửa/ })).toBeNull();
});
it('TC-SHARE-01-06 (FR-34): link đã tắt → báo rõ, không mời thử lại', async () => {
  const message = 'Link chia sẻ không đúng hoặc đã được tắt.';
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => Response.json({ error: { code: 'not-found', message } }, { status: 404 })),
  );
  renderTrip(<SharedPage />);
  expect(await screen.findByRole('alert')).toHaveTextContent(message);
  expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
});

const summary = { total: 0, spent: 0, ratios: defaultRatios, expenses: [] };
const members = [{ uid: 'u1', role: 'organizer' as const, displayName: 'An' }];
const type = (label: string | RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const header = (send: { mock: { calls: Parameters<typeof fetch>[] } }, i: number) =>
  new Headers(send.mock.calls[i]?.[1]?.headers).get('Idempotency-Key');

it('TC-BUDGET-03-05 (AC01, AC07, DEF-16): mất phản hồi, sửa số tiền rồi lưu lại → lưu số mới, một khoản', async () => {
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockClear()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(Response.json({ id: 'e1' }, { status: 201 }))
    .mockResolvedValueOnce(Response.json({ id: 'e1' }));
  renderTrip(<ExpensesPage />, { members, budget: summary });
  press('Thêm khoản chi');
  type('Nội dung', 'Ăn tối');
  type('Số tiền (₫)', '1200000');
  press('Lưu khoản chi');
  await screen.findByRole('alert');
  type('Số tiền (₫)', '1300000');
  press('Lưu khoản chi');
  await waitFor(() => expect(screen.queryByLabelText('Nội dung')).toBeNull());
  expect(header(send, 0)).toBe(header(send, 1));
  expect(send).toHaveBeenCalledTimes(3);
  expect(send.mock.calls[2]?.[0]).toBe('/api/v1/trips/t1/expenses/e1');
  expect(send.mock.calls[2]?.[1]?.method).toBe('PATCH');
  expect(JSON.parse(String(send.mock.calls[2]?.[1]?.body))).toMatchObject({ amount: 1300000 });
});
it('TC-BUDGET-03-06 (AC07, DEF-16): mất phản hồi rồi huỷ → tải lại, khoản thêm sau dùng khoá khác', async () => {
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockClear()
    .mockRejectedValueOnce(new TypeError('Failed to fetch'))
    .mockResolvedValueOnce(Response.json({ id: 'e2' }, { status: 201 }));
  const refresh = renderTrip(<ExpensesPage />, { members, budget: summary });
  const save = (name: string) => {
    press('Thêm khoản chi');
    type('Nội dung', name);
    type('Số tiền (₫)', '50000');
    press('Lưu khoản chi');
  };
  save('Vé xe');
  await screen.findByRole('alert');
  press('Huỷ');
  expect(refresh).toHaveBeenCalledOnce();
  save('Nước');
  await waitFor(() => expect(screen.queryByLabelText('Nội dung')).toBeNull());
  expect(send).toHaveBeenCalledTimes(2);
  expect(header(send, 0)).not.toBe(header(send, 1));
});
it('TC-BUDGET-03-07 (AC02, AC05, DEF-17): khoản chi sai → báo tiếng Việt tại trường, không gọi API', async () => {
  const send = vi.spyOn(globalThis, 'fetch').mockClear();
  renderTrip(<ExpensesPage />, { members, budget: summary });
  press('Thêm khoản chi');
  fireEvent.click(screen.getByLabelText('An'));
  press('Lưu khoản chi');
  expect(await screen.findByText('Không được bỏ trống.')).toBeVisible();
  expect(screen.getByText('Số tiền phải lớn hơn 0.')).toBeVisible();
  expect(screen.getByText('Chọn ít nhất một thành viên.')).toBeVisible();
  type(/^Số tiền/, '1.5');
  expect(screen.queryByText('Số tiền phải lớn hơn 0.')).toBeNull();
  press('Lưu khoản chi');
  expect(await screen.findByText('Số tiền phải là số nguyên.')).toBeVisible();
  expect(send).not.toHaveBeenCalled();
});
it('TC-BUDGET-01-05 (AC04, DEF-17, DEF-25): hạn mức 0 báo tại trường; nhập số thì hiện mỗi người', async () => {
  const send = vi.spyOn(globalThis, 'fetch').mockClear();
  renderTrip(<BudgetPage setup />, { budget: summary });
  press('Lưu hạn mức');
  expect(await screen.findByText('Số tiền phải lớn hơn 0.')).toBeVisible();
  type(/Tổng ngân sách/, '14000000');
  expect(screen.getByText(/3\.500\.000 ₫\/người/)).toBeVisible();
  expect(screen.getByRole('link', { name: 'Huỷ' })).toBeVisible();
  expect(send).not.toHaveBeenCalled();
});
it('TC-BUDGET-05-05 (DEF-17): thông tin nhận tiền sai → báo tại trường, không gọi API', async () => {
  const send = vi.spyOn(globalThis, 'fetch').mockClear();
  renderTrip(<SettlementPage />, { budget: summary });
  type('Số tài khoản', '12a');
  fireEvent.click(screen.getByText('Lưu thông tin nhận tiền'));
  expect(await screen.findByText('Số tài khoản gồm 4–19 chữ số.')).toBeInTheDocument();
  expect(screen.getByText('Chọn ngân hàng.')).toBeInTheDocument();
  expect(screen.getByText('Tên chủ tài khoản cần ít nhất 2 ký tự.')).toBeInTheDocument();
  expect(send).not.toHaveBeenCalled();
});
it('TC-BUDGET-02-06 (AC03…05, DEF-21): màu thanh tiến độ theo mức đã chi', () => {
  const spend = (category: Expense['category'], amount: number): Expense => ({
    id: category,
    category,
    amount,
    description: 'Chi',
    date: '2028-04-01',
    payerId: 'u1',
    sharerIds: ['u1'],
    createdBy: 'u1',
  });
  renderTrip(<BudgetPage />, {
    budget: {
      ...summary,
      total: 1000000,
      expenses: [spend('transport', 100000), spend('lodging', 255000), spend('food', 300000)],
    },
  });
  expect(screen.getByLabelText('Di chuyển')).toHaveClass('text-success');
  expect(screen.getByLabelText('Lưu trú')).toHaveClass('text-warning');
  expect(screen.getByLabelText('Ăn uống')).toHaveClass('text-error');
});
it('TC-BUDGET-03-08 (DEF-24): ngày chi dạng dd/mm/yyyy', () => {
  renderTrip(<ExpensesPage />, {
    members,
    budget: {
      ...summary,
      expenses: [
        {
          id: 'e1',
          category: 'food',
          amount: 5000,
          description: 'Nước',
          date: '2028-04-02',
          payerId: 'u1',
          sharerIds: ['u1'],
          createdBy: 'u1',
        },
      ],
    },
  });
  expect(screen.getByText(/02\/04\/2028/)).toBeVisible();
});
it('TC-BUDGET-05-06 (AC03, DEF-23): quyết toán cũ vẫn có đường quay về', () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ payee: null, amount: 0 }));
  renderTrip(<QRPage />, { budget: summary });
  expect(screen.getByText('Cần tính lại quyết toán.')).toBeVisible();
  expect(screen.getByRole('link', { name: '← Quyết toán' })).toBeVisible();
});
it('TC-BUDGET-05-07 (AC01, AC04, DEF-23): số tiền có dấu chấm và ₫, nút sao chép chép số trơn', async () => {
  const computedAt = '2028-04-03T00:00:00.000Z';
  const payee = { bankBin: '970416', accountNo: '0000000000', accountName: 'DEMO TEST' };
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ payee, amount: 400000 }));
  const writeText = vi.fn(async () => {});
  vi.stubGlobal('navigator', { ...navigator, onLine: true, clipboard: { writeText } });
  window.history.replaceState(null, '', '/?version=' + encodeURIComponent(computedAt));
  renderTrip(<QRPage />, {
    budget: {
      ...summary,
      settlement: { balances: [], transfers: [], status: 'valid', computedAt },
    },
  });
  const amount = await screen.findByText(/400\.000 ₫/);
  fireEvent.click(amount.parentElement!.querySelector('button')!);
  await waitFor(() => expect(writeText).toHaveBeenCalledWith('400000'));
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});
it.each([
  ['budget/setup', 'Ngân sách'],
  ['expenses', 'Ngân sách'],
  ['settlement/0/qr', 'Ngân sách'],
  ['map', 'Lịch trình'],
  ['', 'Tổng quan'],
])('TC-SYS-01-06 (DEF-24): màn "%s" → tab %s sáng', async (screenPath, tab) => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(trip));
  render(
    <MemoryRouter initialEntries={['/app/trips/t1/' + screenPath]}>
      <Routes>
        <Route path="/app/trips/:tripId" element={<TripPage />}>
          <Route path="*" element={null} />
          <Route index element={null} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  expect(await screen.findByRole('link', { current: 'page' })).toHaveTextContent(tab);
});
const point = (id: string, lng: number, startTime: string): Item => ({
  id,
  placeId: id,
  title: id,
  source: 'manual',
  day: 1,
  order: lng,
  startTime,
  location: { lat: 16, lng },
  verified: true,
});
it('TC-PLAN-03-05 (AC06, DEF-20): tuyến đề xuất làm giờ bị ngược → nhắc trước khi áp dụng', () => {
  const [a, b, c] = [point('A', 1, '08:00'), point('B', 3, '09:30'), point('C', 2, '11:00')];
  renderTrip(<MapPage />, {
    items: [a, b, c].map((i, order) => ({ ...i, order })),
  });
  press('Đề xuất tuyến');
  expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeVisible();
  expect(screen.getByText(/Giờ của các hoạt động không đổi/)).toBeVisible();
});
it('TC-PLAN-03-06 (AC05, DEF-26): tuyến đã ngắn nhất → nói rõ, không có Áp dụng', () => {
  renderTrip(<MapPage />, {
    items: [point('A', 1, '08:00'), point('B', 2, '09:30'), point('C', 3, '11:00')],
  });
  press('Đề xuất tuyến');
  expect(screen.getByText('Thứ tự hiện tại đã hợp lý.')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Áp dụng' })).toBeNull();
});
it('TC-PLAN-03-07 (AC03, DEF-19): không tải được ảnh bản đồ → báo không khả dụng, còn danh sách', async () => {
  renderTrip(<MapPage />, { items: [point('Đại Nội', 1, '08:00')] });
  const tile = await waitFor(() => {
    const image = document.querySelector('.leaflet-tile');
    expect(image).not.toBeNull();
    return image!;
  });
  expect(tile.getAttribute('src')).toMatch(/^https:\/\/tile\.openstreetmap\.org\//);
  expect(screen.getByRole('link', { name: 'OpenStreetMap' })).toHaveAttribute(
    'href',
    'https://www.openstreetmap.org/copyright',
  );
  fireEvent.error(tile);
  expect(await screen.findByText(/Bản đồ tạm thời không khả dụng/)).toBeVisible();
  expect(screen.getByText(/1\. Đại Nội/)).toBeInTheDocument();
});
it('TC-PLAN-03-08 (AC01, AC02): ghim đánh số, có tên cho trình đọc màn hình, bấm hoặc nhấn Enter, Space thì chọn địa điểm', async () => {
  renderTrip(<MapPage />, {
    items: [point('Đại Nội', 1, '08:00'), point('Chợ Đông Ba', 2, '10:00')],
  });
  const pin = await screen.findByRole('button', { name: '2. Chợ Đông Ba', hidden: true });
  const listed = () => screen.getAllByRole('button', { name: /Chợ Đông Ba.*10:00/ })[0];
  expect(listed()).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(pin);
  expect(listed()).toHaveAttribute('aria-pressed', 'true');
  const first = screen.getByRole('button', { name: '1. Đại Nội', hidden: true });
  for (const [key, target, name] of [
    ['Enter', first, /Đại Nội.*08:00/],
    [' ', pin, /Chợ Đông Ba.*10:00/],
  ] as const) {
    fireEvent.keyDown(target, { key });
    expect(screen.getAllByRole('button', { name })[0]).toHaveAttribute('aria-pressed', 'true');
  }
});
const suggestion = (n: number, extra: Partial<Item> = {}): Item => ({
  id: 'ai' + n,
  day: 1,
  order: n,
  title: 'Hoạt động ' + n,
  placeName: 'Nơi ' + n,
  source: 'ai',
  verified: false,
  ...extra,
});
it('TC-PLAN-01-32 (DEC-15): Lịch trình tìm nốt vị trí, gọi tới khi hết, không còn bớt thì dừng', async () => {
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockReset()
    .mockResolvedValueOnce(Response.json({ pending: 2 }))
    .mockResolvedValueOnce(Response.json({ pending: 2 }));
  const refresh = renderTrip(<ItineraryPage />, { items: [0, 1, 2].map((n) => suggestion(n)) });
  expect(screen.getByText(/Đang tìm vị trí trên bản đồ, còn 3 địa điểm/)).toBeVisible();
  expect(await screen.findAllByText('Chưa có vị trí')).toHaveLength(3);
  expect(send.mock.calls.map(([url]) => url)).toEqual(
    Array(2).fill('/api/v1/trips/t1/items/locate'),
  );
  expect(refresh).toHaveBeenCalledTimes(2);
});
it('TC-PLAN-01-33 (DEC-15): đã hỏi hết hoặc hoạt động tự thêm thì không gọi', () => {
  const send = vi.spyOn(globalThis, 'fetch').mockReset();
  renderTrip(<ItineraryPage />, {
    items: [suggestion(0, { placeChecked: true }), suggestion(1, { source: 'manual' })],
  });
  expect(screen.getAllByText('Chưa có vị trí')).toHaveLength(2);
  expect(send).not.toHaveBeenCalled();
});
it('TC-PLAN-01-34 (DEC-15): xem trước hiện lịch ngay, vị trí về sau, vẫn áp dụng được', async () => {
  const rows = [suggestion(0), suggestion(1)];
  // Tạo sẵn để trả lời được cả khi web chưa kịp gọi
  let answer = (_: Response) => {};
  const located = new Promise<Response>((resolve) => (answer = resolve));
  vi.spyOn(globalThis, 'fetch')
    .mockReset()
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json([]))
    .mockResolvedValueOnce(Response.json({ requestId: 'r', status: 'succeeded', preview: rows }))
    .mockReturnValueOnce(located);
  renderTrip(<AIPage />);
  fireEvent.click(screen.getByRole('button', { name: 'Tạo gợi ý' }));
  expect(await screen.findAllByText('Đang tìm vị trí…')).toHaveLength(2);
  expect(screen.getByRole('button', { name: 'Áp dụng' })).toBeEnabled();
  const found = { verified: true, placeChecked: true, placeId: 'x', location: { lat: 16, lng: 1 } };
  const preview = [suggestion(0, found), suggestion(1, { placeChecked: true })];
  answer(Response.json({ requestId: 'r', status: 'succeeded', preview }));
  expect(await screen.findByText('Chưa có vị trí')).toBeVisible();
  expect(screen.queryByText(/Đang tìm vị trí/)).toBeNull();
  expect(screen.getAllByRole('link', { name: /Bản đồ/ })).toHaveLength(1);
});
const past = (requestId: string, status: string, hour: string, note?: string) => ({
  requestId,
  status,
  createdAt: `2026-12-25T${hour}:37:00.000Z`,
  options: { interests: ['am_thuc'], pace: 'thu_tha', note },
  preview: [suggestion(0, { title: 'Lịch ' + requestId, placeChecked: true })],
});
function mockPlans(
  create: () => Response = () => new Response(null, { status: 500 }),
  samples: object[] = [],
) {
  const plans = [past('b', 'succeeded', '08', 'Món chay'), past('a', 'applied', '02')];
  return vi
    .spyOn(globalThis, 'fetch')
    .mockReset()
    .mockImplementation(async (url, init) =>
      init?.method !== 'POST'
        ? Response.json(String(url).endsWith('/samples') ? samples : plans)
        : String(url).endsWith('/apply')
          ? Response.json({ status: 'applied' })
          : create(),
    );
}
const applied = (send: ReturnType<typeof mockPlans>) =>
  send.mock.calls
    .filter(([url]) => String(url).endsWith('/apply'))
    .map(([url, init]) => [url, init?.body]);
it('TC-PLAN-01-36 (DEC-16): xem lại lịch đã tạo và áp dụng, không gọi tạo lịch', async () => {
  const send = mockPlans();
  renderTrip(<AIPage />);
  fireEvent.click(await screen.findByText('Lịch đã tạo (2)'));
  expect(screen.getByText('Thư thả · Ẩm thực · “Món chay”')).toBeVisible();
  expect(screen.getAllByText('Đã áp dụng')).toHaveLength(1);
  expect(screen.getByText('15:37, 25/12')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: /Xem lịch tạo lúc 15:37/ }));
  expect(await screen.findByText('Lịch b')).toBeVisible();
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: 'Xem trước lịch trình' })).toHaveFocus(),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
  await waitFor(() => expect(applied(send)).toEqual([['/api/v1/trips/t1/ai-plans/b/apply', '{}']]));
  expect(
    send.mock.calls.some(([url, init]) => init?.method === 'POST' && /ai-plans$/.test(String(url))),
  ).toBe(false);
});
it('TC-PLAN-01-37 (AC06, DEC-16): dùng lại lịch đã áp dụng thì hỏi trước khi thay lịch hiện tại', async () => {
  const send = mockPlans();
  const ask = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
  renderTrip(<AIPage />, { items: [suggestion(9, { placeChecked: true })] });
  fireEvent.click(await screen.findByText('Lịch đã tạo (2)'));
  fireEvent.click(screen.getByRole('button', { name: /Xem lịch tạo lúc 09:37/ }));
  const button = await screen.findByRole('button', { name: 'Áp dụng' });
  fireEvent.click(button);
  await waitFor(() => expect(button).toBeEnabled());
  expect(applied(send)).toEqual([]);
  fireEvent.click(button);
  await waitFor(() =>
    expect(applied(send)).toEqual([['/api/v1/trips/t1/ai-plans/a/apply', '{"mode":"again"}']]),
  );
  expect(ask).toHaveBeenCalledTimes(2);
  ask.mockRestore();
});
it('TC-PLAN-01-38 (AC05, DEC-16): hết lượt thì mở sẵn lịch đã tạo ngay dưới lời báo', async () => {
  const message = 'Bạn đã hết lượt tạo lịch hôm nay.';
  mockPlans(() => Response.json({ error: { code: 'ai-limit-reached', message } }, { status: 429 }));
  renderTrip(<AIPage />);
  await screen.findByText('Lịch đã tạo (2)');
  fireEvent.click(screen.getByRole('button', { name: 'Tạo gợi ý' }));
  expect(await screen.findByText(message)).toBeVisible();
  const list = await screen.findByText('Lịch đã tạo (2)');
  expect(list.closest('details')).toHaveAttribute('open');
  const order = screen.getByRole('alert').compareDocumentPosition(list);
  expect(order).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});
it('TC-PLAN-01-41 (DEC-22): hết lượt vẫn mở được lịch mẫu, xem trước rồi áp dụng', async () => {
  const preview = [suggestion(0, { title: 'Dạo Đại Nội', placeChecked: true })];
  const samples = [{ id: 's1', pace: 'thu_tha', interests: ['am_thuc'], activities: 8 }];
  const message = 'Bạn đã hết lượt tạo lịch hôm nay.';
  const send = mockPlans(
    () => Response.json({ error: { code: 'ai-limit-reached', message } }, { status: 429 }),
    samples,
  );
  renderTrip(<AIPage />);
  await screen.findByText('Lịch mẫu cho Huế (1)');
  fireEvent.click(screen.getByRole('button', { name: 'Tạo gợi ý' }));
  await screen.findByText(message);
  expect((await screen.findByText('Lịch mẫu cho Huế (1)')).closest('details')).toHaveAttribute(
    'open',
  );
  send.mockResolvedValueOnce(Response.json({ requestId: 'm', status: 'succeeded', preview }));
  fireEvent.click(await screen.findByRole('button', { name: 'Xem lịch mẫu Thư thả · Ẩm thực' }));
  expect(await screen.findByText('Dạo Đại Nội')).toBeVisible();
  expect(send.mock.calls.at(-1)?.[0]).toBe('/api/v1/trips/t1/ai-plans/samples/s1');
  fireEvent.click(screen.getByRole('button', { name: 'Áp dụng' }));
  await waitFor(() => expect(applied(send)).toEqual([['/api/v1/trips/t1/ai-plans/m/apply', '{}']]));
});
const named = (name: string) => () => Response.json({ ...trip, name });
const failed = (status: number, code: string) => () =>
  Response.json({ error: { code, message: 'Lỗi' } }, { status });
it.each([
  ['2 rồi 3', [2, 3], named('Bản 2'), named('Bản 3'), ['Bản 2', 'Bản 3']],
  ['3 rồi 2', [3, 2], named('Bản 2'), named('Bản 3'), ['Bản 3', 'Bản 3']],
  ['3, rồi 2 lỗi 404', [3, 2], failed(404, 'not-found'), named('Bản 3'), ['Bản 3', 'Bản 3']],
  ['3 lỗi 403, rồi 2', [3, 2], named('Bản 2'), failed(403, 'not-trip-member'), [null, null]],
])(
  'TC-TRIP-03-08 (DEF-35): hai lần tải cùng chờ, trả lời %s → không quay lại bản cũ',
  async (_, order, second, third, titles) => {
    vi.useFakeTimers();
    try {
      const replies: ((res: Response) => void)[] = [];
      vi.spyOn(globalThis, 'fetch').mockImplementation(
        () => new Promise((resolve) => replies.push(resolve)),
      );
      render(
        <MemoryRouter initialEntries={['/app/trips/t1']}>
          <Routes>
            <Route path="/app/trips/:tripId" element={<TripPage />}>
              <Route index element={null} />
            </Route>
          </Routes>
        </MemoryRouter>,
      );
      const answer = (n: number, res: Response) =>
        act(async () => {
          replies[n - 1]!(res);
          await vi.advanceTimersByTimeAsync(0);
        });
      await act(() => vi.advanceTimersByTimeAsync(0));
      await answer(1, named('Bản 1')());
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Bản 1');
      // Listener giả không kết nối nên cứ 3 giây có một lần tải
      await act(() => vi.advanceTimersByTimeAsync(6000));
      expect(replies).toHaveLength(3);
      for (const [i, n] of order.entries()) {
        await answer(n, (n === 2 ? second : third)());
        const title = titles[i];
        if (title) expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title);
        else expect(screen.queryByText(/Bản \d/)).toBeNull();
      }
    } finally {
      vi.useRealTimers();
    }
  },
);

it('TC-PLACE-01-05 (FR-35): lọc theo tên không dấu, thêm vào ngày đang chọn, đổi loại và khu vực', async () => {
  const at = { lat: 16.4, lng: 107.5 };
  const places = [
    { id: 'a', name: 'Chùa Thiên Mụ', address: 'Hương Hòa', location: at },
    { id: 'b', name: 'Đại Nội Huế', address: 'Đường 23/8', location: at },
  ];
  const areas = [
    { id: 'hue', name: 'Huế' },
    { id: 'da-lat', name: 'Đà Lạt' },
  ];
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (_url, init) =>
      init?.method === 'POST'
        ? new Response(null, { status: 204 })
        : Response.json({ area: 'hue', areas, places }),
    );
  const refresh = renderTrip(<PlacesPage />, {
    items: [
      {
        id: 'i1',
        day: 1,
        title: 'Đại Nội Huế',
        placeId: 'ov-b',
        order: 0,
        verified: true,
        source: 'manual',
      },
    ],
  });
  expect(await screen.findByText('2 địa điểm')).toBeVisible();
  expect(screen.getByText('Đã có')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: /^Ngày 2/ }));
  expect(screen.queryByText('Đã có')).toBeNull();
  fireEvent.change(screen.getByLabelText('Lọc theo tên hoặc đường'), {
    target: { value: 'thien mu' },
  });
  expect(screen.getByText('1 địa điểm')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Thêm Chùa Thiên Mụ vào ngày 2' }));
  expect(await screen.findByText('Đã thêm “Chùa Thiên Mụ” vào ngày 2.')).toBeVisible();
  expect(refresh).toHaveBeenCalled();
  const post = send.mock.calls.find(([, init]) => init?.method === 'POST')!;
  expect(JSON.parse(String(post[1]!.body))).toEqual({ area: 'hue', placeId: 'a', day: 2 });

  fireEvent.change(screen.getByLabelText('Khu vực'), { target: { value: 'da-lat' } });
  await waitFor(() =>
    expect(send).toHaveBeenLastCalledWith(
      expect.stringContaining('/trips/t1/places?kind=sight&area=da-lat'),
      expect.anything(),
    ),
  );
  fireEvent.click(screen.getByRole('button', { name: 'Ăn uống' }));
  await waitFor(() =>
    expect(send).toHaveBeenLastCalledWith(
      expect.stringContaining('kind=food&area=da-lat'),
      expect.anything(),
    ),
  );
});
it('TC-PLACE-01-06 (FR-35): điểm đến chưa có danh sách → mời chọn khu vực', async () => {
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(
    Response.json({ area: null, areas: [{ id: 'hue', name: 'Huế' }], places: [] }),
  );
  renderTrip(<PlacesPage />, { destination: 'Bangkok' });
  expect(await screen.findByText(/Chưa có danh sách riêng cho “Bangkok”/)).toBeVisible();
  expect(screen.getByLabelText('Khu vực')).toHaveDisplayValue('Chọn khu vực');
});

it('TC-TRIP-LEAVE-01-17: quyết toán cũ hiển thị Thành viên ở số dư và khoản chuyển của người đã rời', () => {
  renderTrip(<SettlementPage />, {
    members,
    budget: {
      ...summary,
      settlement: {
        status: 'stale',
        computedAt: '2028-04-01T00:00:00Z',
        balances: [
          { uid: 'u1', paid: 90000, owed: 45000, diff: 45000 },
          { uid: 'u2', paid: 0, owed: 45000, diff: -45000 },
        ],
        transfers: [{ fromUid: 'u2', toUid: 'u1', amount: 45000 }],
      },
    },
  });
  expect(screen.getAllByText('Thành viên')).toHaveLength(2);
  expect(screen.getAllByText('An')).toHaveLength(2);
});
