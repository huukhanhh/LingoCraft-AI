import { Timestamp, type DocumentReference } from 'firebase-admin/firestore';
import { dayCount, type Trip, type Item, type itemSchema } from '@trekmate/shared';
import type { z } from 'zod';
import { requireData, invalid } from './trips.js';

type Edit =
  | { action: 'order'; day: number; ids: string[] }
  | { action: 'delete'; id: string }
  | { action: 'save'; id?: string; input: Partial<z.infer<typeof itemSchema>> };
export async function editItems(trip: DocumentReference, edit: Edit) {
  const items = trip.collection('items');
  return trip.firestore.runTransaction(async (tx) => {
    const data = requireData<Trip>(await tx.get(trip));
    const now = Timestamp.now();
    const count = dayCount(data);
    const checkDay = (day: number) => {
      if (!Number.isInteger(day) || day < 1 || day > count)
        invalid('day', 'Ngày không thuộc chuyến đi.');
    };
    if (edit.action === 'order') {
      checkDay(edit.day);
      const existing = await tx.get(items.where('day', '==', edit.day));
      const ids = new Set(edit.ids);
      if (
        ids.size !== edit.ids.length ||
        existing.size !== ids.size ||
        existing.docs.some((d) => !ids.has(d.id))
      )
        invalid('itemIds', 'Danh sách đã thay đổi, vui lòng thử lại.');
      edit.ids.forEach((id, order) => tx.update(items.doc(id), { order, updatedAt: now }));
    } else {
      const ref = edit.id ? items.doc(edit.id) : items.doc();
      const previous = edit.id ? await tx.get(ref) : undefined;
      const old = previous ? requireData<Item>(previous) : undefined;
      if (edit.action === 'delete') tx.delete(ref);
      else {
        const day = edit.input.day ?? old?.day;
        if (!day) return invalid('day', 'Chọn ngày.');
        checkDay(day);
        const sameDay = await tx.get(items.where('day', '==', day));
        const others = sameDay.docs
          .filter((d) => d.id !== ref.id)
          .sort((a, b) => a.get('order') - b.get('order'));
        if (others.length >= 200) invalid('day', 'Ngày này đã có 200 hoạt động.');
        const start = edit.input.startTime === undefined ? old?.startTime : edit.input.startTime;
        const reposition = !old || old.day !== day || old.startTime !== start;
        const before = others.findIndex(
          (d) => (d.get('startTime') ?? '99:99') > (start ?? '99:99'),
        );
        const order = reposition ? (before < 0 ? others.length : before) : old.order;
        if (reposition)
          others.forEach((d, i) => {
            const pos = i < order ? i : i + 1;
            if (d.get('order') !== pos) tx.update(d.ref, { order: pos });
          });
        const changedPlace =
          edit.input.placeName !== undefined && old?.placeName !== edit.input.placeName;
        const saved = {
          ...old,
          ...edit.input,
          id: ref.id,
          day,
          order,
          createdAt: previous?.get('createdAt') ?? now,
          updatedAt: now,
          verified: old?.verified ?? false,
          source: old?.source ?? 'manual',
        };
        if (changedPlace) {
          delete saved.location;
          delete saved.placeId;
          saved.verified = false;
        }
        tx.set(ref, saved);
      }
    }
    tx.update(trip, { itineraryUpdatedAt: now });
  });
}
