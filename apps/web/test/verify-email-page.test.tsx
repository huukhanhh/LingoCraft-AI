import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/app/routes';
import { currentEmail, refreshToken } from '../src/lib/session';

vi.mock('../src/lib/session', () => ({
  signInWithPassword: vi.fn(async () => {}),
  currentEmail: vi.fn(async () => 'an.sv@example.test'),
  refreshToken: vi.fn(async () => {}),
  prepareGoogle: vi.fn(),
  loginWithGoogle: vi.fn(async () => 'ok'),
}));

/** AUTH-03 (US-AUTH-03): xử lý mã lỗi otp-* theo api-spec §5, đếm ngược Gửi lại. */
function renderVerify(state: object | null = { email: 'an.sv@example.test' }) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/auth/verify-email', state }]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

function mockApi(...responses: [number, unknown][]) {
  const spy = vi.spyOn(globalThis, 'fetch');
  for (const [status, body] of responses) {
    spy.mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));
  }
  return spy;
}

/** Điện thoại tự điền cả mã vào ô đầu (`one-time-code`), OtpInput chia ra 6 ô. */
const typeCode = (code: string) =>
  fireEvent.change(screen.getByLabelText('Số 1'), { target: { value: code } });
const boxes = () => [1, 2, 3, 4, 5, 6].map((n) => screen.getByLabelText(`Số ${n}`));
const clickVerify = () => fireEvent.click(screen.getByRole('button', { name: 'Xác thực' }));

afterEach(() => {
  vi.useRealTimers();
});

describe('AUTH-03 Xác minh email', () => {
  it('TC-AUTH-03-19 (AC01): mã đúng → làm mới token, vào USER-01 thấy "Bạn chưa có chuyến nào"', async () => {
    const fetch = mockApi(
      [200, { status: 'active' }],
      [
        200,
        {
          uid: 'u1',
          email: 'an.sv@example.test',
          displayName: 'An',
          status: 'active',
          role: 'user',
        },
      ],
      [200, []],
    );
    renderVerify();
    typeCode('48-2190'); // ký tự lạ bị lọc
    clickVerify();

    expect(await screen.findByText('Bạn chưa có chuyến nào')).toBeInTheDocument();
    expect(refreshToken).toHaveBeenCalled();
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe('/api/v1/auth/otp/verify');
    expect(JSON.parse(String(init?.body))).toEqual({ code: '482190' });
  });

  it('TC-AUTH-03-20 (AC02): mã sai → hiện số lần thử còn lại, vẫn ở AUTH-03', async () => {
    mockApi([400, { error: { code: 'otp-invalid', message: 'x', attemptsLeft: 4 } }]);
    renderVerify();
    typeCode('000000');
    clickVerify();
    expect(await screen.findByRole('alert')).toHaveTextContent('Mã không đúng. Bạn còn 4 lần thử.');
    expect(screen.getByRole('heading', { name: 'Xác minh email' })).toBeInTheDocument();
  });

  it('TC-AUTH-03-21 (AC03): mã hết hạn → báo hết hạn, gợi ý gửi mã mới', async () => {
    mockApi([400, { error: { code: 'otp-expired', message: 'x' } }]);
    renderVerify();
    typeCode('482190');
    clickVerify();
    expect(await screen.findByRole('alert')).toHaveTextContent('Mã đã hết hạn. Hãy gửi mã mới.');
  });

  it('TC-AUTH-03-22 (AC04): sai quá 5 lần → báo mã vô hiệu, phải gửi mã mới', async () => {
    mockApi([429, { error: { code: 'otp-attempts-exceeded', message: 'x', attemptsLeft: 0 } }]);
    renderVerify();
    typeCode('482190');
    clickVerify();
    expect(await screen.findByRole('alert')).toHaveTextContent(/sai 5 lần.*gửi mã mới/);
  });

  it('TC-AUTH-03-23 (AC05): vừa gửi mã → Gửi lại bị khoá và đếm ngược, hết 60 giây thì bấm được', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderVerify();
    const resend = screen.getByRole('button', { name: 'Gửi lại mã' });
    expect(resend).toBeDisabled();
    expect(screen.getByText('Gửi lại sau 60 giây')).toBeInTheDocument();
    for (let i = 0; i < 60; i++) {
      await act(async () => {
        vi.advanceTimersByTime(1000);
      });
    }
    expect(resend).toBeEnabled();
  });

  it('TC-AUTH-03-24 (AC05): gửi lại thành công → báo đã gửi, khoá lại theo retryAfterSec; server báo quá sớm → khoá theo retryAfterSec', async () => {
    const fetch = mockApi(
      [200, { retryAfterSec: 60 }],
      [429, { error: { code: 'otp-resend-too-soon', message: 'x', retryAfterSec: 42 } }],
    );
    renderVerify({ email: 'an.sv@example.test', sendFailed: true });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi lại mã' }));
    expect(await screen.findByText(/Đã gửi mã mới/)).toBeInTheDocument();
    expect(screen.getByText('Gửi lại sau 60 giây')).toBeInTheDocument();
    expect(fetch.mock.calls[0]![0]).toBe('/api/v1/auth/otp/resend');

    // Tải lại trang (không có state) → nút bấm được, server chặn
    renderVerify(null);
    const buttons = await screen.findAllByRole('button', { name: 'Gửi lại mã' });
    fireEvent.click(buttons.at(-1)!);
    expect(await screen.findByText('Gửi lại sau 42 giây')).toBeInTheDocument();
  });

  it('TC-AUTH-03-25: chưa đăng nhập (mở thẳng link) → mời đăng nhập, không hiện ô nhập mã', async () => {
    vi.mocked(currentEmail).mockResolvedValueOnce(null);
    renderVerify(null);
    expect(await screen.findByText(/cần đăng nhập để xác minh/)).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Mã OTP 6 số' })).not.toBeInTheDocument();
  });

  it('TC-AUTH-03-26: mã chưa đủ 6 số → báo, không gọi API', () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    renderVerify();
    typeCode('123');
    clickVerify();
    expect(screen.getByRole('alert')).toHaveTextContent('Nhập đủ mã 6 số.');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('TC-AUTH-03-28 (AUTH-03 prototype): 6 ô một số — gõ từng số tự sang ô kế, Backspace về ô trước, dán cả mã chia đều', () => {
    renderVerify();
    expect(screen.getByRole('group', { name: 'Mã OTP 6 số' })).toBeInTheDocument();
    const b = boxes();
    b[0]!.focus();
    fireEvent.change(b[0]!, { target: { value: '4' } });
    expect(b[1]).toHaveFocus();
    fireEvent.change(b[1]!, { target: { value: '8' } });
    expect(b[2]).toHaveFocus();
    fireEvent.keyDown(b[2]!, { key: 'Backspace' });
    expect(b[1]).toHaveFocus();
    expect(b[1]).toHaveValue('');
    expect(b[0]).toHaveValue('4');

    fireEvent.paste(b[0]!, { clipboardData: { getData: () => '48 21 90' } });
    expect(b.map((x) => (x as HTMLInputElement).value).join('')).toBe('482190');
    expect(b[5]).toHaveFocus();
  });

  it('TC-AUTH-03-29: xoá một ô ở giữa → báo nhập đủ mã, không gọi API', () => {
    const fetch = vi.spyOn(globalThis, 'fetch');
    renderVerify();
    typeCode('482190');
    fireEvent.change(boxes()[2]!, { target: { value: '' } });
    clickVerify();
    expect(screen.getByRole('alert')).toHaveTextContent('Nhập đủ mã 6 số.');
    expect(fetch).not.toHaveBeenCalled();
  });
});
