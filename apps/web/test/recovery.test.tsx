import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { it, expect, vi } from 'vitest';
import { RecoveryPage } from '../src/pages/auth/RecoveryPage';

const send = vi.hoisted(() => vi.fn());
vi.mock('../src/lib/firebase', () => ({ auth: {} }));
vi.mock('firebase/auth', () => ({ sendPasswordResetEmail: send }));
function submit() {
  render(
    <MemoryRouter>
      <RecoveryPage />
    </MemoryRouter>,
  );
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.test' } });
  fireEvent.click(screen.getByText('Gửi hướng dẫn'));
}
it.each(['ok', 'auth/user-not-found', 'auth/user-disabled'])(
  'TC-AUTH-04-01/02: phản hồi chung cho %s',
  async (state) => {
    if (state !== 'ok') send.mockRejectedValueOnce({ code: state });
    submit();
    expect(await screen.findByRole('status')).toHaveTextContent('Nếu email này đã đăng ký');
    expect(send).toHaveBeenCalledWith({}, 'an@example.test');
  },
);
it('TC-AUTH-04: mất mạng cho phép thử lại', async () => {
  send.mockRejectedValueOnce({ code: 'auth/network-request-failed' });
  submit();
  expect(await screen.findByRole('alert')).toHaveTextContent('thử lại sau');
  expect(screen.getByLabelText('Email')).toHaveValue('an@example.test');
});
