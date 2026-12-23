import { it, expect } from 'vitest';
import { suggest } from '../src/lib/route';
import type { Item } from '@trekmate/shared';
function point(lng: number): Item {
  return {
    id: String(lng),
    placeId: String(lng),
    title: 'Điểm',
    source: 'ai',
    day: 1,
    order: 0,
    location: { lat: 16, lng },
    verified: true,
  };
}
it('TC-PLAN-03: cố định điểm đầu, không dùng vị trí chưa xác minh', () => {
  const missing = { ...point(8), verified: false };
  expect(suggest([point(1), missing, point(2)])).toBeUndefined();
  const proposal = suggest([point(1), missing, point(3), point(2)]);
  expect(proposal?.rows.map((i) => i.id)).toEqual(['1', '8', '2', '3']);
  expect(proposal?.after).toBeLessThan(proposal?.before ?? 0);
});
