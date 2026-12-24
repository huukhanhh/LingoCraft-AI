import { z } from 'zod';
import { BUDGET_CATEGORIES, type BudgetCategory } from './domain.js';
import { idSchema } from './mvp.js';
const amount = z
  .int('Số tiền phải là số nguyên.')
  .positive('Số tiền phải lớn hơn 0.')
  .max(999999999999, 'Số tiền quá lớn.');
const ratio = z
  .int('Tỷ lệ phải là số nguyên.')
  .min(0, 'Tỷ lệ từ 0 đến 100%.')
  .max(100, 'Tỷ lệ từ 0 đến 100%.');
export const defaultRatios = { transport: 30, lodging: 30, food: 25, reserve: 15 };
export const budgetSchema = z.object({
  total: amount,
  ratios: z.record(z.enum(BUDGET_CATEGORIES), ratio).default(defaultRatios),
});
export const expenseSchema = z.object({
  description: z
    .string('Không được bỏ trống.')
    .trim()
    .min(1, 'Không được bỏ trống.')
    .max(120, 'Nội dung quá dài.'),
  date: z.iso.date('Chọn ngày chi hợp lệ.'),
  category: z.enum(BUDGET_CATEGORIES),
  payerId: idSchema,
  sharerIds: z
    .array(idSchema)
    .min(1, 'Chọn ít nhất một thành viên.')
    .max(20, 'Tối đa 20 người.')
    .refine((ids) => ids.length === new Set(ids).size, 'Có thành viên bị chọn hai lần.'),
  amount,
});
export const payeeSchema = z.object({
  bankBin: z.string().regex(/^\d{6}$/, 'Chọn ngân hàng.'),
  accountNo: z
    .string()
    .trim()
    .regex(/^\d{4,19}$/, 'Số tài khoản gồm 4–19 chữ số.'),
  accountName: z
    .string()
    .trim()
    .min(2, 'Tên chủ tài khoản cần ít nhất 2 ký tự.')
    .max(60, 'Tên chủ tài khoản tối đa 60 ký tự.'),
});
export type Payee = z.infer<typeof payeeSchema>;
export type ExpenseInput = z.infer<typeof expenseSchema>;
export type Expense = ExpenseInput & { id: string; createdBy: string };
export type Budget = z.infer<typeof budgetSchema>;
export type Settlement = ReturnType<typeof settle> & {
  status: 'valid' | 'stale';
  computedAt: string;
};
export type Summary = {
  total: number;
  spent: number;
  ratios: Budget['ratios'];
  expenses: Expense[];
  settlement?: Settlement;
  payee?: Payee;
};
export function allocate({ total, ratios }: Budget) {
  if (Object.values(ratios).reduce((n, r) => n + r, 0) !== 100)
    throw new RangeError('Tổng tỷ lệ phải bằng 100%.');
  const part = (c: BudgetCategory) => Math.floor((total * ratios[c]) / 100);
  const transport = part('transport'),
    food = part('food'),
    lodging = part('lodging');
  return { transport, lodging, food, reserve: total - transport - food - lodging };
}
// BR-05: chia số nguyên, phần dư do người trả chịu. Ghép chênh lệch lớn nhất trước.
export function settle(ids: string[], expenses: ExpenseInput[]) {
  const balances = ids.map((uid) => {
    let paid = 0,
      owed = 0;
    for (const e of expenses) {
      const share = Math.floor(e.amount / e.sharerIds.length);
      if (e.sharerIds.includes(uid)) owed += share;
      if (e.payerId === uid) {
        paid += e.amount;
        owed += e.amount % e.sharerIds.length;
      }
    }
    if (!Number.isSafeInteger(paid) || !Number.isSafeInteger(owed))
      throw new RangeError('Tổng tiền quá lớn.');
    return { uid, paid, owed, diff: paid - owed };
  });
  const transfers: { fromUid: string; toUid: string; amount: number }[] = [];
  const work = balances.map((b) => ({ ...b }));
  while (work.length) {
    work.sort((a, b) => a.diff - b.diff || a.uid.localeCompare(b.uid));
    const first = work.at(0),
      last = work.at(-1);
    if (!first || !last || first.diff >= 0 || last.diff <= 0) break;
    const amount = Math.min(-first.diff, last.diff);
    transfers.push({ fromUid: first.uid, toUid: last.uid, amount });
    first.diff += amount;
    last.diff -= amount;
  }
  return { balances, transfers };
}
