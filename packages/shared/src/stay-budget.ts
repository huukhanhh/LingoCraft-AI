import { allocate } from './budget.js';
import { dayCount, type TripView } from './mvp.js';

type StayBudget =
  | { status: 'unset' }
  | { status: 'spent' }
  | { status: 'ready'; nights: number; group: number; person: number };

const roundDown = (amount: number) => Math.floor(amount / 1000) * 1000;

/** DEC-25. Chia phần lưu trú còn lại cho toàn bộ số đêm của chuyến. */
export function stayBudget(
  trip: Pick<TripView, 'startDate' | 'endDate' | 'travelerCount' | 'budget'>,
): StayBudget | null {
  const nights = dayCount(trip) - 1;
  const { budget, travelerCount } = trip;
  if (nights < 1 || !budget) return null;
  if (!budget.total || !budget.ratios.lodging) return { status: 'unset' };

  const spent = budget.expenses.reduce(
    (sum, expense) => (expense.category === 'lodging' ? sum + expense.amount : sum),
    0,
  );
  const remaining = allocate(budget).lodging - spent;
  if (remaining <= 0) return { status: 'spent' };

  const nightly = remaining / nights;
  return {
    status: 'ready',
    nights,
    group: roundDown(nightly),
    person: roundDown(nightly / travelerCount),
  };
}
