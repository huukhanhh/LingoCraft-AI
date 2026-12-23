import { it, expect } from 'vitest';
import { allocate, defaultRatios, expenseSchema, settle } from '../src/budget.js';
it('TC-BUDGET-01: tổng 100%, làm tròn đúng đồng', () => {
  expect(allocate({ total: 14000000, ratios: defaultRatios })).toEqual({
    transport: 4200000,
    food: 3500000,
    lodging: 4200000,
    reserve: 2100000,
  });
  expect(allocate({ total: 1000001, ratios: defaultRatios }).reserve).toBe(150001);
  expect(() => allocate({ total: 100, ratios: { ...defaultRatios, food: 20 } })).toThrow();
});
const ids = ['An', 'Binh', 'Chi', 'Dung'];
const cost = {
  amount: 1200000,
  category: 'food' as const,
  payerId: 'An',
  sharerIds: ids,
  date: '2027-01-01',
  description: 'Ăn tối',
};
it('TC-BUDGET-03/04: chia đều và xử lý số lẻ, không sinh khoản 0', () => {
  expect(expenseSchema.safeParse({ ...cost, sharerIds: ['An', 'An'] }).success).toBe(false);
  const data = settle(ids, [cost, { ...cost, payerId: 'Binh', amount: 400000 }]);
  expect(data.transfers).toEqual([
    { fromUid: 'Chi', toUid: 'An', amount: 400000 },
    { fromUid: 'Dung', toUid: 'An', amount: 400000 },
  ]);
  expect(
    settle(ids, [{ ...cost, amount: 100000, sharerIds: ids.slice(0, 3) }]).balances.map(
      (b) => b.owed,
    ),
  ).toEqual([33334, 33333, 33333, 0]);
  expect(settle(ids, []).transfers).toEqual([]);
});
it('TC-BUDGET-04-02: cân bằng cho nhóm 1–20 người, kể cả chi hộ', () => {
  for (let n = 1; n <= 20; n++) {
    const group = Array.from({ length: n }, (_, i) => String(i));
    const expenses = group.map((payerId, i) => ({
      ...cost,
      payerId,
      amount: 30013 * i + 1,
      sharerIds: group.slice(0, n - i),
    }));
    const { balances, transfers } = settle(group, expenses);
    expect(transfers.every((t) => t.amount > 0)).toBe(true);
    for (const b of balances)
      expect(
        transfers.reduce(
          (net, t) => net + (t.toUid === b.uid ? t.amount : t.fromUid === b.uid ? -t.amount : 0),
          0,
        ),
      ).toBe(b.diff);
  }
});
