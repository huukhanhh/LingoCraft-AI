import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { lazyPage } from '../src/components/lazy-page';
import { reloadWhenReachable } from '../src/lib/reload';

vi.mock('../src/lib/reload', () => ({ reloadWhenReachable: vi.fn() }));
const Page = () => <h1>Ngân sách</h1>;
const failed = () => new TypeError('Failed to fetch dynamically imported module');
beforeEach(() => void vi.mocked(reloadWhenReachable).mockClear());

it('TC-SYS-01-03 (AC03, DEF-01): tải trang lỗi vì mất mạng → còn khung ngoài, có mạng lại thì tự tải tiếp', async () => {
  const load = vi.fn().mockRejectedValueOnce(failed()).mockResolvedValue(Page);
  const Lazy = lazyPage(load);
  render(
    <>
      <nav>Menu chuyến</nav>
      <Lazy />
    </>,
  );
  expect(await screen.findByRole('alert')).toHaveTextContent('Chưa tải được trang này');
  expect(screen.getByText('Menu chuyến')).toBeVisible();
  await act(async () => void window.dispatchEvent(new Event('online')));
  expect(await screen.findByRole('heading', { name: 'Ngân sách' })).toBeVisible();
  expect(reloadWhenReachable).not.toHaveBeenCalled();
});

it('TC-SYS-01-04: bấm Thử lại khi mất mạng thì không tải lại cả web; có mạng mà vẫn lỗi thì tải lại', async () => {
  const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
  const Lazy = lazyPage(vi.fn().mockRejectedValue(failed()));
  render(<Lazy />);
  fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
  await screen.findByRole('alert');
  expect(reloadWhenReachable).not.toHaveBeenCalled();
  online.mockReturnValue(true);
  fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  await screen.findByRole('alert');
  expect(reloadWhenReachable).toHaveBeenCalledOnce();
});
