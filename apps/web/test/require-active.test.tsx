import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { currentEmail } from '../src/lib/session';
import { destination } from '../src/app/session';
import { AccountStatusPage } from '../src/pages/auth/AccountStatusPage';
import { RequireActive } from '../src/app/RequireActive';
import { api, dropPrefetched, prefetch } from '../src/lib/api-client';
import { TripsPage } from '../src/pages/user/TripsPage';

vi.mock('../src/lib/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/lib/session')>()),
  currentEmail: vi.fn(async (): Promise<string | null> => 'an@example.test'),
  signOut: vi.fn(async () => {}),
}));

const me = (status: string) =>
  Response.json({
    uid: 'an',
    email: 'an@example.test',
    displayName: 'An',
    status,
    role: 'user',
  });

beforeEach(dropPrefetched);

function open(answer: (url: string) => Promise<Response>) {
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockReset()
    .mockImplementation((url) => answer(String(url)));
  render(
    <MemoryRouter initialEntries={['/app/trips']}>
      <Link to="/app/profile">Hồ sơ</Link>
      <Link to="/">Ra ngoài</Link>
      <Routes>
        <Route path="/" element={<Link to="/app/profile">Vào lại</Link>} />
        <Route element={<RequireActive />}>
          <Route path="/app/trips" element={<TripsPage />} />
          <Route path="/app/profile" element={<Link to="/app/trips">Danh sách</Link>} />
        </Route>
        <Route path="/auth/verify-email" element={<p>Xác minh</p>} />
      </Routes>
    </MemoryRouter>,
  );
  return () => send.mock.calls.map(([url]) => String(url));
}

it('TC-SYS-01-11: danh sách chuyến gọi cùng lúc với hồ sơ và chỉ gọi một lần', async () => {
  let answerMe = (_: Response) => {};
  const calls = open((url) =>
    url.endsWith('/me')
      ? new Promise((resolve) => (answerMe = resolve))
      : Promise.resolve(Response.json([])),
  );
  await waitFor(() => expect(calls().sort()).toEqual(['/api/v1/me', '/api/v1/trips']));
  expect(screen.queryByText('Bạn chưa có chuyến nào')).toBeNull();
  answerMe(me('active'));
  expect(await screen.findByText('Bạn chưa có chuyến nào')).toBeVisible();
  expect(calls()).toHaveLength(2);
});

it('TC-SYS-01-12: tài khoản chưa xác minh không giữ lại câu trả lời đã gọi trước', async () => {
  const calls = open(async (url) =>
    url.endsWith('/me')
      ? me('pending')
      : Response.json({ error: { code: 'account-pending', message: 'x' } }, { status: 403 }),
  );
  expect(await screen.findByText('Xác minh')).toBeVisible();
  const before = calls().length;
  await api('/trips').catch(() => {});
  expect(calls()).toHaveLength(before + 1);
});

it('TC-SYS-01-13: gọi trước bị lỗi thì màn hình nhận lỗi, lần sau gọi lại', async () => {
  const send = vi
    .spyOn(globalThis, 'fetch')
    .mockReset()
    .mockRejectedValueOnce(new TypeError('offline'))
    .mockResolvedValueOnce(Response.json([]));
  prefetch('/trips');
  await expect(api('/trips')).rejects.toMatchObject({ status: 0 });
  await expect(api('/trips')).resolves.toEqual([]);
  expect(send).toHaveBeenCalledTimes(2);
});

/** Mở danh sách rồi bỏ đi khi `/me` còn chờ: câu trả lời gọi trước không ai dùng. */
async function leaveEarly(link: string) {
  let owner = 'An';
  const waiting: ((r: Response) => void)[] = [];
  const calls = open((url) =>
    url.endsWith('/me')
      ? new Promise((resolve) => waiting.push(resolve))
      : Promise.resolve(
          Response.json([
            {
              id: 'c',
              name: 'Chuyến của ' + owner,
              destination: 'Huế',
              startDate: '2028-04-01',
              endDate: '2028-04-03',
              travelerCount: 2,
              organizerId: 'an',
              memberIds: ['an'],
            },
          ]),
        ),
  );
  await waitFor(() => expect(calls()).toContain('/api/v1/trips'));
  fireEvent.click(screen.getByText(link));
  owner = 'Bình';
  return {
    calls,
    allow: async () => {
      await waitFor(() => expect(waiting.length).toBeGreaterThan(0));
      waiting.forEach((resolve) => resolve(me('active')));
    },
  };
}

it('TC-SYS-01-14: đổi màn khi hồ sơ còn chờ thì mở lại danh sách phải gọi API mới', async () => {
  const { calls, allow } = await leaveEarly('Hồ sơ');
  await allow();
  fireEvent.click(await screen.findByText('Danh sách'));
  expect(await screen.findByText('Chuyến của Bình')).toBeVisible();
  expect(calls().filter((url) => url.endsWith('/trips'))).toHaveLength(2);
});

it('TC-SYS-01-15: rời vùng riêng rồi tài khoản khác vào không thấy dữ liệu gọi trước', async () => {
  const { calls, allow } = await leaveEarly('Ra ngoài');
  fireEvent.click(await screen.findByText('Vào lại'));
  await waitFor(() => expect(calls().filter((url) => url.endsWith('/me'))).toHaveLength(2));
  await allow();
  fireEvent.click(await screen.findByText('Danh sách'));
  expect(await screen.findByText('Chuyến của Bình')).toBeVisible();
  expect(screen.queryByText('Chuyến của An')).toBeNull();
});

const ended = 'Phiên đăng nhập đã kết thúc';
const slow = 'Kết nối đang chậm. Bạn chờ thêm hoặc thử lại.';
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  sessionStorage.clear();
  vi.mocked(currentEmail).mockReset().mockResolvedValue('an@example.test');
});

