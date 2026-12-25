import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { Link, MemoryRouter, useLocation } from 'react-router';
import { expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../src/components/ErrorBoundary';
import { Menu } from '../src/components/Menu';
import { ActionForm, Field, useAction, useScreenFocus } from '../src/components/ui';
import { countdown, openingDay, tripDay } from '../src/pages/trip/trip-context';

function Card({ onSave }: { onSave: () => Promise<void> }) {
  const [editing, edit] = useState(false);
  const action = useAction();
  return (
    <>
      <Menu label="Thao tác với Phở">
        <button onClick={() => edit(true)}>Sửa</button>
      </Menu>
      {editing && (
        <ActionForm
          inline
          action={action}
          onSave={async () => {
            await onSave();
            edit(false);
          }}
        >
          <Field label="Tên" name="title" />
          <button disabled={action.busy}>Lưu</button>
        </ActionForm>
      )}
    </>
  );
}
it('TC-SYS-01-07 (NFR-11): Sửa → con trỏ vào ô đầu của form; lưu xong → về nút ⋯ đã mở form', async () => {
  const save = vi.fn(async () => {});
  render(<Card onSave={save} />);
  const menu = screen.getByRole('button', { name: 'Thao tác với Phở' });
  fireEvent.click(menu);
  fireEvent.click(screen.getByRole('button', { name: 'Sửa' }));
  expect(screen.getByLabelText('Tên')).toHaveFocus();
  expect(screen.queryByRole('button', { name: 'Sửa' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
  await waitFor(() => expect(screen.queryByLabelText('Tên')).toBeNull());
  await waitFor(() => expect(menu).toHaveFocus()); // trả focus sau khi React vẽ xong
});
it('TC-SYS-01-08 (NFR-11): menu ⋯ đóng bằng Esc và khi con trỏ ra ngoài', () => {
  render(
    <>
      <Menu label="Thao tác">
        <button>Xoá</button>
      </Menu>
      <button>Khác</button>
    </>,
  );
  const menu = screen.getByRole('button', { name: 'Thao tác' });
  fireEvent.click(menu);
  fireEvent.keyDown(screen.getByRole('button', { name: 'Xoá' }), { key: 'Escape' });
  expect(menu).toHaveAttribute('aria-expanded', 'false');
  expect(menu).toHaveFocus();
  fireEvent.click(menu);
  act(() => screen.getByRole('button', { name: 'Khác' }).focus());
  expect(screen.queryByRole('button', { name: 'Xoá' })).toBeNull();
});
it('TC-SYS-01-09 (NFR-11): đổi màn → con trỏ vào vùng nội dung, trang về đầu', () => {
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  function Shell() {
    const main = useScreenFocus<HTMLElement>(useLocation().pathname);
    return (
      <>
        <Link to="/viec">Công việc</Link>
        <main ref={main} tabIndex={-1} />
      </>
    );
  }
  render(
    <MemoryRouter>
      <Shell />
    </MemoryRouter>,
  );
  expect(screen.getByRole('main')).not.toHaveFocus();
  fireEvent.click(screen.getByRole('link', { name: 'Công việc' }));
  expect(screen.getByRole('main')).toHaveFocus();
  expect(scroll).toHaveBeenCalledWith(0, 0);
});
it('TC-SYS-01-10: lỗi khi vẽ trang → còn thông báo và nút tải lại', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const Broken = () => {
    throw new Error('hỏng');
  };
  render(
    <ErrorBoundary>
      <Broken />
    </ErrorBoundary>,
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Trang gặp lỗi');
  expect(screen.getByRole('button', { name: 'Tải lại trang' })).toBeVisible();
});
const trip = { startDate: '2027-01-30', endDate: '2027-02-02' };
it.each([
  ['2027-01-09', 'Còn 21 ngày', 1],
  ['2027-01-29', 'Ngày mai khởi hành', 1],
  ['2027-01-30', 'Đang diễn ra · ngày 1', 1],
  ['2027-02-02', 'Đang diễn ra · ngày 4', 4],
  ['2027-02-03', 'Đã kết thúc', 1],
])('TC-TRIP-03-09: hôm nay %s → "%s", mở sẵn ngày %i', (today, text, day) => {
  expect(countdown(trip, today)).toBe(text);
  expect(openingDay(trip, null, today)).toBe(day);
});
it('TC-PLAN-02-12: ngày trên URL sai → ngày 1; ngày thứ 3 qua tháng mới đúng 01/02', () => {
  expect(openingDay(trip, '3', '2027-01-01')).toBe(3);
  expect(openingDay(trip, '9', '2027-01-01')).toBe(1);
  expect(openingDay(trip, 'x', '2027-01-01')).toBe(1);
  expect(tripDay(trip, 3).date).toBe('01/02');
});
