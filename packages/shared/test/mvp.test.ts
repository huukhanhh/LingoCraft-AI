import { it, expect } from 'vitest';
import {
  registerInputSchema,
  timesOverlap,
  tripSchema,
  dayCount,
  vietnamDate,
  taskSchema,
  itemSchema,
  verifyOtpInputSchema,
} from '../src/index.js';
it('TC-TRIP-02-02/03: ngày, số người, vai trò và múi giờ VN', () => {
  const valid = {
    name: ' Hè ',
    destination: 'Huế',
    startDate: '2028-02-28',
    endDate: '2028-03-01',
    travelerCount: 20,
  };
  expect(dayCount(valid)).toBe(3);
  expect(vietnamDate(Date.parse('2027-03-31T17:00:00Z'))).toBe('2027-04-01');
  expect(tripSchema.parse({ ...valid, organizerId: 'x' })).toEqual({ ...valid, name: 'Hè' });
  for (const invalid of [
    { startDate: '2028-02-31' },
    { endDate: '2028-01-31' },
    { travelerCount: 0 },
    { travelerCount: 21 },
    { travelerCount: 1.5 },
    { name: ' ' },
  ])
    expect(tripSchema.safeParse({ ...valid, ...invalid }).success).toBe(false);
});
it('TC-TRIP-02-09 (DEF-06): lỗi tạo chuyến đều là tiếng Việt', () => {
  const messages = (input: object) =>
    tripSchema.safeParse(input).error?.issues.map((i) => i.message) ?? [];
  expect(messages({ startDate: '', endDate: '', travelerCount: 2.5 })).toEqual([
    'Không được bỏ trống.',
    'Không được bỏ trống.',
    'Chọn ngày đi hợp lệ.',
    'Chọn ngày về hợp lệ.',
    'Số người phải là số nguyên.',
  ]);
});
it('TC-AUTH-02-04: không nhận role từ client, mã 6 số có thể bắt đầu bằng 0', () => {
  expect(
    registerInputSchema.parse({
      email: 'an@example.test',
      displayName: 'An',
      password: 'a'.repeat(12),
      role: 'admin',
    }),
  ).not.toHaveProperty('role');
  expect(verifyOtpInputSchema.safeParse({ code: '001234' }).success).toBe(true);
});
it('TC-COLLAB-04-02, TC-ITEM-04: chặn tên trống, giờ sai, đường dẫn không hợp lệ', () => {
  expect(taskSchema.safeParse({ title: ' ' }).success).toBe(false);
  expect(taskSchema.safeParse({ title: 'Xe', assigneeId: 'a/b' }).success).toBe(false);
  expect(itemSchema.safeParse({ title: 'Xe', day: 1, startTime: '24:00' }).success).toBe(false);
});
it('TC-PLAN-02-10 (AC05, DEF-10): chồng giờ theo thời lượng, liền kề thì không', () => {
  const at = (startTime: string | null, durationMin: number | null = null) => ({
    startTime,
    durationMin,
  });
  for (const [a, b, expected] of [
    [at('09:00', 120), at('10:00'), true],
    [at('09:00', 60), at('10:00', 30), false],
    [at('09:00'), at('09:00'), true],
    [at('09:00'), at('10:00'), false],
    [at(null, 60), at('09:00', 60), false],
  ] as const) {
    expect(timesOverlap(a, b)).toBe(expected);
    expect(timesOverlap(b, a)).toBe(expected);
  }
});
