import { it, expect } from 'vitest';
import {
  registerSchema,
  tripSchema,
  dayCount,
  vietnamDate,
  taskSchema,
  itemSchema,
  otpSchema,
} from '../src/mvp.js';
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
it('TC-AUTH-02-04: không nhận role từ client, mã 6 số có thể bắt đầu bằng 0', () => {
  expect(
    registerSchema.parse({
      email: 'an@example.test',
      displayName: 'An',
      password: 'a'.repeat(12),
      role: 'admin',
    }),
  ).not.toHaveProperty('role');
  expect(otpSchema.safeParse({ code: '001234' }).success).toBe(true);
});
it('TC-COLLAB-04-02, TC-ITEM-04: chặn tên trống, giờ sai, đường dẫn không hợp lệ', () => {
  expect(taskSchema.safeParse({ title: ' ' }).success).toBe(false);
  expect(taskSchema.safeParse({ title: 'Xe', assigneeId: 'a/b' }).success).toBe(false);
  expect(itemSchema.safeParse({ title: 'Xe', day: 1, startTime: '24:00' }).success).toBe(false);
});
