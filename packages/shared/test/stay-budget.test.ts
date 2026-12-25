import { expect, it } from 'vitest';
import { defaultRatios, type Expense, type Summary } from '../src/budget.js';
import { stayBudget } from '../src/stay-budget.js';

const trip = { startDate: '2028-02-28', endDate: '2028-03-01', travelerCount: 3 };
const budget: Summary = { total: 10000000, ratios: defaultRatios, spent: 0, expenses: [] };
const cost: Expense = {
  id: 'e1',
  createdBy: 'u1',
  description: 'Đặt phòng',
  date: trip.startDate,
  payerId: 'u1',
  sharerIds: ['u1'],
  category: 'lodging',
  amount: 500001,
};

it('TC-STAY-01-01: ba ngày hai đêm, chỉ trừ các khoản lưu trú, làm tròn xuống từng mức', () => {
  expect(
    stayBudget({
      ...trip,
      budget: {
        ...budget,
        spent: 1200001,
        expenses: [
          cost,
          { ...cost, id: 'e2', amount: 100000 },
          { ...cost, id: 'e3', category: 'food', amount: 600000 },
        ],
      },
    }),
  ).toEqual({ status: 'ready', nights: 2, group: 1199000, person: 399000 });
});
it('TC-STAY-01-02: một đêm dùng đúng tỷ lệ tuỳ chỉnh và số người của chuyến', () => {
  expect(
    stayBudget({
      ...trip,
      startDate: '2028-02-29',
      travelerCount: 4,
      budget: { ...budget, ratios: { ...defaultRatios, lodging: 40, transport: 20 } },
    }),
  ).toEqual({ status: 'ready', nights: 1, group: 4000000, person: 1000000 });
});
it('TC-STAY-01-03: chuyến trong ngày hoặc không tải được ngân sách thì ẩn', () => {
  expect(
    stayBudget({ ...trip, endDate: trip.startDate, budget: { ...budget, total: 0 } }),
  ).toBeNull();
  expect(stayBudget({ ...trip, budget: null })).toBeNull();
});
it('TC-STAY-01-04: phân biệt chưa đặt ngân sách, hết và vượt hạn mức', () => {
  expect(stayBudget({ ...trip, budget: { ...budget, total: 0 } })).toEqual({ status: 'unset' });
  for (const amount of [3000000, 3000001])
    expect(stayBudget({ ...trip, budget: { ...budget, expenses: [{ ...cost, amount }] } })).toEqual(
      { status: 'spent' },
    );
});
