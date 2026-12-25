import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import { defaultRatios, type Summary } from '@trekmate/shared';
import { PlacesPage } from '../src/pages/trip/PlacesPage';

const budget: Summary = { total: 10000000, ratios: defaultRatios, spent: 0, expenses: [] };
const expense = {
  id: 'e1',
  createdBy: 'u1',
  date: '2028-01-01',
  description: 'Đặt phòng',
  category: 'lodging' as const,
  amount: 600000,
  payerId: 'u1',
  sharerIds: ['u1'],
};
function page(value: Summary | null = budget, endDate = '2028-01-03') {
  const trip = {
    id: 't1',
    items: [],
    startDate: '2028-01-01',
    endDate,
    travelerCount: 4,
    budget: value,
  };
  return (
    <MemoryRouter initialEntries={['/app/trips/t1/places?kind=stay']}>
      <Routes>
        <Route
          path="/app/trips/:tripId"
          element={<Outlet context={{ trip, owner: true, path: '/trips/t1' }} />}
        >
          <Route path="places" element={<PlacesPage />} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}
beforeEach(() => {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
    Response.json({
      area: 'hue',
      areas: [{ id: 'hue', name: 'Huế' }],
      places: [
        { id: 'p1', name: 'Nhà nghỉ ven sông', address: 'Huế', location: { lat: 16, lng: 107 } },
      ],
    }),
  );
});
const suggestion = () => screen.queryByRole('region', { name: 'Ngân sách lưu trú mỗi đêm' });
it('TC-STAY-01-05: hai mức ở trên danh sách và ghi rõ nguồn, không phải giá phòng', async () => {
  render(page());
  const place = await screen.findByText('Nhà nghỉ ven sông');
  const region = screen.getByRole('region', { name: 'Ngân sách lưu trú mỗi đêm' });
  expect(region).toHaveTextContent(/Cả nhóm\s*1\.500\.000 ₫/);
  expect(region).toHaveTextContent(/Mỗi người\s*375\.000 ₫/);
  expect(region).toHaveTextContent(/từ ngân sách.*không phải giá phòng/i);
  expect(region.compareDocumentPosition(place) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
it('TC-STAY-01-06: chuyến trong ngày không hiện gợi ý', async () => {
  render(page(budget, '2028-01-01'));
  await screen.findByText('Nhà nghỉ ven sông');
  expect(suggestion()).toBeNull();
});
it.each([
  { ...budget, total: 0 },
  { ...budget, ratios: { ...defaultRatios, lodging: 0, transport: 60 } },
])('TC-STAY-01-07: chưa đặt ngân sách hoặc tỷ lệ 0% thì dẫn tới Ngân sách', async (value) => {
  render(page(value));
  expect(await screen.findByRole('link', { name: 'Ngân sách' })).toHaveAttribute(
    'href',
    '/app/trips/t1/budget',
  );
});
it('TC-STAY-01-08: chi vượt hạn mức chỉ báo hết', async () => {
  render(page({ ...budget, expenses: [{ ...expense, amount: 3001000 }] }));
  await screen.findByText('Nhà nghỉ ven sông');
  expect(suggestion()).toHaveTextContent(/đã dùng hết/i);
  expect(suggestion()).not.toHaveTextContent('₫');
});
it('TC-STAY-01-09: đổi sang ba loại còn lại thì ẩn mức lưu trú', async () => {
  render(page());
  await screen.findByText('Nhà nghỉ ven sông');
  expect(suggestion()).toBeVisible();
  for (const name of ['Ăn uống', 'Cà phê', 'Tham quan']) {
    fireEvent.click(screen.getByRole('button', { name }));
    expect(suggestion()).toBeNull();
  }
});
it('TC-STAY-01-10: budget null vẫn lọc và chọn được chỗ ở', async () => {
  render(page(null));
  fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'ven song' } });
  expect(screen.getByRole('button', { name: /Thêm Nhà nghỉ ven sông/ })).toBeEnabled();
  expect(suggestion()).toBeNull();
});
it('TC-STAY-01-11: quay lại sau khi thêm chi phí lưu trú thì tính lại cả hai mức', async () => {
  const view = render(page());
  await screen.findByText('Nhà nghỉ ven sông');
  expect(suggestion()).toHaveTextContent('1.500.000 ₫');
  fireEvent.click(screen.getByRole('button', { name: 'Cà phê' }));
  view.rerender(page({ ...budget, expenses: [expense], spent: expense.amount }));
  fireEvent.click(screen.getByRole('button', { name: 'Lưu trú' }));
  expect(suggestion()).toHaveTextContent('1.200.000 ₫');
  expect(suggestion()).toHaveTextContent('300.000 ₫');
});
it('TC-STAY-01-12: còn tiền nhưng dưới một nghìn mỗi đêm thì không báo hết', async () => {
  render(page({ ...budget, expenses: [{ ...expense, amount: 2999000 }] }));
  await screen.findByText('Nhà nghỉ ven sông');
  expect(suggestion()).toHaveTextContent(/dưới 1\.000 ₫/i);
  expect(suggestion()).not.toHaveTextContent(/đã dùng hết/i);
});

it('TC-AUTH-05-19: hai mức tiền 12 chữ số giữ nguyên dòng và có thể xếp dọc', async () => {
  render(
    page({
      ...budget,
      total: 999999999999,
      ratios: { transport: 0, food: 0, reserve: 0, lodging: 100 },
    }),
  );
  await screen.findByText('Nhà nghỉ ven sông');
  const group = screen.getByText('499.999.999.000 ₫');
  expect(group).toHaveClass('whitespace-nowrap');
  expect(screen.getByText('124.999.999.000 ₫')).toHaveClass('whitespace-nowrap');
  expect(group.closest('dl')).toHaveClass('flex-wrap');
});
