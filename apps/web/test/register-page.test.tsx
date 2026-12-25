import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/app/routes';
import { signInWithPassword } from '../src/lib/session';

vi.mock('../src/lib/session', () => ({
  signInWithPassword: vi.fn(async () => {}),
  currentEmail: vi.fn(async () => 'an.sv@example.test'),
  refreshToken: vi.fn(async () => {}),
  prepareGoogle: vi.fn(),
  loginWithGoogle: vi.fn(async () => 'ok'),
}));

/** AUTH-02 (US-AUTH-02): trạng thái form và xử lý mã lỗi theo api-spec.md §5. */
function renderRegister() {
  render(
    <MemoryRouter initialEntries={['/auth/register']}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

function fill(values: Partial<Record<'name' | 'email' | 'pass' | 'confirm', string>> = {}) {
  const v = { name: 'An', email: 'an.sv@example.test', pass: 'Matkhau2026', ...values };
  fireEvent.change(screen.getByLabelText('Tên hiển thị'), { target: { value: v.name } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: v.email } });
  fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: v.pass } });
  fireEvent.change(screen.getByLabelText('Xác nhận mật khẩu'), {
    target: { value: v.confirm ?? v.pass },
  });
}

const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Đăng ký' }));

function mockApi(status: number, body: unknown) {
  return vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

describe('AUTH-02 Đăng ký', () => {
  it('TC-AUTH-02-20 (AC01): đăng ký thành công → gọi API một lần, chuyển AUTH-03 với email', async () => {
    const fetch = mockApi(201, { uid: 'u1' });
    renderRegister();
    fill({ email: 'An.SV@example.test' });
    const button = screen.getByRole('button', { name: 'Đăng ký' });
    fireEvent.click(button);
    fireEvent.click(button); // bấm lặp khi đang gửi

    expect(await screen.findByRole('heading', { name: 'Xác minh email' })).toBeInTheDocument();
    expect(screen.getByText('an.sv@example.test')).toBeInTheDocument();
    expect(screen.getByText(/Nhập mã 6 số đã gửi tới/)).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
    // US-AUTH-03: đăng nhập ngay để AUTH-03 có ID token
    expect(signInWithPassword).toHaveBeenCalledWith('an.sv@example.test', 'Matkhau2026');
    const [url, init] = fetch.mock.calls[0]!;
    expect(url).toBe('/api/v1/auth/register');
    expect(JSON.parse(String(init?.body))).toEqual({
      displayName: 'An',
      email: 'an.sv@example.test',
      password: 'Matkhau2026',
    });
  });

  it('TC-AUTH-02-21 (AC02): email đã có → lỗi tại trường email kèm link Đăng nhập, giữ dữ liệu', async () => {
    mockApi(409, {
      error: { code: 'email-already-in-use', message: 'Email này đã có tài khoản.' },
    });
    renderRegister();
    fill();
    submit();

    expect(await screen.findByText('Email này đã có tài khoản.')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Email')).toHaveValue('an.sv@example.test');
    expect(screen.getAllByRole('link', { name: 'Đăng nhập' }).length).toBeGreaterThan(0);
  });

  it('TC-AUTH-02-22 (AC03): gửi email lỗi → AUTH-03 không nói "đã gửi mã", báo cần gửi lại', async () => {
    mockApi(502, { error: { code: 'email-send-failed', message: 'x' } });
    renderRegister();
    fill();
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(/chưa gửi được mã/);
    expect(screen.getByRole('button', { name: 'Gửi lại mã' })).toBeEnabled();
    expect(screen.queryByText(/đã gửi tới/)).not.toBeInTheDocument();
  });

  it('TC-AUTH-02-23: lỗi nhập (tên ngắn, email sai, mật khẩu < 8, xác nhận lệch) → báo dưới trường, không gọi API', () => {
    const fetch = mockApi(201, { uid: 'u1' });
    renderRegister();
    fill({ name: 'A', email: 'an.sv', pass: '1234567', confirm: 'khac' });
    submit();

    expect(screen.getByText(/Tên hiển thị cần ít nhất 2 ký tự/)).toBeInTheDocument();
    expect(screen.getByText('Email chưa đúng định dạng.')).toBeInTheDocument();
    expect(screen.getByText(/Mật khẩu cần ít nhất 8 ký tự/)).toBeInTheDocument();
    expect(screen.getByText('Mật khẩu xác nhận chưa khớp.')).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('TC-AUTH-02-24: mất mạng → thông báo chung, giữ dữ liệu, bấm lại được', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    renderRegister();
    fill();
    submit();

    expect(await screen.findByRole('alert')).toHaveTextContent(/Không kết nối được máy chủ/);
    expect(screen.getByLabelText('Tên hiển thị')).toHaveValue('An');
    expect(screen.getByRole('button', { name: 'Đăng ký' })).toBeEnabled();
  });

  it('TC-AUTH-02-25: nút chỉ ghi "Đăng ký"; bấm Hiện thì mỗi ô mật khẩu hiện riêng', () => {
    renderRegister();
    const button = screen.getByRole('button', { name: 'Đăng ký' });
    expect(button).toHaveTextContent(/^Đăng ký$/);

    fireEvent.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
    expect(screen.getByLabelText('Mật khẩu')).toHaveAttribute('type', 'text');
    expect(screen.getByLabelText('Xác nhận mật khẩu')).toHaveAttribute('type', 'password');
  });
});
