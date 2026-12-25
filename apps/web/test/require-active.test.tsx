import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { RequireActive } from '../src/app/RequireActive';
import { api, dropPrefetched, prefetch } from '../src/lib/api-client';
import { TripsPage } from '../src/pages/user/TripsPage';

vi.mock('../src/lib/session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/lib/session')>()),
  currentEmail: async () => 'an@example.test',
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