function Status() {
  const { search } = useLocation();
  return (
    <>
      <span>{search}</span>
      <AccountStatusPage />
    </>
  );
}

function visit(path = '/app/trips') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RequireActive />}>
          <Route path="/app/trips" element={<p>Đã vào chuyến</p>} />
          <Route path="/invite/:token" element={<p>Lời mời</p>} />
        </Route>
        <Route path="/auth/login" element={<h1>Đăng nhập</h1>} />
        <Route path="/auth/account-status" element={<Status />} />
      </Routes>
    </MemoryRouter>,
  );
}

function activeApi() {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async (url) =>
      String(url).endsWith('/me') ? me('active') : Response.json([]),
    );
}

async function previouslyActive() {
  activeApi();
  const view = visit();
  await screen.findByText('Đã vào chuyến');
  view.unmount();
  vi.mocked(currentEmail).mockResolvedValue(null);
}

it('TC-AUTH-05-10: từng active, tải lại mất phiên thì báo ended, không khẳng định bị khoá', async () => {
  await previouslyActive();
  expect(Object.values(localStorage)).toEqual(['1']);
  visit();
  expect(await screen.findByRole('heading', { name: ended })).toBeVisible();
  expect(screen.getByText('?reason=ended')).toBeVisible();
  expect(screen.getByText(/nếu.*đăng nhập lại.*tài khoản.*có thể đã bị khoá/i)).toBeVisible();
});

it('TC-AUTH-05-11: chủ động đăng xuất rồi mở ở tab khác dùng chung localStorage → đăng nhập', async () => {
  activeApi();
  visit();
  fireEvent.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
  await screen.findByRole('heading', { name: 'Đăng nhập' });
  cleanup();
  sessionStorage.clear();
  vi.mocked(currentEmail).mockResolvedValue(null);
  visit();
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
});

it('TC-AUTH-05-12: chưa có phiên thì vào đăng nhập', async () => {
  vi.mocked(currentEmail).mockResolvedValue(null);
  visit();
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
});

it('TC-AUTH-05-13: chỉ báo mất phiên một lần', async () => {
  await previouslyActive();
  const view = visit();
  await screen.findByText(ended);
  view.unmount();
  visit();
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
});

it('TC-AUTH-05-14: mất phiên khi mở lời mời vẫn quay lại đúng lời mời sau đăng nhập', async () => {
  await previouslyActive();
  visit('/invite/demo?from=link');
  await screen.findByText(ended);
  fireEvent.click(screen.getByText('Về trang đăng nhập'));
  await screen.findByRole('heading', { name: 'Đăng nhập' });
  expect(destination('an@example.test')).toBe('/invite/demo?from=link');
});

it.each([
  ['expired', 'Phiên đăng nhập đã hết hạn'],
  ['locked', 'Tài khoản đã bị khoá'],
])('TC-AUTH-05-15: %s giữ thông báo cũ và không báo ended lần nữa', async (reason, title) => {
  await previouslyActive();
  const view = visit('/auth/account-status?reason=' + reason);
  expect(await screen.findByRole('heading', { name: title })).toBeVisible();
  view.unmount();
  visit();
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeVisible();
});

it('TC-AUTH-05-16: mất mạng khi gọi /me hiển thị lỗi và cho thử lại, không mất cờ', async () => {
  await previouslyActive();
  vi.mocked(currentEmail).mockResolvedValue('an@example.test');
  vi.mocked(fetch).mockRejectedValueOnce(new TypeError('offline'));
  visit();
  expect(await screen.findByRole('alert')).toHaveTextContent(/Không kết nối/);
  expect(screen.queryByText(ended)).toBeNull();
  expect(Object.values(localStorage)).toEqual(['1']);
  fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByText('Đã vào chuyến')).toBeVisible();
});

it('TC-AUTH-05-17: chờ Firebase đủ 8 giây có cảnh báo đọc được và nút tải lại, sau đó vào bình thường', async () => {
  vi.useFakeTimers();
  activeApi();
  let finish!: (email: string) => void;
  vi.mocked(currentEmail).mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  visit();
  await act(() => vi.advanceTimersByTimeAsync(7999));
  expect(screen.queryByText(slow)).toBeNull();
  await act(() => vi.advanceTimersByTimeAsync(1));
  expect(screen.getByRole('status')).toHaveTextContent(slow);
  expect(screen.getByRole('button', { name: 'Thử lại' })).toBeEnabled();
  await act(async () => {
    finish('an@example.test');
  });
  expect(screen.getByText('Đã vào chuyến')).toBeVisible();
  expect(screen.queryByText(slow)).toBeNull();
});

it('TC-AUTH-05-18: /me trả nhanh thì không báo chậm kể cả sau 8 giây', async () => {
  vi.useFakeTimers();
  activeApi();
  visit();
  await act(() => vi.advanceTimersByTimeAsync(100));
  expect(screen.getByText('Đã vào chuyến')).toBeVisible();
  await act(() => vi.advanceTimersByTimeAsync(9000));
  expect(screen.queryByText(slow)).toBeNull();
});

it('TC-AUTH-05-20: tải lại trước khi màn thông báo xuất hiện vẫn báo mất phiên', async () => {
  await previouslyActive();
  const view = render(
    <MemoryRouter initialEntries={['/app/trips']}>
      <Routes>
        <Route element={<RequireActive />}>
          <Route path="/app/trips" element={<p>Chuyến</p>} />
        </Route>
        <Route path="/auth/account-status" element={<p>Đang chuyển trang</p>} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByText('Đang chuyển trang');
  view.unmount();
  visit();
  expect(await screen.findByRole('heading', { name: ended })).toBeVisible();
});
