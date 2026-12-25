import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/app/routes';
import { safeNextPath } from '../src/lib/next-path';
import { currentEmail, login, loginWithGoogle, signOut } from '../src/lib/session';

vi.mock('../src/lib/session', () => ({
  login: vi.fn(async () => 'ok'),
  signOut: vi.fn(async () => {}),
  signInWithPassword: vi.fn(async () => {}),
  currentEmail: vi.fn(async () => 'an.sv@example.test'),
  refreshToken: vi.fn(async () => {}),
  prepareGoogle: vi.fn(),
  loginWithGoogle: vi.fn(async () => 'ok'),
}));

// Mỗi ca đăng nhập bắt đầu trong một trình duyệt riêng.
afterEach(() => localStorage.clear());

/** AUTH-01 (US-AUTH-01) và chặn route /app/* theo trạng thái tài khoản. */
const me = (status: string) => ({
  uid: 'u1',
  email: 'an.sv@example.test',
  displayName: 'An',
  status,
  role: 'user',
});

function mockApi(...responses: [number, unknown][]) {
  const spy = vi.spyOn(globalThis, 'fetch');
  for (const [status, body] of responses) {
    spy.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
  }
  return spy;
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

function fillAndSubmit(email = 'an.sv@example.test', password = 'Matkhau2026') {
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
}

describe('AUTH-01 Đăng nhập', () => {
  it('TC-AUTH-01-08 (AC01): tài khoản active → vào USER-01', async () => {
    mockApi([200, me('active')], [200, me('active')], [200, []]);
    renderAt('/auth/login');
    fillAndSubmit();
    expect(await screen.findByText('Bạn chưa có chuyến nào')).toBeInTheDocument();
    expect(login).toHaveBeenCalledWith('an.sv@example.test', 'Matkhau2026');
  });

  it('TC-AUTH-01-09 (AC01): mở /app/preferences khi chưa đăng nhập → AUTH-01, đăng nhập xong vào danh sách chuyến', async () => {
    vi.mocked(currentEmail).mockResolvedValueOnce(null);
    mockApi([200, me('active')], [200, me('active')], [200, []]);
    renderAt('/app/preferences');
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    fillAndSubmit();
    expect(await screen.findByText('Bạn chưa có chuyến nào')).toBeInTheDocument();
  });

  it('TC-AUTH-01-10 (AC02): sai email hoặc mật khẩu → một thông báo chung, không nói trường nào sai', async () => {
    vi.mocked(login).mockResolvedValueOnce('invalid');
    const fetch = vi.spyOn(globalThis, 'fetch');
    renderAt('/auth/login');
    fillAndSubmit();
    expect(await screen.findByRole('alert')).toHaveTextContent('Email hoặc mật khẩu không đúng.');
    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Mật khẩu')).not.toHaveAttribute('aria-invalid', 'true');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('TC-AUTH-01-11 (AC03): tài khoản pending → AUTH-03, không vào USER-01', async () => {
    mockApi([200, me('pending')]);
    renderAt('/auth/login');
    fillAndSubmit();
    expect(await screen.findByRole('heading', { name: 'Xác minh email' })).toBeInTheDocument();
    expect(screen.queryByText('Bạn chưa có chuyến nào')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gửi lại mã' })).toBeEnabled();
  });

  it('TC-AUTH-01-12 (AC04): tài khoản bị disable → AUTH-05', async () => {
    vi.mocked(login).mockResolvedValueOnce('locked');
    renderAt('/auth/login');
    fillAndSubmit();
    expect(
      await screen.findByRole('heading', { name: 'Tài khoản đã bị khoá' }),
    ).toBeInTheDocument();
  });

  it('TC-AUTH-01-13 (AC04): claim locked (API trả account-locked) → đăng xuất, AUTH-05', async () => {
    mockApi([403, { error: { code: 'account-locked', message: 'x' } }]);
    renderAt('/auth/login');
    fillAndSubmit();
    expect(
      await screen.findByRole('heading', { name: 'Tài khoản đã bị khoá' }),
    ).toBeInTheDocument();
    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('TC-AUTH-01-14 (AUTH-01-AC01, AC02): email sai định dạng → lỗi tại trường, không gửi; bấm lặp chỉ đăng nhập một lần', async () => {
    renderAt('/auth/login');
    fillAndSubmit('an.sv', '');
    expect(screen.getByText('Email chưa đúng định dạng.')).toBeInTheDocument();
    expect(screen.getByText('Nhập mật khẩu.')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();

    let release: (v: 'invalid') => void = () => {};
    vi.mocked(login).mockReturnValueOnce(new Promise((r) => (release = r)));
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an.sv@example.test' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'x' } });
    const button = screen.getByRole('button', { name: 'Đăng nhập' });
    fireEvent.click(button);
    fireEvent.click(button);
    release('invalid');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(login).toHaveBeenCalledTimes(1);
  });

  it('TC-AUTH-01-15: Đăng xuất ở USER-01 → về AUTH-01', async () => {
    mockApi([200, me('active')], [200, []]);
    renderAt('/app/trips');
    fireEvent.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
    expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
    expect(signOut).toHaveBeenCalled();
  });

  it('TC-AUTH-01-16: chỉ quay lại đường dẫn nội bộ an toàn', () => {
    expect(safeNextPath('/app/trips/t1?x=1')).toBe('/app/trips/t1?x=1');
    for (const bad of [
      null,
      '',
      'https://evil.test',
      '//evil.test',
      '/\\evil.test',
      '/auth/login',
    ]) {
      expect(safeNextPath(bad)).toBe('/app/trips');
    }
  });
});

it('TC-AUTH-05-01: hết phiên → thông báo → đăng nhập → trở về sở thích', async () => {
  mockApi(
    [401, { error: { code: 'session-expired', message: 'Phiên đã hết hạn.' } }],
    [200, me('active')],
    [200, me('active')],
  );
  renderAt('/app/preferences');
  expect(await screen.findByRole('heading', { name: 'Phiên đăng nhập đã hết hạn' })).toBeVisible();
  fireEvent.click(screen.getByRole('link', { name: 'Về trang đăng nhập' }));
  fillAndSubmit();
  expect(await screen.findByRole('heading', { name: 'Sở thích của bạn' })).toBeVisible();
});

it('TC-AUTH-05-02: bị khóa khi gửi lại mã → rời màn xác minh', async () => {
  mockApi([403, { error: { code: 'account-locked', message: 'Đã khoá.' } }]);
  renderAt('/auth/verify-email');
  fireEvent.click(await screen.findByRole('button', { name: 'Gửi lại mã' }));
  expect(await screen.findByRole('heading', { name: 'Tài khoản đã bị khoá' })).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Xác thực' })).toBeNull();
});

it('TC-COLLAB-01-08: khách đăng nhập xong quay lại đúng lời mời', async () => {
  vi.mocked(currentEmail).mockResolvedValueOnce(null);
  const calls = mockApi(
    [200, me('active')],
    [200, me('active')],
    [404, { error: { code: 'not-found', message: 'Lời mời không còn.' } }],
  );
  renderAt('/invite/abc123');
  await screen.findByRole('heading', { name: 'Đăng nhập' });
  fillAndSubmit();
  await screen.findByRole('alert');
  expect(calls.mock.calls.at(-1)?.[0]).toBe('/api/v1/invites/abc123');
});

it('TC-COLLAB-01-11 (US-COLLAB-01-AC03): hết phiên ở trang lời mời → đăng nhập lại về đúng lời mời', async () => {
  const calls = mockApi(
    [200, me('active')],
    [401, { error: { code: 'session-expired', message: 'Phiên đã hết hạn.' } }],
    [200, me('active')],
    [200, me('active')],
    [404, { error: { code: 'not-found', message: 'Lời mời không còn.' } }],
  );
  renderAt('/invite/abc123');
  fireEvent.click(await screen.findByRole('link', { name: 'Về trang đăng nhập' }));
  fillAndSubmit();
  expect(await screen.findByText('Lời mời không còn.')).toBeVisible();
  expect(calls.mock.calls.at(-1)?.[0]).toBe('/api/v1/invites/abc123');
});

it('TC-AUTH-01-18: mật khẩu ẩn sẵn; Hiện / Ẩn không gửi form, không mất dữ liệu', () => {
  const fetch = vi.spyOn(globalThis, 'fetch');
  vi.mocked(login).mockClear();
  renderAt('/auth/login');
  const input = screen.getByLabelText('Mật khẩu');
  fireEvent.change(input, { target: { value: 'Matkhau2026' } });
  expect(input).toHaveAttribute('type', 'password');
  fireEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
  expect(input).toHaveAttribute('type', 'text');
  fireEvent.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }));
  expect(input).toHaveAttribute('type', 'password');
  expect(input).toHaveValue('Matkhau2026');
  expect(login).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

it('TC-AUTH-05-04 (DEF-07): mở thẳng AUTH-05 không có lý do → AUTH-01, không báo nhầm đã bị khoá', async () => {
  renderAt('/auth/account-status');
  expect(await screen.findByRole('heading', { name: 'Đăng nhập' })).toBeInTheDocument();
  expect(screen.queryByText('Tài khoản đã bị khoá')).not.toBeInTheDocument();
});

it('TC-AUTH-08-09 (FR-33): Tiếp tục với Google → vào danh sách chuyến', async () => {
  mockApi([200, me('active')], [200, []]);
  renderAt('/auth/login');
  fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục với Google' }));
  expect(await screen.findByText('Bạn chưa có chuyến nào')).toBeInTheDocument();
});

it('TC-AUTH-08-10 (FR-33): đóng cửa sổ Google thì im lặng; bị chặn thì báo cách sửa; bị khoá → AUTH-05', async () => {
  renderAt('/auth/register');
  const button = screen.getByRole('button', { name: 'Tiếp tục với Google' });
  vi.mocked(loginWithGoogle).mockResolvedValueOnce('cancelled');
  fireEvent.click(button);
  await vi.waitFor(() => expect(button).toBeEnabled());
  expect(screen.queryByRole('alert')).toBeNull();
  vi.mocked(loginWithGoogle).mockResolvedValueOnce('blocked');
  fireEvent.click(button);
  expect(await screen.findByRole('alert')).toHaveTextContent('cho phép cửa sổ bật lên');
  await vi.waitFor(() => expect(button).toBeEnabled());
  vi.mocked(loginWithGoogle).mockResolvedValueOnce('locked');
  fireEvent.click(button);
  expect(await screen.findByRole('heading', { name: 'Tài khoản đã bị khoá' })).toBeVisible();
});
